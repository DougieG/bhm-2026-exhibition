/**
 * DebugPanel - In-scene parameter tweaking tool
 * Allows real-time adjustment of splat and model transforms
 */

import * as THREE from 'three';

export interface TweakableObject {
  name: string;
  object: THREE.Object3D;
  type: 'splat' | 'model' | 'group';
}

export class DebugPanel {
  private panel: HTMLElement;
  private objects: Map<string, TweakableObject> = new Map();
  private isVisible: boolean = false;
  private onChange?: (name: string, property: string, value: number) => void;

  constructor() {
    this.panel = this.createPanel();
    document.body.appendChild(this.panel);
    
    // Toggle with ~ key
    window.addEventListener('keydown', (e) => {
      if (e.key === '`' || e.key === '~') {
        this.toggle();
      }
    });
  }

  private createPanel(): HTMLElement {
    const panel = document.createElement('div');
    panel.id = 'debug-panel';
    panel.innerHTML = `
      <div class="debug-header">
        <h3>🎛️ Scene Tweaker</h3>
        <span class="debug-hint">Press ~ to toggle</span>
      </div>
      <div class="debug-content"></div>
    `;
    panel.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      width: 320px;
      max-height: 80vh;
      background: rgba(0, 0, 0, 0.9);
      color: white;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      border-radius: 8px;
      padding: 10px;
      z-index: 10000;
      display: none;
      overflow-y: auto;
      box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    `;
    return panel;
  }

  /**
   * Register an object for tweaking
   */
  register(name: string, object: THREE.Object3D, type: TweakableObject['type'] = 'model'): void {
    this.objects.set(name, { name, object, type });
    this.rebuildUI();
  }

  /**
   * Unregister an object
   */
  unregister(name: string): void {
    this.objects.delete(name);
    this.rebuildUI();
  }

  /**
   * Set callback for value changes
   */
  setOnChange(callback: (name: string, property: string, value: number) => void): void {
    this.onChange = callback;
  }

  /**
   * Toggle panel visibility
   */
  toggle(): void {
    this.isVisible = !this.isVisible;
    this.panel.style.display = this.isVisible ? 'block' : 'none';
    if (this.isVisible) {
      this.rebuildUI();
    }
  }

  /**
   * Show the panel
   */
  show(): void {
    this.isVisible = true;
    this.panel.style.display = 'block';
    this.rebuildUI();
  }

  /**
   * Hide the panel
   */
  hide(): void {
    this.isVisible = false;
    this.panel.style.display = 'none';
  }

  private rebuildUI(): void {
    const content = this.panel.querySelector('.debug-content') as HTMLElement;
    if (!content) return;

    content.innerHTML = '';

    this.objects.forEach((tweakable, name) => {
      const section = this.createObjectSection(name, tweakable);
      content.appendChild(section);
    });

    // Add camera section
    content.appendChild(this.createCameraSection());
  }

  private createObjectSection(name: string, tweakable: TweakableObject): HTMLElement {
    const obj = tweakable.object;
    const section = document.createElement('div');
    section.className = 'debug-section';
    section.style.cssText = `
      margin-bottom: 15px;
      padding: 10px;
      background: rgba(255,255,255,0.1);
      border-radius: 4px;
    `;

    const icon = tweakable.type === 'splat' ? '🌐' : tweakable.type === 'group' ? '📁' : '🎨';
    
    section.innerHTML = `
      <div style="font-weight: bold; margin-bottom: 8px; color: #4fc3f7;">${icon} ${name}</div>
      <div class="controls"></div>
    `;

    const controls = section.querySelector('.controls') as HTMLElement;

    // Position controls
    controls.appendChild(this.createVector3Control(name, 'Position', obj.position, -100, 100, 0.5));
    
    // Rotation controls (in degrees)
    const rotDeg = {
      x: THREE.MathUtils.radToDeg(obj.rotation.x),
      y: THREE.MathUtils.radToDeg(obj.rotation.y),
      z: THREE.MathUtils.radToDeg(obj.rotation.z),
    };
    controls.appendChild(this.createRotationControl(name, 'Rotation', obj, rotDeg));
    
    // Scale control
    controls.appendChild(this.createScaleControl(name, 'Scale', obj));

    // Copy button
    const copyBtn = document.createElement('button');
    copyBtn.textContent = '📋 Copy Config';
    copyBtn.style.cssText = `
      margin-top: 8px;
      padding: 4px 8px;
      background: #4fc3f7;
      color: black;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 11px;
    `;
    copyBtn.onclick = () => this.copyConfig(name, obj);
    controls.appendChild(copyBtn);

    return section;
  }

  private createVector3Control(
    objName: string,
    label: string,
    vec: THREE.Vector3,
    min: number,
    max: number,
    step: number
  ): HTMLElement {
    const container = document.createElement('div');
    container.style.marginBottom = '8px';
    container.innerHTML = `<div style="color: #aaa; margin-bottom: 4px;">${label}</div>`;

    ['x', 'y', 'z'].forEach(axis => {
      const row = document.createElement('div');
      row.style.cssText = 'display: flex; align-items: center; margin-bottom: 2px;';
      
      const axisLabel = document.createElement('span');
      axisLabel.textContent = axis.toUpperCase();
      axisLabel.style.cssText = 'width: 20px; color: #888;';
      
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(vec[axis as keyof THREE.Vector3]);
      input.style.cssText = 'flex: 1; margin: 0 8px;';
      
      const valueDisplay = document.createElement('span');
      valueDisplay.textContent = (vec[axis as keyof THREE.Vector3] as number).toFixed(1);
      valueDisplay.style.cssText = 'width: 50px; text-align: right;';
      
      input.oninput = () => {
        const val = parseFloat(input.value);
        (vec as unknown as Record<string, number>)[axis] = val;
        valueDisplay.textContent = val.toFixed(1);
        this.onChange?.(objName, `position.${axis}`, val);
      };

      row.appendChild(axisLabel);
      row.appendChild(input);
      row.appendChild(valueDisplay);
      container.appendChild(row);
    });

    return container;
  }

  private createRotationControl(
    objName: string,
    label: string,
    obj: THREE.Object3D,
    rotDeg: { x: number; y: number; z: number }
  ): HTMLElement {
    const container = document.createElement('div');
    container.style.marginBottom = '8px';
    container.innerHTML = `<div style="color: #aaa; margin-bottom: 4px;">${label} (deg)</div>`;

    ['x', 'y', 'z'].forEach(axis => {
      const row = document.createElement('div');
      row.style.cssText = 'display: flex; align-items: center; margin-bottom: 2px;';
      
      const axisLabel = document.createElement('span');
      axisLabel.textContent = axis.toUpperCase();
      axisLabel.style.cssText = 'width: 20px; color: #888;';
      
      const input = document.createElement('input');
      input.type = 'range';
      input.min = '-180';
      input.max = '180';
      input.step = '1';
      input.value = String(rotDeg[axis as keyof typeof rotDeg]);
      input.style.cssText = 'flex: 1; margin: 0 8px;';
      
      const valueDisplay = document.createElement('span');
      valueDisplay.textContent = rotDeg[axis as keyof typeof rotDeg].toFixed(0) + '°';
      valueDisplay.style.cssText = 'width: 50px; text-align: right;';
      
      input.oninput = () => {
        const val = parseFloat(input.value);
        rotDeg[axis as keyof typeof rotDeg] = val;
        obj.rotation[axis as 'x' | 'y' | 'z'] = THREE.MathUtils.degToRad(val);
        valueDisplay.textContent = val.toFixed(0) + '°';
        this.onChange?.(objName, `rotation.${axis}`, val);
      };

      row.appendChild(axisLabel);
      row.appendChild(input);
      row.appendChild(valueDisplay);
      container.appendChild(row);
    });

    return container;
  }

  private createScaleControl(objName: string, label: string, obj: THREE.Object3D): HTMLElement {
    const container = document.createElement('div');
    container.style.marginBottom = '8px';
    
    const row = document.createElement('div');
    row.style.cssText = 'display: flex; align-items: center;';
    
    const labelEl = document.createElement('span');
    labelEl.textContent = label;
    labelEl.style.cssText = 'color: #aaa; width: 50px;';
    
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0.1';
    input.max = '50';
    input.step = '0.5';
    input.value = String(obj.scale.x);
    input.style.cssText = 'flex: 1; margin: 0 8px;';
    
    const valueDisplay = document.createElement('span');
    valueDisplay.textContent = obj.scale.x.toFixed(1);
    valueDisplay.style.cssText = 'width: 50px; text-align: right;';
    
    input.oninput = () => {
      const val = parseFloat(input.value);
      obj.scale.setScalar(val);
      valueDisplay.textContent = val.toFixed(1);
      this.onChange?.(objName, 'scale', val);
    };

    row.appendChild(labelEl);
    row.appendChild(input);
    row.appendChild(valueDisplay);
    container.appendChild(row);

    return container;
  }

  private createCameraSection(): HTMLElement {
    const section = document.createElement('div');
    section.className = 'debug-section';
    section.style.cssText = `
      margin-bottom: 15px;
      padding: 10px;
      background: rgba(255,255,255,0.05);
      border-radius: 4px;
    `;
    section.innerHTML = `
      <div style="font-weight: bold; margin-bottom: 8px; color: #ffb74d;">📷 Camera Info</div>
      <div class="camera-info" style="font-size: 10px; color: #888;">
        Use WASD to move, mouse to look
      </div>
    `;
    return section;
  }

  private copyConfig(name: string, obj: THREE.Object3D): void {
    const config = {
      position: {
        x: parseFloat(obj.position.x.toFixed(2)),
        y: parseFloat(obj.position.y.toFixed(2)),
        z: parseFloat(obj.position.z.toFixed(2)),
      },
      rotation: {
        x: parseFloat(THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(0)),
        y: parseFloat(THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(0)),
        z: parseFloat(THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(0)),
      },
      scale: parseFloat(obj.scale.x.toFixed(2)),
    };

    const configStr = `// ${name} config
{
  position: { x: ${config.position.x}, y: ${config.position.y}, z: ${config.position.z} },
  rotation: { x: ${config.rotation.x}, y: ${config.rotation.y}, z: ${config.rotation.z} },
  scale: ${config.scale},
}`;

    navigator.clipboard.writeText(configStr).then(() => {
      console.log(`[Debug] Copied config for ${name}`);
      alert(`Config copied to clipboard!\n\n${configStr}`);
    });
  }

  /**
   * Update a specific object's display values (call after external changes)
   */
  refresh(): void {
    if (this.isVisible) {
      this.rebuildUI();
    }
  }
}
