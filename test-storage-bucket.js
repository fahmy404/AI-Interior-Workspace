import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const storage = getStorage(app);
console.log("Firebase App Name:", app.name);
console.log("Storage Bucket URL from Firebase:", storage.app.options.storageBucket);
