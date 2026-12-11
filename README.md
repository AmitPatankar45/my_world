# my-world

Personal 3D interactive travel memories journal built with React, TypeScript, Tailwind CSS, a native WebGL/Canvas 3D globe & floating memory frames, and Supabase / IndexedDB persistent media storage.

## Features

- **3D Interactive Hero ("Enter My World")**: Sculptural 3D globe, golden constellation points, orbiting memory photograph frames, pointer parallax, and smooth camera entry animation.
- **My Travel Memories**: Interactive 3D perspective-tilt cards, full-screen trip journals, multiple personal memories per destination, photo galleries, and video playback.
- **Places**: Dedicated destination experiences for Mountains, Nature Escapes, Beaches, Cities, Road Trips, Historical Places, Hidden Gems, and custom places.
- **Add & Edit Memories**: Upload photos and videos directly from your device (persisted locally via IndexedDB or synced privately with Supabase Auth & Storage).
- **Full-Screen Photo Lightbox**: Smooth zoom, keyboard & touch navigation, captions, and associated story notes.

## Optional Cloud Privacy (Supabase)

Configure these environment variables locally (`.env`) or in Vercel Project Settings to enable private multi-device login and cloud storage:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SUPABASE_STORAGE_BUCKET` (defaults to `travel-memories`)
