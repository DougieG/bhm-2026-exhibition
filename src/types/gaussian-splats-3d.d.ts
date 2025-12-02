// Type declarations for @mkkellogg/gaussian-splats-3d
declare module '@mkkellogg/gaussian-splats-3d' {
  import * as THREE from 'three';

  export enum WebXRMode {
    None = 0,
    VR = 1,
    AR = 2,
  }

  export enum RenderMode {
    Always = 0,
    OnChange = 1,
    Never = 2,
  }

  export enum SceneRevealMode {
    Default = 0,
    Gradual = 1,
    Instant = 2,
  }

  export interface ViewerOptions {
    threeScene?: THREE.Scene;
    renderer?: THREE.WebGLRenderer;
    camera?: THREE.PerspectiveCamera | THREE.OrthographicCamera;
    selfDrivenMode?: boolean;
    useBuiltInControls?: boolean;
    gpuAcceleratedSort?: boolean;
    sharedMemoryForWorkers?: boolean;
    integerBasedSort?: boolean;
    halfPrecisionCovariancesOnGPU?: boolean;
    dynamicScene?: boolean;
    webXRMode?: WebXRMode;
    renderMode?: RenderMode;
    sceneRevealMode?: SceneRevealMode;
    antialiased?: boolean;
    focalAdjustment?: number;
    logLevel?: number;
    sphericalHarmonicsDegree?: number;
    enableOptionalEffects?: boolean;
    plyInMemoryCompressionLevel?: number;
    freeIntermediateSplatData?: boolean;
    inMemoryCompressionLevel?: number;
    cameraUp?: number[];
    initialCameraPosition?: number[];
    initialCameraLookAt?: number[];
  }

  export interface SplatSceneOptions {
    splatAlphaRemovalThreshold?: number;
    showLoadingUI?: boolean;
    position?: number[];
    rotation?: (number | string)[];
    scale?: number[];
    progressiveLoad?: boolean;
    onProgress?: (percent: number) => void;
    format?: number;
    streamView?: boolean;
  }

  export class Viewer {
    constructor(options?: ViewerOptions);
    
    addSplatScene(
      path: string,
      options?: SplatSceneOptions
    ): Promise<void>;
    
    addSplatScenes(
      scenes: Array<{ path: string } & SplatSceneOptions>,
      showLoadingUI?: boolean
    ): Promise<void>;
    
    update(): void;
    render(): void;
    
    setRenderMode(mode: RenderMode): void;
    getRenderMode(): RenderMode;
    
    removeSplatScene(index: number): Promise<void>;
    
    dispose(): void;
    
    getSplatScene(index: number): unknown;
    getSplatCount(): number;
    
    // Camera controls
    getCamera(): THREE.Camera;
    setCamera(camera: THREE.Camera): void;
    
    // Scene management
    getScene(): THREE.Scene;
  }

  export class DropInViewer extends Viewer {
    constructor(options?: ViewerOptions);
  }

  // Loader utilities
  export class SplatLoader {
    static loadFromFile(
      file: File,
      onProgress?: (percent: number) => void
    ): Promise<ArrayBuffer>;
    
    static loadFromURL(
      url: string,
      onProgress?: (percent: number) => void
    ): Promise<ArrayBuffer>;
  }

  // PLY utilities
  export class PLYLoader {
    static loadFromURL(
      url: string,
      onProgress?: (percent: number) => void
    ): Promise<ArrayBuffer>;
  }
}
