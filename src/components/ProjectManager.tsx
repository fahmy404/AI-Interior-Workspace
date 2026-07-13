import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Plus, Edit2, Trash2, Archive, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { createProject, updateProject, deleteProject } from '../lib/db';
import { Project } from '../types';

const projectSchema = z.object({
  name: z.string().min(1, "Project name is required").max(100),
  clientName: z.string().max(100).optional().or(z.literal('')),
  phoneNumber: z.string().max(50).optional().or(z.literal('')),
  address: z.string().max(200).optional().or(z.literal('')),
  unitType: z.string().max(50).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
  status: z.enum(['active', 'archived']),
});

type ProjectFormData = z.infer<typeof projectSchema>;

interface ProjectManagerProps {
  onClose: () => void;
}

export function ProjectManager({ onClose }: ProjectManagerProps) {
  const { user, projects, activeProject, setActiveProject } = useAppContext();
  const [isEditing, setIsEditing] = useState<Project | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      status: 'active'
    }
  });

  const startEdit = (project: Project) => {
    setIsEditing(project);
    setIsCreating(false);
    reset({
      name: project.name,
      clientName: project.clientName || '',
      phoneNumber: project.phoneNumber || '',
      address: project.address || '',
      unitType: project.unitType || '',
      notes: project.notes || '',
      status: project.status,
    });
  };

  const startCreate = () => {
    setIsEditing(null);
    setIsCreating(true);
    reset({
      name: '',
      clientName: '',
      phoneNumber: '',
      address: '',
      unitType: '',
      notes: '',
      status: 'active'
    });
  };

  const cancelForm = () => {
    setIsEditing(null);
    setIsCreating(false);
    reset();
  };

  const onSubmit = async (data: ProjectFormData) => {
    if (!user) return;
    
    try {
      if (isEditing) {
        await updateProject(isEditing.id, data);
        if (activeProject?.id === isEditing.id) {
          setActiveProject({ ...isEditing, ...data, updatedAt: Date.now() });
        }
      } else {
        const newProj = await createProject({
          id: crypto.randomUUID(),
          ownerId: user.uid,
          ...data
        });
        setActiveProject(newProj);
      }
      cancelForm();
    } catch (err) {
      console.error(err);
      alert("An error occurred while saving the project.");
    }
  };

  const handleDelete = async (projectId: string) => {
    if (confirm("Are you sure you want to delete this project? This cannot be undone.")) {
      try {
        await deleteProject(projectId);
        if (activeProject?.id === projectId) {
          setActiveProject(null);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to delete project.");
      }
    }
  };

  const handleArchive = async (project: Project) => {
    const newStatus = project.status === 'active' ? 'archived' : 'active';
    try {
      await updateProject(project.id, { status: newStatus });
      if (activeProject?.id === project.id) {
        setActiveProject({ ...project, status: newStatus, updatedAt: Date.now() });
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#121214] border border-[#27272A] rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex justify-between items-center p-6 border-b border-[#27272A] shrink-0">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-200">Manage Projects</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar flex gap-6">
          
          {/* List Section */}
          <div className="flex-1 space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Projects</h3>
              {!isCreating && !isEditing && (
                <button onClick={startCreate} className="text-[10px] uppercase font-bold text-orange-500 hover:text-orange-400 flex items-center gap-1">
                  <Plus className="w-3 h-3" /> New
                </button>
              )}
            </div>
            
            {projects.length === 0 && (
              <div className="text-xs text-zinc-500 italic">No projects found.</div>
            )}

            <div className="space-y-2">
              {projects.map(p => (
                <div 
                  key={p.id}
                  className={`p-3 rounded-lg border group transition-colors ${activeProject?.id === p.id ? 'bg-orange-600/10 border-orange-500/50' : 'bg-[#1C1C1F] border-[#27272A] hover:border-zinc-500'}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="cursor-pointer flex-1" onClick={() => { setActiveProject(p); if(!isEditing && !isCreating) onClose(); }}>
                      <div className="flex items-center gap-2">
                        <div className={`text-xs font-bold ${activeProject?.id === p.id ? 'text-orange-500' : 'text-zinc-200'} ${p.status === 'archived' ? 'line-through opacity-50' : ''}`}>
                          {p.name}
                        </div>
                        {p.status === 'archived' && <span className="text-[8px] uppercase tracking-widest bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">Archived</span>}
                        {activeProject?.id === p.id && <CheckCircle2 className="w-3.5 h-3.5 text-orange-500" />}
                      </div>
                      <div className="text-[10px] text-zinc-500 mt-1">{p.clientName || 'No client specified'}</div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(p)} className="p-1.5 text-zinc-500 hover:text-zinc-300 bg-zinc-800/50 rounded">
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleArchive(p)} className="p-1.5 text-zinc-500 hover:text-orange-400 bg-zinc-800/50 rounded">
                        <Archive className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 text-zinc-500 hover:text-red-400 bg-zinc-800/50 rounded">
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
                {isEditing ? 'Edit Project' : 'New Project'}
              </h3>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Project Name *</label>
                  <input 
                    {...register('name')}
                    className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                  />
                  {errors.name && <span className="text-[9px] text-red-500">{errors.name.message}</span>}
                </div>
                
                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Client Name</label>
                  <input 
                    {...register('clientName')}
                    className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Phone</label>
                    <input 
                      {...register('phoneNumber')}
                      className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Unit Type</label>
                    <input 
                      {...register('unitType')}
                      className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                      placeholder="e.g. Duplex, Villa"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Address</label>
                  <input 
                    {...register('address')}
                    className="w-full bg-[#121214] border border-[#27272A] rounded px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase text-zinc-500 font-bold mb-1">Notes</label>
                  <textarea 
                    {...register('notes')}
                    rows={3}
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
