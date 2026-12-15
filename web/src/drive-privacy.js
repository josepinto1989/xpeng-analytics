// The only write transport. Read-only recovery never depends on a writable ACL.
const FOLDER = "application/vnd.google-apps.folder";
const ACL = "id,type,role,deleted,pendingOwner,view";
const FIELDS = `id,name,mimeType,parents,trashed,ownedByMe,shared,owners(permissionId),driveId,shortcutDetails,appProperties,permissions(${ACL})`;
const PATHS = {
  folderId: ["XPENG Analytics"],
  originalFolderId: ["Raw Files", "Original XPENG exports"],
  gpsFolderId: ["Original GPX files"],
};
const HISTORY = "xpeng-analytics-history.xpeng";
const MATCH = [
  ...[...Object.values(PATHS).flat(), HISTORY].map(name => `name='${name}'`),
  ...["xpengAnalyticsHistory", "xpengOriginalExport", "xpengOriginalGps"].map(key => `appProperties has { key='${key}' and value='1' }`),
].join(" or ");

// Only fixed labels and numeric HTTP statuses may reach the UI.
async function checked(stage, read) {
  try { return await read(); }
  catch (error) {
    if (!error.stage) error.stage = stage;
    throw error;
  }
}

function requirePrivate(ok, reason = "CHECK") {
  if (!ok) throw Object.assign(new Error("Unverified Drive destination"), { reason });
}

const validId = id => typeof id === "string" && /^[\w-]+$/.test(id) && id !== "root";

function privateOwner(permissions, owner) {
  requirePrivate(Array.isArray(permissions) && permissions.length === 1, "ACCESS");
  const p = permissions[0];
  requirePrivate(p?.type === "user" && p.id === owner && p.role === "owner" &&
    !p.deleted && !p.pendingOwner && !p.view, "OWNER");
}

function privateItem(file, parent, owner) {
  requirePrivate(validId(file?.id) && file.trashed === false, "ITEM");
  requirePrivate(file.shared === false, file.shared ? "SHARED" : "FLAG");
  requirePrivate(
    file.ownedByMe === true && !file.driveId && !file.shortcutDetails &&
    typeof file.mimeType === "string" && file.mimeType && file.mimeType !== "application/vnd.google-apps.shortcut", "TYPE");
  requirePrivate(
    Array.isArray(file.owners) && file.owners.length === 1 && file.owners[0].permissionId === owner, "OWNER");
  requirePrivate(
    Array.isArray(file.parents) && file.parents.length === 1 && file.parents[0] === parent, "PARENT");
  if (file.permissions !== undefined) privateOwner(file.permissions, owner);
}

// No ACL cache. Pins identify objects, never prove their privacy.
export function driveWriteGuard({ api, send, check, owner, settings, persist, suspend }) {
  const read = async (path, params) => {
    const response = await send(`${api}/files${path}?${new URLSearchParams(params)}`, { cache: "no-store" });
    const data = await response.json();
    check();
    return data;
  };

  async function pages(path, key, params) {
    const rows = [], tokens = new Set();
    let pageToken;
    do {
      const page = await read(path, { ...params, ...(pageToken && { pageToken }) });
      requirePrivate(Array.isArray(page?.[key]) && (key !== "files" || page.incompleteSearch === false), "PAGE");
      rows.push(...page[key]);
      if (!("nextPageToken" in page)) break;
      pageToken = page.nextPageToken;
      requirePrivate(typeof pageToken === "string" && pageToken.trim() && !tokens.has(pageToken));
      tokens.add(pageToken);
    } while (pageToken);
    return rows;
  }

  async function acl(id) {
    const list = await pages(`/${id}/permissions`, "permissions", {
      fields: `nextPageToken,permissions(${ACL})`, includePermissionsForView: "published", pageSize: 100,
    });
    privateOwner(list, owner());
  }

  async function get(id) {
    requirePrivate(validId(id));
    const file = await read("/" + id, { fields: FIELDS });
    requirePrivate(file?.id === id);
    return file;
  }

  // Some drive.file sessions can query the parent of an app folder but
  // cannot fetch the metadata of My Drive itself. Verify membership server-side.
  async function locateRoot() {
    try {
      const root = await read("/root", { fields: "id,mimeType" });
      requirePrivate(validId(root?.id) && root.mimeType === FOLDER, "TYPE");
      return { id: root.id };
    } catch (error) {
      if (!([403, 404].includes(error.status) && ["drivePrivacy", "driveFileMissing"].includes(error.code))) throw error;
    }
    const matches = await pages("", "files", {
      q: "trashed=false and 'root' in parents and name='XPENG Analytics'",
      spaces: "drive", pageSize: 100, fields: "incompleteSearch,nextPageToken,files(id,parents,mimeType)",
    });
    requirePrivate(matches.length <= 1, "DUPLICATE");
    if (!matches.length) return { id: null, folder: null };
    const [main] = matches;
    requirePrivate(validId(main.id) && main.mimeType === FOLDER && Array.isArray(main.parents) && main.parents.length === 1 &&
      validId(main.parents[0]) && main.id !== main.parents[0], "PARENT");
    return { id: main.parents[0], folder: main.id };
  }

  const labels = { folderId: "MAIN", originalFolderId: "ZIP", gpsFolderId: "GPS" };

  async function inspect(kind, pinned, target) {
    const root = await checked("ROOT", locateRoot);
    const rows = await checked("LIST", () => pages("", "files", {
      q: `trashed=false and (${MATCH})`, spaces: "drive", pageSize: 100,
      fields: `incompleteSearch,nextPageToken,files(${FIELDS})`,
    }));
    const pins = { ...settings() }, folders = {};
    for (const [key, names] of Object.entries(PATHS)) {
      const matches = rows.filter(f => names.includes(f.name));
      requirePrivate(matches.length <= 1, "DUPLICATE");
      const id = pins[key] || matches[0]?.id;
      if (key === "folderId" && "folder" in root) {
        requirePrivate((id || null) === root.folder, "ROOT");
      }
      if (!id && !matches.length) continue;
      requirePrivate(!matches.length || matches[0].id === id, "PIN");
      const folder = await checked(labels[key], () => get(id));
      const parent = key === "folderId" ? root.id : folders.folderId;
      requirePrivate(parent && folder.mimeType === FOLDER && names.includes(folder.name), "FOLDER");
      await checked(labels[key], () => {
        privateItem(folder, parent, owner());
        if (matches.length) privateItem(matches[0], parent, owner());
      });
      folders[key] = id;
    }
    const ids = new Set(Object.values(folders));
    requirePrivate(ids.size === Object.keys(folders).length && !ids.has(root.id));
    if (pinned) requirePrivate(folders[kind] === pinned);

    // Check existing managed versions too, including a just-created or selected
    // file which may not have reached the Drive search index yet.
    const files = rows.filter(f => !ids.has(f.id));
    for (const id of new Set([pins.fileId, target].filter(Boolean))) {
      if (id === target || !files.some(f => f.id === id)) files.push(await checked("FILE", () => get(id)));
    }
    const checkedFiles = new Set();
    for (const file of files) {
      const props = file.appProperties || {};
      const key = props.xpengOriginalExport === "1" ? "originalFolderId" :
        props.xpengOriginalGps === "1" ? "gpsFolderId" : "folderId";
      requirePrivate(folders[key] && file.mimeType !== FOLDER && (!target || file.id !== target || key === kind), "FILE");
      await checked(labels[key] + "-FILE", () => privateItem(file, folders[key], owner()));
      // files.permissions is the full ACL for shareable My Drive items.
      if ((!file.permissions || file.id === target) && !checkedFiles.has(file.id)) {
        await checked(labels[key] + "-FILE-ACL", () => acl(file.id));
        checkedFiles.add(file.id);
      }
    }
    // Read effective permissions last, including every page, immediately before dispatch.
    await Promise.all(Object.entries(folders).map(([key, id]) => checked(labels[key] + "-ACL", () => acl(id))));
    check();
    persist(folders);
    return folders;
  }

  // The 2.8 upload path discovers folders by ID or by name. A new copy
  // needs only its actual destination, not the ACL of every previous backup.
  const uploadFields = "id,name,mimeType,parents,trashed,ownedByMe,shared,driveId,shortcutDetails";
  async function uploadItem(id, parent, folder) {
    requirePrivate(validId(id), "ITEM");
    const file = await read("/" + id, { fields: uploadFields });
    requirePrivate(file.id === id && file.trashed === false, "ITEM");
    requirePrivate(file.ownedByMe === true && !file.driveId && !file.shortcutDetails, "TYPE");
    requirePrivate(file.shared === false, file.shared ? "SHARED" : "FLAG");
    requirePrivate(Boolean(file.mimeType) && (file.mimeType === FOLDER) === folder &&
      file.mimeType !== "application/vnd.google-apps.shortcut", "TYPE");
    if (parent) requirePrivate(file.parents?.length === 1 && file.parents[0] === parent, "PARENT");
    return file;
  }

  async function uploadFolder(key, parent) {
    const names = PATHS[key];
    let id = settings()[key];
    if (!id) {
      for (const name of names) {
        const scope = parent ? ` and '${parent}' in parents` : "";
        const matches = await pages("", "files", {
          q: `name='${name}' and mimeType='${FOLDER}'${scope} and trashed=false`,
          spaces: "drive", fields: "incompleteSearch,nextPageToken,files(id,name,mimeType,parents)", pageSize: 100,
        });
        const folders = matches.filter(file => file.name === name && file.mimeType === FOLDER);
        requirePrivate(folders.length <= 1, "DUPLICATE");
        if (folders.length) {
          id = folders[0].id;
          requirePrivate(validId(id), "ITEM");
          break;
        }
      }
    }
    if (!id) return null;
    const folder = await uploadItem(id, parent, true);
    requirePrivate(names.includes(folder.name), "FOLDER");
    return id;
  }

  async function inspectUpload(kind, pinned, target) {
    const folderId = await checked("MAIN", () => uploadFolder("folderId", null));
    const folders = { folderId };
    if (kind !== "folderId" && folderId) {
      folders[kind] = await checked(labels[kind], () => uploadFolder(kind, folderId));
    }
    if (pinned) requirePrivate(folders[kind] === pinned, "PIN");
    if (target) {
      requirePrivate(folders[kind], "FOLDER");
      await checked(labels[kind] + "-FILE", () => uploadItem(target, folders[kind], false));
    }
    check();
    persist(folders);
    return folders;
  }

  let generation = 0, writing = false;
  const cancel = () => { generation++; };
  async function run(kind, operation, { create = true, existing, append = false, verifiedRetirement = false } = {}) {
    if (writing) throw Object.assign(new Error("Drive write in progress"), { code: "driveUpload" });
    writing = true;
    const ticket = generation;
    const current = () => {
      check();
      if (ticket !== generation) throw Object.assign(new Error("Drive operation cancelled"), { code: "driveReconnect" });
    };
    let dispatched = false;
    const verify = async (key, pin, file) => {
      current();
      try {
        const verifiedRaw = verifiedRetirement && !create && existing && kind === "originalFolderId";
        const inspectDestination = (append && create && !existing) || verifiedRaw ? inspectUpload : inspect;
        const folders = await inspectDestination(key, pin, file);
        current();
        return folders;
      } catch (error) {
        suspend();
        if (["driveReconnect", "driveAuthorisation", "driveQuota", "driveRateLimit"].includes(error.code)) throw error;
        const reason = Number.isInteger(error.status) ? error.status : error.reason || "READ";
        const detail = `D-${error.stage || "PATH"}-${reason}`;
        throw Object.assign(new Error("Drive privacy check failed"), {
          code: dispatched ? "drivePrivacyChanged" : "drivePrivacy", detail,
        });
      }
    };
    try {
      let folders = await verify(kind, null, existing);
      for (const key of new Set(["folderId", kind])) {
        if (folders[key]) continue;
        requirePrivate(create);
        const child = key !== "folderId";
        current();
        const response = await send(`${api}/files?fields=id,name,mimeType${child ? ",parents" : ""}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: PATHS[key][0], mimeType: FOLDER, ...(child && { parents: [folders.folderId] }) }),
        });
        const folder = await response.json();
        current();
        requirePrivate(validId(folder?.id));
        persist({ [key]: folder.id });
        folders = await verify(key, folder.id);
      }
      const id = folders[kind];
      const write = async (url, options, allowed) => {
        await verify(kind, id, existing);
        current();
        dispatched = true;
        return send(url, options, allowed);
      };
      const confirm = async fileId => {
        requirePrivate(validId(fileId));
        await verify(kind, id, fileId);
        current();
      };
      return await operation({ id, write, confirm });
    } catch (error) {
      if (!error.code) {
        suspend();
        throw Object.assign(new Error("Cannot verify Drive operation"), { code: dispatched ? "drivePrivacyChanged" : "drivePrivacy" });
      }
      throw error;
    } finally { writing = false; }
  }
  return { run, cancel };
}
