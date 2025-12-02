// ============================================
// Gaussian Splat Environment System
// ============================================

import * as THREE from 'three';
import * as GaussianSplats3D from '@mkkellogg/gaussian-splats-3d';
import type { CountryCode } from '../types';

export interface SplatConfig {
  path: string;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: number;
}

export class SplatEnvironment {
  private viewer: GaussianSplats3D.Viewer | null = null;
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private loadedSplats: Map<string, boolean> = new Map();
  private currentSplat: string | null = null;
  private isLoading: boolean = false;

  // Splat configurations for each environment
  private splatConfigs: Record<CountryCode | 'hub', SplatConfig | null> = {
    hub: null,
    sa: null,
    ng: null,
    ci: null,
    ke: null,
    et: null,
    gh: null,
    ml: null,
  };

  constructor(
    scene: THREE.Scene, 
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.camera = camera;
  }

  // ============================================
  // CONFIGURATION
  // ============================================
  
  /**
   * Set the splat file for a specific environment
   * @param environment - 'hub' or country code
   * @param config - Splat configuration with path and transform
   */
  setSplatConfig(environment: CountryCode | 'hub', config: SplatConfig): void {
    this.splatConfigs[environment] = config;
  }

  /**
   * Configure all splats at once
   */
  setAllSplatConfigs(configs: Partial<Record<CountryCode | 'hub', SplatConfig>>): void {
    Object.entries(configs).forEach(([env, config]) => {
      if (config) {
        this.splatConfigs[env as CountryCode | 'hub'] = config;
      }
    });
  }

  // ============================================
  // LOADING
  // ============================================

  /**
   * Load and display a splat environment
   */
  async loadSplat(
    environment: CountryCode | 'hub',
    onProgress?: (percent: number) => void
  ): Promise<boolean> {
    const config = this.splatConfigs[environment];
    
    if (!config) {
      console.log(`No splat configured for ${environment}, using procedural environment`);
      return false;
    }

    if (this.isLoading) {
      console.warn('Already loading a splat, please wait');
      return false;
    }

    // Unload current splat if different
    if (this.currentSplat && this.currentSplat !== environment) {
      await this.unloadCurrentSplat();
    }

    // Skip if already loaded
    if (this.loadedSplats.get(environment)) {
      this.showSplat(environment);
      return true;
    }

    this.isLoading = true;
    console.log(`[Splat] Starting to load: ${config.path}`);

    try {
      // Create standalone Viewer - let it handle its own rendering
      if (!this.viewer) {
        console.log('[Splat] Creating standalone Viewer...');
        this.viewer = new GaussianSplats3D.Viewer({
          selfDrivenMode: true,  // Viewer handles its own render loop
          useBuiltInControls: true,  // Use viewer's own controls
          gpuAcceleratedSort: true,
          sharedMemoryForWorkers: false,
          integerBasedSort: true,
          halfPrecisionCovariancesOnGPU: true,
          sceneRevealMode: GaussianSplats3D.SceneRevealMode.Instant,
          antialiased: true,
        });
        console.log('[Splat] Standalone Viewer created');
      }

      // Build transform options
      const pos = config.position || { x: 0, y: 0, z: 0 };
      const rot = config.rotation || { x: 0, y: 0, z: 0 };
      const scale = config.scale || 1;

      // Load the splat with transforms
      console.log(`[Splat] Loading scene with scale: ${scale}`);
      await this.viewer.addSplatScene(config.path, {
        splatAlphaRemovalThreshold: 5,
        position: [pos.x, pos.y, pos.z],
        rotation: [
          THREE.MathUtils.degToRad(rot.x),
          THREE.MathUtils.degToRad(rot.y),
          THREE.MathUtils.degToRad(rot.z),
          'XYZ'
        ],
        scale: [scale, scale, scale],
        progressiveLoad: true,
      });

      console.log('[Splat] addSplatScene completed!');
      console.log('[Splat] Viewer in scene:', this.scene.children.includes(this.viewer as unknown as THREE.Object3D));
      console.log('[Splat] Viewer object:', this.viewer);
      console.log('[Splat] Scene children count:', this.scene.children.length);
      
      // Check viewer contents
      const viewerObj = this.viewer as unknown as THREE.Object3D;
      console.log('[Splat] Viewer children:', viewerObj.children.length);
      console.log('[Splat] Viewer visible:', viewerObj.visible);
      console.log('[Splat] Viewer position:', viewerObj.position);
      console.log('[Splat] Viewer scale:', viewerObj.scale);
      
      viewerObj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          // Compute bounding box to find where splats are
          mesh.geometry.computeBoundingBox();
          const box = mesh.geometry.boundingBox;
          if (box) {
            console.log(`[Splat] BBox min: x=${box.min.x.toFixed(2)}, y=${box.min.y.toFixed(2)}, z=${box.min.z.toFixed(2)}`);
            console.log(`[Splat] BBox max: x=${box.max.x.toFixed(2)}, y=${box.max.y.toFixed(2)}, z=${box.max.z.toFixed(2)}`);
            const size = new THREE.Vector3();
            box.getSize(size);
            console.log(`[Splat] Size: ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)}`);
          }
          mesh.frustumCulled = false;
        }
      });
      
      // Log camera position for reference
      const cam = this.camera;
      console.log(`[Splat] Camera pos: x=${cam.position.x.toFixed(2)}, y=${cam.position.y.toFixed(2)}, z=${cam.position.z.toFixed(2)}`);
      console.log(`[Splat] Camera near=${cam.near}, far=${cam.far}`);
      
      this.loadedSplats.set(environment, true);
      this.currentSplat = environment;
      this.isLoading = false;

      console.log(`[Splat] Successfully loaded for ${environment}`);
      return true;

    } catch (error) {
      console.error(`[Splat] Failed to load for ${environment}:`, error);
      this.isLoading = false;
      return false;
    }
  }

  /**
   * Show a previously loaded splat
   */
  private showSplat(environment: CountryCode | 'hub'): void {
    // The viewer manages visibility internally
    // For multi-splat scenarios, we'd need to manage scene indices
    this.currentSplat = environment;
  }

  /**
   * Unload the current splat to free memory
   */
  async unloadCurrentSplat(): Promise<void> {
    if (this.viewer && this.currentSplat) {
      try {
        // Remove from scene and dispose
        this.scene.remove(this.viewer as unknown as THREE.Object3D);
        this.viewer.dispose();
        this.viewer = null;
        this.loadedSplats.clear();
        this.currentSplat = null;
        console.log('[Splat] Unloaded current splat');
      } catch (error) {
        console.error('[Splat] Error unloading:', error);
      }
    }
  }

  // ============================================
  // RENDER LOOP INTEGRATION
  // ============================================

  /**
   * Call this in your animation loop
   * DropInViewer renders automatically with Three.js - no manual update needed
   */
  update(): void {
    // DropInViewer handles its own updates internally
    // No action needed here
  }

  /**
   * Check if a splat is configured for an environment
   */
  hasSplat(environment: CountryCode | 'hub'): boolean {
    return this.splatConfigs[environment] !== null;
  }

  /**
   * Check if currently loading
   */
  getIsLoading(): boolean {
    return this.isLoading;
  }

  /**
   * Get current active splat
   */
  getCurrentSplat(): string | null {
    return this.currentSplat;
  }

  // ============================================
  // CLEANUP
  // ============================================

  dispose(): void {
    if (this.viewer) {
      this.viewer.dispose();
      this.viewer = null;
    }
    this.loadedSplats.clear();
    this.currentSplat = null;
  }
}

// ============================================
// HELPER: Generate default splat paths
// ============================================
export function getDefaultSplatPath(environment: CountryCode | 'hub'): string {
  return `/assets/splats/${environment}.splat`;
}

export function createDefaultSplatConfigs(): Partial<Record<CountryCode | 'hub', SplatConfig>> {
  return {
    hub: {
      path: getDefaultSplatPath('hub'),
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    sa: {
      path: getDefaultSplatPath('sa'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    ng: {
      path: getDefaultSplatPath('ng'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    ci: {
      path: getDefaultSplatPath('ci'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    ke: {
      path: getDefaultSplatPath('ke'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    et: {
      path: getDefaultSplatPath('et'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    gh: {
      path: getDefaultSplatPath('gh'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
    ml: {
      path: getDefaultSplatPath('ml'),
      position: { x: 0, y: 0, z: 0 },
      scale: 1,
    },
  };
}
