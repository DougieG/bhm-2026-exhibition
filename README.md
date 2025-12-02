# Africa's Fashion Heritage | Black History Month 2026

A WebXR virtual museum exhibition celebrating African fashion heritage across 7 countries.

**Dates:** February 1–28, 2026  
**Curators:** Dr. Jennifer Lee (FIT) & Dr. Elizabeth Way (The Museum at FIT)

![Exhibition Preview](./docs/preview.png)

## Overview

This virtual exhibition presents traditional looks alongside contemporary interpretations by legendary fashion designers from seven African countries. Inspired by the Museum of West African Art (MOWAA) in Benin City, the exhibition features:

- **Central Hub Courtyard** - Circular gallery with portals to each country pavilion
- **7 Country Pavilions** - South Africa, Nigeria, Côte d'Ivoire, Kenya, Ethiopia, Ghana, Mali
- **36 Garments** - Each with 3D model, turntable video, and poster display
- **WebXR Support** - Experience in VR headsets or browser

## Tech Stack

- **Three.js** - WebGL/WebXR rendering
- **Gaussian Splats 3D** - Photorealistic environment rendering
- **TypeScript** - Type-safe code
- **Vite** - Fast builds and HMR
- **Vercel** - Deployment platform

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
cd bhm-2026-exhibition
npm install
```

### Development

```bash
npm run dev
```

Opens at `http://localhost:5173`

### Build

```bash
npm run build
```

### Deploy to Vercel

```bash
npm install -g vercel
vercel
```

## Project Structure

```
bhm-2026-exhibition/
├── public/
│   └── assets/
│       ├── models/          # GLB files by country
│       │   ├── sa/          # South Africa (SA-1.glb, SA-2.glb, SA-3.glb)
│       │   ├── ng/          # Nigeria (NG-1.glb ... NG-7.glb)
│       │   ├── ci/          # Côte d'Ivoire (CI-1.glb ... CI-4.glb)
│       │   ├── ke/          # Kenya (KE-1.glb ... KE-4.glb)
│       │   ├── et/          # Ethiopia (ET-1.glb ... ET-8.glb)
│       │   ├── gh/          # Ghana (GH-1.glb ... GH-6.glb)
│       │   └── ml/          # Mali (ML-1.glb ... ML-4.glb)
│       ├── posters/         # PNG posters (same structure)
│       ├── videos/          # MP4 turntable videos (same structure)
│       ├── splats/          # Gaussian splat environments
│       │   ├── hub.splat    # Central courtyard environment
│       │   ├── sa.splat     # South Africa pavilion
│       │   └── ...          # Other country splats
│       └── textures/        # Shared textures
├── src/
│   ├── core/
│   │   ├── AssetLoader.ts   # Lazy loading system
│   │   └── SceneManager.ts  # Three.js scene setup
│   ├── scenes/
│   │   ├── Hub.ts           # Central courtyard
│   │   └── Room.ts          # Country pavilion template
│   ├── components/
│   │   └── GarmentPod.ts    # Individual garment display
│   ├── systems/
│   │   ├── InteractionSystem.ts  # Click/hover handling
│   │   └── SplatEnvironment.ts   # Gaussian splat loader
│   ├── data/
│   │   └── manifest.ts      # Complete garment catalog
│   ├── types/
│   │   └── index.ts         # TypeScript definitions
│   ├── main.ts              # Application entry
│   └── style.css            # Global styles
└── index.html
```

## Adding Assets

### 1. Add GLB Model
Place optimized GLB file in the appropriate country folder:
```
public/assets/models/[country-code]/[GARMENT-ID].glb
```

**Optimization tips:**
- Use Draco compression
- Keep under 5MB per model
- Target 50k-100k polygons
- Use shared materials where possible

### 2. Add Poster Image
```
public/assets/posters/[country-code]/[GARMENT-ID].png
```

**Specifications:**
- Max resolution: 2048x2048
- Format: PNG with transparency optional
- Include curatorial text on the poster

### 3. Add Turntable Video
```
public/assets/videos/[country-code]/[GARMENT-ID].mp4
```

**Specifications:**
- Resolution: 1080p max
- Duration: 10-15 seconds loop
- Format: H.264 MP4
- Keep under 10MB

### 4. Update Manifest (if adding new garments)
Edit `src/data/manifest.ts`:

```typescript
// Add to the appropriate country array
{
  id: 'SA-4',
  title: 'New Garment Title',
  designer: 'Designer Name',
  period: '2024',
  ...assetPath('sa', 'SA-4'),
}
```

## Garment Catalog

### South Africa (3 garments)
- SA-1: Tswana Botswetsi Heritage Dress
- SA-2: Seana Marena Chief's Blanket
- SA-3: Xhosa Women's Outfit

### Nigeria (7 garments)
- NG-1: Men's Outfit with Adire Textile
- NG-2: Jacket in Dakala Cloth
- NG-3: Hausa Chief's Ceremonial Riga
- NG-4: Yoruba Chief's Slippers
- NG-5: Yoruba Men's Gbariye Attire
- NG-6: Bata Ileke King's Slippers
- NG-7: Yoruba Women's Ceremonial Attire

### Côte d'Ivoire (4 garments)
- CI-1: Dashiki Robe with Angelina Print
- CI-2: Men's Dashiki Set by Pathé'O
- CI-3: Denim Set Tribute
- CI-4: White House State Dinner Dress

### Kenya (4 garments)
- KE-1: Jacket Inspired by Kanga
- KE-2: Zanzibar Women's Kanga Wrapper
- KE-3: Clogs of Swahili People
- KE-4: Kikuyu Women's Traditional Outfit

### Ethiopia (8 garments)
- ET-1: Handwoven Dress by lemlem
- ET-2: Emperor Tewodros II's Outfit
- ET-3: Emperor's Golden Slippers
- ET-4: Queen's Kabba Cloak
- ET-5: Queen's Kamis Wedding Dress
- ET-6: Queen's Silver Slippers
- ET-7: Prince Alemayehu's Robe
- ET-8: Empress Zewditu's Ceremonial Outfit

### Ghana (6 garments)
- GH-1: Kente-Inspired Dress
- GH-2: Kente Wrapper (Nkrumah)
- GH-3: Batakari Hunter's Shirt
- GH-4: Batakari Minidress
- GH-5: Blue Zone Denim Jacket
- GH-6: Akwadzan Top

### Mali (4 garments)
- ML-1: Bogolanfini-Inspired Ensemble
- ML-2: Multicolor Recycled Dress
- ML-3: Bogolanfini Wrapper & Armlet
- ML-4: Hunter's Shirt

## Navigation

### Desktop/Mobile
- **Click portals** to enter country pavilions
- **Click garments** to view details
- **Use navigation bar** at bottom for quick access
- **Orbit controls** for camera movement

### VR Mode
- Click "Enter VR" button (requires WebXR-compatible headset)
- Point and click to interact
- Teleport through portals

## Gaussian Splat Environments

The exhibition supports **3D Gaussian Splatting** for photorealistic environments. Instead of procedural geometry, you can use captured real-world spaces.

### Capture Tools
- **Polycam** (iOS/Android) - Easy phone capture
- **Luma AI** - Web-based capture from video
- **Nerfstudio** - Professional capture pipeline
- **Reality Capture** - Photogrammetry + splats

### Adding Splat Environments

1. **Capture the space** using one of the tools above
2. **Export as `.splat` or `.ply`** format
3. **Place in the splats directory:**
   ```
   public/assets/splats/hub.splat      # Central courtyard
   public/assets/splats/sa.splat       # South Africa pavilion
   public/assets/splats/ng.splat       # Nigeria pavilion
   public/assets/splats/ci.splat       # Côte d'Ivoire pavilion
   public/assets/splats/ke.splat       # Kenya pavilion
   public/assets/splats/et.splat       # Ethiopia pavilion
   public/assets/splats/gh.splat       # Ghana pavilion
   public/assets/splats/ml.splat       # Mali pavilion
   ```

### Splat Specifications
- **File size**: Keep under 50MB per splat for web performance
- **Format**: `.splat` (preferred) or `.ply`
- **Resolution**: Higher quality = larger file, balance for your target devices
- **Alignment**: Position splat so the floor is at Y=0

### Customizing Splat Transform

Edit `src/systems/SplatEnvironment.ts` or configure in code:

```typescript
app.setSplatForEnvironment('hub', '/assets/splats/custom-hub.splat', {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 180, z: 0 },  // degrees
  scale: 1.5
});
```

### Fallback Behavior
- If a splat file doesn't exist, procedural geometry is used automatically
- Splats can be toggled on/off for debugging
- Each room can mix splat environment with procedural garment pods

## Performance Optimization

The exhibition uses several techniques for smooth performance:

1. **Lazy Loading** - Assets load only when entering a room
2. **Asset Caching** - Loaded assets are cached for instant revisits
3. **Room Unloading** - Previous room assets are unloaded to free memory
4. **Texture Atlases** - Shared materials reduce draw calls
5. **LOD System** (future) - Level of detail based on distance

## Browser Support

- Chrome 90+ (recommended)
- Firefox 88+
- Safari 15+
- Edge 90+
- Quest Browser (VR)

## License

Copyright © 2026 Fashion Institute of Technology. All rights reserved.

## Credits

- **Written by:** Dr. Jennifer Lee, Ph.D. (Fashion Business Management, FIT)
- **Collaborating Curator:** Dr. Elizabeth Way, Ph.D. (The Museum at FIT)
- **Architectural Inspiration:** Museum of West African Art (MOWAA), Benin City
- **Development:** Windsurf AI-assisted development
