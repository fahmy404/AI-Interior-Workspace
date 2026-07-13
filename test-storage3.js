import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));
config.storageBucket = "ai-studio-aiinteriorworksp-57ac08a2-8a20-4ab1-a368-bda39627916e.firebasestorage.app";

const app = initializeApp(config);
const storage = getStorage(app);
const storageRef = ref(storage, 'test-image.txt');
try {
  await uploadBytes(storageRef, new Uint8Array(Buffer.from('hello world')));
  console.log("Success with ai-studio bucket!");
} catch(e) {
  console.error("Error with ai-studio bucket:", e);
}
