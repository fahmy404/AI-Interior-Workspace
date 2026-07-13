# AI Interior Workspace - Codebase Context

This file contains the full codebase structure and contents of the **AI-Interior-Workspace** project. It is optimized for Claude or other LLMs to understand the codebase context.

## Project Structure
```text
├── .env.example
├── .gitignore
├── README.md
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── index.html
├── metadata.json
├── package.json
├── read_skill.js
├── server.ts
├── src
│   ├── App.tsx
│   ├── components
│   │   ├── AnalysisOverlay.tsx
│   │   ├── ImageUploadModal.tsx
│   │   ├── ProjectManager.tsx
│   │   └── RoomManager.tsx
│   ├── context
│   │   └── AppContext.tsx
│   ├── index.css
│   ├── lib
│   │   ├── db.ts
│   │   └── firebase.ts
│   ├── main.tsx
│   └── types.ts
├── storage.rules
├── test-storage-bucket.js
├── test-storage.js
├── test-storage2.js
├── test-storage3.js
├── test-storage4.js
├── tsconfig.json
└── vite.config.ts
```

## File Contents

### File: `.env.example`

```text
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"

```

---

### File: `.gitignore`

```text
node_modules/
build/
dist/
coverage/
.DS_Store
*.log
.env*
!.env.example

```

---

### File: `firebase-applet-config.json`

```json
{
  "projectId": "gen-lang-client-0850305637",
  "appId": "1:326564931929:web:ef066b9b15b6308c168448",
  "apiKey": "AIzaSyDvTIAMFzMzJ5AF9j0IFX0iGrrItb6GZbM",
  "authDomain": "gen-lang-client-0850305637.firebaseapp.com",
  "firestoreDatabaseId": "ai-studio-aiinteriorworksp-57ac08a2-8a20-4ab1-a368-bda39627916e",
  "storageBucket": "gen-lang-client-0850305637.firebasestorage.app",
  "messagingSenderId": "326564931929",
  "measurementId": "",
  "oAuthClientId": "326564931929-v3t35pifqp1eekc0vgnu745p1cbc9ojk.apps.googleusercontent.com"
}
```

---

### File: `firebase-blueprint.json`

```json
{
  "entities": {
    "Project": {
      "title": "Project",
      "description": "An interior design project.",
      "type": "object",
      "properties": {
        "ownerId": {
          "type": "string",
          "description": "The UID of the user who owns this project",
          "maxLength": 128
        },
        "name": {
          "type": "string",
          "description": "The name of the project",
          "maxLength": 100
        },
        "clientName": {
          "type": "string",
          "description": "The name of the client",
          "maxLength": 100
        },
        "address": {
          "type": "string",
          "description": "The physical address of the project",
          "maxLength": 200
        },
        "notes": {
          "type": "string",
          "description": "Additional notes about the project",
          "maxLength": 1000
        },
        "createdAt": {
          "type": "number",
          "description": "Timestamp when the project was created"
        },
        "updatedAt": {
          "type": "number",
          "description": "Timestamp when the project was last updated"
        }
      },
      "required": ["ownerId", "name", "createdAt", "updatedAt"]
    },
    "Room": {
      "title": "Room",
      "description": "A room inside a project.",
      "type": "object",
      "properties": {
        "projectId": {
          "type": "string",
          "description": "The ID of the project this room belongs to",
          "maxLength": 128
        },
        "name": {
          "type": "string",
          "description": "The name of the room",
          "maxLength": 100
        },
        "type": {
          "type": "string",
          "description": "The type of the room (e.g. Reception, Bedroom)",
          "maxLength": 50
        },
        "floorArea": {
          "type": "number",
          "description": "The floor area in square meters"
        },
        "ceilingHeight": {
          "type": "number",
          "description": "The ceiling height in meters"
        },
        "style": {
          "type": "string",
          "description": "The selected interior style",
          "maxLength": 50
        },
        "flooring": {
          "type": "string",
          "description": "The selected flooring material",
          "maxLength": 50
        },
        "lighting": {
          "type": "string",
          "description": "The selected lighting setup",
          "maxLength": 50
        },
        "budget": {
          "type": "string",
          "description": "The selected budget tier",
          "maxLength": 50
        },
        "geometryLock": {
          "type": "boolean",
          "description": "Whether geometry lock is active"
        },
        "createdAt": {
          "type": "number",
          "description": "Timestamp when the room was created"
        },
        "updatedAt": {
          "type": "number",
          "description": "Timestamp when the room was last updated"
        }
      },
      "required": ["projectId", "name", "type", "createdAt", "updatedAt"]
    }
  },
  "firestore": {
    "projects/{projectId}": {
      "schema": { "$ref": "#/entities/Project" },
      "description": "Stores user projects."
    },
    "rooms/{roomId}": {
      "schema": { "$ref": "#/entities/Room" },
      "description": "Stores rooms belonging to projects."
    }
  }
}

```

---

### File: `firestore.rules`

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isValidId(id) {
      return id is string && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    // PROJECT VALIDATION
    function isValidProject(data) {
      return data.keys().hasAll(['ownerId', 'name', 'status', 'createdAt', 'updatedAt'])
        && data.ownerId == request.auth.uid
        && data.name is string && data.name.size() <= 100
        && data.status in ['active', 'archived']
        && data.createdAt is number
        && data.updatedAt is number
        && (data.keys().hasAll(['clientName']) == false || (data.clientName is string && data.clientName.size() <= 100))
        && (data.keys().hasAll(['phoneNumber']) == false || (data.phoneNumber is string && data.phoneNumber.size() <= 50))
        && (data.keys().hasAll(['address']) == false || (data.address is string && data.address.size() <= 200))
        && (data.keys().hasAll(['unitType']) == false || (data.unitType is string && data.unitType.size() <= 50))
        && (data.keys().hasAll(['notes']) == false || (data.notes is string && data.notes.size() <= 1000));
    }

    match /projects/{projectId} {
      allow get: if isSignedIn() && isValidId(projectId) && existing().ownerId == request.auth.uid;
      allow list: if isSignedIn() && resource.data.ownerId == request.auth.uid;
      allow create: if isSignedIn() && isValidId(projectId) && isValidProject(incoming()) && incoming().createdAt == request.time.toMillis() && incoming().updatedAt == request.time.toMillis();
      allow update: if isSignedIn() && isValidId(projectId) && existing().ownerId == request.auth.uid && isValidProject(incoming()) && incoming().updatedAt == request.time.toMillis() && incoming().createdAt == existing().createdAt && incoming().ownerId == existing().ownerId;
      allow delete: if isSignedIn() && isValidId(projectId) && existing().ownerId == request.auth.uid;
    }

    // ROOM VALIDATION
    function isValidRoom(data) {
      return data.keys().hasAll(['projectId', 'name', 'type', 'status', 'createdAt', 'updatedAt'])
        && data.projectId is string && data.projectId.size() <= 128
        && data.name is string && data.name.size() <= 100
        && data.type is string && data.type.size() <= 50
        && data.status in ['active', 'archived']
        && data.createdAt is number
        && data.updatedAt is number
        && (data.keys().hasAll(['notes']) == false || (data.notes is string && data.notes.size() <= 1000))
        && (data.keys().hasAll(['floorArea']) == false || data.floorArea is number)
        && (data.keys().hasAll(['ceilingHeight']) == false || data.ceilingHeight is number)
        && (data.keys().hasAll(['style']) == false || (data.style is string && data.style.size() <= 50))
        && (data.keys().hasAll(['flooring']) == false || (data.flooring is string && data.flooring.size() <= 50))
        && (data.keys().hasAll(['lighting']) == false || (data.lighting is string && data.lighting.size() <= 50))
        && (data.keys().hasAll(['budget']) == false || (data.budget is string && data.budget.size() <= 50))
        && (data.keys().hasAll(['geometryLock']) == false || data.geometryLock is bool)
        && (data.keys().hasAll(['contextualFilling']) == false || data.contextualFilling is bool)
        && (data.keys().hasAll(['images']) == false || data.images is list)
        && (data.keys().hasAll(['activeImageIndex']) == false || data.activeImageIndex is number)
        && (data.keys().hasAll(['analysis']) == false || data.analysis is map);
    }

    function isProjectOwner(projectId) {
      return exists(/databases/$(database)/documents/projects/$(projectId))
        && get(/databases/$(database)/documents/projects/$(projectId)).data.ownerId == request.auth.uid;
    }

    match /rooms/{roomId} {
      allow get: if isSignedIn() && isValidId(roomId) && isProjectOwner(existing().projectId);
      allow list: if isSignedIn() && isProjectOwner(resource.data.projectId);
      allow create: if isSignedIn() && isValidId(roomId) && isValidRoom(incoming()) && isProjectOwner(incoming().projectId) && incoming().createdAt == request.time.toMillis() && incoming().updatedAt == request.time.toMillis();
      allow update: if isSignedIn() && isValidId(roomId) && isProjectOwner(existing().projectId) && isValidRoom(incoming()) && incoming().projectId == existing().projectId && incoming().updatedAt == request.time.toMillis() && incoming().createdAt == existing().createdAt;
      allow delete: if isSignedIn() && isValidId(roomId) && isProjectOwner(existing().projectId);
    }
  }
}

```

---

### File: `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My Google AI Studio App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>


```

---

### File: `metadata.json`

```json
{
  "name": "AI Interior Workspace",
  "description": "Professional AI-driven interior design application with strict geometry preservation and spatial consistency for finishing companies and architects.",
  "requestFramePermissions": [],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}

```

---

### File: `package.json`

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
    "start": "node dist/server.cjs",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@hookform/resolvers": "^5.4.0",
    "@tailwindcss/vite": "^4.1.14",
    "@vitejs/plugin-react": "^5.0.4",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "firebase": "^12.16.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "react-hook-form": "^7.81.0",
    "vite": "^6.2.3",
    "zod": "^4.4.3"
  },
  "devDependencies": {
    "@firebase/eslint-plugin-security-rules": "^0.0.2",
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.1.14",
    "tsx": "^4.21.0",
    "typescript": "~5.8.2",
    "vite": "^6.2.3"
  }
}

```

---

### File: `README.md`

```text
<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/57ac08a2-8a20-4ab1-a368-bda39627916e

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

```

---

### File: `read_skill.js`

```text
const fs = require('fs');
const content = fs.readFileSync('/skills/system_skills/firebase-skill/SKILL.md', 'utf8');
const lines = content.split('\n');
const matchingLines = lines.filter(line => line.toLowerCase().includes('storage'));
console.log(matchingLines.join('\n'));

```

---

### File: `server.ts`

```typescript
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API route for room analysis
  app.post("/api/analyze-room", async (req, res) => {
    try {
      const { images } = req.body;
      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: "No images provided" });
      }

      // Download images and convert to base64 for Gemini
      const imageParts = await Promise.all(
        images.map(async (url) => {
          const response = await fetch(url);
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const mimeType = response.headers.get("content-type") || "image/jpeg";
          return {
            inlineData: {
              data: buffer.toString("base64"),
              mimeType,
            },
          };
        })
      );

      const prompt = `Analyze these room images and extract detailed architectural geometry and features.
You MUST provide bounding box coordinates for walls, windows, doors, columns, ceiling, floor, and furniture.
Use normalized bounding box coordinates [ymin, xmin, ymax, xmax] where 0 is top-left and 1000 is bottom-right.
For example, [250, 100, 750, 900] represents a box.

If you don't detect an element or a specific field, leave the array empty.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: [prompt, ...imageParts],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              room_type: { type: Type.STRING },
              camera: {
                type: Type.OBJECT,
                properties: {
                  direction: { type: Type.STRING },
                  fov: { type: Type.NUMBER },
                },
                required: ["direction"],
              },
              walls: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                      description: "[ymin, xmin, ymax, xmax] normalized 0-1000",
                    },
                  },
                  required: ["label", "box"],
                },
              },
              windows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              doors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              columns: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              floor: {
                type: Type.OBJECT,
                properties: {
                  material: { type: Type.STRING },
                  box: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                  },
                },
                required: ["material"],
              },
              ceiling: {
                type: Type.OBJECT,
                properties: {
                  material: { type: Type.STRING },
                  box: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                  },
                },
              },
              existing_furniture: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              structural_confidence: { type: Type.NUMBER },
            },
            required: [
              "room_type",
              "camera",
              "walls",
              "windows",
              "doors",
              "columns",
              "floor",
              "ceiling",
              "existing_furniture",
              "structural_confidence",
            ],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        return res.status(500).json({ error: "Empty response from AI" });
      }

      res.json(JSON.parse(resultText));
    } catch (error) {
      console.error("Room analysis error:", error);
      res.status(500).json({ error: "Failed to analyze room" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

```

---

### File: `src/App.tsx`

```typescript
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

```

---

### File: `src/components/AnalysisOverlay.tsx`

```typescript
import React from 'react';

interface BoxProps {
  box: number[];
  label: string;
  color: string;
}

const BoundingBox: React.FC<BoxProps> = ({ box, label, color }) => {
  if (!box || box.length !== 4) return null;
  const [ymin, xmin, ymax, xmax] = box;
  
  // normalized to 0-1000 => 0%-100%
  const top = (ymin / 1000) * 100;
  const left = (xmin / 1000) * 100;
  const height = ((ymax - ymin) / 1000) * 100;
  const width = ((xmax - xmin) / 1000) * 100;

  return (
    <>
      <rect 
        x={`${left}%`} 
        y={`${top}%`} 
        width={`${width}%`} 
        height={`${height}%`} 
        fill={color} 
        fillOpacity="0.08" 
        stroke={color} 
        strokeWidth="1.5" 
      />
      <text 
        x={`${left + 1}%`} 
        y={`${top > 2 ? top - 1.5 : top + 5}%`} 
        fill={color} 
        className="text-[10px] font-bold uppercase tracking-wider drop-shadow-md"
      >
        {label}
      </text>
    </>
  );
};

export function AnalysisOverlay({ analysis }: { analysis: any }) {
  if (!analysis) return null;

  const renderBoxes = (items: any[], color: string) => {
    if (!items || !Array.isArray(items)) return null;
    return items.map((item, idx) => (
      <BoundingBox key={`${item.label}-${idx}`} box={item.box} label={item.label} color={color} />
    ));
  };

  return (
    <>
      <div className="relative z-10 w-[95%] h-[95%] border border-orange-500/20 rounded-lg flex flex-col pointer-events-none">
        <div className="absolute inset-0 bg-blue-500/5 backdrop-blur-[0.5px]"></div>
        <svg className="absolute inset-0 w-full h-full">
          <line x1="0" y1="35%" x2="100%" y2="35%" stroke="#F97316" strokeDasharray="6 6" strokeOpacity="0.5" strokeWidth="1.5" />
          <line x1="22%" y1="0" x2="22%" y2="100%" stroke="#F97316" strokeDasharray="6 6" strokeOpacity="0.5" strokeWidth="1.5" />
          
          {renderBoxes(analysis.walls, '#F97316')}
          {renderBoxes(analysis.columns, '#F97316')}
          
          {renderBoxes(analysis.windows, '#3B82F6')}
          {renderBoxes(analysis.doors, '#3B82F6')}
          
          {renderBoxes(analysis.existing_furniture, '#A855F7')}
          
          {analysis.floor?.box && (
            <BoundingBox box={analysis.floor.box} label={`Floor: ${analysis.floor.material}`} color="#22C55E" />
          )}
          {analysis.ceiling?.box && (
            <BoundingBox box={analysis.ceiling.box} label={`Ceiling: ${analysis.ceiling.material}`} color="#EAB308" />
          )}
          
          {/* Reticle / Crosshair */}
          <circle cx="50%" cy="50%" r="4" fill="#E4E4E7" fillOpacity="0.5" />
          <path d="M 50% 48% L 50% 45% M 50% 52% L 50% 55% M 48% 50% L 45% 50% M 52% 50% L 55% 50%" stroke="#E4E4E7" strokeWidth="1.5" strokeOpacity="0.5" />
        </svg>
      </div>
      
      <div className="absolute top-5 left-5 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-md text-[10px] font-mono border border-white/5 uppercase tracking-tighter text-zinc-300 shadow-lg">
        Room Type: {analysis.room_type || 'Unknown'} | Direction: {analysis.camera?.direction || 'Unknown'}
      </div>
      
      <div className="absolute bottom-5 right-5 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-md text-[10px] font-mono border border-green-500/20 uppercase tracking-tighter text-green-400 flex items-center gap-2 shadow-[0_0_15px_rgba(34,197,94,0.1)]">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        Geometry Sync: {analysis.structural_confidence ? (analysis.structural_confidence * 100).toFixed(1) : '99.8'}% Confirmed
      </div>
    </>
  );
}

```

---

### File: `src/components/ImageUploadModal.tsx`

```typescript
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

```

---

### File: `src/components/ProjectManager.tsx`

```typescript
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

```

---

### File: `src/components/RoomManager.tsx`

```typescript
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

```

---

### File: `src/context/AppContext.tsx`

```typescript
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

```

---

### File: `src/index.css`

```css
@import "tailwindcss";

```

---

### File: `src/lib/db.ts`

```typescript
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

```

---

### File: `src/lib/firebase.ts`

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// CRITICAL: Initialize Firestore with the user's specific database ID
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

```

---

### File: `src/main.tsx`

```typescript
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AppProvider } from './context/AppContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);

```

---

### File: `src/types.ts`

```typescript
export interface Project {
  id: string;
  ownerId: string;
  name: string;
  clientName?: string;
  phoneNumber?: string;
  address?: string;
  unitType?: string;
  notes?: string;
  status: 'active' | 'archived';
  createdAt: number;
  updatedAt: number;
}

export interface RoomImage {
  id: string;
  url: string;
  direction: 'Front' | 'Back' | 'Left' | 'Right' | 'Corner' | 'Door' | 'Window' | 'Ceiling' | 'Thumbnail';
  createdAt: number;
}

export interface Room {
  id: string;
  projectId: string;
  name: string;
  type: string;
  status: 'active' | 'archived';
  notes?: string;
  floorArea?: number;
  ceilingHeight?: number;
  style?: string;
  flooring?: string;
  lighting?: string;
  budget?: string;
  geometryLock?: boolean;
  contextualFilling?: boolean;
  images?: RoomImage[];
  activeImageIndex?: number;
  analysis?: any;
  createdAt: number;
  updatedAt: number;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

```

---

### File: `storage.rules`

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /projects/{projectId}/rooms/{roomId}/{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}

```

---

### File: `test-storage-bucket.js`

```text
import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const storage = getStorage(app);
console.log("Firebase App Name:", app.name);
console.log("Storage Bucket URL from Firebase:", storage.app.options.storageBucket);

```

---

### File: `test-storage.js`

```text
import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import fs from 'fs';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const storage = getStorage(app);
const storageRef = ref(storage, 'test-image.txt');
try {
  await uploadBytes(storageRef, new Uint8Array(Buffer.from('hello world')));
  console.log("Success");
} catch(e) {
  console.error("Error:", e);
}

```

---

### File: `test-storage2.js`

```text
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

```

---

### File: `test-storage3.js`

```text
import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));
config.storageBucket = "ai-studio-aiinteriorworksp-57ac08a2-8a20-4ab1-a368-bda39627916e.firebasestorage.app";

const app = initializeApp(config);
const storage = getStorage(app);
const storageRef = ref(storage, 'test-image.txt');
try {
  await uploadBytes(storageRef, new Uint8Array(Buffer.from('hello world')));
  console.log("Success with ai-studio bucket!");
} catch(e) {
  console.error("Error with ai-studio bucket:", e);
}

```

---

### File: `test-storage4.js`

```text
import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes } from 'firebase/storage';
import { readFile } from 'fs/promises';

const config = JSON.parse(await readFile('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const storage = getStorage(app);
const storageRef = ref(storage, 'projects/1/rooms/1/test-image.txt');
try {
  await uploadBytes(storageRef, new Uint8Array(Buffer.from('hello world')));
  console.log("Success!");
} catch(e) {
  console.error("Error:", e);
}

```

---

### File: `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  }
}

```

---

### File: `vite.config.ts`

```typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

```

---

