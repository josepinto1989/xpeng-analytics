// Standalone so the browser tests can install this in a fresh page too.
export function privateFixture(url, owner, base, raw, gps, blocked = false) {
  const path = new URL(url).pathname;
  const mimeType = "application/vnd.google-apps.folder";
  const permissions = [{ id: owner, type: "user", role: "owner" }];
  if (blocked) permissions.push({ id: "reader", type: "user", role: "reader" });
  const item = (id, name, parent, props = {}) => ({
    id, name, mimeType, parents: [parent], owners: [{ permissionId: owner }],
    ownedByMe: true, shared: false, trashed: false, ...props,
  });
  const folders = [
    base && item(base, "XPENG Analytics", "home"),
    raw && item(raw, "Raw Files", base),
    gps && item(gps, "Original GPX files", base),
  ].filter(Boolean);
  if (path.endsWith("/permissions")) return Response.json({ permissions });
  if (path.endsWith("/root")) return Response.json({ id: "home", mimeType });
  if (path.endsWith("/files")) return Response.json({ incompleteSearch: false, files: folders });
  const id = path.split("/").pop();
  const original = id === "original-1", track = id === "gps-1";
  const appProperties = original ? { xpengOriginalExport: "1" } : track ? { xpengOriginalGps: "1" } : { xpengAnalyticsHistory: "1" };
  return Response.json(folders.find(f => f.id === id) || item(id, "synthetic", original ? raw : track ? gps : base,
    { mimeType: "application/octet-stream", appProperties }));
}
