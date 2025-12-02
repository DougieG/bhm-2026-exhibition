// ============================================
// Black History Month 2026 Virtual Exhibition
// Type Definitions
// ============================================

export type CountryCode = 'sa' | 'ng' | 'ci' | 'ke' | 'et' | 'gh' | 'ml';

export interface GarmentAsset {
  id: string;
  title: string;
  designer?: string;
  period?: string;
  type?: string;
  notes?: string;
  illustrator?: string;
  components?: string;
  modelPath: string;
  posterPath: string;
  videoPath: string;
  /** CLO-SET 3D viewer embed URL */
  cloSetEmbedUrl?: string;
}

export interface RoomConfig {
  id: string;
  code: CountryCode;
  name: string;
  theme: string;
  palette: string[];
  moodDescription: string;
  garments: GarmentAsset[];
}

export interface PortalConfig {
  id: string;
  targetRoom: CountryCode | 'hub';
  position: { x: number; y: number; z: number };
  rotation: number;
  label: string;
}

export interface SceneState {
  currentRoom: CountryCode | 'hub';
  loadedRooms: Set<CountryCode | 'hub'>;
  activeGarment: string | null;
  isTransitioning: boolean;
}

export interface PlayerState {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number };
  isInVR: boolean;
}

export type InteractionMode = 'walk' | 'inspect' | 'video';

export interface GarmentPodState {
  isHighlighted: boolean;
  isModelLoaded: boolean;
  isPosterLoaded: boolean;
  isVideoLoaded: boolean;
  isVideoPlaying: boolean;
}
