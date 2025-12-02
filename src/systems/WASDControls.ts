/**
 * WASDControls - First-person keyboard movement
 */

import * as THREE from 'three';

// Use generic type for OrbitControls to avoid import issues
interface OrbitControlsLike {
  target: THREE.Vector3;
}

export class WASDControls {
  private camera: THREE.Camera;
  private controls?: OrbitControlsLike;  // OrbitControls to sync target with
  private moveSpeed: number = 0.3;  // Base speed
  private keys: Set<string> = new Set();
  private enabled: boolean = true;
  private lockY: boolean = true;  // Lock Y position by default
  private lockedYPosition: number = 1.6;  // Eye height
  
  // Smoothing
  private velocity: THREE.Vector3 = new THREE.Vector3();
  private damping: number = 0.08;  // Lower = smoother

  constructor(camera: THREE.Camera, controls?: OrbitControlsLike) {
    this.camera = camera;
    this.controls = controls;
    this.lockedYPosition = camera.position.y;  // Use current camera Y
    
    window.addEventListener('keydown', this.onKeyDown.bind(this));
    window.addEventListener('keyup', this.onKeyUp.bind(this));
  }

  private onKeyDown(e: KeyboardEvent): void {
    // Ignore if typing in input
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      return;
    }
    this.keys.add(e.key.toLowerCase());
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.key.toLowerCase());
  }

  /**
   * Set movement speed
   */
  setSpeed(speed: number): void {
    this.moveSpeed = speed;
  }

  /**
   * Enable/disable controls
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Lock/unlock Y position
   */
  setLockY(locked: boolean, yPosition?: number): void {
    this.lockY = locked;
    if (yPosition !== undefined) {
      this.lockedYPosition = yPosition;
    }
  }

  /**
   * Call in animation loop
   */
  update(): void {
    if (!this.enabled) return;

    const targetVelocity = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();

    // Get camera direction (but keep movement horizontal)
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    // Get right vector
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0));

    // WASD movement - build target velocity
    if (this.keys.has('w')) targetVelocity.add(forward);
    if (this.keys.has('s')) targetVelocity.sub(forward);
    if (this.keys.has('a')) targetVelocity.sub(right);
    if (this.keys.has('d')) targetVelocity.add(right);

    // Shift for faster movement
    const speed = this.keys.has('shift') ? this.moveSpeed * 2.5 : this.moveSpeed;

    // Normalize and apply speed to target velocity
    if (targetVelocity.length() > 0) {
      targetVelocity.normalize().multiplyScalar(speed);
    }

    // Smoothly interpolate current velocity toward target velocity
    this.velocity.lerp(targetVelocity, this.damping);

    // Apply smoothed movement (higher threshold to ignore micro-movements)
    if (this.velocity.length() > 0.005) {
      const movement = this.velocity.clone();
      this.camera.position.add(movement);
      
      // Also move OrbitControls target to prevent rotation fighting
      if (this.controls) {
        this.controls.target.add(movement);
      }
    } else {
      // Stop completely when velocity is very small
      this.velocity.set(0, 0, 0);
    }

    // Lock Y position if enabled
    if (this.lockY) {
      this.camera.position.y = this.lockedYPosition;
      if (this.controls) {
        this.controls.target.y = this.lockedYPosition;
      }
    }
  }

  /**
   * Dispose of event listeners
   */
  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown.bind(this));
    window.removeEventListener('keyup', this.onKeyUp.bind(this));
  }
}
