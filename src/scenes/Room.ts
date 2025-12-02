// ============================================
// Country Room - Pavilion Scene
// ============================================

import * as THREE from 'three';
import type { SceneManager } from '../core/SceneManager';
import type { RoomConfig } from '../types';
import { GarmentPod } from '../components/GarmentPod';
import { assetLoader } from '../core/AssetLoader';

export class Room {
  private config: RoomConfig;
  private garmentPods: GarmentPod[] = [];
  private isLoaded: boolean = false;
  private proceduralGroup: THREE.Group; // Procedural geometry (hide when splat loads)
  
  public group: THREE.Group;
  public onBackToHub?: () => void;

  constructor(sceneManager: SceneManager, config: RoomConfig) {
    this.config = config;
    
    // Create room group
    this.group = sceneManager.createRoomGroup(config.code);
    
    // Create procedural environment group
    this.proceduralGroup = new THREE.Group();
    this.proceduralGroup.name = `room_${config.code}_procedural`;
    this.group.add(this.proceduralGroup);
    
    this.build();
  }

  private build(): void {
    // Create procedural room shell (walls, floor, ceiling) - can be hidden when splat loads
    this.createRoomShell();
    
    // Create back-to-hub portal (always visible)
    this.createBackPortal();
    
    // Create garment pods layout (always visible)
    this.layoutGarmentPods();
    
    // Add room-specific decorative elements (part of procedural)
    this.addDecorations();
  }

  private createRoomShell(): void {
    const shellGroup = this.proceduralGroup; // Add to procedural group
    shellGroup.name = `room_shell_${this.config.code}`;

    // Floor
    const floorGeometry = new THREE.PlaneGeometry(30, 30);
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.config.palette[2] || '#c4a574'),
      roughness: 0.8,
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    shellGroup.add(floor);

    // Walls - create a rectangular room
    const wallHeight = 6;
    const wallLength = 30;
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.config.palette[0] || '#d4a574'),
      roughness: 0.9,
      side: THREE.DoubleSide,
    });

    // Back wall
    const backWallGeometry = new THREE.PlaneGeometry(wallLength, wallHeight);
    const backWall = new THREE.Mesh(backWallGeometry, wallMaterial);
    backWall.position.set(0, wallHeight / 2, -15);
    backWall.receiveShadow = true;
    shellGroup.add(backWall);

    // Side walls
    const sideWallGeometry = new THREE.PlaneGeometry(wallLength, wallHeight);
    
    const leftWall = new THREE.Mesh(sideWallGeometry, wallMaterial);
    leftWall.position.set(-15, wallHeight / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    shellGroup.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeometry, wallMaterial);
    rightWall.position.set(15, wallHeight / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    shellGroup.add(rightWall);

    // Ceiling with slatted light pattern
    this.createCeiling(shellGroup, wallHeight);

    // Add room title
    this.createRoomTitle(shellGroup);
    
    // Note: shellGroup is proceduralGroup which was already added in constructor
  }

  private createCeiling(parent: THREE.Group, height: number): void {
    // Create slatted ceiling pattern matching hub design
    const ceilingGroup = new THREE.Group();
    ceilingGroup.name = 'ceiling';
    ceilingGroup.position.y = height;

    const slats = 15;
    const slatWidth = 0.2;
    const slatSpacing = 2;

    const slatGeometry = new THREE.BoxGeometry(28, 0.15, slatWidth);
    const slatMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b7355,
      roughness: 0.8,
    });

    for (let i = 0; i < slats; i++) {
      const slat = new THREE.Mesh(slatGeometry, slatMaterial);
      slat.position.z = (i - slats / 2) * slatSpacing;
      slat.castShadow = true;
      ceilingGroup.add(slat);
    }

    parent.add(ceilingGroup);
  }

  private createRoomTitle(parent: THREE.Group): void {
    // Create room title panel on back wall
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 1024;
    canvas.height = 256;

    // Background matching wall
    ctx.fillStyle = this.config.palette[0] || '#d4a574';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Country name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(this.config.name, canvas.width / 2, 90);

    // Theme subtitle
    ctx.font = '32px Arial';
    ctx.fillStyle = '#eeeeee';
    const words = this.config.theme.split(' ');
    let line = '';
    let y = 150;
    
    words.forEach(word => {
      const testLine = line + word + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > 900 && line !== '') {
        ctx.fillText(line.trim(), canvas.width / 2, y);
        line = word + ' ';
        y += 40;
      } else {
        line = testLine;
      }
    });
    ctx.fillText(line.trim(), canvas.width / 2, y);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const geometry = new THREE.PlaneGeometry(8, 2);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, 4.5, -14.9);
    parent.add(mesh);
  }

  private createBackPortal(): void {
    // Portal back to hub
    const portalGroup = new THREE.Group();
    portalGroup.name = 'back_portal';
    portalGroup.position.set(0, 0, 12);

    // Frame
    const frameWidth = 3;
    const frameHeight = 3.5;

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0xb97a56,
      roughness: 0.7,
    });

    // Pillars
    const pillarGeometry = new THREE.BoxGeometry(0.3, frameHeight, 0.3);
    const leftPillar = new THREE.Mesh(pillarGeometry, frameMaterial);
    leftPillar.position.set(-frameWidth / 2, frameHeight / 2, 0);
    portalGroup.add(leftPillar);

    const rightPillar = new THREE.Mesh(pillarGeometry, frameMaterial);
    rightPillar.position.set(frameWidth / 2, frameHeight / 2, 0);
    portalGroup.add(rightPillar);

    // Top
    const topGeometry = new THREE.BoxGeometry(frameWidth + 0.3, 0.4, 0.3);
    const top = new THREE.Mesh(topGeometry, frameMaterial);
    top.position.set(0, frameHeight, 0);
    portalGroup.add(top);

    // Portal surface
    const portalGeometry = new THREE.PlaneGeometry(frameWidth - 0.3, frameHeight - 0.4);
    const portalMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f0e6,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9,
    });
    const portal = new THREE.Mesh(portalGeometry, portalMaterial);
    portal.position.set(0, frameHeight / 2 + 0.2, -0.1);
    portal.userData = { type: 'backPortal', clickable: true };
    portalGroup.add(portal);

    // Label
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const ctx = labelCanvas.getContext('2d')!;
    ctx.fillStyle = '#b97a56';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('← Back to Hub', 128, 42);

    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    const labelGeometry = new THREE.PlaneGeometry(1.5, 0.4);
    const labelMaterial = new THREE.MeshBasicMaterial({ map: labelTexture });
    const label = new THREE.Mesh(labelGeometry, labelMaterial);
    label.position.set(0, frameHeight + 0.5, 0);
    portalGroup.add(label);

    this.group.add(portalGroup);
  }

  private layoutGarmentPods(): void {
    const garments = this.config.garments;
    const podsGroup = new THREE.Group();
    podsGroup.name = `garment_pods_${this.config.code}`;

    // Calculate layout based on number of garments
    const count = garments.length;
    const cols = Math.min(count, 4);
    const rows = Math.ceil(count / cols);
    const spacingX = 5;
    const spacingZ = 5;
    const startX = -((cols - 1) * spacingX) / 2;
    const startZ = -((rows - 1) * spacingZ) / 2 - 2;

    garments.forEach((garment, index) => {
      const pod = new GarmentPod(garment, {
        onModelClick: () => this.handleModelClick(garment.id),
        onPosterClick: () => this.handlePosterClick(garment.id),
        onVideoClick: () => this.handleVideoClick(garment.id),
      });

      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = startX + col * spacingX;
      const z = startZ + row * spacingZ;

      pod.group.position.set(x, 0, z);
      this.garmentPods.push(pod);
      podsGroup.add(pod.group);
    });

    this.group.add(podsGroup);
  }

  private addDecorations(): void {
    // Add country-specific decorative elements
    const decorGroup = new THREE.Group();
    decorGroup.name = 'decorations';

    // Accent lighting based on palette
    const accentColor = new THREE.Color(this.config.palette[1] || '#ffffff');
    
    // Spotlights on garment pods
    this.garmentPods.forEach((pod) => {
      const spotlight = new THREE.SpotLight(accentColor, 0.5, 10, Math.PI / 6, 0.5);
      spotlight.position.copy(pod.group.position);
      spotlight.position.y = 5;
      spotlight.target = pod.group;
      spotlight.castShadow = true;
      decorGroup.add(spotlight);
    });

    this.group.add(decorGroup);
  }

  // ============================================
  // ASSET LOADING
  // ============================================
  async load(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    if (this.isLoaded) return;

    // Load all garment pod assets
    await assetLoader.loadRoomAssets(this.config.garments, onProgress);

    // Apply loaded assets to pods
    for (const pod of this.garmentPods) {
      await pod.loadAssets();
    }

    this.isLoaded = true;
  }

  unload(): void {
    assetLoader.unloadRoom(this.config.code);
    this.garmentPods.forEach(pod => pod.dispose());
    this.isLoaded = false;
  }

  // ============================================
  // INTERACTION HANDLERS
  // ============================================
  private handleModelClick(garmentId: string): void {
    console.log(`Model clicked: ${garmentId}`);
    // Emit event or handle inspection mode
  }

  private handlePosterClick(garmentId: string): void {
    console.log(`Poster clicked: ${garmentId}`);
    // Open enlarged poster view
  }

  private handleVideoClick(garmentId: string): void {
    console.log(`Video clicked: ${garmentId}`);
    const pod = this.garmentPods.find(p => p.garment.id === garmentId);
    if (pod) {
      pod.loadVideo().then(() => pod.playVideo());
    }
  }

  // ============================================
  // UPDATE LOOP
  // ============================================
  update(delta: number): void {
    this.garmentPods.forEach(pod => pod.update(delta));
  }

  getClickableObjects(): THREE.Object3D[] {
    const clickables: THREE.Object3D[] = [];
    
    // Back portal
    this.group.traverse(child => {
      if (child.userData.type === 'backPortal') {
        clickables.push(child);
      }
    });

    // Garment pod clickables
    this.garmentPods.forEach(pod => {
      clickables.push(...pod.getClickableObjects());
    });

    return clickables;
  }

  highlightPod(garmentId: string | null): void {
    this.garmentPods.forEach(pod => {
      pod.setHighlight(pod.garment.id === garmentId);
    });
  }

  dispose(): void {
    this.garmentPods.forEach(pod => pod.dispose());
    this.garmentPods = [];
  }

  /**
   * Show or hide the procedural environment geometry
   * Used when Gaussian Splat environment loads/unloads
   */
  setProceduralVisible(visible: boolean): void {
    this.proceduralGroup.visible = visible;
  }

  /**
   * Get the main group for this room (for debug panel)
   */
  getGroup(): THREE.Group {
    return this.group;
  }

  /**
   * Get the procedural geometry group (for debug panel)
   */
  getProceduralGroup(): THREE.Group {
    return this.proceduralGroup;
  }
}
