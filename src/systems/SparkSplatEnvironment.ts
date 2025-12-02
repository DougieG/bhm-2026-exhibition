/**
 * SparkSplatEnvironment - Gaussian Splat environment using Spark JS
 * https://sparkjs.dev/
 * 
 * Much simpler integration with Three.js - SplatMesh works like any other mesh
 */

import * as THREE from 'three';
import { SplatMesh } from '@sparkjsdev/spark';
import type { CountryCode } from '../types';

export interface SplatConfig {
  path: string;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: number;
}

export class SparkSplatEnvironment {
  private scene: THREE.Scene;
  private splatMeshes: Map<string, THREE.Object3D> = new Map();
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

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    console.log('[Spark] SparkSplatEnvironment initialized');
  }

  /**
   * Set splat configuration for an environment
   */
  setSplatConfig(environment: CountryCode | 'hub', config: SplatConfig): void {
    this.splatConfigs[environment] = config;
    console.log(`[Spark] Config set for ${environment}:`, config.path);
  }

  /**
   * Check if a splat is configured for an environment
   */
  hasSplat(environment: CountryCode | 'hub'): boolean {
    return this.splatConfigs[environment] !== null;
  }

  /**
   * Load and display a splat for the specified environment
   */
  async loadSplat(
    environment: CountryCode | 'hub',
    onProgress?: (percent: number) => void
  ): Promise<boolean> {
    const config = this.splatConfigs[environment];
    if (!config) {
      console.warn(`[Spark] No splat config for ${environment}`);
      return false;
    }

    // Return existing if already loaded
    if (this.splatMeshes.has(environment)) {
      this.showSplat(environment);
      return true;
    }

    this.isLoading = true;
    console.log(`[Spark] Loading splat: ${config.path}`);
    onProgress?.(0);

    try {
      // Create SplatMesh - it handles loading automatically
      const splatMesh = new SplatMesh({ url: config.path });
      
      // Apply transforms
      const pos = config.position || { x: 0, y: 0, z: 0 };
      const rot = config.rotation || { x: 0, y: 0, z: 0 };
      const scale = config.scale || 1;

      splatMesh.position.set(pos.x, pos.y, pos.z);
      splatMesh.rotation.set(
        THREE.MathUtils.degToRad(rot.x),
        THREE.MathUtils.degToRad(rot.y),
        THREE.MathUtils.degToRad(rot.z)
      );
      splatMesh.scale.setScalar(scale);

      // Add to scene
      this.scene.add(splatMesh);
      this.splatMeshes.set(environment, splatMesh);
      this.currentSplat = environment;

      console.log(`[Spark] Splat added to scene for ${environment}`);
      console.log(`[Spark] Position: ${pos.x}, ${pos.y}, ${pos.z}`);
      console.log(`[Spark] Scale: ${scale}`);
      
      onProgress?.(100);
      this.isLoading = false;
      return true;

    } catch (error) {
      console.error(`[Spark] Failed to load splat for ${environment}:`, error);
      this.isLoading = false;
      return false;
    }
  }

  /**
   * Show a specific splat, hide others
   */
  showSplat(environment: CountryCode | 'hub'): void {
    // Hide all splats
    this.splatMeshes.forEach((mesh, key) => {
      mesh.visible = key === environment;
    });
    this.currentSplat = environment;
  }

  /**
   * Hide all splats
   */
  hideAll(): void {
    this.splatMeshes.forEach(mesh => {
      mesh.visible = false;
    });
    this.currentSplat = null;
  }

  /**
   * Unload a specific splat to free memory
   */
  unloadSplat(environment: CountryCode | 'hub'): void {
    const mesh = this.splatMeshes.get(environment);
    if (mesh) {
      this.scene.remove(mesh);
      // Dispose geometry and material if available
      if ((mesh as THREE.Mesh).geometry) {
        (mesh as THREE.Mesh).geometry.dispose();
      }
      this.splatMeshes.delete(environment);
      console.log(`[Spark] Unloaded splat for ${environment}`);
    }
  }

  /**
   * Unload all splats
   */
  unloadAll(): void {
    this.splatMeshes.forEach((_, key) => {
      this.unloadSplat(key as CountryCode | 'hub');
    });
  }

  /**
   * Get loading state
   */
  isCurrentlyLoading(): boolean {
    return this.isLoading;
  }

  /**
   * Get current splat
   */
  getCurrentSplat(): string | null {
    return this.currentSplat;
  }

  /**
   * Get the splat mesh for an environment (for debug panel)
   */
  getSplatMesh(environment: CountryCode | 'hub'): THREE.Object3D | null {
    return this.splatMeshes.get(environment) || null;
  }

  /**
   * Update - called in animation loop (may be needed for some splat features)
   */
  update(): void {
    // Spark handles updates internally, but hook available for future use
  }
}

// Helper to create default configs
export function createDefaultSplatConfigs(): Record<CountryCode | 'hub', SplatConfig | null> {
  return {
    hub: null,
    sa: null,
    ng: null,
    ci: null,
    ke: null,
    et: null,
    gh: null,
    ml: null,
  };
}
