// ============================================
// Scene Manager - Core Rendering & State
// ============================================

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import type { CountryCode, SceneState } from '../types';

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: OrbitControls;
  
  private clock: THREE.Clock;
  private animationCallbacks: ((delta: number) => void)[] = [];
  
  public state: SceneState = {
    currentRoom: 'hub',
    loadedRooms: new Set(['hub']),
    activeGarment: null,
    isTransitioning: false,
  };

  // Scene groups for organization
  public hubGroup: THREE.Group;
  public roomGroups: Map<CountryCode, THREE.Group> = new Map();
  public uiGroup: THREE.Group;

  constructor(container: HTMLElement) {
    // Initialize Three.js scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000); // Black for splat
    // this.scene.fog = new THREE.Fog(0xf5f0e6, 50, 150); // Disabled - can cause jitter with splats

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 1.6, 0); // Center of model, eye level

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,  // Not needed, improves perf
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(1);  // Fixed pixel ratio for consistent rendering
    this.renderer.shadowMap.enabled = false;  // Disable shadows for splat env
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.xr.enabled = true;
    container.appendChild(this.renderer.domElement);

    // Add VR button
    container.appendChild(VRButton.createButton(this.renderer));

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = false;  // Disable damping to prevent jitter
    this.controls.maxPolarAngle = Math.PI * 0.85;
    this.controls.minDistance = 0.1;
    this.controls.maxDistance = 100;
    this.controls.target.set(0, 1.6, -2); // In front of camera
    this.controls.enablePan = false;  // Disable pan, use WASD instead

    // Scene organization groups
    this.hubGroup = new THREE.Group();
    this.hubGroup.name = 'hub_courtyard';
    this.scene.add(this.hubGroup);

    this.uiGroup = new THREE.Group();
    this.uiGroup.name = 'ui_system';
    this.scene.add(this.uiGroup);

    // Clock for animation
    this.clock = new THREE.Clock();

    // Setup lighting
    this.setupLighting();

    // Handle resize
    window.addEventListener('resize', this.onResize.bind(this));

    // Start render loop
    this.renderer.setAnimationLoop(this.animate.bind(this));
  }

  private setupLighting(): void {
    // Ambient light - soft fill
    const ambient = new THREE.AmbientLight(0xfff5e6, 0.4);
    this.scene.add(ambient);

    // Main skylight - simulating MOWAA's slatted ceiling
    const skylight = new THREE.DirectionalLight(0xffffff, 1.0);
    skylight.position.set(10, 30, 10);
    skylight.castShadow = true;
    skylight.shadow.mapSize.width = 2048;
    skylight.shadow.mapSize.height = 2048;
    skylight.shadow.camera.near = 0.5;
    skylight.shadow.camera.far = 100;
    skylight.shadow.camera.left = -30;
    skylight.shadow.camera.right = 30;
    skylight.shadow.camera.top = 30;
    skylight.shadow.camera.bottom = -30;
    this.scene.add(skylight);

    // Secondary fill light
    const fillLight = new THREE.DirectionalLight(0xffe4c4, 0.3);
    fillLight.position.set(-10, 15, -10);
    this.scene.add(fillLight);

    // Hemisphere light for natural sky/ground bounce
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xb97a56, 0.4);
    this.scene.add(hemiLight);
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  private animate(): void {
    const delta = this.clock.getDelta();

    // Run animation callbacks first (includes WASD movement)
    this.animationCallbacks.forEach(cb => cb(delta));

    // Update OrbitControls after WASD (for mouse look only)
    this.controls.update();

    // Render
    this.renderer.render(this.scene, this.camera);
  }

  // ============================================
  // ROOM MANAGEMENT
  // ============================================
  createRoomGroup(countryCode: CountryCode): THREE.Group {
    const group = new THREE.Group();
    group.name = `room_${countryCode}`;
    group.visible = false;
    this.roomGroups.set(countryCode, group);
    this.scene.add(group);
    return group;
  }

  showRoom(countryCode: CountryCode | 'hub'): void {
    // Hide all rooms
    this.hubGroup.visible = false;
    this.roomGroups.forEach(group => group.visible = false);

    // Show target room
    if (countryCode === 'hub') {
      this.hubGroup.visible = true;
    } else {
      const room = this.roomGroups.get(countryCode);
      if (room) room.visible = true;
    }

    this.state.currentRoom = countryCode;
  }

  // ============================================
  // ANIMATION SYSTEM
  // ============================================
  addAnimationCallback(callback: (delta: number) => void): void {
    this.animationCallbacks.push(callback);
  }

  removeAnimationCallback(callback: (delta: number) => void): void {
    const index = this.animationCallbacks.indexOf(callback);
    if (index > -1) {
      this.animationCallbacks.splice(index, 1);
    }
  }

  // ============================================
  // CAMERA TRANSITIONS
  // ============================================
  transitionCamera(targetPosition: THREE.Vector3, targetLookAt: THREE.Vector3, duration: number = 1.0): Promise<void> {
    return new Promise((resolve) => {
      const startPosition = this.camera.position.clone();
      const startTarget = this.controls.target.clone();
      let elapsed = 0;

      const updateCamera = (delta: number) => {
        elapsed += delta;
        const t = Math.min(elapsed / duration, 1);
        const easeT = this.easeInOutCubic(t);

        this.camera.position.lerpVectors(startPosition, targetPosition, easeT);
        this.controls.target.lerpVectors(startTarget, targetLookAt, easeT);

        if (t >= 1) {
          this.removeAnimationCallback(updateCamera);
          resolve();
        }
      };

      this.addAnimationCallback(updateCamera);
    });
  }

  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // ============================================
  // RAYCASTING
  // ============================================
  raycast(pointer: THREE.Vector2, objects: THREE.Object3D[]): THREE.Intersection[] {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, this.camera);
    return raycaster.intersectObjects(objects, true);
  }

  dispose(): void {
    this.renderer.dispose();
    this.controls.dispose();
    window.removeEventListener('resize', this.onResize.bind(this));
  }
}
