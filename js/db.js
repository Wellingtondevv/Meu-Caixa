// Camada de persistência: só fala com o IndexedDB.
const DB = (() => {
  let db;
  const open = () =>
    new Promise((ok, fail) => {
      const r = indexedDB.open('meu-caixa', 2);
      r.onupgradeneeded = () => {
        const d = r.result;
        // Cria só o que falta, sem tocar nos dados existentes.
        if (!d.objectStoreNames.contains('transactions')) {
          const tx = d.createObjectStore('transactions', { keyPath: 'id' });
          tx.createIndex('date', 'date');
          tx.createIndex('categoryId', 'categoryId');
          d.createObjectStore('categories', { keyPath: 'id' });
          d.createObjectStore('recurrences', { keyPath: 'id' });
        }
        if (!d.objectStoreNames.contains('cards')) d.createObjectStore('cards', { keyPath: 'id' });
      };
      r.onsuccess = () => {
        db = r.result;
        ok();
      };
      r.onerror = () => fail(r.error);
    });
  const all = (store) =>
    new Promise((ok, fail) => {
      const r = db.transaction(store).objectStore(store).getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    });
  // Grava várias operações de forma atômica: [store, 'put'|'delete', valor]
  const write = (ops) =>
    new Promise((ok, fail) => {
      if (!ops.length) return ok();
      const t = db.transaction([...new Set(ops.map((o) => o[0]))], 'readwrite');
      ops.forEach(([s, method, v]) => t.objectStore(s)[method](v));
      t.oncomplete = () => ok();
      t.onabort = () => fail(t.error);
    });
  return { open, all, write };
})();
