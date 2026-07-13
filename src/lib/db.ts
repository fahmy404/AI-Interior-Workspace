import { supabase } from './supabase';
import { Project, Room } from '../types';

// Helper: map Supabase snake_case row to camelCase Project
function toProject(row: any): Project {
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

// Helper: map Supabase snake_case row to camelCase Room
function toRoom(row: any): Room {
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

// --- PROJECTS ---

export async function createProject(project: Omit<Project, 'createdAt' | 'updatedAt'>): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .insert([{
      id: project.id,
      owner_id: project.ownerId,
      name: project.name,
      client_name: project.clientName || null,
      phone_number: project.phoneNumber || null,
      address: project.address || null,
      unit_type: project.unitType || null,
      notes: project.notes || null,
      status: project.status,
    }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return toProject(data);
}

export async function getProjects(userId: string): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(toProject);
}

export async function updateProject(projectId: string, updates: Partial<Project>): Promise<void> {
  const row: Record<string, any> = {};
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.clientName !== undefined) row.client_name = updates.clientName;
  if (updates.phoneNumber !== undefined) row.phone_number = updates.phoneNumber;
  if (updates.address !== undefined) row.address = updates.address;
  if (updates.unitType !== undefined) row.unit_type = updates.unitType;
  if (updates.notes !== undefined) row.notes = updates.notes;
  if (updates.status !== undefined) row.status = updates.status;

  const { error } = await supabase
    .from('projects')
    .update(row)
    .eq('id', projectId);

  if (error) throw new Error(error.message);
}

export async function deleteProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId);

  if (error) throw new Error(error.message);
}

// --- ROOMS ---

export async function createRoom(room: Omit<Room, 'createdAt' | 'updatedAt'>): Promise<Room> {
  const { data, error } = await supabase
    .from('rooms')
    .insert([{
      id: room.id,
      project_id: room.projectId,
      name: room.name,
      type: room.type,
      status: room.status,
      notes: room.notes || null,
      floor_area: room.floorArea ?? null,
      ceiling_height: room.ceilingHeight ?? null,
      style: room.style || null,
      flooring: room.flooring || null,
      lighting: room.lighting || null,
      budget: room.budget || null,
      geometry_lock: room.geometryLock ?? false,
      contextual_filling: room.contextualFilling ?? false,
      images: room.images ?? [],
      active_image_index: room.activeImageIndex ?? 0,
      analysis: room.analysis ?? null,
    }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return toRoom(data);
}

export async function getRooms(projectId: string): Promise<Room[]> {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(toRoom);
}

export async function updateRoom(roomId: string, updates: Partial<Room>): Promise<void> {
  const row: Record<string, any> = {};
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.type !== undefined) row.type = updates.type;
  if (updates.status !== undefined) row.status = updates.status;
  if (updates.notes !== undefined) row.notes = updates.notes;
  if (updates.floorArea !== undefined) row.floor_area = updates.floorArea;
  if (updates.ceilingHeight !== undefined) row.ceiling_height = updates.ceilingHeight;
  if (updates.style !== undefined) row.style = updates.style;
  if (updates.flooring !== undefined) row.flooring = updates.flooring;
  if (updates.lighting !== undefined) row.lighting = updates.lighting;
  if (updates.budget !== undefined) row.budget = updates.budget;
  if (updates.geometryLock !== undefined) row.geometry_lock = updates.geometryLock;
  if (updates.contextualFilling !== undefined) row.contextual_filling = updates.contextualFilling;
  if (updates.images !== undefined) row.images = updates.images;
  if (updates.activeImageIndex !== undefined) row.active_image_index = updates.activeImageIndex;
  if (updates.analysis !== undefined) row.analysis = updates.analysis;

  const { error } = await supabase
    .from('rooms')
    .update(row)
    .eq('id', roomId);

  if (error) throw new Error(error.message);
}

export async function deleteRoom(roomId: string): Promise<void> {
  const { error } = await supabase
    .from('rooms')
    .delete()
    .eq('id', roomId);

  if (error) throw new Error(error.message);
}

// --- STORAGE ---

export async function uploadRoomImage(projectId: string, roomId: string, file: File): Promise<string> {
  try {
    console.log("Starting upload to Supabase Storage...", { projectId, roomId, file });
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${crypto.randomUUID()}.${fileExt}`;
    const filePath = `${projectId}/${roomId}/${fileName}`;

    console.log("File path generated:", filePath);

    const { error: uploadError } = await supabase.storage
      .from('room-images')
      .upload(filePath, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      console.error("Supabase storage upload error:", uploadError);
      throw new Error(uploadError.message);
    }

    const { data } = supabase.storage
      .from('room-images')
      .getPublicUrl(filePath);

    console.log("Upload successful, URL:", data.publicUrl);
    return data.publicUrl;
  } catch (err) {
    console.error("uploadRoomImage caught an error:", err);
    throw err;
  }
}
