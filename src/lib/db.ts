import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, auth, storage } from './firebase';
import { Project, Room, OperationType, FirestoreErrorInfo } from '../types';

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- PROJECTS ---

export async function createProject(project: Omit<Project, 'createdAt' | 'updatedAt'>): Promise<Project> {
  const path = `projects/${project.id}`;
  try {
    const now = Date.now();
    const newProject: Project = { ...project, createdAt: now, updatedAt: now };
    await setDoc(doc(db, 'projects', project.id), newProject);
    return newProject;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export async function getProjects(userId: string): Promise<Project[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), where('ownerId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as Project);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    throw error;
  }
}

export async function updateProject(projectId: string, data: Partial<Project>): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    const updateData = { ...data, updatedAt: Date.now() };
    await updateDoc(doc(db, 'projects', projectId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

// --- ROOMS ---

export async function createRoom(room: Omit<Room, 'createdAt' | 'updatedAt'>): Promise<Room> {
  const path = `rooms/${room.id}`;
  try {
    const now = Date.now();
    const newRoom: Room = { ...room, createdAt: now, updatedAt: now };
    await setDoc(doc(db, 'rooms', room.id), newRoom);
    return newRoom;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export async function getRooms(projectId: string): Promise<Room[]> {
  const path = 'rooms';
  try {
    const q = query(collection(db, path), where('projectId', '==', projectId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => doc.data() as Room);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    throw error;
  }
}

export async function updateRoom(roomId: string, data: Partial<Room>): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    const updateData = { ...data, updatedAt: Date.now() };
    await updateDoc(doc(db, 'rooms', roomId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function deleteRoom(roomId: string): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export async function uploadRoomImage(projectId: string, roomId: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${fileExt}`;
  const storageRef = ref(storage, `projects/${projectId}/rooms/${roomId}/${fileName}`);
  
  const uploadTask = uploadBytesResumable(storageRef, file);
  await uploadTask;
  
  return await getDownloadURL(storageRef);
}
