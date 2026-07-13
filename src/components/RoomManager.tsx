import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Plus, Edit2, Trash2, Archive, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { createRoom, updateRoom, deleteRoom } from '../lib/db';
import { Room } from '../types';

const ROOM_TYPES = [
  'Reception',
  'Living Room',
  'Bedroom',
  'Master Bedroom',
  'Kids Room',
  'Kitchen',
  'Bathroom',
  'Office',
  'Balcony',
  'Dining',
  'Hallway'
] as const;

const roomSchema = z.object({
  name: z.string().min(1, "Room name is required").max(100),
  type: z.enum(ROOM_TYPES),
  notes: z.string().max(1000).optional().or(z.literal('')),
  status: z.enum(['active', 'archived']),
});

type RoomFormData = z.infer<typeof roomSchema>;

interface RoomManagerProps {
  onClose: () => void;
}

export function RoomManager({ onClose }: RoomManagerProps) {
  const { activeProject, rooms, activeRoom, setActiveRoom } = useAppContext();
  const [isEditing, setIsEditing] = useState<Room | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RoomFormData>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      status: 'active',
      type: 'Living Room'
    }
  });

  const startEdit = (room: Room) => {
    setIsEditing(room);
    setIsCreating(false);
    reset({
      name: room.name,
      type: room.type as any,
      notes: room.notes || '',
      status: room.status,
    });
  };

  const startCreate = () => {
    setIsEditing(null);
    setIsCreating(true);
    reset({
      name: '',
      type: 'Living Room',
      notes: '',
      status: 'active'
    });
  };

  const cancelForm = () => {
    setIsEditing(null);
    setIsCreating(false);
    reset();
  };

  const onSubmit = async (data: RoomFormData) => {
    if (!activeProject) return;
    
    try {
      if (isEditing) {
        await updateRoom(isEditing.id, data);
        if (activeRoom?.id === isEditing.id) {
          setActiveRoom({ ...isEditing, ...data, updatedAt: Date.now() });
        }
      } else {
        const newRm = await createRoom({
          id: crypto.randomUUID(),
          projectId: activeProject.id,
          ...data
        });
        setActiveRoom(newRm);
      }
      cancelForm();
    } catch (err) {
      console.error(err);
      alert("An error occurred while saving the room.");
    }
  };

  const handleDelete = async (roomId: string) => {
    if (confirm("Are you sure you want to delete this room? This cannot be undone.")) {
      try {
        await deleteRoom(roomId);
        if (activeRoom?.id === roomId) {
          setActiveRoom(null);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to delete room.");
      }
    }
  };

  const handleArchive = async (room: Room) => {
    const newStatus = room.status === 'active' ? 'archived' : 'active';
    try {
      await updateRoom(room.id, { status: newStatus });
      if (activeRoom?.id === room.id) {
        setActiveRoom({ ...room, status: newStatus, updatedAt: Date.now() });
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!activeProject) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <div className="bg-[#121214] border border-[#27272A] rounded-xl w-full max-w-sm p-6 text-center">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-200 mb-2">No Active Project</h2>
          <p className="text-xs text-zinc-500 mb-4">Please select or create a project first.</p>
          <button onClick={onClose} className="px-4 py-2 bg-orange-600 rounded text-xs font-bold text-white uppercase">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#121214] border border-[#27272A] rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex justify-between items-center p-6 border-b border-[#27272A] shrink-0">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-200">Manage Rooms: <span className="text-orange-500">{activeProject.name}</span></h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar flex gap-6">
          
          {/* List Section */}
          <div className="flex-1 space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Rooms</h3>
              {!isCreating && !isEditing && (
                <button onClick={startCreate} className="text-[10px] uppercase font-bold text-orange-500 hover:text-orange-400 flex items-center gap-1">
                  <Plus className="w-3 h-3" /> New
                </button>
              )}
            </div>
            
            {rooms.length === 0 && (
              <div className="text-xs text-zinc-500 italic">No rooms found in this project.</div>
            )}

            <div className="space-y-2">
              {rooms.map(r => (
                <div 
                  key={r.id}
                  className={`p-3 rounded-lg border group transition-colors ${activeRoom?.id === r.id ? 'bg-orange-600/10 border-orange-500/50' : 'bg-[#1C1C1F] border-[#27272A] hover:border-zinc-500'}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="cursor-pointer flex-1" onClick={() => { setActiveRoom(r); if(!isEditing && !isCreating) onClose(); }}>
                      <div className="flex items-center gap-2">
                        <div className={`text-xs font-bold ${activeRoom?.id === r.id ? 'text-orange-500' : 'text-zinc-200'} ${r.status === 'archived' ? 'line-through opacity-50' : ''}`}>
                          {r.name}
                        </div>
                        {r.status === 'archived' && <span className="text-[8px] uppercase tracking-widest bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">Archived</span>}
                        {activeRoom?.id === r.id && <CheckCircle2 className="w-3.5 h-3.5 text-orange-500" />}
                      </div>
                      <div className="text-[10px] text-zinc-500 mt-1">{r.type}</div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(r)} className="p-1.5 text-zinc-500 hover:text-zinc-300 bg-zinc-800/50 rounded">
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleArchive(r)} className="p-1.5 text-zinc-500 hover:text-orange-400 bg-zinc-800/50 rounded">
                        <Archive className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleDelete(r.id)} className="p-1.5 text-zinc-500 hover:text-red-400 bg-zinc-800/50 rounded">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Section */}
          {(isCreating || isEditing) && (
            <div className="flex-1 bg-[#1C1C1F] p-4 rounded-lg border border-[#27272A]">
              <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest mb-4">
                {isEditing ? 'Edit Room' : 'New Room'}
              </h3>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Room Name *</label>
                  <input 
                    {...register('name')}
                    className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                    placeholder="e.g. Master Bedroom"
                  />
                  {errors.name && <span className="text-[9px] text-red-500">{errors.name.message}</span>}
                </div>
                
                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Room Type</label>
                  <select 
                    {...register('type')}
                    className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                  >
                    {ROOM_TYPES.map(rt => (
                      <option key={rt} value={rt}>{rt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Notes</label>
                  <textarea 
                    {...register('notes')}
                    rows={4}
                    className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500 custom-scrollbar"
                  />
                </div>

                <div className="flex gap-2 pt-2 border-t border-[#27272A]">
                  <button type="button" onClick={cancelForm} className="flex-1 py-2 text-[10px] uppercase font-bold text-zinc-400 hover:text-zinc-200 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 py-2 bg-orange-600 hover:bg-orange-500 rounded text-[10px] uppercase font-bold text-white transition-colors">
                    Save
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
