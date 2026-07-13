/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Settings, 
  FolderOpen,
  Image as ImageIcon,
  ScanSearch,
  Lock,
  SlidersHorizontal,
  ChevronRight,
  Wand2,
  Plus,
  X
} from 'lucide-react';
import { useAppContext } from './context/AppContext';
import { updateRoom } from './lib/db';
import { ProjectManager } from './components/ProjectManager';
import { RoomManager } from './components/RoomManager';
import { ImageUploadModal } from './components/ImageUploadModal';
import { AnalysisOverlay } from './components/AnalysisOverlay';
import { RoomImage } from './types';

export default function App() {
  const { user, projects, rooms, activeProject, activeRoom, setActiveProject, setActiveRoom, isLoading, signIn, logOut } = useAppContext();
  const [showProjectModal, setShowProjectModal] = useState(false);
  
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showImageUploadModal, setShowImageUploadModal] = useState(false);
  const [imageToReplace, setImageToReplace] = useState<RoomImage | null>(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const handleAnalyzeRoom = async () => {
    if (!activeRoom || !activeRoom.images || activeRoom.images.length === 0) {
      alert("Please upload at least one image to analyze.");
      return;
    }
    
    setIsAnalyzing(true);
    try {
      const imageUrls = activeRoom.images.map(img => img.url);
      const response = await fetch('/api/analyze-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: imageUrls })
      });
      
      if (!response.ok) {
        throw new Error(await response.text());
      }
      
      const analysisData = await response.json();
      await updateRoom(activeRoom.id, { analysis: analysisData });
      setActiveRoom(prev => prev ? { ...prev, analysis: analysisData } : null);
    } catch (err) {
      console.error(err);
      alert("Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleGeometryLock = async () => {
    if (!activeRoom) return;
    try {
      await updateRoom(activeRoom.id, { geometryLock: !activeRoom.geometryLock });
    } catch (err) {
      console.error(err);
    }
  };

  const toggleContextualFilling = async () => {
    if (!activeRoom) return;
    try {
      await updateRoom(activeRoom.id, { contextualFilling: !activeRoom.contextualFilling });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteImage = async (e: React.MouseEvent, imageId: string) => {
    e.stopPropagation();
    if (!activeRoom || !confirm("Are you sure you want to delete this image?")) return;
    
    const updatedImages = (activeRoom.images || []).filter(img => img.id !== imageId);
    let newActiveIndex = activeRoom.activeImageIndex;
    if (newActiveIndex !== undefined) {
      if (newActiveIndex >= updatedImages.length) {
        newActiveIndex = Math.max(0, updatedImages.length - 1);
      }
    }
    
    try {
      await updateRoom(activeRoom.id, { 
        images: updatedImages,
        activeImageIndex: newActiveIndex
      });
      setActiveRoom(prev => prev ? { ...prev, images: updatedImages, activeImageIndex: newActiveIndex } : null);
    } catch (err) {
      console.error(err);
      alert("Failed to delete image.");
    }
  };

  const handleReplaceImage = (e: React.MouseEvent, img: RoomImage) => {
    e.stopPropagation();
    setImageToReplace(img);
    setShowImageUploadModal(true);
  };

  const openNewImageUpload = () => {
    setImageToReplace(null);
    setShowImageUploadModal(true);
  };

  const setActiveImage = async (index: number) => {
    if (!activeRoom) return;
    try {
      await updateRoom(activeRoom.id, { activeImageIndex: index });
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading) {
    return <div className="flex h-screen w-full bg-[#0A0A0B] items-center justify-center text-zinc-500 font-mono text-sm uppercase tracking-widest">Initializing Core Systems...</div>;
  }

  if (!user) {
    return (
      <div className="flex flex-col h-screen w-full bg-[#0A0A0B] items-center justify-center text-[#E4E4E7]">
        <div className="w-16 h-16 bg-orange-600 rounded-xl flex items-center justify-center font-bold text-white shadow-[0_0_20px_rgba(234,88,12,0.4)] mb-8 text-2xl">
          AI
        </div>
        <h1 className="text-2xl font-bold uppercase tracking-widest mb-2">AI Interior Workspace</h1>
        <p className="text-zinc-500 mb-8 text-sm">Professional Workflow Engine</p>
        <button 
          onClick={() => signIn()}
          className="px-8 py-3 bg-white text-black font-bold uppercase tracking-widest text-xs rounded hover:bg-zinc-200 transition-colors"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-[#0A0A0B] text-[#E4E4E7] font-sans overflow-hidden">
      <header className="h-14 border-b border-[#27272A] px-6 flex items-center justify-between bg-[#121214] shrink-0">
        <div className="flex items-center space-x-4">
          <div className="w-8 h-8 bg-orange-600 rounded flex items-center justify-center font-bold text-white shadow-[0_0_10px_rgba(234,88,12,0.3)]">
            AI
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{activeProject ? activeProject.name : 'No Project Selected'}</span>
            <span className="text-sm font-medium">{activeRoom ? activeRoom.name : 'Select or Create a Room'}</span>
          </div>
        </div>
        <div className="flex items-center space-x-6 text-[11px] uppercase tracking-wider text-zinc-400 hidden md:flex">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]"></span>
            <span>System Online</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]"></span>
            <span>Geometry Locked</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]"></span>
            <span>Memory Active</span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button className="px-3 py-1.5 bg-[#27272A] rounded text-xs border border-[#3F3F46] hover:bg-zinc-700 hover:text-white transition-colors hidden sm:block font-medium">
            Export PDF
          </button>
          <button className="px-4 py-1.5 bg-orange-600 rounded text-xs font-bold text-white shadow-lg shadow-orange-900/40 hover:bg-orange-500 transition-colors flex items-center gap-2">
            <Wand2 className="w-3.5 h-3.5" />
            Generate Render
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar (Icons) */}
        <aside className="w-16 border-r border-[#27272A] bg-[#121214] flex-col items-center py-6 space-y-8 hidden sm:flex shrink-0">
          <button 
            onClick={() => setShowProjectModal(true)}
            className="p-2.5 bg-orange-600/10 text-orange-500 rounded-lg hover:bg-orange-600/20 transition-colors border border-orange-500/20" 
            title="Projects">
            <FolderOpen className="w-5 h-5" />
          </button>
          <button 
            onClick={() => { if(activeProject) setShowRoomModal(true); else alert("Create a project first"); }}
            className={`p-2.5 rounded-lg transition-colors ${activeProject ? 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50' : 'text-zinc-700 cursor-not-allowed'}`} 
            title="Rooms">
            <ImageIcon className="w-5 h-5" />
          </button>
          <button className="p-2.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 rounded-lg transition-colors" title="Review">
            <ScanSearch className="w-5 h-5" />
          </button>
          <div className="mt-auto pt-4">
            <button className="p-2.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 rounded-lg transition-colors" title="Settings">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </aside>

        {/* Workflow / Source Images Panel */}
        <section className="w-72 border-r border-[#27272A] bg-[#121214] flex-col hidden lg:flex shrink-0">
          <div className="p-5 border-b border-[#27272A] bg-[#121214]/50">
            <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest mb-4">Workflow Status</h3>
            <div className="space-y-1.5">
              <div className="flex items-center space-x-3 p-2 bg-[#1C1C1F] border border-[#27272A] rounded-md shadow-sm">
                <span className="w-5 h-5 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center text-[10px] font-bold border border-green-500/20">
                  <CheckCircle2 className="w-3 h-3" />
                </span>
                <span className="text-xs font-medium text-zinc-300">Project Specs</span>
              </div>
              <div className="flex items-center space-x-3 p-2 bg-[#1C1C1F] border border-[#27272A] rounded-md shadow-sm">
                <span className="w-5 h-5 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center text-[10px] font-bold border border-green-500/20">
                  <CheckCircle2 className="w-3 h-3" />
                </span>
                <span className="text-xs font-medium text-zinc-300">Room Upload</span>
              </div>
              <div className="flex items-center space-x-3 p-2 border-l-2 border-orange-500 bg-orange-500/5 rounded-r-md">
                <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[10px] font-bold shadow-[0_0_8px_rgba(249,115,22,0.4)]">03</span>
                <span className="text-xs font-semibold text-orange-400">Review Analysis</span>
              </div>
              <div className="flex items-center space-x-3 p-2 text-zinc-500">
                <span className="w-5 h-5 rounded-full bg-zinc-800/80 flex items-center justify-center text-[10px] font-bold border border-zinc-700/50">04</span>
                <span className="text-xs font-medium">Geometry Lock</span>
              </div>
              <div className="flex items-center space-x-3 p-2 text-zinc-500">
                <span className="w-5 h-5 rounded-full bg-zinc-800/80 flex items-center justify-center text-[10px] font-bold border border-zinc-700/50">05</span>
                <span className="text-xs font-medium">Design Config</span>
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Source Images</h3>
              <span className="text-[10px] font-mono text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded">{activeRoom?.images?.length || 0}/8</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {activeRoom?.images?.map((img, idx) => (
                <div 
                  key={img.id} 
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-square rounded-lg border-2 overflow-hidden relative cursor-pointer group transition-all flex flex-col ${activeRoom.activeImageIndex === idx ? 'border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.15)] bg-zinc-800/50' : 'border-[#27272A] hover:border-zinc-500 hover:bg-zinc-800/80 bg-zinc-800/30'}`}
                >
                  <img src={img.url} alt={`${img.direction} view`} className={`w-full h-full object-cover transition-opacity ${activeRoom.activeImageIndex === idx ? 'opacity-60 group-hover:opacity-80' : 'opacity-30 hover:opacity-100'}`} />
                  
                  <div className="absolute top-1 left-1 bg-black/60 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                    {img.direction}
                  </div>

                  <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <button onClick={(e) => handleReplaceImage(e, img)} className="p-1 bg-black/60 hover:bg-orange-500 rounded text-white backdrop-blur-md transition-colors" title="Replace">
                      <SlidersHorizontal className="w-2.5 h-2.5" />
                    </button>
                    <button onClick={(e) => handleDeleteImage(e, img.id)} className="p-1 bg-black/60 hover:bg-red-500 rounded text-white backdrop-blur-md transition-colors" title="Delete">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>

                  {activeRoom.activeImageIndex === idx && (
                    <div className="absolute inset-0 bg-orange-500/10 flex items-center justify-center text-[10px] uppercase font-bold tracking-widest text-white shadow-sm backdrop-blur-[1px] pointer-events-none">Active</div>
                  )}
                </div>
              ))}
              
              {/* Upload Button Slot */}
              {(!activeRoom?.images || activeRoom.images.length < 8) && (
                <div 
                  onClick={openNewImageUpload}
                  className="aspect-square bg-zinc-800/30 rounded-lg border border-dashed border-[#3F3F46] hover:border-orange-500/50 hover:bg-orange-500/5 transition-all flex flex-col items-center justify-center cursor-pointer text-zinc-500 hover:text-orange-400 group"
                >
                  <Plus className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
                  <span className="text-[9px] uppercase font-bold tracking-widest">Upload</span>
                </div>
              )}
            </div>
            
            <div className="mt-8 bg-[#1C1C1F]/80 p-4 rounded-lg border border-[#27272A]">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-3">Project Details</div>
              <div className="space-y-2">
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase text-zinc-600 font-semibold">Client</span>
                  <span className="text-xs text-zinc-300">{activeProject?.clientName || 'N/A'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase text-zinc-600 font-semibold">Phone</span>
                  <span className="text-xs text-zinc-300">{activeProject?.phoneNumber || 'N/A'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase text-zinc-600 font-semibold">Address</span>
                  <span className="text-xs text-zinc-300">{activeProject?.address || 'N/A'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase text-zinc-600 font-semibold">Unit Type</span>
                  <span className="text-xs text-zinc-300">{activeProject?.unitType || 'N/A'}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase text-zinc-600 font-semibold">Room Type</span>
                  <span className="text-xs text-zinc-300">{activeRoom?.type || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Canvas */}
        <section className="flex-1 bg-black flex flex-col relative min-w-0">
          <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
          
          <div className="flex-1 m-4 sm:m-6 lg:m-8 border border-[#27272A] rounded-xl overflow-hidden relative flex flex-col items-center justify-center bg-zinc-950 shadow-2xl">
            <div className="absolute top-0 left-0 right-0 h-full w-full">
              {activeRoom?.images && activeRoom.activeImageIndex !== undefined && activeRoom.images[activeRoom.activeImageIndex] ? (
                <img src={activeRoom.images[activeRoom.activeImageIndex]} alt="Main View" className="w-full h-full object-cover opacity-50" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600 uppercase tracking-widest text-xs font-bold border-2 border-dashed border-[#27272A] rounded-xl m-2 opacity-50">No Image Uploaded</div>
              )}
            </div>
            
            {/* Overlay Grid / Analysis UI */}
            {activeRoom?.images && activeRoom.activeImageIndex !== undefined && (
              <>
                {activeRoom.analysis ? (
                  <AnalysisOverlay analysis={activeRoom.analysis} />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="bg-black/80 backdrop-blur-sm px-4 py-2 rounded-lg border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-widest shadow-2xl">
                      Awaiting AI Geometry Analysis
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          
          {/* Bottom Toolbar */}
          <div className="h-20 bg-[#121214]/90 backdrop-blur-sm border-t border-[#27272A] px-6 flex items-center justify-between shrink-0 z-10">
            <div className="flex items-center space-x-10 overflow-x-auto">
              <div className="flex flex-col min-w-max">
                <span className="text-[10px] uppercase text-zinc-500 font-bold tracking-widest mb-1.5">Room Type</span>
                <span className="text-xs font-semibold text-zinc-200">{activeRoom?.type || 'N/A'}</span>
              </div>
              <div className="flex flex-col min-w-max">
                <span className="text-[10px] uppercase text-zinc-500 font-bold tracking-widest mb-1.5">Floor Area</span>
                <span className="text-xs font-semibold uppercase tracking-tighter text-zinc-200">{activeRoom?.floorArea || '0'} m<sup className="text-[9px]">2</sup></span>
              </div>
              <div className="flex flex-col min-w-max">
                <span className="text-[10px] uppercase text-zinc-500 font-bold tracking-widest mb-1.5">Ceiling Height</span>
                <span className="text-xs font-semibold tracking-tighter uppercase text-zinc-200">{activeRoom?.ceilingHeight || '0'} m</span>
              </div>
            </div>
            
            <div className="flex space-x-4 items-center ml-4 hidden md:flex">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest whitespace-nowrap">Show Layers</span>
              <div className="flex space-x-1.5">
                <button className="w-8 h-8 rounded-md bg-zinc-800 border border-orange-500/40 flex items-center justify-center text-[11px] font-bold text-orange-500 hover:bg-zinc-700 transition-colors shadow-[0_0_10px_rgba(249,115,22,0.15)] relative group">
                  W
                  <span className="absolute -top-8 bg-black border border-[#27272A] px-2 py-1 rounded text-[9px] text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Walls</span>
                </button>
                <button className="w-8 h-8 rounded-md bg-zinc-800 border border-blue-500/40 flex items-center justify-center text-[11px] font-bold text-blue-500 hover:bg-zinc-700 transition-colors shadow-[0_0_10px_rgba(59,130,246,0.15)] relative group">
                  O
                  <span className="absolute -top-8 bg-black border border-[#27272A] px-2 py-1 rounded text-[9px] text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Openings</span>
                </button>
                <button className="w-8 h-8 rounded-md bg-zinc-800 border border-[#27272A] flex items-center justify-center text-[11px] font-bold text-zinc-500 hover:text-zinc-300 hover:bg-zinc-700 transition-colors relative group">
                  L
                  <span className="absolute -top-8 bg-black border border-[#27272A] px-2 py-1 rounded text-[9px] text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Lighting</span>
                </button>
                <button className="w-8 h-8 rounded-md bg-zinc-800 border border-[#27272A] flex items-center justify-center text-[11px] font-bold text-zinc-500 hover:text-zinc-300 hover:bg-zinc-700 transition-colors relative group">
                  F
                  <span className="absolute -top-8 bg-black border border-[#27272A] px-2 py-1 rounded text-[9px] text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">Furniture</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right Sidebar (Config) */}
        <aside className="w-[300px] border-l border-[#27272A] bg-[#121214] flex-col hidden xl:flex shrink-0">
          <div className="p-5 flex-1 overflow-y-auto space-y-8 custom-scrollbar">
            
            {/* Room Memory Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Room Memory</h3>
                <div className="px-2 py-1 bg-blue-500/10 text-blue-400 text-[9px] font-bold tracking-wider rounded border border-blue-500/20 flex items-center gap-1.5 shadow-[0_0_10px_rgba(59,130,246,0.1)]">
                  <ScanSearch className="w-3 h-3" />
                  PERSISTENT
                </div>
              </div>
              <div className="p-3.5 bg-[#1C1C1F] rounded-lg border border-[#27272A] space-y-3.5 shadow-inner">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-medium text-zinc-400">Walls Detected</span>
                  <span className="text-xs font-mono text-zinc-200 bg-zinc-800 px-1.5 py-0.5 rounded">04</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-medium text-zinc-400">Structural Columns</span>
                  <span className="text-xs font-mono text-zinc-200 bg-zinc-800 px-1.5 py-0.5 rounded">02</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-medium text-zinc-400">Outlets/Power</span>
                  <span className="text-xs font-mono text-zinc-200 bg-zinc-800 px-1.5 py-0.5 rounded">12</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#27272A]/50">
                  <span className="text-[11px] font-medium text-zinc-400">HVAC Vents</span>
                  <span className="text-[10px] font-mono text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-sm font-semibold">01 MISSING</span>
                </div>
              </div>
            </div>

            {/* Architectural Controls Section */}
            <div className="space-y-4">
              <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Architectural Controls</h3>
              <div className="p-4 bg-[#18181A] rounded-lg border border-[#27272A] space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-orange-500" />
                    Geometry Lock
                  </span>
                  <button onClick={toggleGeometryLock} className={`w-9 h-5 rounded-full relative transition-colors focus:outline-none ${activeRoom?.geometryLock ? 'bg-orange-600 shadow-[0_0_8px_rgba(234,88,12,0.4)]' : 'bg-zinc-800 border border-zinc-700'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform ${activeRoom?.geometryLock ? 'right-1' : 'left-1 bg-zinc-500'}`}></div>
                  </button>
                </div>
                <p className="text-[10px] text-zinc-500 italic leading-relaxed">Ensures zero structural changes during AI generation phase.</p>
                <div className="flex items-center justify-between pt-3 border-t border-[#27272A]">
                  <span className="text-xs font-medium text-zinc-500">Contextual Filling</span>
                  <button onClick={toggleContextualFilling} className={`w-9 h-5 rounded-full relative transition-colors focus:outline-none ${activeRoom?.contextualFilling ? 'bg-orange-600 shadow-[0_0_8px_rgba(234,88,12,0.4)]' : 'bg-zinc-800 border border-zinc-700'}`}>
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform ${activeRoom?.contextualFilling ? 'right-1' : 'left-1 bg-zinc-500'}`}></div>
                  </button>
                </div>
              </div>
            </div>

            {/* Current Config Section */}
            <div className="space-y-4">
              <h3 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Design Config</h3>
              <div className="grid grid-cols-1 gap-2.5 relative">
                <label className="p-3 bg-[#1C1C1F] hover:bg-[#222225] transition-colors rounded-lg border border-[#27272A] flex items-center justify-between group cursor-pointer relative">
                  <span className="text-[11px] font-medium text-zinc-400">Style</span>
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
                    {activeRoom?.style || 'Select'}
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                  </div>
                  <select 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    value={activeRoom?.style || ''}
                    onChange={(e) => activeRoom && updateRoom(activeRoom.id, { style: e.target.value })}
                  >
                    <option value="" disabled>Select</option>
                    <option value="Modern">Modern</option>
                    <option value="Minimalist">Minimalist</option>
                    <option value="Industrial">Industrial</option>
                    <option value="Classic">Classic</option>
                    <option value="Bohemian">Bohemian</option>
                  </select>
                </label>
                
                <label className="p-3 bg-[#1C1C1F] hover:bg-[#222225] transition-colors rounded-lg border border-[#27272A] flex items-center justify-between group cursor-pointer relative">
                  <span className="text-[11px] font-medium text-zinc-400">Flooring</span>
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
                    {activeRoom?.flooring || 'Select'}
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                  </div>
                  <select 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    value={activeRoom?.flooring || ''}
                    onChange={(e) => activeRoom && updateRoom(activeRoom.id, { flooring: e.target.value })}
                  >
                    <option value="" disabled>Select</option>
                    <option value="Hardwood">Hardwood</option>
                    <option value="Tile">Tile</option>
                    <option value="Marble">Marble</option>
                    <option value="Concrete">Concrete</option>
                    <option value="Carpet">Carpet</option>
                  </select>
                </label>
                
                <label className="p-3 bg-[#1C1C1F] hover:bg-[#222225] transition-colors rounded-lg border border-[#27272A] flex items-center justify-between group cursor-pointer relative">
                  <span className="text-[11px] font-medium text-zinc-400">Lighting</span>
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
                    {activeRoom?.lighting || 'Select'}
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                  </div>
                  <select 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    value={activeRoom?.lighting || ''}
                    onChange={(e) => activeRoom && updateRoom(activeRoom.id, { lighting: e.target.value })}
                  >
                    <option value="" disabled>Select</option>
                    <option value="Warm LED">Warm LED</option>
                    <option value="Cool White">Cool White</option>
                    <option value="Natural">Natural</option>
                    <option value="Chandelier">Chandelier</option>
                  </select>
                </label>
                
                <label className="p-3 bg-orange-500/10 hover:bg-orange-500/15 transition-colors rounded-lg border border-orange-500/20 flex items-center justify-between group cursor-pointer relative">
                  <span className="text-[11px] font-medium text-orange-500">Budget</span>
                  <div className="flex items-center gap-2 text-xs font-bold text-orange-400">
                    {activeRoom?.budget || 'Select'}
                    <SlidersHorizontal className="w-3.5 h-3.5 text-orange-500/70 group-hover:text-orange-400 transition-colors" />
                  </div>
                  <select 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    value={activeRoom?.budget || ''}
                    onChange={(e) => activeRoom && updateRoom(activeRoom.id, { budget: e.target.value })}
                  >
                    <option value="" disabled>Select</option>
                    <option value="Economy">Economy</option>
                    <option value="Standard">Standard</option>
                    <option value="Premium">Premium</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </label>
              </div>
            </div>

          </div>
          
          <div className="p-5 border-t border-[#27272A] bg-zinc-900/40 shrink-0">
            <button 
              onClick={handleAnalyzeRoom}
              disabled={isAnalyzing || !activeRoom?.images?.length}
              className="w-full py-3 bg-[#121214] border border-[#27272A] rounded-md text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-orange-400 hover:border-orange-500/40 hover:bg-orange-500/5 transition-all focus:outline-none focus:ring-1 focus:ring-orange-500/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                activeRoom?.analysis ? 'Recalibrate Analysis' : 'Run Analysis'
              )}
            </button>
          </div>
        </aside>
      </main>
      
      <footer className="h-7 bg-orange-600 flex items-center px-6 justify-between text-[10px] text-white font-bold uppercase tracking-widest shrink-0 shadow-[0_-4px_15px_rgba(234,88,12,0.15)]">
        <span className="flex items-center gap-2.5">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]"></span>
          Session Status: Secure
        </span>
        <div className="flex space-x-8 hidden sm:flex">
          <span className="opacity-90 font-mono tracking-normal text-[10px]">Memory Storage: <span className="text-white font-bold">1.2GB</span> / 5.0GB</span>
          <span className="opacity-90 font-mono tracking-normal text-[10px]">API Latency: <span className="text-white font-bold">42ms</span></span>
        </div>
      </footer>

      {showProjectModal && (
        <ProjectManager onClose={() => setShowProjectModal(false)} />
      )}

      {showRoomModal && (
        <RoomManager onClose={() => setShowRoomModal(false)} />
      )}

      {showImageUploadModal && (
        <ImageUploadModal 
          onClose={() => {
            setShowImageUploadModal(false);
            setImageToReplace(null);
          }} 
          imageToReplace={imageToReplace}
        />
      )}

      {/* Global styles for custom scrollbar */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #27272A;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #3F3F46;
        }
      `}} />
    </div>
  );
}
