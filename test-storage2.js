import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));
config.storageBucket = "gen-lang-client-0850305637.appspot.com";

const app = initializeApp(config);
const storage = getStorage(app);
const storageRef = ref(storage, 'test-image.txt');
try {
  await uploadBytes(storageRef, new Uint8Array(Buffer.from('hello world')));
  console.log("Success with appspot.com!");
} catch(e) {
  console.error("Error with appspot.com:", e);
}
