// Independent, read-only incident page. No application bootstrap, Worker,
// schema upgrade, deserialization, Drive integration or preference mutation.
import { staging, storageKey } from "./environment.js";

const pt = navigator.language.startsWith("pt");
const status = document.querySelector("[role=status]");
document.documentElement.lang = pt ? "pt-PT" : "en";
const action = (label, run) => {
  const button = document.createElement("button");
  button.textContent = label;
  button.onclick = run;
  document.querySelector("main div").append(button);
};
const show = text => {
  status.textContent = (staging ? "Staging · " : "") + text;
};
show(pt ? "Recuperação só de leitura. Guarda os ficheiros em privado. Não os voltes a guardar na versão 2.8." :
  "Read-only recovery. Keep files private. Do not save them again using 2.8.");
action(pt ? "Procurar cópias locais" : "Find local copies", event => {
  event.currentTarget.disabled = true;
  const empty = () => show(pt ? "Sem cópias acessíveis neste perfil." : "No accessible copies in this profile.");
  const open = indexedDB.open(storageKey("xpeng-analytics-local"));
  open.onupgradeneeded = () => open.transaction.abort();
  open.onerror = empty;
  open.onsuccess = () => {
    const db = open.result;
    if (!db.objectStoreNames.contains("history")) { db.close(); return empty(); }
    const tx = db.transaction("history", "readonly");
    let found = false;
    for (const id of ["active", "previous"]) {
      const read = tx.objectStore("history").get(id);
      read.onsuccess = () => {
        const record = read.result;
        if (!record?.blob && !record?.parts) return;
        const blob = new Blob(record.parts || [record.blob], { type: "application/octet-stream" });
        found = true;
        const name = pt ? (id === "active" ? "Atual" : "Anterior") : id;
        action(name + " · " + record.savedAtUtc + " · " + blob.size + " B", () => {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = "xpeng-" + id + ".xpeng";
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        });
      };
    }
    tx.oncomplete = () => { if (!found) empty(); };
    tx.onabort = empty;
    db.close();
  };
});
