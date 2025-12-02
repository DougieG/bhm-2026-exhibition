// ============================================
// Asset Loader - Lazy Loading System
// ============================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { CountryCode, GarmentAsset } from '../types';

export class AssetLoader {
  private gltfLoader: GLTFLoader;
  private textureLoader: THREE.TextureLoader;
  private modelCache: Map<string, THREE.Group> = new Map();
  private textureCache: Map<string, THREE.Texture> = new Map();
  private videoCache: Map<string, HTMLVideoElement> = new Map();
  private loadingPromises: Map<string, Promise<unknown>> = new Map();

  constructor() {
    // Setup GLTF loader with Draco compression support
    this.gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    this.gltfLoader.setDRACOLoader(dracoLoader);

    this.textureLoader = new THREE.TextureLoader();
  }

  // ============================================
  // MODEL LOADING
  // ============================================
  async loadModel(path: string): Promise<THREE.Group> {
    // Return cached model if available
    if (this.modelCache.has(path)) {
      return this.modelCache.get(path)!.clone();
    }

    // Return existing promise if already loading
    if (this.loadingPromises.has(path)) {
      await this.loadingPromises.get(path);
      return this.modelCache.get(path)!.clone();
    }

    // Load new model
    const loadPromise = new Promise<THREE.Group>((resolve, reject) => {
      this.gltfLoader.load(
        path,
        (gltf) => {
          const model = gltf.scene;
          model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          this.modelCache.set(path, model);
          resolve(model.clone());
        },
        undefined,
        (error) => {
          console.error(`Failed to load model: ${path}`, error);
          reject(error);
        }
      );
    });

    this.loadingPromises.set(path, loadPromise);
    return loadPromise;
  }

  // ============================================
  // TEXTURE/POSTER LOADING
  // ============================================
  async loadTexture(path: string): Promise<THREE.Texture> {
    if (this.textureCache.has(path)) {
      return this.textureCache.get(path)!;
    }

    if (this.loadingPromises.has(path)) {
      await this.loadingPromises.get(path);
      return this.textureCache.get(path)!;
    }

    const loadPromise = new Promise<THREE.Texture>((resolve, reject) => {
      this.textureLoader.load(
        path,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          this.textureCache.set(path, texture);
          resolve(texture);
        },
        undefined,
        (error) => {
          console.error(`Failed to load texture: ${path}`, error);
          reject(error);
        }
      );
    });

    this.loadingPromises.set(path, loadPromise);
    return loadPromise;
  }

  // ============================================
  // VIDEO LOADING
  // ============================================
  async loadVideo(path: string): Promise<HTMLVideoElement> {
    if (this.videoCache.has(path)) {
      return this.videoCache.get(path)!;
    }

    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.src = path;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.crossOrigin = 'anonymous';
      
      video.onloadeddata = () => {
        this.videoCache.set(path, video);
        resolve(video);
      };
      
      video.onerror = () => {
        console.error(`Failed to load video: ${path}`);
        reject(new Error(`Failed to load video: ${path}`));
      };

      video.load();
    });
  }

  // ============================================
  // BATCH LOADING FOR ROOMS
  // ============================================
  async loadRoomAssets(garments: GarmentAsset[], onProgress?: (loaded: number, total: number) => void): Promise<void> {
    const total = garments.length * 2; // posters + models (videos load on demand)
    let loaded = 0;

    // Load posters first (faster, provides immediate visual feedback)
    const posterPromises = garments.map(async (garment) => {
      try {
        await this.loadTexture(garment.posterPath);
        loaded++;
        onProgress?.(loaded, total);
      } catch {
        console.warn(`Poster not found: ${garment.posterPath}`);
        loaded++;
        onProgress?.(loaded, total);
      }
    });

    await Promise.all(posterPromises);

    // Then load 3D models
    const modelPromises = garments.map(async (garment) => {
      try {
        await this.loadModel(garment.modelPath);
        loaded++;
        onProgress?.(loaded, total);
      } catch {
        console.warn(`Model not found: ${garment.modelPath}`);
        loaded++;
        onProgress?.(loaded, total);
      }
    });

    await Promise.all(modelPromises);
  }

  // ============================================
  // CLEANUP
  // ============================================
  unloadRoom(countryCode: CountryCode): void {
    // Remove assets for a specific country from cache
    const prefix = `/assets/models/${countryCode}/`;
    const posterPrefix = `/assets/posters/${countryCode}/`;
    const videoPrefix = `/assets/videos/${countryCode}/`;

    this.modelCache.forEach((model, path) => {
      if (path.startsWith(prefix)) {
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach(m => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        this.modelCache.delete(path);
      }
    });

    this.textureCache.forEach((texture, path) => {
      if (path.startsWith(posterPrefix)) {
        texture.dispose();
        this.textureCache.delete(path);
      }
    });

    this.videoCache.forEach((video, path) => {
      if (path.startsWith(videoPrefix)) {
        video.pause();
        video.src = '';
        this.videoCache.delete(path);
      }
    });
  }

  // Get cached assets
  getCachedModel(path: string): THREE.Group | undefined {
    return this.modelCache.get(path)?.clone();
  }

  getCachedTexture(path: string): THREE.Texture | undefined {
    return this.textureCache.get(path);
  }

  getCachedVideo(path: string): HTMLVideoElement | undefined {
    return this.videoCache.get(path);
  }
}

// Singleton instance
export const assetLoader = new AssetLoader();
