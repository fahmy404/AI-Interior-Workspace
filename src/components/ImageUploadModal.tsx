import React, { useState, useRef } from 'react';
import { X, Upload, ImageIcon } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { uploadRoomImage, updateRoom } from '../lib/db';
import { RoomImage } from '../types';

const DIRECTIONS: RoomImage['direction'][] = [
  'Front', 'Back', 'Left', 'Right', 'Corner', 'Door', 'Window', 'Ceiling', 'Thumbnail'
];

interface ImageUploadModalProps {
  onClose: () => void;
  imageToReplace?: RoomImage | null;
}

export function ImageUploadModal({ onClose, imageToReplace }: ImageUploadModalProps) {
  const { activeProject, activeRoom, setActiveRoom, user, signIn } = useAppContext();
  const [file, setFile] = useState<File | null>(null);
  const [direction, setDirection] = useState<RoomImage['direction']>(imageToReplace?.direction || 'Front');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file || !activeRoom || !activeProject) return;

    if (!user) {
      try {
        await signIn();
      } catch (err) {
        console.error("Failed to sign in:", err);
        alert("You must be logged in to upload images.");
        return;
      }
    }

    // Diagnostics requested by user
    import('../lib/firebase').then(({ storage }) => {
      console.log("Diagnostics: Current User:", user?.uid);
      console.log("Diagnostics: storageBucket from initialized app:", storage.app.options.storageBucket);
    });

    setIsUploading(true);
    
    try {
      const url = await uploadRoomImage(activeProject.id, activeRoom.id, file);
      
      const newImg: RoomImage = {
        id: crypto.randomUUID(),
        url,
        direction,
        createdAt: Date.now()
      };

      let updatedImages = [...(activeRoom.images || [])];
      
      if (imageToReplace) {
        updatedImages = updatedImages.map(img => img.id === imageToReplace.id ? newImg : img);
      } else {
        updatedImages.push(newImg);
      }

      await updateRoom(activeRoom.id, { 
        images: updatedImages,
        activeImageIndex: imageToReplace ? activeRoom.activeImageIndex : updatedImages.length - 1
      });
      
      setActiveRoom(prev => prev ? { 
        ...prev, 
        images: updatedImages,
        activeImageIndex: imageToReplace ? prev.activeImageIndex : updatedImages.length - 1
      } : null);
      
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to upload image.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#121214] border border-[#27272A] rounded-xl w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center p-6 border-b border-[#27272A]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-200">
            {imageToReplace ? 'Replace Image' : 'Upload Image'}
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          {!file ? (
            <div 
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#27272A] hover:border-orange-500/50 bg-[#1C1C1F] hover:bg-orange-500/5 rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
            >
              <ImageIcon className="w-8 h-8 text-zinc-500 group-hover:text-orange-400 mb-3" />
              <p className="text-xs font-medium text-zinc-300">Click to upload or drag and drop</p>
              <p className="text-[10px] text-zinc-500 mt-1">SVG, PNG, JPG or WEBP (max. 5MB)</p>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-[#1C1C1F] rounded-lg border border-[#27272A]">
              <div className="flex items-center space-x-3 truncate">
                <ImageIcon className="w-5 h-5 text-orange-500 shrink-0" />
                <span className="text-xs text-zinc-300 truncate">{file.name}</span>
              </div>
              <button onClick={() => setFile(null)} className="text-[10px] uppercase font-bold text-zinc-500 hover:text-zinc-300">
                Remove
              </button>
            </div>
          )}
          
          <input 
            type="file" 
            accept="image/png, image/jpeg, image/webp" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange}
          />
          
          <div>
            <label className="block text-[10px] uppercase text-zinc-500 font-bold mb-2">Camera Direction</label>
            <div className="grid grid-cols-3 gap-2">
              {DIRECTIONS.map(dir => (
                <button
                  key={dir}
                  onClick={() => setDirection(dir)}
                  className={`py-2 text-[10px] uppercase font-bold rounded border transition-colors ${
                    direction === dir 
                      ? 'bg-orange-500/20 border-orange-500/50 text-orange-400' 
                      : 'bg-[#1C1C1F] border-[#27272A] text-zinc-500 hover:border-zinc-500'
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="p-6 border-t border-[#27272A] flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-[10px] uppercase font-bold text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleUpload}
            disabled={!file || isUploading}
            className="px-6 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed rounded text-[10px] uppercase font-bold text-white transition-colors flex items-center gap-2"
          >
            {isUploading ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {isUploading ? 'Uploading...' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
