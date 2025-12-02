// ============================================
// Hub Scene - Central Courtyard
// ============================================

import * as THREE from 'three';
import type { SceneManager } from '../core/SceneManager';
import type { CountryCode } from '../types';
import { roomConfigs, COUNTRY_CODES } from '../data/manifest';

// Portal configuration with positions around the hub
const PORTAL_POSITIONS: Record<CountryCode, { angle: number; label: string }> = {
  sa: { angle: 0, label: 'South Africa' },
  ng: { angle: Math.PI * 2 / 7, label: 'Nigeria' },
  ci: { angle: Math.PI * 4 / 7, label: "Côte d'Ivoire" },
  ke: { angle: Math.PI * 6 / 7, label: 'Kenya' },
  et: { angle: Math.PI * 8 / 7, label: 'Ethiopia' },
  gh: { angle: Math.PI * 10 / 7, label: 'Ghana' },
  ml: { angle: Math.PI * 12 / 7, label: 'Mali' },
};

export class Hub {
  private sceneManager: SceneManager;
  private portals: Map<CountryCode, THREE.Group> = new Map();
  private portalMeshes: THREE.Mesh[] = [];
  private proceduralGroup: THREE.Group; // Group for procedural geometry (hide when splat loads)
  
  // Individual components for editor manipulation
  private signageGroup: THREE.Group | null = null;
  private portalsGroup: THREE.Group | null = null;
  private centralPlinth: THREE.Group | null = null;
  private floor: THREE.Mesh | null = null;
  private walls: THREE.Group | null = null;
  private skylight: THREE.Group | null = null;
  
  public onPortalClick?: (countryCode: CountryCode) => void;

  constructor(sceneManager: SceneManager) {
    this.sceneManager = sceneManager;
    this.proceduralGroup = new THREE.Group();
    this.proceduralGroup.name = 'hub_procedural';
    this.proceduralGroup.position.y = -1; // Lower procedural geometry
    this.sceneManager.hubGroup.add(this.proceduralGroup);
    this.build();
  }

  private build(): void {
    const hubGroup = this.sceneManager.hubGroup;

    // Create procedural environment (can be hidden when splat loads)
    this.createFloor(this.proceduralGroup);
    this.createCentralPlinth(this.proceduralGroup);
    this.createWalls(this.proceduralGroup);
    this.createSkylight(this.proceduralGroup);
    
    // Create signage and portals (always visible, not part of splat)
    this.createIntroSignage(hubGroup);
    this.createPortals(hubGroup);
  }

  private createFloor(parent: THREE.Group): void {
    // Main floor - terracotta colored
    const floorGeometry = new THREE.CircleGeometry(25, 64);
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0xb97a56, // Terracotta
      roughness: 0.8,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    floor.name = 'floor_terracotta';
    this.floor = floor; // Store reference
    parent.add(floor);

    // Decorative ring patterns
    for (let i = 1; i <= 3; i++) {
      const ringGeometry = new THREE.RingGeometry(i * 5 - 0.2, i * 5, 64);
      const ringMaterial = new THREE.MeshStandardMaterial({
        color: 0x8b5a3c,
        roughness: 0.9,
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      parent.add(ring);
    }
  }

  private createCentralPlinth(parent: THREE.Group): void {
    // Central raised platform inspired by MOWAA
    const plinthGroup = new THREE.Group();
    plinthGroup.name = 'central_plinth';

    // Base cylinder
    const baseGeometry = new THREE.CylinderGeometry(3, 3.5, 0.6, 32);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0xa0826d,
      roughness: 0.7,
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = 0.3;
    base.castShadow = true;
    base.receiveShadow = true;
    plinthGroup.add(base);

    // Top surface
    const topGeometry = new THREE.CylinderGeometry(2.8, 3, 0.15, 32);
    const topMaterial = new THREE.MeshStandardMaterial({
      color: 0xc4a882,
      roughness: 0.5,
    });
    const top = new THREE.Mesh(topGeometry, topMaterial);
    top.position.y = 0.7;
    top.castShadow = true;
    plinthGroup.add(top);

    // Exhibition title on the plinth (placeholder)
    const titleGroup = this.createTextPanel(
      "AFRICA'S FASHION HERITAGE",
      0.4,
      0xffffff,
      0x333333
    );
    titleGroup.position.set(0, 1.2, 0);
    titleGroup.rotation.y = Math.PI / 4;
    plinthGroup.add(titleGroup);

    this.centralPlinth = plinthGroup; // Store reference
    parent.add(plinthGroup);
  }

  private createWalls(parent: THREE.Group): void {
    const wallGroup = new THREE.Group();
    wallGroup.name = 'walls_carved';

    // Create curved wall segments between portals
    const wallRadius = 22;
    const wallHeight = 8;
    const segments = 7;
    const segmentAngle = (Math.PI * 2) / segments;

    for (let i = 0; i < segments; i++) {
      const startAngle = i * segmentAngle + segmentAngle * 0.15;
      const endAngle = (i + 1) * segmentAngle - segmentAngle * 0.15;
      
      // Create curved wall segment
      const wallGeometry = new THREE.CylinderGeometry(
        wallRadius, wallRadius, wallHeight,
        16, 1, true,
        startAngle, endAngle - startAngle
      );
      
      const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0xd4a574, // Rammed earth color
        roughness: 0.9,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      
      const wall = new THREE.Mesh(wallGeometry, wallMaterial);
      wall.position.y = wallHeight / 2;
      wall.castShadow = true;
      wall.receiveShadow = true;
      wallGroup.add(wall);
    }

    this.walls = wallGroup; // Store reference
    parent.add(wallGroup);
  }

  private createSkylight(parent: THREE.Group): void {
    const skylightGroup = new THREE.Group();
    skylightGroup.name = 'skylight_grid';
    skylightGroup.position.y = 10;

    // Create slatted ceiling pattern
    const slats = 20;
    const slatWidth = 0.3;
    const slatSpacing = 2;
    const slatLength = 40;

    const slatGeometry = new THREE.BoxGeometry(slatLength, 0.2, slatWidth);
    const slatMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b7355,
      roughness: 0.8,
    });

    for (let i = 0; i < slats; i++) {
      const slat = new THREE.Mesh(slatGeometry, slatMaterial);
      slat.position.z = (i - slats / 2) * slatSpacing;
      slat.castShadow = true;
      skylightGroup.add(slat);
    }

    this.skylight = skylightGroup; // Store reference
    parent.add(skylightGroup);
  }

  private createIntroSignage(parent: THREE.Group): void {
    // Main intro panel
    const signageGroup = new THREE.Group();
    signageGroup.name = 'signage_intro_panel';
    signageGroup.position.set(0, 2, -8);

    // Panel background
    const panelGeometry = new THREE.PlaneGeometry(6, 3);
    const panelMaterial = new THREE.MeshStandardMaterial({
      color: 0xfaf8f5,
      roughness: 0.3,
    });
    const panel = new THREE.Mesh(panelGeometry, panelMaterial);
    panel.castShadow = true;
    signageGroup.add(panel);

    // Title text (simplified - would use TextGeometry or canvas in production)
    const titlePanel = this.createTextPanel(
      'Black History Month 2026',
      0.3,
      0xffffff,
      0xd4a5a5
    );
    titlePanel.position.set(0, 0.8, 0.1);
    signageGroup.add(titlePanel);

    // Subtitle
    const subtitlePanel = this.createTextPanel(
      'Curated by Dr. Jennifer Lee & Dr. Elizabeth Way',
      0.12,
      0xffffff,
      0x666666
    );
    subtitlePanel.position.set(0, 0.2, 0.1);
    signageGroup.add(subtitlePanel);

    this.signageGroup = signageGroup; // Store reference
    parent.add(signageGroup);
  }

  private createPortals(parent: THREE.Group): void {
    const portalsGroup = new THREE.Group();
    portalsGroup.name = 'portals';

    const portalRadius = 18;

    COUNTRY_CODES.forEach((code) => {
      const config = PORTAL_POSITIONS[code];
      const roomConfig = roomConfigs[code];
      
      const portal = this.createPortal(code, roomConfig.name, roomConfig.palette[0]);
      
      // Position around the hub
      const x = Math.sin(config.angle) * portalRadius;
      const z = Math.cos(config.angle) * portalRadius;
      portal.position.set(x, 0, z);
      portal.rotation.y = -config.angle + Math.PI;
      
      this.portals.set(code, portal);
      portalsGroup.add(portal);
    });

    this.portalsGroup = portalsGroup; // Store reference
    parent.add(portalsGroup);
  }

  private createPortal(code: CountryCode, label: string, accentColor: string): THREE.Group {
    const portalGroup = new THREE.Group();
    portalGroup.name = `portal_${code}`;
    portalGroup.userData = { type: 'portal', countryCode: code };

    // Portal frame - archway style
    const frameWidth = 3;
    const frameHeight = 4;
    const frameDepth = 0.5;

    // Left pillar
    const pillarGeometry = new THREE.BoxGeometry(0.4, frameHeight, frameDepth);
    const pillarMaterial = new THREE.MeshStandardMaterial({
      color: 0xc4a574,
      roughness: 0.7,
    });
    
    const leftPillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
    leftPillar.position.set(-frameWidth / 2, frameHeight / 2, 0);
    leftPillar.castShadow = true;
    portalGroup.add(leftPillar);

    const rightPillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
    rightPillar.position.set(frameWidth / 2, frameHeight / 2, 0);
    rightPillar.castShadow = true;
    portalGroup.add(rightPillar);

    // Arch top
    const archGeometry = new THREE.BoxGeometry(frameWidth + 0.4, 0.5, frameDepth);
    const arch = new THREE.Mesh(archGeometry, pillarMaterial);
    arch.position.set(0, frameHeight, 0);
    arch.castShadow = true;
    portalGroup.add(arch);

    // Portal surface (clickable)
    const portalSurfaceGeometry = new THREE.PlaneGeometry(frameWidth - 0.4, frameHeight - 0.5);
    const portalSurfaceMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentColor),
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    const portalSurface = new THREE.Mesh(portalSurfaceGeometry, portalSurfaceMaterial);
    portalSurface.position.set(0, frameHeight / 2 + 0.25, 0.1);
    portalSurface.userData = { type: 'portal', countryCode: code, clickable: true };
    portalGroup.add(portalSurface);
    this.portalMeshes.push(portalSurface);

    // Country label
    const labelPanel = this.createTextPanel(label, 0.2, 0xffffff, 0x333333);
    labelPanel.position.set(0, frameHeight + 0.8, 0);
    portalGroup.add(labelPanel);

    // Garment count indicator
    const count = roomConfigs[code].garments.length;
    const countPanel = this.createTextPanel(`${count} garments`, 0.1, 0xffffff, 0x666666);
    countPanel.position.set(0, 0.4, 0.3);
    portalGroup.add(countPanel);

    return portalGroup;
  }

  private createTextPanel(text: string, fontSize: number, bgColor: number, textColor: number): THREE.Group {
    // Create a simple text panel using canvas texture
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 512;
    canvas.height = 128;

    // Background
    ctx.fillStyle = `#${bgColor.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Text
    ctx.fillStyle = `#${textColor.toString(16).padStart(6, '0')}`;
    ctx.font = `bold ${Math.floor(fontSize * 100)}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const geometry = new THREE.PlaneGeometry(fontSize * text.length * 0.3, fontSize * 0.8);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);

    const group = new THREE.Group();
    group.add(mesh);
    return group;
  }

  getPortalMeshes(): THREE.Mesh[] {
    return this.portalMeshes;
  }

  highlightPortal(code: CountryCode | null): void {
    this.portals.forEach((portal, portalCode) => {
      const surface = portal.children.find(
        c => c instanceof THREE.Mesh && c.userData.clickable
      ) as THREE.Mesh;
      
      if (surface && surface.material instanceof THREE.MeshStandardMaterial) {
        if (portalCode === code) {
          surface.material.emissive.setHex(0x444444);
        } else {
          surface.material.emissive.setHex(0x000000);
        }
      }
    });
  }

  dispose(): void {
    // Cleanup resources
    this.portals.clear();
    this.portalMeshes = [];
  }

  /**
   * Show or hide the procedural environment geometry
   * Used when Gaussian Splat environment loads/unloads
   */
  setProceduralVisible(visible: boolean): void {
    this.proceduralGroup.visible = visible;
  }

  /**
   * Get the main group for this hub (for debug panel)
   */
  getGroup(): THREE.Group {
    return this.sceneManager.hubGroup;
  }

  /**
   * Get the procedural geometry group (for debug panel)
   */
  getProceduralGroup(): THREE.Group {
    return this.proceduralGroup;
  }

  // ============================================
  // INDIVIDUAL COMPONENT GETTERS (for CMS/Editor)
  // ============================================

  /**
   * Get all individual hub components for editor manipulation
   */
  getAllComponents(): { name: string; object: THREE.Object3D }[] {
    const components: { name: string; object: THREE.Object3D }[] = [];
    
    if (this.floor) components.push({ name: 'Hub Floor', object: this.floor });
    if (this.centralPlinth) components.push({ name: 'Central Plinth', object: this.centralPlinth });
    if (this.walls) components.push({ name: 'Walls', object: this.walls });
    if (this.skylight) components.push({ name: 'Skylight', object: this.skylight });
    if (this.signageGroup) components.push({ name: 'Intro Signage', object: this.signageGroup });
    if (this.portalsGroup) components.push({ name: 'Portals Group', object: this.portalsGroup });
    
    // Add individual portals
    this.portals.forEach((portal, code) => {
      components.push({ name: `Portal: ${code.toUpperCase()}`, object: portal });
    });
    
    return components;
  }

  /**
   * Get signage group
   */
  getSignage(): THREE.Group | null {
    return this.signageGroup;
  }

  /**
   * Get portals group (all portals)
   */
  getPortalsGroup(): THREE.Group | null {
    return this.portalsGroup;
  }

  /**
   * Get a specific portal by country code
   */
  getPortal(code: CountryCode): THREE.Group | undefined {
    return this.portals.get(code);
  }

  /**
   * Get central plinth
   */
  getCentralPlinth(): THREE.Group | null {
    return this.centralPlinth;
  }

  /**
   * Get floor
   */
  getFloor(): THREE.Mesh | null {
    return this.floor;
  }

  /**
   * Get walls group
   */
  getWalls(): THREE.Group | null {
    return this.walls;
  }

  /**
   * Get skylight group
   */
  getSkylight(): THREE.Group | null {
    return this.skylight;
  }
}
