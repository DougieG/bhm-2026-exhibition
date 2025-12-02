// ============================================
// Garment Pod - Individual Display Unit
// ============================================

import * as THREE from 'three';
import type { GarmentAsset } from '../types';
import { assetLoader } from '../core/AssetLoader';

export interface GarmentPodEvents {
  onModelClick?: (garment: GarmentAsset) => void;
  onPosterClick?: (garment: GarmentAsset) => void;
  onVideoClick?: (garment: GarmentAsset) => void;
}

export class GarmentPod {
  public group: THREE.Group;
  public garment: GarmentAsset;
  
  private modelContainer: THREE.Group;
  private posterMesh: THREE.Mesh | null = null;
  private videoMesh: THREE.Mesh | null = null;
  private videoTexture: THREE.VideoTexture | null = null;
  private labelMesh: THREE.Mesh;
  
  private isHighlighted: boolean = false;
  private isModelLoaded: boolean = false;
  private rotationSpeed: number = 0.3;
  public events: GarmentPodEvents;

  constructor(garment: GarmentAsset, events: GarmentPodEvents = {}) {
    this.garment = garment;
    this.events = events;
    this.group = new THREE.Group();
    this.group.name = `pod_${garment.id}`;
    this.group.userData = { type: 'garmentPod', garmentId: garment.id };

    this.modelContainer = new THREE.Group();
    this.modelContainer.name = 'model_container';
    
    this.labelMesh = this.createLabel();
    
    this.build();
  }

  private build(): void {
    // Create pedestal/platform
    this.createPedestal();
    
    // Add model container (will hold GLB when loaded)
    this.modelContainer.position.y = 0.8;
    this.group.add(this.modelContainer);
    
    // Add label
    this.labelMesh.position.set(0, 0.1, 1.2);
    this.group.add(this.labelMesh);
    
    // Create poster display stand
    this.createPosterStand();
    
    // Create video screen placeholder
    this.createVideoScreen();
    
    // Add placeholder cube until model loads
    this.createPlaceholder();
  }

  private createPedestal(): void {
    // Circular pedestal
    const pedestalGeometry = new THREE.CylinderGeometry(0.8, 1, 0.15, 32);
    const pedestalMaterial = new THREE.MeshStandardMaterial({
      color: 0xe8ddd0,
      roughness: 0.6,
      metalness: 0.1,
    });
    const pedestal = new THREE.Mesh(pedestalGeometry, pedestalMaterial);
    pedestal.position.y = 0.075;
    pedestal.receiveShadow = true;
    pedestal.castShadow = true;
    this.group.add(pedestal);

    // Inner ring detail
    const ringGeometry = new THREE.RingGeometry(0.6, 0.75, 32);
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0xc4a882,
      roughness: 0.5,
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    this.group.add(ring);
  }

  private createPlaceholder(): void {
    // Simple mannequin-like placeholder
    const placeholderGeometry = new THREE.CapsuleGeometry(0.3, 1.2, 8, 16);
    const placeholderMaterial = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      roughness: 0.8,
      transparent: true,
      opacity: 0.5,
    });
    const placeholder = new THREE.Mesh(placeholderGeometry, placeholderMaterial);
    placeholder.position.y = 0.9;
    placeholder.name = 'placeholder';
    this.modelContainer.add(placeholder);
  }

  private createLabel(): THREE.Mesh {
    // Create title label using canvas
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 512;
    canvas.height = 256;

    // Background
    ctx.fillStyle = '#faf8f5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ID badge
    ctx.fillStyle = '#d4a574';
    ctx.fillRect(0, 0, 80, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.fillText(this.garment.id, 10, 28);

    // Title (wrapped)
    ctx.fillStyle = '#333333';
    ctx.font = 'bold 20px Arial';
    const words = this.garment.title.split(' ');
    let line = '';
    let y = 70;
    const maxWidth = 480;
    
    words.forEach(word => {
      const testLine = line + word + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && line !== '') {
        ctx.fillText(line, 16, y);
        line = word + ' ';
        y += 24;
      } else {
        line = testLine;
      }
    });
    ctx.fillText(line, 16, y);

    // Designer/Period
    ctx.fillStyle = '#666666';
    ctx.font = '16px Arial';
    y += 30;
    if (this.garment.designer) {
      ctx.fillText(this.garment.designer, 16, y);
      y += 20;
    }
    if (this.garment.period) {
      ctx.fillText(this.garment.period, 16, y);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const geometry = new THREE.PlaneGeometry(1.5, 0.75);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.3,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData = { type: 'label', garmentId: this.garment.id };
    
    return mesh;
  }

  private createPosterStand(): void {
    // Stand frame
    const standGroup = new THREE.Group();
    standGroup.name = 'poster_stand';
    standGroup.position.set(-1.5, 0, 0);

    // Pole
    const poleGeometry = new THREE.CylinderGeometry(0.03, 0.03, 2, 8);
    const poleMaterial = new THREE.MeshStandardMaterial({
      color: 0x888888,
      metalness: 0.8,
      roughness: 0.2,
    });
    const pole = new THREE.Mesh(poleGeometry, poleMaterial);
    pole.position.y = 1;
    standGroup.add(pole);

    // Poster placeholder
    const posterGeometry = new THREE.PlaneGeometry(1, 1.4);
    const posterMaterial = new THREE.MeshStandardMaterial({
      color: 0xeeeeee,
      roughness: 0.5,
    });
    this.posterMesh = new THREE.Mesh(posterGeometry, posterMaterial);
    this.posterMesh.position.set(0, 1.5, 0.05);
    this.posterMesh.userData = { 
      type: 'poster', 
      garmentId: this.garment.id,
      clickable: true 
    };
    standGroup.add(this.posterMesh);

    this.group.add(standGroup);
  }

  private createVideoScreen(): void {
    // Video display screen
    const screenGroup = new THREE.Group();
    screenGroup.name = 'video_screen';
    screenGroup.position.set(1.5, 1.2, 0);

    // Frame
    const frameGeometry = new THREE.BoxGeometry(1.4, 1, 0.1);
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.3,
    });
    const frame = new THREE.Mesh(frameGeometry, frameMaterial);
    screenGroup.add(frame);

    // Screen surface
    const screenGeometry = new THREE.PlaneGeometry(1.2, 0.8);
    const screenMaterial = new THREE.MeshBasicMaterial({
      color: 0x222222,
    });
    this.videoMesh = new THREE.Mesh(screenGeometry, screenMaterial);
    this.videoMesh.position.z = 0.06;
    this.videoMesh.userData = { 
      type: 'video', 
      garmentId: this.garment.id,
      clickable: true 
    };
    screenGroup.add(this.videoMesh);

    // Play icon overlay
    const playIcon = this.createPlayIcon();
    playIcon.position.z = 0.07;
    screenGroup.add(playIcon);

    this.group.add(screenGroup);
  }

  private createPlayIcon(): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(40, 30);
    ctx.lineTo(40, 98);
    ctx.lineTo(100, 64);
    ctx.closePath();
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    const geometry = new THREE.PlaneGeometry(0.4, 0.4);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
    });
    
    return new THREE.Mesh(geometry, material);
  }

  // ============================================
  // ASSET LOADING
  // ============================================
  async loadAssets(): Promise<void> {
    // Load poster
    try {
      const posterTexture = await assetLoader.loadTexture(this.garment.posterPath);
      if (this.posterMesh && this.posterMesh.material instanceof THREE.MeshStandardMaterial) {
        this.posterMesh.material.map = posterTexture;
        this.posterMesh.material.needsUpdate = true;
      }
    } catch {
      console.warn(`Poster not found for ${this.garment.id}`);
    }

    // Load 3D model
    try {
      const model = await assetLoader.loadModel(this.garment.modelPath);
      
      // Remove placeholder
      const placeholder = this.modelContainer.getObjectByName('placeholder');
      if (placeholder) {
        this.modelContainer.remove(placeholder);
      }
      
      // Auto-scale and center model
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 1.5 / maxDim;
      model.scale.setScalar(scale);
      
      // Center horizontally
      box.setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      model.position.sub(center);
      model.position.y = size.y * scale / 2;
      
      model.userData = { 
        type: 'model', 
        garmentId: this.garment.id,
        clickable: true 
      };
      
      this.modelContainer.add(model);
      this.isModelLoaded = true;
    } catch {
      console.warn(`Model not found for ${this.garment.id}`);
    }
  }

  async loadVideo(): Promise<void> {
    if (this.videoTexture) return;

    try {
      const video = await assetLoader.loadVideo(this.garment.videoPath);
      this.videoTexture = new THREE.VideoTexture(video);
      this.videoTexture.colorSpace = THREE.SRGBColorSpace;
      
      if (this.videoMesh) {
        this.videoMesh.material = new THREE.MeshBasicMaterial({
          map: this.videoTexture,
        });
      }
    } catch {
      console.warn(`Video not found for ${this.garment.id}`);
    }
  }

  playVideo(): void {
    if (this.videoTexture) {
      const video = this.videoTexture.image as HTMLVideoElement;
      video.play();
    }
  }

  pauseVideo(): void {
    if (this.videoTexture) {
      const video = this.videoTexture.image as HTMLVideoElement;
      video.pause();
    }
  }

  // ============================================
  // INTERACTION
  // ============================================
  setHighlight(highlighted: boolean): void {
    this.isHighlighted = highlighted;
    
    // Visual feedback
    this.group.traverse(child => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        if (child.userData.clickable) {
          child.material.emissive.setHex(highlighted ? 0x222222 : 0x000000);
        }
      }
    });
  }

  // Animation update (call each frame)
  update(delta: number): void {
    // Slow rotation when highlighted
    if (this.isHighlighted && this.isModelLoaded) {
      this.modelContainer.rotation.y += this.rotationSpeed * delta;
    }
  }

  getClickableObjects(): THREE.Object3D[] {
    const clickables: THREE.Object3D[] = [];
    this.group.traverse(child => {
      if (child.userData.clickable) {
        clickables.push(child);
      }
    });
    return clickables;
  }

  dispose(): void {
    this.videoTexture?.dispose();
    this.group.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }
}
