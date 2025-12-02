/**
 * VorticEditor - Gallery-style CMS inspired by Vortic
 * Full-featured exhibition configuration system
 */

import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

export interface ArtworkAsset {
  id: string;
  title: string;
  artist: string;
  year: string;
  thumbnail: string;
  modelPath?: string;
  imagePath?: string;
  videoPath?: string;
  type: 'model' | 'image' | 'video' | 'splat';
  category: 'artwork' | 'entryway' | 'environment' | 'prop';
  placed: boolean;
  locked: boolean;
  // For entryways
  targetRoom?: string;
  portalColor?: string;
}

export interface PlacedArtwork {
  id: string;
  assetId: string;
  object3D: THREE.Object3D;
  spotlight?: THREE.SpotLight;
  spotlightHelper?: THREE.SpotLightHelper;
  lighting: {
    enabled: boolean;
    intensity: number;
    angle: number;
    distance: number;
    height: number;
    rotation: number;
    softness: number;
    temperature: number;
  };
}

export interface ExhibitionConfig {
  id: string;
  title: string;
  visibility: 'public' | 'invite-only' | 'private';
  startDate: string;
  endDate: string;
  webLink: string;
  vrPasscode: string;
  thumbnailUrl: string;
  environment: {
    splat?: string;
    backgroundColor: string;
    ambientLight: number;
  };
  artworks: PlacedArtwork[];
}

export class VorticEditor {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private transformControls: TransformControls;
  
  private container: HTMLElement;
  private leftPanel: HTMLElement;
  private rightPanel: HTMLElement;
  private topBar: HTMLElement;
  
  private artworks: Map<string, ArtworkAsset> = new Map();
  private placedArtworks: Map<string, PlacedArtwork> = new Map();
  private selectedArtwork: PlacedArtwork | null = null;
  
  private isVisible: boolean = false;
  private showGrid: boolean = true;
  private gridHelper: THREE.GridHelper;
  
  private exhibitionConfig: Partial<ExhibitionConfig> = {
    title: 'Untitled Exhibition',
    visibility: 'private',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  };
  
  // Spawn point
  private spawnPoint: THREE.Mesh;
  private spawnPointVisible: boolean = false;
  
  // Current tab filter
  private currentTab: 'artworks' | 'entryways' = 'artworks';

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    renderer: THREE.WebGLRenderer,
    domElement: HTMLElement
  ) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    
    // Create grid helper
    this.gridHelper = new THREE.GridHelper(50, 50, 0x444444, 0x222222);
    this.gridHelper.visible = false;
    scene.add(this.gridHelper);
    
    // Create spawn point marker
    const spawnGeom = new THREE.ConeGeometry(0.3, 0.6, 8);
    const spawnMat = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.7 });
    this.spawnPoint = new THREE.Mesh(spawnGeom, spawnMat);
    this.spawnPoint.rotation.x = Math.PI; // Point down
    this.spawnPoint.position.copy(camera.position);
    this.spawnPoint.visible = false;
    this.spawnPoint.name = 'spawn_point';
    scene.add(this.spawnPoint);
    
    // Create transform controls (gizmo disabled due to Three.js module issue)
    // Using number inputs for transforms instead
    this.transformControls = new TransformControls(camera, renderer.domElement);
    this.transformControls.setSize(1.5);
    this.transformControls.addEventListener('change', () => this.onTransformChange());
    this.transformControls.addEventListener('dragging-changed', (e: any) => {
      (window as any).__editorDragging = e.value;
    });
    // Don't add to scene - gizmo disabled, using input fields instead
    console.log('[Editor] Transform controls created (using input fields for transforms)');
    
    // Double-click to select objects
    this.setupDoubleClickSelection(renderer.domElement);
    
    // Create UI
    this.container = this.createContainer();
    this.topBar = this.createTopBar();
    this.leftPanel = this.createLeftPanel();
    this.rightPanel = this.createRightPanel();
    
    this.container.appendChild(this.topBar);
    this.container.appendChild(this.leftPanel);
    this.container.appendChild(this.rightPanel);
    domElement.appendChild(this.container);
    
    this.applyStyles();
    this.setupEventListeners();
    
    // Initially hidden
    this.container.style.display = 'none';
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'vortic-editor';
    container.className = 'vortic-editor';
    return container;
  }

  private createTopBar(): HTMLElement {
    const bar = document.createElement('div');
    bar.className = 'editor-topbar';
    bar.innerHTML = `
      <div class="topbar-left">
        <button class="btn-exit" id="editor-exit">← Exit</button>
        <input type="text" class="exhibition-title" id="exhibition-title" value="${this.exhibitionConfig.title}" placeholder="Exhibition Title">
      </div>
      <div class="topbar-center">
        <select id="room-selector" class="room-select">
          <option value="hub">Hub</option>
          <option value="sa">South Africa</option>
          <option value="ng">Nigeria</option>
          <option value="ci">Côte d'Ivoire</option>
          <option value="ke">Kenya</option>
          <option value="et">Ethiopia</option>
          <option value="gh">Ghana</option>
          <option value="ml">Mali</option>
        </select>
      </div>
      <div class="topbar-right">
        <label class="toggle-label">
          <span>Show grid</span>
          <input type="checkbox" id="show-grid" ${this.showGrid ? 'checked' : ''}>
          <span class="toggle-switch"></span>
        </label>
        <button class="btn-spawn" id="btn-set-spawn" title="Set Spawn Point">📍 Set Spawn</button>
        <button class="btn-save" id="btn-save" title="Save Changes">💾 Save</button>
        <button class="btn-load" id="btn-load" title="Load Config">📂 Load</button>
        <button class="btn-render" id="btn-render">Render room</button>
      </div>
    `;
    return bar;
  }

  private createLeftPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'editor-left-panel';
    panel.innerHTML = `
      <div class="panel-header">
        <button class="collapse-btn">‹</button>
        <h3>Exhibition content</h3>
      </div>
      
      <div class="panel-tabs">
        <button class="tab active" data-tab="artworks">All artworks</button>
        <button class="tab" data-tab="entryways">Entryways</button>
      </div>
      
      <button class="btn-add-artwork" id="btn-add-artwork">
        Add artwork <span class="plus">+</span>
      </button>
      
      <div class="filter-toggles">
        <label class="filter-toggle">
          <span>Show placed artworks only</span>
          <input type="checkbox" id="filter-placed">
          <span class="toggle-switch pink"></span>
        </label>
        <label class="filter-toggle">
          <span>Lock all artworks</span>
          <input type="checkbox" id="lock-all">
          <span class="toggle-switch pink"></span>
        </label>
      </div>
      
      <div class="artwork-grid" id="artwork-grid">
        <!-- Artwork cards will be inserted here -->
      </div>
    `;
    return panel;
  }

  private createRightPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.className = 'editor-right-panel';
    panel.innerHTML = `
      <div class="panel-header">
        <h3>Edit artwork</h3>
        <button class="close-btn" id="close-right-panel">×</button>
      </div>
      
      <div class="property-tabs">
        <button class="tab" data-prop="placement">Placement</button>
        <button class="tab" data-prop="pedestal">Pedestal</button>
        <button class="tab active" data-prop="lighting">Lighting</button>
      </div>
      
      <div class="property-content" id="property-content">
        <!-- Placement tab -->
        <div class="property-tab-content" id="placement-content">
          <div class="property-section">
            <h4>Position</h4>
            <div class="transform-row">
              <label>X</label>
              <input type="number" id="pos-x" step="0.1" value="0">
            </div>
            <div class="transform-row">
              <label>Y</label>
              <input type="number" id="pos-y" step="0.1" value="0">
            </div>
            <div class="transform-row">
              <label>Z</label>
              <input type="number" id="pos-z" step="0.1" value="0">
            </div>
          </div>
          
          <div class="property-section">
            <h4>Rotation (degrees)</h4>
            <div class="transform-row">
              <label>X</label>
              <input type="number" id="rot-x" step="1" value="0">
            </div>
            <div class="transform-row">
              <label>Y</label>
              <input type="number" id="rot-y" step="1" value="0">
            </div>
            <div class="transform-row">
              <label>Z</label>
              <input type="number" id="rot-z" step="1" value="0">
            </div>
          </div>
          
          <div class="property-section">
            <h4>Scale</h4>
            <div class="transform-row">
              <label>Uniform</label>
              <input type="number" id="scale-uniform" step="0.1" value="1" min="0.01">
            </div>
          </div>
          
          <div class="property-section">
            <button class="btn-apply" id="btn-apply-transform">Apply Transform</button>
          </div>
        </div>
        
        <!-- Lighting tab (default) -->
        <div class="property-tab-content active" id="lighting-content">
        <div class="property-section">
          <label class="property-toggle">
            <span>Tracking Light</span>
            <input type="checkbox" id="tracking-light" checked>
            <span class="toggle-switch pink"></span>
          </label>
        </div>
        
        <div class="property-section">
          <div class="slider-row">
            <label>Spot light</label>
            <input type="range" id="spot-intensity" min="0" max="1" step="0.01" value="0.20">
            <input type="number" id="spot-intensity-val" min="0" max="1" step="0.01" value="0.20">
          </div>
          
          <div class="slider-row">
            <label>Spot light angle</label>
            <input type="range" id="spot-angle" min="0" max="1" step="0.01" value="0.50">
            <input type="number" id="spot-angle-val" min="0" max="1" step="0.01" value="0.50">
          </div>
          
          <div class="slider-row">
            <label>Spot light distance</label>
            <input type="range" id="spot-distance" min="0" max="5" step="0.01" value="1.00">
            <input type="number" id="spot-distance-val" min="0" max="5" step="0.01" value="1.00">
          </div>
          
          <div class="slider-row">
            <label>Spot light height</label>
            <input type="range" id="spot-height" min="0" max="1" step="0.01" value="0.50">
            <input type="number" id="spot-height-val" min="0" max="1" step="0.01" value="0.50">
          </div>
          
          <div class="slider-row">
            <label>Spot light rotation</label>
            <input type="range" id="spot-rotation" min="-1" max="1" step="0.01" value="0.00">
            <input type="number" id="spot-rotation-val" min="-1" max="1" step="0.01" value="0.00">
          </div>
          
          <div class="slider-row">
            <label>Spot light softness</label>
            <input type="range" id="spot-softness" min="0" max="1" step="0.01" value="1.00">
            <input type="number" id="spot-softness-val" min="0" max="1" step="0.01" value="1.00">
          </div>
          
          <div class="slider-row">
            <label>Spot light temperature</label>
            <input type="range" id="spot-temperature" min="0" max="1" step="0.01" value="0.50">
            <input type="number" id="spot-temperature-val" min="0" max="1" step="0.01" value="0.50">
          </div>
        </div>
        </div>
      </div>
    `;
    panel.style.display = 'none'; // Hidden until artwork selected
    return panel;
  }

  private applyStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .vortic-editor {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        pointer-events: none;
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      
      .vortic-editor * {
        pointer-events: auto;
      }
      
      /* Top Bar */
      .editor-topbar {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 56px;
        background: #fff;
        border-bottom: 1px solid #e0e0e0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 16px;
        z-index: 10;
      }
      
      .topbar-left, .topbar-right {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      
      .btn-exit {
        background: none;
        border: 1px solid #ddd;
        padding: 8px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        color: #333;
      }
      
      .btn-exit:hover {
        background: #f5f5f5;
      }
      
      .exhibition-title {
        border: none;
        font-size: 16px;
        font-weight: 500;
        padding: 8px;
        width: 250px;
      }
      
      .exhibition-title:focus {
        outline: none;
        border-bottom: 2px solid #6366f1;
      }
      
      .room-select {
        padding: 8px 16px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 14px;
        background: #fff;
      }
      
      .toggle-label {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        color: #666;
        cursor: pointer;
      }
      
      .toggle-label input {
        display: none;
      }
      
      .toggle-switch {
        width: 40px;
        height: 22px;
        background: #ddd;
        border-radius: 11px;
        position: relative;
        transition: background 0.2s;
      }
      
      .toggle-switch::after {
        content: '';
        position: absolute;
        top: 2px;
        left: 2px;
        width: 18px;
        height: 18px;
        background: #fff;
        border-radius: 50%;
        transition: transform 0.2s;
      }
      
      .toggle-label input:checked + .toggle-switch {
        background: #6366f1;
      }
      
      .toggle-label input:checked + .toggle-switch::after {
        transform: translateX(18px);
      }
      
      .toggle-switch.pink {
        background: #ffcdd2;
      }
      
      .toggle-label input:checked + .toggle-switch.pink {
        background: #ec407a;
      }
      
      .btn-undo, .btn-redo {
        width: 36px;
        height: 36px;
        border: 1px solid #ddd;
        border-radius: 6px;
        background: #fff;
        cursor: pointer;
        font-size: 16px;
      }
      
      .btn-render {
        background: #10b981;
        color: #fff;
        border: none;
        padding: 10px 20px;
        border-radius: 6px;
        font-weight: 500;
        cursor: pointer;
      }
      
      .btn-render:hover {
        background: #059669;
      }
      
      .btn-spawn {
        padding: 8px 12px;
        background: #f59e0b;
        color: #fff;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
      }
      
      .btn-spawn:hover {
        background: #d97706;
      }
      
      .btn-save {
        padding: 8px 12px;
        background: #6366f1;
        color: #fff;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
      }
      
      .btn-save:hover {
        background: #4f46e5;
      }
      
      .btn-load {
        padding: 8px 12px;
        background: #8b5cf6;
        color: #fff;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
      }
      
      .btn-load:hover {
        background: #7c3aed;
      }
      
      /* Left Panel */
      .editor-left-panel {
        position: absolute;
        top: 56px;
        left: 0;
        width: 220px;
        bottom: 0;
        background: #fff;
        border-right: 1px solid #e0e0e0;
        overflow-y: auto;
        padding: 16px;
      }
      
      .panel-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
      }
      
      .panel-header h3 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
      }
      
      .collapse-btn {
        width: 24px;
        height: 24px;
        border: none;
        background: #f5f5f5;
        border-radius: 4px;
        cursor: pointer;
      }
      
      .panel-tabs {
        display: flex;
        gap: 4px;
        margin-bottom: 16px;
      }
      
      .panel-tabs .tab {
        flex: 1;
        padding: 8px;
        border: none;
        background: #f5f5f5;
        border-radius: 6px;
        font-size: 12px;
        cursor: pointer;
        color: #666;
      }
      
      .panel-tabs .tab.active {
        background: #e8eaff;
        color: #6366f1;
      }
      
      .btn-add-artwork {
        width: 100%;
        padding: 12px;
        background: #6366f1;
        color: #fff;
        border: none;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        margin-bottom: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      
      .btn-add-artwork:hover {
        background: #4f46e5;
      }
      
      .plus {
        font-size: 18px;
      }
      
      .filter-toggles {
        margin-bottom: 16px;
      }
      
      .filter-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 0;
        font-size: 12px;
        color: #666;
        cursor: pointer;
      }
      
      .filter-toggle input {
        display: none;
      }
      
      .filter-toggle .toggle-switch {
        width: 32px;
        height: 18px;
      }
      
      .filter-toggle .toggle-switch::after {
        width: 14px;
        height: 14px;
      }
      
      .filter-toggle input:checked + .toggle-switch::after {
        transform: translateX(14px);
      }
      
      .artwork-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      
      .artwork-card {
        position: relative;
        aspect-ratio: 1;
        background: #f5f5f5;
        border-radius: 8px;
        overflow: hidden;
        cursor: pointer;
      }
      
      .artwork-card img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      
      .artwork-card .delete-btn {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 24px;
        height: 24px;
        background: #ef4444;
        color: #fff;
        border: none;
        border-radius: 50%;
        font-size: 12px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .artwork-card .card-actions {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: rgba(255,255,255,0.95);
        display: flex;
        justify-content: space-around;
        padding: 6px;
      }
      
      .artwork-card .card-actions button {
        background: none;
        border: none;
        cursor: pointer;
        font-size: 14px;
        padding: 4px;
      }
      
      .artwork-card .card-title {
        position: absolute;
        bottom: 40px;
        left: 0;
        right: 0;
        padding: 4px 8px;
        background: rgba(0,0,0,0.7);
        color: #fff;
        font-size: 10px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      
      .artwork-card .card-subtitle {
        position: absolute;
        bottom: 28px;
        left: 0;
        right: 0;
        padding: 2px 8px;
        background: rgba(99, 102, 241, 0.9);
        color: #fff;
        font-size: 9px;
      }
      
      .artwork-card.selected {
        outline: 3px solid #6366f1;
        outline-offset: 2px;
      }
      
      /* Right Panel */
      .editor-right-panel {
        position: absolute;
        top: 56px;
        right: 0;
        width: 280px;
        bottom: 0;
        background: #fff;
        border-left: 1px solid #e0e0e0;
        overflow-y: auto;
        padding: 16px;
      }
      
      .close-btn {
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: #666;
      }
      
      .property-tabs {
        display: flex;
        gap: 4px;
        margin-bottom: 20px;
      }
      
      .property-tabs .tab {
        flex: 1;
        padding: 8px 4px;
        border: 1px solid #e0e0e0;
        background: #fff;
        border-radius: 6px;
        font-size: 11px;
        cursor: pointer;
      }
      
      .property-tabs .tab.active {
        background: #1a1a2e;
        color: #fff;
        border-color: #1a1a2e;
      }
      
      .property-section {
        margin-bottom: 20px;
      }
      
      .property-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 0;
        font-size: 13px;
        cursor: pointer;
      }
      
      .property-toggle input {
        display: none;
      }
      
      .slider-row {
        display: grid;
        grid-template-columns: 1fr 100px 60px;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }
      
      .slider-row label {
        font-size: 12px;
        color: #666;
      }
      
      .slider-row input[type="range"] {
        width: 100%;
        height: 4px;
        -webkit-appearance: none;
        background: #e0e0e0;
        border-radius: 2px;
      }
      
      .slider-row input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 14px;
        height: 14px;
        background: #6366f1;
        border-radius: 50%;
        cursor: pointer;
      }
      
      .slider-row input[type="number"] {
        width: 100%;
        padding: 6px 8px;
        border: 1px solid #e0e0e0;
        border-radius: 4px;
        font-size: 12px;
        text-align: right;
      }
      
      .property-tab-content {
        display: none;
      }
      
      .property-tab-content.active {
        display: block;
      }
      
      .transform-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      
      .transform-row label {
        width: 30px;
        font-size: 12px;
        color: #666;
      }
      
      .transform-row input {
        flex: 1;
        padding: 8px;
        border: 1px solid #e0e0e0;
        border-radius: 4px;
        font-size: 13px;
      }
      
      .property-section h4 {
        margin: 0 0 8px 0;
        font-size: 12px;
        color: #333;
        font-weight: 600;
      }
      
      .btn-apply {
        width: 100%;
        padding: 10px;
        background: #6366f1;
        color: #fff;
        border: none;
        border-radius: 6px;
        font-weight: 500;
        cursor: pointer;
      }
      
      .btn-apply:hover {
        background: #4f46e5;
      }
    `;
    document.head.appendChild(style);
  }

  private setupEventListeners(): void {
    // Exit button
    this.topBar.querySelector('#editor-exit')?.addEventListener('click', () => {
      this.hide();
    });
    
    // Grid toggle
    this.topBar.querySelector('#show-grid')?.addEventListener('change', (e) => {
      this.showGrid = (e.target as HTMLInputElement).checked;
      this.gridHelper.visible = this.showGrid;
    });
    
    // Exhibition title
    this.topBar.querySelector('#exhibition-title')?.addEventListener('input', (e) => {
      this.exhibitionConfig.title = (e.target as HTMLInputElement).value;
    });
    
    // Close right panel
    this.rightPanel.querySelector('#close-right-panel')?.addEventListener('click', () => {
      this.rightPanel.style.display = 'none';
      this.deselect();
    });
    
    // Set camera to current view button (spawn point)
    this.topBar.querySelector('#btn-set-spawn')?.addEventListener('click', () => {
      this.setSpawnPointToCameraPosition();
      console.log('[Editor] Spawn point saved!');
    });
    
    // Save button
    this.topBar.querySelector('#btn-save')?.addEventListener('click', () => {
      this.saveToLocalStorage();
      this.downloadConfig();
    });
    
    // Load button
    this.topBar.querySelector('#btn-load')?.addEventListener('click', () => {
      this.showLoadDialog();
    });
    
    // Property tabs (Placement/Pedestal/Lighting)
    this.rightPanel.querySelectorAll('.property-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.rightPanel.querySelectorAll('.property-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Switch content
        const propType = tab.getAttribute('data-prop');
        this.rightPanel.querySelectorAll('.property-tab-content').forEach(c => c.classList.remove('active'));
        if (propType === 'placement') {
          this.rightPanel.querySelector('#placement-content')?.classList.add('active');
        } else if (propType === 'lighting') {
          this.rightPanel.querySelector('#lighting-content')?.classList.add('active');
        }
      });
    });
    
    // Apply transform button
    this.rightPanel.querySelector('#btn-apply-transform')?.addEventListener('click', () => {
      this.applyTransformFromInputs();
    });
    
    // Transform inputs - live update
    ['pos-x', 'pos-y', 'pos-z', 'rot-x', 'rot-y', 'rot-z', 'scale-uniform'].forEach(id => {
      this.rightPanel.querySelector(`#${id}`)?.addEventListener('input', () => {
        this.applyTransformFromInputs();
      });
    });
    
    // Lighting sliders
    this.setupLightingControls();
    
    // Add artwork button
    this.leftPanel.querySelector('#btn-add-artwork')?.addEventListener('click', () => {
      this.showAddArtworkDialog();
    });
    
    // Tab switching (artworks/entryways)
    this.leftPanel.querySelectorAll('.panel-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.leftPanel.querySelectorAll('.panel-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const tabName = tab.getAttribute('data-tab') as 'artworks' | 'entryways';
        this.currentTab = tabName;
        this.updateArtworkGrid();
      });
    });
    
    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      
      if (e.key === 'Escape') {
        if (this.isVisible) this.hide();
      }
    });
  }

  private setupLightingControls(): void {
    const sliders = [
      'spot-intensity', 'spot-angle', 'spot-distance', 
      'spot-height', 'spot-rotation', 'spot-softness', 'spot-temperature'
    ];
    
    sliders.forEach(id => {
      const slider = this.rightPanel.querySelector(`#${id}`) as HTMLInputElement;
      const numInput = this.rightPanel.querySelector(`#${id}-val`) as HTMLInputElement;
      
      slider?.addEventListener('input', () => {
        numInput.value = slider.value;
        this.updateSelectedLighting();
      });
      
      numInput?.addEventListener('input', () => {
        slider.value = numInput.value;
        this.updateSelectedLighting();
      });
    });
  }

  private updateSelectedLighting(): void {
    if (!this.selectedArtwork?.spotlight) return;
    
    const intensity = parseFloat((this.rightPanel.querySelector('#spot-intensity') as HTMLInputElement)?.value || '0.2');
    const angle = parseFloat((this.rightPanel.querySelector('#spot-angle') as HTMLInputElement)?.value || '0.5');
    const distance = parseFloat((this.rightPanel.querySelector('#spot-distance') as HTMLInputElement)?.value || '1');
    
    this.selectedArtwork.spotlight.intensity = intensity * 5;
    this.selectedArtwork.spotlight.angle = angle * Math.PI / 4;
    this.selectedArtwork.spotlight.distance = distance * 10;
    
    this.selectedArtwork.lighting = {
      ...this.selectedArtwork.lighting,
      intensity,
      angle,
      distance
    };
  }

  // ============================================
  // PUBLIC API
  // ============================================
  
  toggle(): void {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }
  
  show(): void {
    this.isVisible = true;
    this.container.style.display = 'block';
    this.gridHelper.visible = this.showGrid;
    // Transform controls visible is controlled by selection
    console.log('[Editor] Opened - click an object in the list or double-click in scene to select');
  }
  
  hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    this.gridHelper.visible = false;
    (this.transformControls as any).visible = false;
    this.deselect();
  }
  
  isOpen(): boolean {
    return this.isVisible;
  }
  
  addArtwork(asset: ArtworkAsset): void {
    this.artworks.set(asset.id, asset);
    this.updateArtworkGrid();
  }
  
  registerPlacedObject(id: string, name: string, object3D: THREE.Object3D): void {
    console.log('[Editor] Registering object:', id, name, object3D.position);
    
    // Create spotlight for the object
    const spotlight = new THREE.SpotLight(0xffffff, 1, 10, Math.PI / 6, 0.5);
    spotlight.position.set(0, 3, 0);
    spotlight.target = object3D;
    this.scene.add(spotlight);
    
    const placed: PlacedArtwork = {
      id,
      assetId: id,
      object3D,
      spotlight,
      lighting: {
        enabled: true,
        intensity: 0.2,
        angle: 0.5,
        distance: 1,
        height: 0.5,
        rotation: 0,
        softness: 1,
        temperature: 0.5
      }
    };
    
    this.placedArtworks.set(id, placed);
    
    // Add as artwork card - detect if it's an entryway (portal)
    const isEntryway = name.toLowerCase().includes('portal') || id.includes('portal');
    const asset: ArtworkAsset = {
      id,
      title: name,
      artist: isEntryway ? '' : 'Unknown',
      year: new Date().getFullYear().toString(),
      thumbnail: '',
      type: 'model',
      category: isEntryway ? 'entryway' : 'artwork',
      placed: true,
      locked: false,
      targetRoom: isEntryway ? id.replace('portal_', '') : undefined,
    };
    this.artworks.set(id, asset);
    this.updateArtworkGrid();
  }
  
  /**
   * Register an entryway/portal specifically
   */
  registerEntryway(id: string, name: string, object3D: THREE.Object3D, targetRoom: string, color?: string): void {
    const placed: PlacedArtwork = {
      id,
      assetId: id,
      object3D,
      lighting: {
        enabled: false,
        intensity: 0,
        angle: 0,
        distance: 0,
        height: 0,
        rotation: 0,
        softness: 0,
        temperature: 0.5
      }
    };
    
    this.placedArtworks.set(id, placed);
    
    const asset: ArtworkAsset = {
      id,
      title: name,
      artist: '',
      year: '',
      thumbnail: '',
      type: 'model',
      category: 'entryway',
      placed: true,
      locked: false,
      targetRoom,
      portalColor: color,
    };
    this.artworks.set(id, asset);
    this.updateArtworkGrid();
  }
  
  selectArtwork(id: string): void {
    const placed = this.placedArtworks.get(id);
    if (!placed) return;
    
    console.log('[Editor] Selecting:', id, placed.object3D);
    
    this.selectedArtwork = placed;
    this.transformControls.attach(placed.object3D);
    (this.transformControls as any).visible = true;
    this.rightPanel.style.display = 'block';
    
    // Highlight selected card
    this.leftPanel.querySelectorAll('.artwork-card').forEach(card => {
      card.classList.toggle('selected', (card as HTMLElement).dataset.id === id);
    });
    
    // Update transform inputs
    this.updateTransformUI(placed.object3D);
    
    // Update lighting values in UI
    this.updateLightingUI(placed.lighting);
    
    // Switch to Placement tab by default
    this.rightPanel.querySelectorAll('.property-tabs .tab').forEach(t => t.classList.remove('active'));
    this.rightPanel.querySelector('.property-tabs .tab[data-prop="placement"]')?.classList.add('active');
    this.rightPanel.querySelectorAll('.property-tab-content').forEach(c => c.classList.remove('active'));
    this.rightPanel.querySelector('#placement-content')?.classList.add('active');
  }
  
  /**
   * Update transform inputs from object
   */
  private updateTransformUI(obj: THREE.Object3D): void {
    (this.rightPanel.querySelector('#pos-x') as HTMLInputElement).value = obj.position.x.toFixed(2);
    (this.rightPanel.querySelector('#pos-y') as HTMLInputElement).value = obj.position.y.toFixed(2);
    (this.rightPanel.querySelector('#pos-z') as HTMLInputElement).value = obj.position.z.toFixed(2);
    (this.rightPanel.querySelector('#rot-x') as HTMLInputElement).value = THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1);
    (this.rightPanel.querySelector('#rot-y') as HTMLInputElement).value = THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1);
    (this.rightPanel.querySelector('#rot-z') as HTMLInputElement).value = THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1);
    (this.rightPanel.querySelector('#scale-uniform') as HTMLInputElement).value = obj.scale.x.toFixed(2);
  }
  
  /**
   * Apply transform from inputs to selected object
   */
  private applyTransformFromInputs(): void {
    if (!this.selectedArtwork) return;
    
    const obj = this.selectedArtwork.object3D;
    
    obj.position.x = parseFloat((this.rightPanel.querySelector('#pos-x') as HTMLInputElement).value) || 0;
    obj.position.y = parseFloat((this.rightPanel.querySelector('#pos-y') as HTMLInputElement).value) || 0;
    obj.position.z = parseFloat((this.rightPanel.querySelector('#pos-z') as HTMLInputElement).value) || 0;
    
    obj.rotation.x = THREE.MathUtils.degToRad(parseFloat((this.rightPanel.querySelector('#rot-x') as HTMLInputElement).value) || 0);
    obj.rotation.y = THREE.MathUtils.degToRad(parseFloat((this.rightPanel.querySelector('#rot-y') as HTMLInputElement).value) || 0);
    obj.rotation.z = THREE.MathUtils.degToRad(parseFloat((this.rightPanel.querySelector('#rot-z') as HTMLInputElement).value) || 0);
    
    const scale = parseFloat((this.rightPanel.querySelector('#scale-uniform') as HTMLInputElement).value) || 1;
    obj.scale.setScalar(scale);
    
    // Auto-save
    this.saveToLocalStorage();
  }
  
  deselect(): void {
    this.selectedArtwork = null;
    this.transformControls.detach();
  }
  
  private updateLightingUI(lighting: PlacedArtwork['lighting']): void {
    (this.rightPanel.querySelector('#spot-intensity') as HTMLInputElement).value = String(lighting.intensity);
    (this.rightPanel.querySelector('#spot-intensity-val') as HTMLInputElement).value = String(lighting.intensity);
    (this.rightPanel.querySelector('#spot-angle') as HTMLInputElement).value = String(lighting.angle);
    (this.rightPanel.querySelector('#spot-angle-val') as HTMLInputElement).value = String(lighting.angle);
    // ... etc for other values
  }
  
  private updateArtworkGrid(): void {
    const grid = this.leftPanel.querySelector('#artwork-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    // Filter by current tab
    const filterCategory = this.currentTab === 'entryways' ? 'entryway' : 'artwork';
    
    this.artworks.forEach((artwork, id) => {
      // Skip if not matching current filter (unless showing all)
      if (artwork.category !== filterCategory && artwork.category !== 'environment') {
        // Show entryways in entryways tab, artworks in artworks tab
        if (this.currentTab === 'entryways' && artwork.category !== 'entryway') return;
        if (this.currentTab === 'artworks' && artwork.category === 'entryway') return;
      }
      
      const icon = artwork.category === 'entryway' ? '🚪' : 
                   artwork.type === 'splat' ? '🌐' : '📦';
      
      const card = document.createElement('div');
      card.className = 'artwork-card';
      card.dataset.id = id;
      card.innerHTML = `
        ${artwork.thumbnail ? `<img src="${artwork.thumbnail}" alt="${artwork.title}">` : `<div style="background:#ddd;width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:24px;">${icon}</div>`}
        <button class="delete-btn">🗑</button>
        <div class="card-title">${artwork.title}</div>
        ${artwork.category === 'entryway' && artwork.targetRoom ? `<div class="card-subtitle">→ ${artwork.targetRoom}</div>` : ''}
        <div class="card-actions">
          <button title="Edit">✏️</button>
          <button title="Transform">⤢</button>
          <button title="Lock">${artwork.locked ? '🔒' : '🔓'}</button>
        </div>
      `;
      
      card.addEventListener('click', () => {
        if (artwork.placed) {
          this.selectArtwork(id);
        }
      });
      
      // Double-click to focus
      card.addEventListener('dblclick', () => {
        if (artwork.placed) {
          this.selectArtwork(id);
          // Focus camera on object
          const placed = this.placedArtworks.get(id);
          if (placed) {
            // Could animate camera here
          }
        }
      });
      
      grid.appendChild(card);
    });
  }
  
  private showAddArtworkDialog(): void {
    // Create file input for uploading
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.glb,.gltf,.jpg,.jpeg,.png,.mp4,.splat,.spz';
    input.multiple = true;
    
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files) return;
      
      Array.from(files).forEach(file => {
        const id = 'artwork_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        let type: ArtworkAsset['type'] = 'model';
        
        if (file.name.match(/\.(jpg|jpeg|png|gif)$/i)) type = 'image';
        else if (file.name.match(/\.(mp4|webm)$/i)) type = 'video';
        else if (file.name.match(/\.(splat|spz)$/i)) type = 'splat';
        
        const asset: ArtworkAsset = {
          id,
          title: file.name.replace(/\.[^/.]+$/, ''),
          artist: '',
          year: new Date().getFullYear().toString(),
          thumbnail: type === 'image' ? URL.createObjectURL(file) : '',
          type,
          category: 'artwork',
          placed: false,
          locked: false
        };
        
        this.addArtwork(asset);
      });
    };
    
    input.click();
  }
  
  private onTransformChange(): void {
    // Update when transform controls move object
    // Auto-save after a short delay
    if (this.selectedArtwork) {
      clearTimeout((this as any)._autoSaveTimeout);
      (this as any)._autoSaveTimeout = setTimeout(() => {
        this.saveToLocalStorage();
      }, 1000); // Save 1 second after last change
    }
  }
  
  /**
   * Setup double-click to select objects in the 3D scene
   */
  private setupDoubleClickSelection(domElement: HTMLElement): void {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    
    domElement.addEventListener('dblclick', (event) => {
      if (!this.isVisible) return;
      
      // Calculate mouse position in normalized device coordinates
      const rect = domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      
      // Update the raycaster
      raycaster.setFromCamera(mouse, this.camera);
      
      // Get all placed objects
      const objects: THREE.Object3D[] = [];
      this.placedArtworks.forEach(placed => {
        objects.push(placed.object3D);
      });
      
      // Check for intersections
      const intersects = raycaster.intersectObjects(objects, true);
      
      if (intersects.length > 0) {
        // Find which placed artwork was clicked
        let clickedObject = intersects[0].object;
        
        // Walk up to find the root object
        while (clickedObject.parent && !this.findPlacedByObject(clickedObject)) {
          clickedObject = clickedObject.parent;
        }
        
        const placed = this.findPlacedByObject(clickedObject);
        if (placed) {
          this.selectArtwork(placed.id);
        }
      }
    });
  }
  
  /**
   * Find a placed artwork by its object or any child object
   */
  private findPlacedByObject(obj: THREE.Object3D): PlacedArtwork | null {
    let found: PlacedArtwork | null = null;
    this.placedArtworks.forEach(placed => {
      if (placed.object3D === obj || this.isDescendant(placed.object3D, obj)) {
        found = placed;
      }
    });
    return found;
  }
  
  /**
   * Check if an object is a descendant of another
   */
  private isDescendant(parent: THREE.Object3D, child: THREE.Object3D): boolean {
    let current: THREE.Object3D | null = child;
    while (current) {
      if (current === parent) return true;
      current = current.parent;
    }
    return false;
  }
  
  /**
   * Set the spawn point position
   */
  setSpawnPoint(position: THREE.Vector3): void {
    this.spawnPoint.position.copy(position);
  }
  
  /**
   * Get the spawn point position
   */
  getSpawnPoint(): THREE.Vector3 {
    return this.spawnPoint.position.clone();
  }
  
  /**
   * Show/hide spawn point marker
   */
  setSpawnPointVisible(visible: boolean): void {
    this.spawnPointVisible = visible;
    this.spawnPoint.visible = visible && this.isVisible;
  }
  
  /**
   * Set spawn point to current camera position
   */
  setSpawnPointToCameraPosition(): void {
    this.spawnPoint.position.copy(this.camera.position);
    this.spawnPoint.visible = true;
    console.log('[Editor] Spawn point set to:', this.spawnPoint.position.x, this.spawnPoint.position.y, this.spawnPoint.position.z);
    
    // Save immediately so spawn point persists
    this.saveToLocalStorage();
  }
  
  // ============================================
  // SAVE / LOAD
  // ============================================
  
  private readonly STORAGE_KEY = 'bhm_exhibition_config';
  private readonly CONFIG_FILE = '/config/exhibition-config.json';
  
  /**
   * Save current configuration to localStorage AND to file
   */
  saveToLocalStorage(): void {
    const config = this.getFullConfig();
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(config));
    
    // Also save to file via API (seamless persistence)
    this.saveToFile(config);
    
    console.log('[Editor] Saved to localStorage and file');
  }
  
  /**
   * Save config to file via dev server API
   */
  private async saveToFile(config: Record<string, unknown>): Promise<void> {
    try {
      const response = await fetch('/api/save-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      
      if (response.ok) {
        console.log('[Editor] Config saved to file!');
      }
    } catch (e) {
      // Silently fail if API not available (e.g., production)
      console.log('[Editor] File save not available (dev only)');
    }
  }
  
  /**
   * Load configuration from file first, then localStorage as fallback
   */
  async loadFromFile(): Promise<boolean> {
    try {
      const response = await fetch(this.CONFIG_FILE);
      if (response.ok) {
        const config = await response.json();
        if (config.objects && config.objects.length > 0) {
          this.applyConfig(config);
          console.log('[Editor] Loaded from config file');
          return true;
        }
      }
    } catch (e) {
      console.log('[Editor] No config file found');
    }
    return false;
  }
  
  /**
   * Load configuration from localStorage
   */
  loadFromLocalStorage(): boolean {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (!saved) return false;
    
    try {
      const config = JSON.parse(saved);
      this.applyConfig(config);
      console.log('[Editor] Loaded from localStorage');
      return true;
    } catch (e) {
      console.error('[Editor] Failed to load config:', e);
      return false;
    }
  }
  
  /**
   * Load from file first, then localStorage
   */
  async loadSavedConfig(): Promise<boolean> {
    // Try file first (persisted across all browsers)
    const fromFile = await this.loadFromFile();
    if (fromFile) return true;
    
    // Fallback to localStorage
    return this.loadFromLocalStorage();
  }
  
  /**
   * Download config as JSON file
   */
  downloadConfig(): void {
    const config = this.getFullConfig();
    const json = JSON.stringify(config, null, 2);
    
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.exhibitionConfig.title?.replace(/\s+/g, '_') || 'exhibition'}_config.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    
    console.log('[Editor] Downloaded config');
    alert('Configuration saved! File downloaded.');
  }
  
  /**
   * Show file picker to load config
   */
  showLoadDialog(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const config = JSON.parse(event.target?.result as string);
          this.applyConfig(config);
          alert('Configuration loaded!');
        } catch (err) {
          alert('Failed to load configuration: Invalid JSON');
        }
      };
      reader.readAsText(file);
    };
    
    input.click();
  }
  
  /**
   * Get full configuration including transforms
   */
  getFullConfig(): Record<string, unknown> {
    const objects: Record<string, unknown>[] = [];
    
    this.placedArtworks.forEach((placed, id) => {
      const obj = placed.object3D;
      objects.push({
        id,
        assetId: placed.assetId,
        position: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
        rotation: { 
          x: THREE.MathUtils.radToDeg(obj.rotation.x),
          y: THREE.MathUtils.radToDeg(obj.rotation.y),
          z: THREE.MathUtils.radToDeg(obj.rotation.z)
        },
        scale: obj.scale.x,
        visible: obj.visible,
        lighting: placed.lighting
      });
    });
    
    const config = {
      version: '1.0',
      savedAt: new Date().toISOString(),
      exhibition: {
        title: this.exhibitionConfig.title,
        visibility: this.exhibitionConfig.visibility,
        startDate: this.exhibitionConfig.startDate,
        endDate: this.exhibitionConfig.endDate
      },
      spawnPoint: {
        x: this.spawnPoint.position.x,
        y: this.spawnPoint.position.y,
        z: this.spawnPoint.position.z
      },
      objects
    };
    
    console.log('[Editor] Saving config with spawn point:', config.spawnPoint);
    return config;
  }
  
  /**
   * Apply a loaded configuration
   */
  applyConfig(config: Record<string, unknown>): void {
    // Apply exhibition settings
    if (config.exhibition) {
      const ex = config.exhibition as Record<string, string>;
      this.exhibitionConfig.title = ex.title;
      this.exhibitionConfig.visibility = ex.visibility as 'public' | 'invite-only' | 'private';
      (this.topBar.querySelector('#exhibition-title') as HTMLInputElement).value = ex.title || '';
    }
    
    // Apply spawn point
    if (config.spawnPoint) {
      const sp = config.spawnPoint as { x: number; y: number; z: number };
      this.spawnPoint.position.set(sp.x, sp.y, sp.z);
      this.spawnPoint.visible = true;
      console.log('[Editor] Spawn point loaded:', sp);
      
      // Also move camera to spawn point on load
      this.camera.position.set(sp.x, sp.y, sp.z);
    }
    
    // Apply object transforms
    if (config.objects && Array.isArray(config.objects)) {
      (config.objects as Record<string, unknown>[]).forEach(objConfig => {
        const id = objConfig.id as string;
        const placed = this.placedArtworks.get(id);
        
        if (placed) {
          const pos = objConfig.position as { x: number; y: number; z: number };
          const rot = objConfig.rotation as { x: number; y: number; z: number };
          const scale = objConfig.scale as number;
          
          placed.object3D.position.set(pos.x, pos.y, pos.z);
          placed.object3D.rotation.set(
            THREE.MathUtils.degToRad(rot.x),
            THREE.MathUtils.degToRad(rot.y),
            THREE.MathUtils.degToRad(rot.z)
          );
          placed.object3D.scale.setScalar(scale);
          placed.object3D.visible = objConfig.visible as boolean;
          
          if (objConfig.lighting) {
            placed.lighting = objConfig.lighting as PlacedArtwork['lighting'];
          }
        }
      });
    }
    
    console.log('[Editor] Applied config');
  }
  
  /**
   * Auto-save on changes (call this after transforms)
   */
  autoSave(): void {
    this.saveToLocalStorage();
  }
  
  getConfig(): ExhibitionConfig {
    const artworks: PlacedArtwork[] = [];
    this.placedArtworks.forEach(a => artworks.push(a));
    
    return {
      id: 'exhibition_' + Date.now(),
      title: this.exhibitionConfig.title || 'Untitled',
      visibility: this.exhibitionConfig.visibility || 'private',
      startDate: this.exhibitionConfig.startDate || '',
      endDate: this.exhibitionConfig.endDate || '',
      webLink: '',
      vrPasscode: '',
      thumbnailUrl: '',
      environment: {
        backgroundColor: '#000000',
        ambientLight: 0.4
      },
      artworks
    };
  }
}
