import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Project, Room } from '../types';

// Mock User for bypassed auth
const MOCK_USER = {
  id: '00000000-0000-0000-0000-000000000000',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'test@example.com',
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
};

interface AppContextType {
  user: any;
  session: any;
  projects: Project[];
  rooms: Room[];
  activeProject: Project | null;
  activeRoom: Room | null;
  setActiveProject: (project: Project | null) => void;
  setActiveRoom: React.Dispatch<React.SetStateAction<Room | null>>;
  isLoading: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(MOCK_USER);
  const [session, setSession] = useState<any>({ user: MOCK_USER });
  const [projects, setProjects] = useState<Project[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeProject, setActiveProjectState] = useState<Project | null>(null);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const setActiveProject = (project: Project | null) => {
    setActiveProjectState(project);
    setActiveRoom(null);
    setRooms([]);
  };

  const signIn = async () => {};
  const logOut = async () => {};

  // Fetch projects - fetch all since auth is disabled
  useEffect(() => {
    setIsLoading(true);

    // Initial fetch
    supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) { console.error('Projects fetch error:', error); setIsLoading(false); return; }
        const mapped = (data ?? []).map(rowToProject);
        setProjects(mapped);
        if (mapped.length > 0 && !activeProject) {
          setActiveProjectState(mapped[0]);
        }
        setIsLoading(false);
      });

    // Realtime subscription
    const channel = supabase
      .channel('projects-channel')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'projects',
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setProjects(prev => [rowToProject(payload.new), ...prev]);
        } else if (payload.eventType === 'UPDATE') {
          setProjects(prev => prev.map(p => p.id === payload.new.id ? rowToProject(payload.new) : p));
          setActiveProjectState(prev => prev?.id === payload.new.id ? rowToProject(payload.new) : prev);
        } else if (payload.eventType === 'DELETE') {
          setProjects(prev => prev.filter(p => p.id !== payload.old.id));
          setActiveProjectState(prev => prev?.id === payload.old.id ? null : prev);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []); // Run once on mount

  // Fetch rooms when active project changes
  useEffect(() => {
    if (!activeProject) { setRooms([]); setActiveRoom(null); return; }

    supabase
      .from('rooms')
      .select('*')
      .eq('project_id', activeProject.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) { console.error('Rooms fetch error:', error); return; }
        const mapped = (data ?? []).map(rowToRoom);
        setRooms(mapped);
        if (mapped.length > 0) setActiveRoom(prev => prev ?? mapped[0]);
      });

    const channel = supabase
      .channel(`rooms-channel-${activeProject.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'rooms',
        filter: `project_id=eq.${activeProject.id}`,
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setRooms(prev => [rowToRoom(payload.new), ...prev]);
        } else if (payload.eventType === 'UPDATE') {
          const updated = rowToRoom(payload.new);
          setRooms(prev => prev.map(r => r.id === updated.id ? updated : r));
          setActiveRoom(prev => prev?.id === updated.id ? updated : prev);
        } else if (payload.eventType === 'DELETE') {
          setRooms(prev => {
            const next = prev.filter(r => r.id !== payload.old.id);
            setActiveRoom(ar => ar?.id === payload.old.id ? (next[0] ?? null) : ar);
            return next;
          });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [activeProject]);

  return (
    <AppContext.Provider value={{
      user, session, projects, rooms,
      activeProject, activeRoom,
      setActiveProject, setActiveRoom,
      isLoading, signIn, logOut,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) throw new Error('useAppContext must be used within an AppProvider');
  return context;
}

// ---------- helpers ----------
function rowToProject(row: any): Project {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    clientName: row.client_name ?? undefined,
    phoneNumber: row.phone_number ?? undefined,
    address: row.address ?? undefined,
    unitType: row.unit_type ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

function rowToRoom(row: any): Room {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    type: row.type,
    status: row.status,
    notes: row.notes ?? undefined,
    floorArea: row.floor_area ?? undefined,
    ceilingHeight: row.ceiling_height ?? undefined,
    style: row.style ?? undefined,
    flooring: row.flooring ?? undefined,
    lighting: row.lighting ?? undefined,
    budget: row.budget ?? undefined,
    geometryLock: row.geometry_lock ?? false,
    contextualFilling: row.contextual_filling ?? false,
    images: row.images ?? [],
    activeImageIndex: row.active_image_index ?? 0,
    analysis: row.analysis ?? undefined,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}
