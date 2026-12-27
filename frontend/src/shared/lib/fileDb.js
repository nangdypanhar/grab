/* Binary files in IndexedDB, next to the JSON records in localStorage */
const DB = 'grab-demo-files';

function run(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('files', mode);
      const operation = action(tx.objectStore('files'));
      tx.oncomplete = () => {
        db.close();
        resolve(operation.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

export const fileDb = {
  get: (id) => run('readonly', (files) => files.get(id)),
  put: (id, value) => run('readwrite', (files) => files.put(value, id)),
  remove: (id) => run('readwrite', (files) => files.delete(id)),
  clear: () => run('readwrite', (files) => files.clear()),
};
