/**
 * EditorPanel - Main CMS interface for configuring the virtual museum
 * Inspired by Vortic-style 3D space configuration tools
 */

import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

export interface AssetEntry {
  id: string;
  name: string;
  type: 'model' | 'splat' | 'image' | 'video';
  path: string;
  thumbnail?: string;
  metadata?: Record<string, unknown>;
}

export interface PlacedObject {
  id: string;
  assetId: string;
  name: string;
  object3D: THREE.Object3D;
  transform: {
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    scale: number;
  };
  visible: boolean;
  locked: boolean;
}

export interface SpaceConfig {
  id: string;
  name: string;
  environment: {
    backgroundColor: string;
    ambientLightColor: string;
    ambientLightIntensity: number;
    directionalLightColor: string;
    directionalLightIntensity: number;
    directionalLightPosition: { x: number; y: number; z: number };
  };
  camera: {
    startPosition: { x: number; y: number; z: number };
    startTarget: { x: number; y: number; z: number };
  };
  objects: PlacedObject[];
}

export class EditorPanel {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private transformControls: TransformControls;
  
  private assets: Map<string, AssetEntry> = new Map();
  private placedObjects: Map<string, PlacedObject> = new Map();
  private selectedObject: PlacedObject | null = null;
  
  private isVisible: boolean = false;
  private mode: 'translate' | 'rotate' | 'scale' = 'translate';
  
  private onChange?: (config: SpaceConfig) => void;

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    renderer: THREE.WebGLRenderer,
    domElement: HTMLElement
  ) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    
    // Create transform controls (disabled due to Three.js module issue)
    // Using number inputs instead
    this.transformControls = new TransformControls(camera, renderer.domElement);
    this.transformControls.addEventListener('change', () => this.onTransformChange());
    this.transformControls.addEventListener('dragging-changed', (e: any) => {
      (window as any).__orbitControlsEnabled = !e.value;
    });
    // Don't add to scene - using input fields instead
    console.log('[EditorPanel] Transform controls created (gizmo disabled, using inputs)');
    
    // Create UI
    this.container = this.createUI();
    domElement.appendChild(this.container);
    
    // Keyboard shortcuts
    this.setupKeyboardShortcuts();
  }

  private createUI(): HTMLElement {
    const panel = document.createElement('div');
    panel.id = 'editor-panel';
    panel.innerHTML = `
      <div class="editor-header">
        <h2>🎨 Space Editor</h2>
        <div class="editor-tabs">
          <button class="tab active" data-tab="objects">Objects</button>
          <button class="tab" data-tab="assets">Assets</button>
          <button class="tab" data-tab="environment">Environment</button>
          <button class="tab" data-tab="export">Export</button>
        </div>
      </div>
      
      <div class="editor-content">
        <!-- Objects Tab -->
        <div class="tab-content active" id="tab-objects">
          <div class="toolbar">
            <button class="tool-btn active" data-mode="translate" title="Move (G)">↔️</button>
            <button class="tool-btn" data-mode="rotate" title="Rotate (R)">🔄</button>
            <button class="tool-btn" data-mode="scale" title="Scale (S)">📐</button>
            <span class="separator"></span>
            <button class="tool-btn" id="btn-duplicate" title="Duplicate">📋</button>
            <button class="tool-btn" id="btn-delete" title="Delete">🗑️</button>
          </div>
          
          <div class="section">
            <h3>Scene Objects</h3>
            <div id="object-list" class="object-list"></div>
          </div>
          
          <div class="section" id="transform-section" style="display:none;">
            <h3>Transform</h3>
            <div class="transform-controls">
              <div class="control-group">
                <label>Position</label>
                <div class="xyz-inputs">
                  <input type="number" id="pos-x" step="0.1" placeholder="X">
                  <input type="number" id="pos-y" step="0.1" placeholder="Y">
                  <input type="number" id="pos-z" step="0.1" placeholder="Z">
                </div>
              </div>
              <div class="control-group">
                <label>Rotation (deg)</label>
                <div class="xyz-inputs">
                  <input type="number" id="rot-x" step="1" placeholder="X">
                  <input type="number" id="rot-y" step="1" placeholder="Y">
                  <input type="number" id="rot-z" step="1" placeholder="Z">
                </div>
              </div>
              <div class="control-group">
                <label>Scale</label>
                <input type="number" id="scale" step="0.1" value="1" min="0.01">
              </div>
            </div>
          </div>
        </div>
        
        <!-- Assets Tab -->
        <div class="tab-content" id="tab-assets">
          <div class="section">
            <h3>Upload Asset</h3>
            <div class="upload-zone" id="upload-zone">
              <span>📁 Drop files here or click to upload</span>
              <input type="file" id="file-input" multiple accept=".glb,.gltf,.splat,.spz,.jpg,.png,.mp4" hidden>
            </div>
          </div>
          
          <div class="section">
            <h3>Asset Library</h3>
            <div id="asset-library" class="asset-grid"></div>
          </div>
        </div>
        
        <!-- Environment Tab -->
        <div class="tab-content" id="tab-environment">
          <div class="section">
            <h3>Background</h3>
            <div class="control-group">
              <label>Color</label>
              <input type="color" id="bg-color" value="#000000">
            </div>
          </div>
          
          <div class="section">
            <h3>Ambient Light</h3>
            <div class="control-group">
              <label>Color</label>
              <input type="color" id="ambient-color" value="#ffffff">
            </div>
            <div class="control-group">
              <label>Intensity</label>
              <input type="range" id="ambient-intensity" min="0" max="2" step="0.1" value="0.4">
            </div>
          </div>
          
          <div class="section">
            <h3>Directional Light</h3>
            <div class="control-group">
              <label>Color</label>
              <input type="color" id="dir-color" value="#ffffff">
            </div>
            <div class="control-group">
              <label>Intensity</label>
              <input type="range" id="dir-intensity" min="0" max="3" step="0.1" value="1">
            </div>
          </div>
          
          <div class="section">
            <h3>Camera Start</h3>
            <div class="control-group">
              <label>Position</label>
              <div class="xyz-inputs">
                <input type="number" id="cam-pos-x" step="0.5" value="0">
                <input type="number" id="cam-pos-y" step="0.5" value="1.6">
                <input type="number" id="cam-pos-z" step="0.5" value="0">
              </div>
            </div>
            <button id="btn-set-camera" class="btn-primary">Set to Current View</button>
          </div>
        </div>
        
        <!-- Export Tab -->
        <div class="tab-content" id="tab-export">
          <div class="section">
            <h3>Save Configuration</h3>
            <div class="control-group">
              <label>Space Name</label>
              <input type="text" id="space-name" value="My Museum Space">
            </div>
            <button id="btn-export-json" class="btn-primary">📥 Export JSON</button>
            <button id="btn-copy-config" class="btn-secondary">📋 Copy to Clipboard</button>
          </div>
          
          <div class="section">
            <h3>Load Configuration</h3>
            <div class="upload-zone" id="config-upload-zone">
              <span>📁 Drop config.json here</span>
              <input type="file" id="config-input" accept=".json" hidden>
            </div>
          </div>
          
          <div class="section">
            <h3>Quick Actions</h3>
            <button id="btn-reset" class="btn-danger">🔄 Reset to Default</button>
          </div>
        </div>
      </div>
      
      <div class="editor-footer">
        <span class="hint">Press <kbd>E</kbd> to toggle editor</span>
      </div>
    `;
    
    this.applyStyles(panel);
    this.setupEventListeners(panel);
    
    panel.style.display = 'none';
    return panel;
  }

  private applyStyles(panel: HTMLElement): void {
    const style = document.createElement('style');
    style.textContent = `
      #editor-panel {
        position: fixed;
        left: 10px;
        top: 10px;
        width: 320px;
        max-height: 90vh;
        background: rgba(20, 20, 30, 0.95);
        color: #fff;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 13px;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        z-index: 10001;
        display: flex;
        flex-direction: column;
      }
      
      .editor-header {
        padding: 15px;
        background: rgba(255,255,255,0.05);
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }
      
      .editor-header h2 {
        margin: 0 0 12px 0;
        font-size: 16px;
        font-weight: 600;
      }
      
      .editor-tabs {
        display: flex;
        gap: 4px;
      }
      
      .editor-tabs .tab {
        flex: 1;
        padding: 8px 4px;
        background: rgba(255,255,255,0.05);
        border: none;
        color: #888;
        font-size: 11px;
        cursor: pointer;
        border-radius: 6px;
        transition: all 0.2s;
      }
      
      .editor-tabs .tab:hover {
        background: rgba(255,255,255,0.1);
        color: #fff;
      }
      
      .editor-tabs .tab.active {
        background: #4fc3f7;
        color: #000;
      }
      
      .editor-content {
        flex: 1;
        overflow-y: auto;
        padding: 15px;
      }
      
      .tab-content {
        display: none;
      }
      
      .tab-content.active {
        display: block;
      }
      
      .section {
        margin-bottom: 20px;
      }
      
      .section h3 {
        margin: 0 0 10px 0;
        font-size: 12px;
        color: #888;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      
      .toolbar {
        display: flex;
        gap: 4px;
        margin-bottom: 15px;
        padding: 8px;
        background: rgba(255,255,255,0.05);
        border-radius: 8px;
      }
      
      .tool-btn {
        width: 36px;
        height: 36px;
        border: none;
        background: rgba(255,255,255,0.1);
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
        transition: all 0.2s;
      }
      
      .tool-btn:hover {
        background: rgba(255,255,255,0.2);
      }
      
      .tool-btn.active {
        background: #4fc3f7;
      }
      
      .separator {
        width: 1px;
        background: rgba(255,255,255,0.2);
        margin: 0 8px;
      }
      
      .object-list {
        max-height: 200px;
        overflow-y: auto;
      }
      
      .object-item {
        display: flex;
        align-items: center;
        padding: 8px 10px;
        margin-bottom: 4px;
        background: rgba(255,255,255,0.05);
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .object-item:hover {
        background: rgba(255,255,255,0.1);
      }
      
      .object-item.selected {
        background: rgba(79, 195, 247, 0.3);
        border: 1px solid #4fc3f7;
      }
      
      .object-item .icon {
        margin-right: 8px;
      }
      
      .object-item .name {
        flex: 1;
      }
      
      .object-item .actions {
        opacity: 0;
        transition: opacity 0.2s;
      }
      
      .object-item:hover .actions {
        opacity: 1;
      }
      
      .control-group {
        margin-bottom: 12px;
      }
      
      .control-group label {
        display: block;
        margin-bottom: 4px;
        color: #888;
        font-size: 11px;
      }
      
      .control-group input[type="text"],
      .control-group input[type="number"] {
        width: 100%;
        padding: 8px;
        background: rgba(255,255,255,0.1);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 6px;
        color: #fff;
        font-size: 13px;
      }
      
      .control-group input[type="color"] {
        width: 100%;
        height: 36px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
      }
      
      .control-group input[type="range"] {
        width: 100%;
      }
      
      .xyz-inputs {
        display: flex;
        gap: 6px;
      }
      
      .xyz-inputs input {
        flex: 1;
        text-align: center;
      }
      
      .upload-zone {
        padding: 30px;
        border: 2px dashed rgba(255,255,255,0.2);
        border-radius: 8px;
        text-align: center;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .upload-zone:hover {
        border-color: #4fc3f7;
        background: rgba(79, 195, 247, 0.1);
      }
      
      .asset-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }
      
      .asset-item {
        aspect-ratio: 1;
        background: rgba(255,255,255,0.1);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s;
        font-size: 24px;
      }
      
      .asset-item:hover {
        background: rgba(255,255,255,0.2);
        transform: scale(1.05);
      }
      
      .btn-primary {
        width: 100%;
        padding: 12px;
        background: #4fc3f7;
        border: none;
        border-radius: 8px;
        color: #000;
        font-weight: 600;
        cursor: pointer;
        margin-bottom: 8px;
        transition: all 0.2s;
      }
      
      .btn-primary:hover {
        background: #81d4fa;
      }
      
      .btn-secondary {
        width: 100%;
        padding: 12px;
        background: rgba(255,255,255,0.1);
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: 600;
        cursor: pointer;
        margin-bottom: 8px;
        transition: all 0.2s;
      }
      
      .btn-secondary:hover {
        background: rgba(255,255,255,0.2);
      }
      
      .btn-danger {
        width: 100%;
        padding: 12px;
        background: #f44336;
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .btn-danger:hover {
        background: #e53935;
      }
      
      .editor-footer {
        padding: 10px 15px;
        background: rgba(255,255,255,0.05);
        border-top: 1px solid rgba(255,255,255,0.1);
        text-align: center;
      }
      
      .hint {
        color: #666;
        font-size: 11px;
      }
      
      kbd {
        background: rgba(255,255,255,0.1);
        padding: 2px 6px;
        border-radius: 4px;
        font-family: monospace;
      }
    `;
    document.head.appendChild(style);
  }

  private setupEventListeners(panel: HTMLElement): void {
    // Tab switching
    panel.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        panel.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        panel.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        const tabId = `tab-${tab.getAttribute('data-tab')}`;
        panel.querySelector(`#${tabId}`)?.classList.add('active');
      });
    });
    
    // Transform mode buttons
    panel.querySelectorAll('.tool-btn[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode') as 'translate' | 'rotate' | 'scale';
        this.setMode(mode);
        panel.querySelectorAll('.tool-btn[data-mode]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
    
    // Transform inputs
    ['pos-x', 'pos-y', 'pos-z', 'rot-x', 'rot-y', 'rot-z', 'scale'].forEach(id => {
      const input = panel.querySelector(`#${id}`) as HTMLInputElement;
      input?.addEventListener('input', () => this.onInputChange());
    });
    
    // File upload
    const uploadZone = panel.querySelector('#upload-zone');
    const fileInput = panel.querySelector('#file-input') as HTMLInputElement;
    uploadZone?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => this.handleFileUpload(e));
    
    // Export buttons
    panel.querySelector('#btn-export-json')?.addEventListener('click', () => this.exportJSON());
    panel.querySelector('#btn-copy-config')?.addEventListener('click', () => this.copyConfig());
    panel.querySelector('#btn-set-camera')?.addEventListener('click', () => this.setCameraStart());
    
    // Environment controls
    panel.querySelector('#bg-color')?.addEventListener('input', (e) => {
      const color = (e.target as HTMLInputElement).value;
      this.scene.background = new THREE.Color(color);
    });
  }

  private setupKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      
      switch (e.key.toLowerCase()) {
        case 'e':
          if (!e.ctrlKey && !e.metaKey) this.toggle();
          break;
        case 'g':
          this.setMode('translate');
          break;
        case 'r':
          if (!e.ctrlKey && !e.metaKey) this.setMode('rotate');
          break;
        case 's':
          if (!e.ctrlKey && !e.metaKey) this.setMode('scale');
          break;
        case 'delete':
        case 'backspace':
          if (this.selectedObject && this.isVisible) this.deleteSelected();
          break;
        case 'escape':
          this.deselect();
          break;
      }
    });
  }

  // ============================================
  // PUBLIC API
  // ============================================
  
  toggle(): void {
    this.isVisible = !this.isVisible;
    this.container.style.display = this.isVisible ? 'flex' : 'none';
    (this.transformControls as any).visible = this.isVisible;
    if (!this.isVisible) {
      this.deselect();
    }
  }
  
  show(): void {
    this.isVisible = true;
    this.container.style.display = 'flex';
  }
  
  hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    this.deselect();
  }
  
  setMode(mode: 'translate' | 'rotate' | 'scale'): void {
    this.mode = mode;
    this.transformControls.setMode(mode);
    
    // Update UI
    this.container.querySelectorAll('.tool-btn[data-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });
  }
  
  registerObject(id: string, name: string, object3D: THREE.Object3D, assetId: string = ''): void {
    const placed: PlacedObject = {
      id,
      assetId,
      name,
      object3D,
      transform: {
        position: { x: object3D.position.x, y: object3D.position.y, z: object3D.position.z },
        rotation: { 
          x: THREE.MathUtils.radToDeg(object3D.rotation.x),
          y: THREE.MathUtils.radToDeg(object3D.rotation.y),
          z: THREE.MathUtils.radToDeg(object3D.rotation.z)
        },
        scale: object3D.scale.x
      },
      visible: object3D.visible,
      locked: false
    };
    
    this.placedObjects.set(id, placed);
    this.updateObjectList();
  }
  
  select(id: string): void {
    const obj = this.placedObjects.get(id);
    if (!obj || obj.locked) return;
    
    this.selectedObject = obj;
    this.transformControls.attach(obj.object3D);
    this.updateTransformInputs();
    this.updateObjectList();
    
    // Show transform section
    const section = this.container.querySelector('#transform-section') as HTMLElement;
    if (section) section.style.display = 'block';
  }
  
  deselect(): void {
    this.selectedObject = null;
    this.transformControls.detach();
    this.updateObjectList();
    
    // Hide transform section
    const section = this.container.querySelector('#transform-section') as HTMLElement;
    if (section) section.style.display = 'none';
  }
  
  deleteSelected(): void {
    if (!this.selectedObject) return;
    
    this.scene.remove(this.selectedObject.object3D);
    this.placedObjects.delete(this.selectedObject.id);
    this.deselect();
    this.updateObjectList();
  }
  
  setOnChange(callback: (config: SpaceConfig) => void): void {
    this.onChange = callback;
  }
  
  getConfig(): SpaceConfig {
    const objects: PlacedObject[] = [];
    this.placedObjects.forEach(obj => {
      objects.push({
        ...obj,
        transform: {
          position: { x: obj.object3D.position.x, y: obj.object3D.position.y, z: obj.object3D.position.z },
          rotation: {
            x: THREE.MathUtils.radToDeg(obj.object3D.rotation.x),
            y: THREE.MathUtils.radToDeg(obj.object3D.rotation.y),
            z: THREE.MathUtils.radToDeg(obj.object3D.rotation.z)
          },
          scale: obj.object3D.scale.x
        }
      });
    });
    
    const bgColor = this.scene.background instanceof THREE.Color 
      ? '#' + this.scene.background.getHexString() 
      : '#000000';
    
    return {
      id: 'space_' + Date.now(),
      name: (this.container.querySelector('#space-name') as HTMLInputElement)?.value || 'Untitled',
      environment: {
        backgroundColor: bgColor,
        ambientLightColor: '#ffffff',
        ambientLightIntensity: 0.4,
        directionalLightColor: '#ffffff',
        directionalLightIntensity: 1,
        directionalLightPosition: { x: 10, y: 30, z: 10 }
      },
      camera: {
        startPosition: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
        startTarget: { x: 0, y: 1.6, z: -2 }
      },
      objects
    };
  }
  
  // ============================================
  // PRIVATE METHODS
  // ============================================
  
  private updateObjectList(): void {
    const list = this.container.querySelector('#object-list');
    if (!list) return;
    
    list.innerHTML = '';
    this.placedObjects.forEach((obj, id) => {
      const item = document.createElement('div');
      item.className = `object-item ${this.selectedObject?.id === id ? 'selected' : ''}`;
      item.innerHTML = `
        <span class="icon">${obj.locked ? '🔒' : '📦'}</span>
        <span class="name">${obj.name}</span>
        <span class="actions">
          <button class="visibility-btn">${obj.visible ? '👁' : '👁‍🗨'}</button>
        </span>
      `;
      item.addEventListener('click', () => this.select(id));
      
      const visBtn = item.querySelector('.visibility-btn');
      visBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        obj.visible = !obj.visible;
        obj.object3D.visible = obj.visible;
        this.updateObjectList();
      });
      
      list.appendChild(item);
    });
  }
  
  private updateTransformInputs(): void {
    if (!this.selectedObject) return;
    
    const obj = this.selectedObject.object3D;
    
    (this.container.querySelector('#pos-x') as HTMLInputElement).value = obj.position.x.toFixed(2);
    (this.container.querySelector('#pos-y') as HTMLInputElement).value = obj.position.y.toFixed(2);
    (this.container.querySelector('#pos-z') as HTMLInputElement).value = obj.position.z.toFixed(2);
    (this.container.querySelector('#rot-x') as HTMLInputElement).value = THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(0);
    (this.container.querySelector('#rot-y') as HTMLInputElement).value = THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(0);
    (this.container.querySelector('#rot-z') as HTMLInputElement).value = THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(0);
    (this.container.querySelector('#scale') as HTMLInputElement).value = obj.scale.x.toFixed(2);
  }
  
  private onTransformChange(): void {
    if (this.selectedObject) {
      this.updateTransformInputs();
      this.onChange?.(this.getConfig());
    }
  }
  
  private onInputChange(): void {
    if (!this.selectedObject) return;
    
    const obj = this.selectedObject.object3D;
    
    obj.position.x = parseFloat((this.container.querySelector('#pos-x') as HTMLInputElement).value) || 0;
    obj.position.y = parseFloat((this.container.querySelector('#pos-y') as HTMLInputElement).value) || 0;
    obj.position.z = parseFloat((this.container.querySelector('#pos-z') as HTMLInputElement).value) || 0;
    
    obj.rotation.x = THREE.MathUtils.degToRad(parseFloat((this.container.querySelector('#rot-x') as HTMLInputElement).value) || 0);
    obj.rotation.y = THREE.MathUtils.degToRad(parseFloat((this.container.querySelector('#rot-y') as HTMLInputElement).value) || 0);
    obj.rotation.z = THREE.MathUtils.degToRad(parseFloat((this.container.querySelector('#rot-z') as HTMLInputElement).value) || 0);
    
    const scale = parseFloat((this.container.querySelector('#scale') as HTMLInputElement).value) || 1;
    obj.scale.setScalar(scale);
    
    this.onChange?.(this.getConfig());
  }
  
  private handleFileUpload(e: Event): void {
    const input = e.target as HTMLInputElement;
    const files = input.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      const id = 'asset_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      let type: AssetEntry['type'] = 'model';
      
      if (file.name.endsWith('.splat') || file.name.endsWith('.spz')) {
        type = 'splat';
      } else if (file.name.match(/\.(jpg|jpeg|png|gif)$/i)) {
        type = 'image';
      } else if (file.name.match(/\.(mp4|webm)$/i)) {
        type = 'video';
      }
      
      const asset: AssetEntry = {
        id,
        name: file.name,
        type,
        path: URL.createObjectURL(file)
      };
      
      this.assets.set(id, asset);
      this.updateAssetLibrary();
    });
  }
  
  private updateAssetLibrary(): void {
    const library = this.container.querySelector('#asset-library');
    if (!library) return;
    
    library.innerHTML = '';
    this.assets.forEach((asset, id) => {
      const item = document.createElement('div');
      item.className = 'asset-item';
      item.title = asset.name;
      
      const icon = asset.type === 'splat' ? '🌐' : 
                   asset.type === 'image' ? '🖼️' :
                   asset.type === 'video' ? '🎬' : '📦';
      item.innerHTML = icon;
      
      item.addEventListener('click', () => {
        console.log('[Editor] Add asset to scene:', asset.name);
        // TODO: Load and add to scene
      });
      
      library.appendChild(item);
    });
  }
  
  private exportJSON(): void {
    const config = this.getConfig();
    const json = JSON.stringify(config, null, 2);
    
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.name.replace(/\s+/g, '_')}_config.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  }
  
  private copyConfig(): void {
    const config = this.getConfig();
    const json = JSON.stringify(config, null, 2);
    
    navigator.clipboard.writeText(json).then(() => {
      alert('Configuration copied to clipboard!');
    });
  }
  
  private setCameraStart(): void {
    const pos = this.camera.position;
    (this.container.querySelector('#cam-pos-x') as HTMLInputElement).value = pos.x.toFixed(2);
    (this.container.querySelector('#cam-pos-y') as HTMLInputElement).value = pos.y.toFixed(2);
    (this.container.querySelector('#cam-pos-z') as HTMLInputElement).value = pos.z.toFixed(2);
  }
}
