// ============================================
// Black History Month 2026 Virtual Exhibition
// Main Application Entry Point
// ============================================

import './style.css';
import * as THREE from 'three';
import { SceneManager } from './core/SceneManager';
import { Hub } from './scenes/Hub';
import { Room } from './scenes/Room';
import { InteractionSystem } from './systems/InteractionSystem';
import { SparkSplatEnvironment } from './systems/SparkSplatEnvironment';
import { WASDControls } from './systems/WASDControls';
import { DebugPanel } from './systems/DebugPanel';
import { EditorPanel } from './cms/EditorPanel';
import { VorticEditor } from './cms/VorticEditor';
import { roomConfigs, COUNTRY_CODES } from './data/manifest';
import type { CountryCode } from './types';

// ============================================
// APPLICATION STATE
// ============================================
class ExhibitionApp {
  private sceneManager: SceneManager;
  private hub: Hub;
  private rooms: Map<CountryCode, Room> = new Map();
  private interactionSystem: InteractionSystem;
  private splatEnvironment: SparkSplatEnvironment;
  private wasdControls: WASDControls;
  private debugPanel: DebugPanel;
  private editorPanel: EditorPanel;
  private vorticEditor: VorticEditor;
  private currentRoom: CountryCode | 'hub' = 'hub';
  private loadingOverlay: HTMLElement;
  private loadingText: HTMLElement;
  private useSplats: boolean = true; // Toggle for splat environments

  constructor() {
    // Create app container
    const app = document.querySelector<HTMLDivElement>('#app')!;
    app.innerHTML = `
      <div id="canvas-container"></div>
      <div id="loading-overlay">
        <div class="loading-content">
          <h1>Africa's Fashion Heritage</h1>
          <p>Black History Month 2026</p>
          <div class="loading-bar">
            <div class="loading-progress"></div>
          </div>
          <p id="loading-text">Initializing...</p>
        </div>
      </div>
      <div id="ui-overlay">
        <div id="room-nav"></div>
        <div id="info-panel"></div>
      </div>
      <div id="closet-modal" class="closet-modal">
        <div class="closet-modal-content">
          <button class="closet-close-btn" id="closet-close">&times;</button>
          <h2 id="closet-title"></h2>
          <div id="closet-viewer"></div>
          <div id="closet-info"></div>
        </div>
      </div>
    `;

    this.loadingOverlay = document.getElementById('loading-overlay')!;
    this.loadingText = document.getElementById('loading-text')!;

    // Initialize scene manager
    const container = document.getElementById('canvas-container')!;
    this.sceneManager = new SceneManager(container);

    // Build hub
    this.hub = new Hub(this.sceneManager);

    // Create rooms (but don't load assets yet)
    COUNTRY_CODES.forEach(code => {
      const room = new Room(this.sceneManager, roomConfigs[code]);
      this.rooms.set(code, room);
    });

    // Setup splat environment system (using Spark JS)
    this.splatEnvironment = new SparkSplatEnvironment(
      this.sceneManager.scene
    );
    
    // Configure splat paths - World Labs .spz file
    this.splatEnvironment.setSplatConfig('hub', {
      path: '/assets/splats/hub.spz',
      position: { x: 0, y: 5, z: 0 },
      rotation: { x: 180, y: 0, z: 0 },  // Flip upright
      scale: 10,
    });

    // Setup interaction system
    this.interactionSystem = new InteractionSystem(this.sceneManager, {
      onPortalClick: this.navigateToRoom.bind(this),
      onBackToHub: this.navigateToHub.bind(this),
      onGarmentClick: this.handleGarmentInteraction.bind(this),
      onHover: this.handleHover.bind(this),
    });

    // Setup WASD controls for first-person movement (pass OrbitControls to sync target)
    this.wasdControls = new WASDControls(this.sceneManager.camera, this.sceneManager.controls);
    
    // Setup debug panel for real-time parameter tweaking
    this.debugPanel = new DebugPanel();
    
    // Setup CMS editor panel (basic)
    this.editorPanel = new EditorPanel(
      this.sceneManager.scene,
      this.sceneManager.camera,
      this.sceneManager.renderer,
      document.body
    );
    
    // Setup Vortic-style editor (press V to toggle)
    this.vorticEditor = new VorticEditor(
      this.sceneManager.scene,
      this.sceneManager.camera,
      this.sceneManager.renderer,
      document.body
    );
    
    // Add keyboard shortcut for Vortic editor
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey) {
        this.vorticEditor.toggle();
      }
    });
    
    // Register all scene objects with debug panel and editor
    this.registerSceneObjectsWithDebugPanel();

    // Set initial clickable objects (hub portals)
    this.interactionSystem.setClickableObjects(this.hub.getPortalMeshes());

    // Setup navigation UI
    this.setupNavigationUI();

    // Add animation update
    this.sceneManager.addAnimationCallback(this.update.bind(this));

    // Try to load hub splat environment
    this.initializeSplatEnvironment();
    
    // Auto-load saved configuration from localStorage
    this.loadSavedConfiguration();

    // Hide loading overlay
    this.setLoading(false);
  }

  private async initializeSplatEnvironment(): Promise<void> {
    if (!this.useSplats) return;
    
    // Try to load hub splat
    if (this.splatEnvironment.hasSplat('hub')) {
      try {
        this.setLoading(true, 'Loading environment...');
        const loaded = await this.splatEnvironment.loadSplat('hub', (percent) => {
          this.loadingText.textContent = `Loading environment... ${Math.round(percent)}%`;
        });
        
        if (loaded) {
          // Hide procedural geometry - use splat environment instead
          this.hub.setProceduralVisible(false);
          
          // Register splat with all editors for tweaking
          const splatMesh = this.splatEnvironment.getSplatMesh('hub');
          if (splatMesh) {
            this.debugPanel.register('Hub Splat', splatMesh, 'splat');
            this.editorPanel.registerObject('hub_splat', 'Hub Environment (Splat)', splatMesh, 'hub_splat');
            this.vorticEditor.registerPlacedObject('hub_splat', 'Hub Environment (Splat)', splatMesh);
          }
        }
        this.setLoading(false);
      } catch (error) {
        console.log('Hub splat not available, using procedural environment');
        this.setLoading(false);
      }
    }
  }

  private setupNavigationUI(): void {
    const nav = document.getElementById('room-nav')!;
    
    // Hub button
    const hubBtn = document.createElement('button');
    hubBtn.className = 'nav-btn hub-btn';
    hubBtn.textContent = '🏛️ Hub';
    hubBtn.onclick = () => this.navigateToHub();
    nav.appendChild(hubBtn);

    // Country buttons
    COUNTRY_CODES.forEach(code => {
      const config = roomConfigs[code];
      const btn = document.createElement('button');
      btn.className = 'nav-btn country-btn';
      btn.dataset.country = code;
      btn.textContent = config.name;
      btn.onclick = () => this.navigateToRoom(code);
      nav.appendChild(btn);
    });
  }

  private setLoading(loading: boolean, text?: string): void {
    this.loadingOverlay.style.display = loading ? 'flex' : 'none';
    if (text) {
      this.loadingText.textContent = text;
    }
  }

  private updateProgress(loaded: number, total: number): void {
    const progress = (loaded / total) * 100;
    const progressBar = document.querySelector('.loading-progress') as HTMLElement;
    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }
    this.loadingText.textContent = `Loading assets... ${Math.round(progress)}%`;
  }

  // ============================================
  // NAVIGATION
  // ============================================
  async navigateToRoom(code: CountryCode): Promise<void> {
    if (this.currentRoom === code) return;

    this.setLoading(true, `Entering ${roomConfigs[code].name}...`);

    // Unload current splat and load new one if available
    if (this.useSplats && this.splatEnvironment.hasSplat(code)) {
      await this.splatEnvironment.hideAll();
      try {
        const loaded = await this.splatEnvironment.loadSplat(code, (percent) => {
          this.loadingText.textContent = `Loading environment... ${Math.round(percent)}%`;
        });
        if (loaded) {
          // Get the room and hide procedural geometry
          const room = this.rooms.get(code);
          room?.setProceduralVisible(false);
        }
      } catch (error) {
        console.log(`Splat not available for ${code}, using procedural`);
      }
    } else if (this.useSplats) {
      // No splat for this room, unload current
      await this.splatEnvironment.hideAll();
    }

    // Load room assets
    const room = this.rooms.get(code)!;
    await room.load(this.updateProgress.bind(this));

    // Transition
    this.sceneManager.showRoom(code);
    this.currentRoom = code;

    // Update clickable objects
    this.interactionSystem.setClickableObjects(room.getClickableObjects());

    // Move camera to room entrance
    await this.sceneManager.transitionCamera(
      new THREE.Vector3(0, 1.6, 8),
      new THREE.Vector3(0, 1.2, 0),
      0.5
    );

    // Update nav UI
    this.updateNavUI();
    this.setLoading(false);
  }

  async navigateToHub(): Promise<void> {
    if (this.currentRoom === 'hub') return;

    // Load hub splat if available
    if (this.useSplats && this.splatEnvironment.hasSplat('hub')) {
      await this.splatEnvironment.hideAll();
      try {
        await this.splatEnvironment.loadSplat('hub');
        this.hub.setProceduralVisible(false);
      } catch {
        this.hub.setProceduralVisible(true);
      }
    } else if (this.useSplats) {
      await this.splatEnvironment.hideAll();
      this.hub.setProceduralVisible(true);
    }

    this.sceneManager.showRoom('hub');
    this.currentRoom = 'hub';

    // Update clickable objects
    this.interactionSystem.setClickableObjects(this.hub.getPortalMeshes());

    // Move camera back
    this.sceneManager.transitionCamera(
      new THREE.Vector3(0, 1.6, 10),
      new THREE.Vector3(0, 1, 0),
      0.5
    );

    this.updateNavUI();
  }

  private updateNavUI(): void {
    // Highlight current room in nav
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
      if (this.currentRoom === 'hub' && btn.classList.contains('hub-btn')) {
        btn.classList.add('active');
      } else if (btn.getAttribute('data-country') === this.currentRoom) {
        btn.classList.add('active');
      }
    });
  }

  // ============================================
  // INTERACTION HANDLERS
  // ============================================
  private handleGarmentInteraction(garmentId: string, type: 'model' | 'poster' | 'video'): void {
    console.log(`Garment interaction: ${garmentId} - ${type}`);
    
    const room = this.rooms.get(this.currentRoom as CountryCode);
    if (!room) return;

    // Find the garment pod and trigger appropriate action
    if (type === 'video') {
      // Video playback handled in Room class
    } else if (type === 'model') {
      // Open CLO-SET 3D viewer modal
      this.showCloSetViewer(garmentId);
    } else if (type === 'poster') {
      // Open CLO-SET 3D viewer for posters too
      this.showCloSetViewer(garmentId);
    }
  }

  private handleHover(object: THREE.Object3D | null): void {
    if (this.currentRoom === 'hub') {
      // Highlight portal
      const countryCode = object?.userData?.countryCode as CountryCode | null;
      this.hub.highlightPortal(countryCode);
    } else {
      // Highlight garment pod
      const room = this.rooms.get(this.currentRoom as CountryCode);
      const garmentId = object?.userData?.garmentId || null;
      room?.highlightPod(garmentId);
    }
  }

  private showInfoPanel(garmentId: string): void {
    const panel = document.getElementById('info-panel')!;
    const room = this.rooms.get(this.currentRoom as CountryCode);
    if (!room) return;

    // Find garment data
    const config = roomConfigs[this.currentRoom as CountryCode];
    const garment = config.garments.find(g => g.id === garmentId);
    if (!garment) return;

    panel.innerHTML = `
      <div class="info-content">
        <button class="close-btn" onclick="this.parentElement.parentElement.classList.remove('visible')">×</button>
        <h2>${garment.title}</h2>
        ${garment.designer ? `<p><strong>Designer:</strong> ${garment.designer}</p>` : ''}
        ${garment.period ? `<p><strong>Period:</strong> ${garment.period}</p>` : ''}
        ${garment.type ? `<p><strong>Type:</strong> ${garment.type}</p>` : ''}
        ${garment.notes ? `<p><em>${garment.notes}</em></p>` : ''}
      </div>
    `;
    panel.classList.add('visible');
  }

  // ============================================
  // CLO-SET 3D VIEWER MODAL
  // ============================================
  private setupCloSetModal(): void {
    const modal = document.getElementById('closet-modal')!;
    const closeBtn = document.getElementById('closet-close')!;
    
    // Close on button click
    closeBtn.addEventListener('click', () => this.closeCloSetModal());
    
    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.closeCloSetModal();
      }
    });
    
    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('visible')) {
        this.closeCloSetModal();
      }
    });
  }

  private showCloSetViewer(garmentId: string): void {
    const config = roomConfigs[this.currentRoom as CountryCode];
    const garment = config.garments.find(g => g.id === garmentId);
    if (!garment || !garment.cloSetEmbedUrl) {
      // Fallback to info panel if no CLO-SET embed
      this.showInfoPanel(garmentId);
      return;
    }

    const modal = document.getElementById('closet-modal')!;
    const title = document.getElementById('closet-title')!;
    const viewer = document.getElementById('closet-viewer')!;
    const info = document.getElementById('closet-info')!;

    title.textContent = garment.title;
    
    // Create iframe for CLO-SET viewer
    viewer.innerHTML = `
      <iframe 
        src="${garment.cloSetEmbedUrl}" 
        width="100%" 
        height="500" 
        frameborder="0" 
        allowfullscreen
      ></iframe>
    `;
    
    // Add garment info
    info.innerHTML = `
      ${garment.designer ? `<p><strong>Designer:</strong> ${garment.designer}</p>` : ''}
      ${garment.period ? `<p><strong>Period:</strong> ${garment.period}</p>` : ''}
      ${garment.type ? `<p><strong>Type:</strong> ${garment.type}</p>` : ''}
      ${garment.notes ? `<p><em>${garment.notes}</em></p>` : ''}
    `;
    
    modal.classList.add('visible');
  }

  private closeCloSetModal(): void {
    const modal = document.getElementById('closet-modal')!;
    const viewer = document.getElementById('closet-viewer')!;
    
    modal.classList.remove('visible');
    // Clear iframe to stop any video/animation
    viewer.innerHTML = '';
  }

  // ============================================
  // UPDATE LOOP
  // ============================================
  private update(delta: number): void {
    // Update WASD movement
    this.wasdControls.update();
    
    // Update splat rendering
    this.splatEnvironment.update();
    
    // Update current room's garment pods
    if (this.currentRoom !== 'hub') {
      const room = this.rooms.get(this.currentRoom as CountryCode);
      room?.update(delta);
    }
  }

  // ============================================
  // SPLAT CONFIGURATION API
  // ============================================
  
  /**
   * Enable or disable splat environments
   */
  setUseSplats(enabled: boolean): void {
    this.useSplats = enabled;
    if (!enabled) {
      this.splatEnvironment.hideAll();
      this.hub.setProceduralVisible(true);
    }
  }

  /**
   * Set a custom splat file for an environment
   */
  setSplatForEnvironment(
    environment: CountryCode | 'hub',
    path: string,
    options?: { position?: { x: number; y: number; z: number }; rotation?: { x: number; y: number; z: number }; scale?: number }
  ): void {
    this.splatEnvironment.setSplatConfig(environment, {
      path,
      position: options?.position,
      rotation: options?.rotation,
      scale: options?.scale,
    });
  }

  // ============================================
  // AUTO-LOAD SAVED CONFIGURATION
  // ============================================
  
  private loadSavedConfiguration(): void {
    // Wait a bit for all objects to be registered, then load saved config
    setTimeout(async () => {
      const saved = await this.vorticEditor.loadSavedConfig();
      if (saved) {
        console.log('[App] Loaded saved configuration');
      }
    }, 500);
  }

  // ============================================
  // DEBUG PANEL REGISTRATION
  // ============================================
  
  /**
   * Register all scene objects with the debug panel for tweaking
   */
  private registerSceneObjectsWithDebugPanel(): void {
    // Register hub group
    const hubGroup = this.hub.getGroup();
    this.debugPanel.register('Hub', hubGroup, 'group');
    
    // Register hub procedural geometry
    const hubProcedural = this.hub.getProceduralGroup();
    if (hubProcedural) {
      this.debugPanel.register('Hub Procedural', hubProcedural, 'group');
    }
    
    // Register all individual hub components
    const hubComponents = this.hub.getAllComponents();
    hubComponents.forEach(({ name, object }) => {
      this.debugPanel.register(name, object, 'group');
      this.editorPanel.registerObject(name.toLowerCase().replace(/\s+/g, '_'), name, object);
      this.vorticEditor.registerPlacedObject(name.toLowerCase().replace(/\s+/g, '_'), name, object);
    });
    
    // Register each room
    this.rooms.forEach((room, code) => {
      const roomGroup = room.getGroup();
      this.debugPanel.register(`Room: ${code.toUpperCase()}`, roomGroup, 'group');
      
      // Register room procedural geometry
      const roomProcedural = room.getProceduralGroup();
      if (roomProcedural) {
        this.debugPanel.register(`Room ${code.toUpperCase()} Procedural`, roomProcedural, 'group');
      }
    });
    
    // Register camera
    this.debugPanel.register('Camera', this.sceneManager.camera, 'model');
    
    // Register scene lights
    this.sceneManager.scene.traverse((child) => {
      if (child instanceof THREE.DirectionalLight) {
        this.debugPanel.register('Directional Light', child, 'model');
      } else if (child instanceof THREE.AmbientLight) {
        this.debugPanel.register('Ambient Light', child, 'model');
      }
    });
  }
}

// ============================================
// INITIALIZE APPLICATION
// ============================================
new ExhibitionApp();
