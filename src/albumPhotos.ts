// 通常モードで本人が保存を選んだ、縮小済みの写真だけを扱う。
// デモ中の写真やアップロード元のファイルは保存しない。
async function withPhotos<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => () => T) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("menbiyori-album", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("photos");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("photos", mode);
      tx.onabort = () => reject(tx.error);
      const result = operation(tx.objectStore("photos"));
      tx.oncomplete = () => resolve(result());
    });
  } finally {
    db.close();
  }
}

export function loadPhotos(ids: string[]) {
  return withPhotos("readonly", store => {
    const photos = new Map<string, string>();
    for (const id of ids) {
      const request = store.get(id);
      request.onsuccess = () => {
        if (typeof request.result === "string" && request.result.startsWith("data:image/jpeg;")) {
          photos.set(id, request.result);
        }
      };
    }
    return () => photos;
  });
}

export function updatePhoto(id: string, photo?: string) {
  return withPhotos("readwrite", store => {
    if (photo) store.put(photo, id);
    else store.delete(id);
    return () => undefined;
  });
}
