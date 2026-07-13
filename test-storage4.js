import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const storage = getStorage(app);
const storageRef = ref(storage, 'projects/1/rooms/1/test-image.txt');
try {
  await uploadBytes(storageRef, new Uint8Array(Buffer.from('hello world')));
  console.log("Success!");
} catch(e) {
  console.error("Error:", e);
}
