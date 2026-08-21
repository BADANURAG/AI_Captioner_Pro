const DB_NAME = "CaptikStudioDB";
const STORE_NAME = "custom_fonts";

function openFontDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "name" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function uploadAndRegisterFont(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Font file exceeds 5MB limit.");
  }

  const fontName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
  const buffer = await file.arrayBuffer();

  // 1. Register with Browser Font Engine live
  const fontFace = new FontFace(fontName, buffer);
  const loadedFace = await fontFace.load();
  document.fonts.add(loadedFace);

  // 2. Persist in IndexedDB for subsequent reloads and exports
  const db = await openFontDatabase();
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).put({
    name: fontName,
    fileName: file.name,
    data: buffer,
    addedAt: Date.now(),
  });

  return fontName;
}

export async function restoreSavedFonts(): Promise<string[]> {
  try {
    const db = await openFontDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).getAll();
      request.onsuccess = async () => {
        const loadedNames: string[] = [];
        for (const item of request.result || []) {
          try {
            const fontFace = new FontFace(item.name, item.data);
            const loaded = await fontFace.load();
            document.fonts.add(loaded);
            loadedNames.push(item.name);
          } catch (e) {
            console.error(`Failed to restore font: ${item.name}`, e);
          }
        }
        resolve(loadedNames);
      };
      request.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}