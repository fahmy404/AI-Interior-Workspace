import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Project, Room } from '../types';

interface AppContextType {
  user: User | null;
  projects: Project[];
  rooms: Room[];
  activeProject: Project | null;
  activeRoom: Room | null;
  setActiveProject: (project: Project | null) => void;
  setActiveRoom: (room: Room | null) => void;
  isLoading: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const signIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Error signing in", error);
    }
  };

  const logOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out", error);
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      setUser(u);
      if (!u) {
        setIsLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch projects when user changes
  useEffect(() => {
    if (!user) {
      setProjects([]);
      setIsLoading(false);
      return;
    }

    const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => doc.data() as Project);
      setProjects(projs);
      
      // Auto-select first project if none active
      if (!activeProject && projs.length > 0) {
        setActiveProject(projs[0]);
      } else if (activeProject && !projs.find(p => p.id === activeProject.id)) {
        setActiveProject(null);
      }
      
      setIsLoading(false);
    }, (error) => {
      console.error('Projects subscription error', error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user, activeProject]);

  // Fetch rooms when active project changes
  useEffect(() => {
    if (!activeProject) {
      setRooms([]);
      setActiveRoom(null);
      return;
    }

    const q = query(collection(db, 'rooms'), where('projectId', '==', activeProject.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectRooms = snapshot.docs.map(doc => doc.data() as Room);
      setRooms(projectRooms);
      
      // Auto-select first room
      if (!activeRoom && projectRooms.length > 0) {
        setActiveRoom(projectRooms[0]);
      } else if (activeRoom && !projectRooms.find(r => r.id === activeRoom.id)) {
        setActiveRoom(projectRooms.length > 0 ? projectRooms[0] : null);
      }
    });

    return () => unsubscribe();
  }, [activeProject, activeRoom]);

  return (
    <AppContext.Provider value={{
      user,
      projects,
      rooms,
      activeProject,
      activeRoom,
      setActiveProject,
      setActiveRoom,
      isLoading,
      signIn,
      logOut
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
