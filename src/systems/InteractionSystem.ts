// ============================================
// Interaction System - Click/Hover Handling
// ============================================

import * as THREE from 'three';
import type { SceneManager } from '../core/SceneManager';
import type { CountryCode } from '../types';

export interface InteractionEvents {
  onPortalClick?: (countryCode: CountryCode) => void;
  onBackToHub?: () => void;
  onGarmentClick?: (garmentId: string, type: 'model' | 'poster' | 'video') => void;
  onHover?: (object: THREE.Object3D | null) => void;
}

export class InteractionSystem {
  private sceneManager: SceneManager;
  private raycaster: THREE.Raycaster;
  private pointer: THREE.Vector2;
  private clickableObjects: THREE.Object3D[] = [];
  private hoveredObject: THREE.Object3D | null = null;
  private events: InteractionEvents;

  constructor(sceneManager: SceneManager, events: InteractionEvents = {}) {
    this.sceneManager = sceneManager;
    this.events = events;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    const canvas = this.sceneManager.renderer.domElement;
    
    canvas.addEventListener('pointermove', this.onPointerMove.bind(this));
    canvas.addEventListener('click', this.onClick.bind(this));
    canvas.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false });
  }

  private updatePointer(event: PointerEvent | Touch): void {
    const canvas = this.sceneManager.renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerMove(event: PointerEvent): void {
    this.updatePointer(event);
    this.checkHover();
  }

  private onClick(event: MouseEvent): void {
    // Prevent if this was a drag
    if (Math.abs(event.movementX) > 5 || Math.abs(event.movementY) > 5) return;
    
    this.handleInteraction();
  }

  private onTouchStart(event: TouchEvent): void {
    if (event.touches.length === 1) {
      this.updatePointer(event.touches[0]);
      this.handleInteraction();
    }
  }

  private checkHover(): void {
    this.raycaster.setFromCamera(this.pointer, this.sceneManager.camera);
    const intersects = this.raycaster.intersectObjects(this.clickableObjects, true);

    let newHovered: THREE.Object3D | null = null;

    if (intersects.length > 0) {
      // Find the first clickable object in the hierarchy
      for (const intersect of intersects) {
        let obj: THREE.Object3D | null = intersect.object;
        while (obj) {
          if (obj.userData.clickable || obj.userData.type) {
            newHovered = obj;
            break;
          }
          obj = obj.parent;
        }
        if (newHovered) break;
      }
    }

    if (newHovered !== this.hoveredObject) {
      // Reset previous
      if (this.hoveredObject) {
        this.setObjectHighlight(this.hoveredObject, false);
      }
      
      // Highlight new
      if (newHovered) {
        this.setObjectHighlight(newHovered, true);
        document.body.style.cursor = 'pointer';
      } else {
        document.body.style.cursor = 'default';
      }

      this.hoveredObject = newHovered;
      this.events.onHover?.(newHovered);
    }
  }

  private setObjectHighlight(object: THREE.Object3D, highlighted: boolean): void {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
      object.material.emissive.setHex(highlighted ? 0x333333 : 0x000000);
    }
  }

  private handleInteraction(): void {
    this.raycaster.setFromCamera(this.pointer, this.sceneManager.camera);
    const intersects = this.raycaster.intersectObjects(this.clickableObjects, true);

    if (intersects.length === 0) return;

    // Find clicked object with interaction data
    for (const intersect of intersects) {
      let obj: THREE.Object3D | null = intersect.object;
      
      while (obj) {
        const userData = obj.userData;

        // Portal click
        if (userData.type === 'portal' && userData.countryCode) {
          this.events.onPortalClick?.(userData.countryCode as CountryCode);
          return;
        }

        // Back to hub portal
        if (userData.type === 'backPortal') {
          this.events.onBackToHub?.();
          return;
        }

        // Garment interactions
        if (userData.garmentId) {
          if (userData.type === 'model') {
            this.events.onGarmentClick?.(userData.garmentId, 'model');
            return;
          }
          if (userData.type === 'poster') {
            this.events.onGarmentClick?.(userData.garmentId, 'poster');
            return;
          }
          if (userData.type === 'video') {
            this.events.onGarmentClick?.(userData.garmentId, 'video');
            return;
          }
        }

        obj = obj.parent;
      }
    }
  }

  setClickableObjects(objects: THREE.Object3D[]): void {
    this.clickableObjects = objects;
  }

  addClickableObjects(objects: THREE.Object3D[]): void {
    this.clickableObjects.push(...objects);
  }

  removeClickableObjects(objects: THREE.Object3D[]): void {
    this.clickableObjects = this.clickableObjects.filter(o => !objects.includes(o));
  }

  dispose(): void {
    const canvas = this.sceneManager.renderer.domElement;
    canvas.removeEventListener('pointermove', this.onPointerMove.bind(this));
    canvas.removeEventListener('click', this.onClick.bind(this));
    document.body.style.cursor = 'default';
  }
}
