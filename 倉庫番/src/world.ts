import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CameraMode, GRID_H, GRID_W, GridPos, PartType } from './types';
import { computeStageFocusBounds } from './stages';

interface BoxVisual {
  group: THREE.Group;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  onTarget: boolean;
  bounceT: number;
  ringMesh: THREE.Mesh;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

const WALL_PALETTE = [
  new THREE.Color('#ad9aff'), // rich pastel lavender
  new THREE.Color('#7ec4ff'), // rich pastel sky
  new THREE.Color('#ff9db5'), // rich pastel coral pink
];

const FLOOR_LIGHT = new THREE.Color('#f7fcf9');
const FLOOR_ALT = new THREE.Color('#dff3e9');

const CONFETTI_COLORS = [0xff7b9c, 0xffc845, 0x35d4a7, 0x5ab9f5, 0xb094f7, 0xff9f68];

export class WarehouseWorld {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;

  private readonly canvas: HTMLCanvasElement;
  private readonly loader = new GLTFLoader();
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Loaded GLB templates
  private robotTemplate: THREE.Group | null = null;
  private crateTemplate: THREE.Group | null = null;
  private wallTemplate: THREE.Group | null = null;
  private targetTemplate: THREE.Group | null = null;

  // Dynamic scene groups
  private readonly stageGroup = new THREE.Group();
  private readonly confettiGroup = new THREE.Group();
  private floorMesh: THREE.InstancedMesh | null = null;
  private wallGroup = new THREE.Group();
  private targetGroup = new THREE.Group();
  private boxGroup = new THREE.Group();

  private robotObj: THREE.Group | null = null;
  private robotCurrentPos = new THREE.Vector3(GRID_W / 2, 0, GRID_H / 2);
  private robotTargetPos = new THREE.Vector3(GRID_W / 2, 0, GRID_H / 2);
  private robotCurrentYaw = 0;
  private robotTargetYaw = 0;
  private robotPushAnim = 0;
  private robotCelebrateTime = 0;
  private robotCelebrating = false;

  private boxVisuals: BoxVisual[] = [];
  private targetMeshes: THREE.Object3D[] = [];
  private confetti: ConfettiPiece[] = [];

  // Edit mode cursor highlight (pad + 3D wireframe box for high visibility over walls/crates)
  private readonly editCursor: THREE.Group;
  private editCursorCell: GridPos | null = null;

  // Camera state
  private cameraMode: CameraMode = 'topdown';
  private isEditCamera = false;
  private isTitleCamera = true;
  private titleOrbitAngle = 0;
  private focusCenter = new THREE.Vector3(GRID_W / 2 - 0.5, 0, GRID_H / 2 - 0.5);
  private focusRadius = 8;
  private camPosCurrent = new THREE.Vector3(GRID_W / 2, 16, GRID_H);
  private camLookCurrent = new THREE.Vector3(GRID_W / 2, 0, GRID_H / 2);

  // Interactive Edit camera offsets (zoom, orbit/tilt, pan/slide)
  private editPanTarget = new THREE.Vector3(GRID_W / 2 - 0.5, 0, GRID_H / 2 + 1.5);
  private editZoom = 1.0;
  private editYaw = 0;
  private editPitch = 1.48; // ~85 deg, nearly top-down by default

  // Interactive Play camera offsets (zoom, orbit/tilt)
  private playZoom = 1.0;
  private playYaw = 0;
  private playPitchOffset = 0;

  private elapsed = 0;
  private modelsReady = false;
  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#d8f1ff');
    this.scene.fog = new THREE.Fog('#d8f1ff', 68, 150);

    const w = canvas.clientWidth || window.innerWidth || 1280;
    const h = canvas.clientHeight || window.innerHeight || 720;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 200);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // Bright cheerful pastel lighting with crisp contrast
    const hemi = new THREE.HemisphereLight(0xffffff, 0xffdfcc, 1.25);
    hemi.position.set(0, 30, 0);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xfff9ee, 1.75);
    dir.position.set(GRID_W * 0.75, 30, GRID_H * 0.95);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 5;
    dir.shadow.camera.far = 85;
    const s = 18;
    dir.shadow.camera.left = -s;
    dir.shadow.camera.right = s;
    dir.shadow.camera.top = s;
    dir.shadow.camera.bottom = -s;
    dir.shadow.bias = -0.0005;
    dir.target.position.set(GRID_W / 2, 0, GRID_H / 2);
    this.scene.add(dir);
    this.scene.add(dir.target);

    // Subtle rim fill from back-left for crisp pastel silhouettes
    const rim = new THREE.DirectionalLight(0xc2e6ff, 0.65);
    rim.position.set(-14, 18, -12);
    this.scene.add(rim);

    // Decorative outer pastel platform plinth beneath the 25x20 board
    const plinthGeo = new THREE.BoxGeometry(GRID_W + 1.2, 0.8, GRID_H + 1.2);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0xffd0df,
      roughness: 0.55,
      metalness: 0.02,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(GRID_W / 2 - 0.5, -0.45, GRID_H / 2 - 0.5);
    plinth.receiveShadow = true;
    this.scene.add(plinth);

    // Build 25x20 pastel checkerboard floor
    this.buildFloorInstancedMesh();

    this.stageGroup.add(this.wallGroup);
    this.stageGroup.add(this.targetGroup);
    this.stageGroup.add(this.boxGroup);
    this.scene.add(this.stageGroup);
    this.scene.add(this.confettiGroup);

    // Edit mode cursor highlight (base pad + raised 3D wireframe box so it stays visible over walls/crates)
    this.editCursor = new THREE.Group();
    const cursorPadGeo = new THREE.BoxGeometry(0.98, 0.14, 0.98);
    const cursorPadMat = new THREE.MeshBasicMaterial({
      color: 0xff5c8a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const cursorPad = new THREE.Mesh(cursorPadGeo, cursorPadMat);
    cursorPad.position.y = 0.08;
    this.editCursor.add(cursorPad);

    const cageGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.06, 1.04));
    const cageMat = new THREE.LineBasicMaterial({
      color: 0xff3d77,
      transparent: true,
      opacity: 0.95,
    });
    const cageLines = new THREE.LineSegments(cageGeo, cageMat);
    cageLines.position.y = 0.54;
    this.editCursor.add(cageLines);

    this.editCursor.visible = false;
    this.scene.add(this.editCursor);

    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private buildFloorInstancedMesh(): void {
    const count = GRID_W * GRID_H;
    const tileGeo = new THREE.BoxGeometry(0.96, 0.12, 0.96);
    const tileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.58,
      metalness: 0.02,
    });
    const inst = new THREE.InstancedMesh(tileGeo, tileMat, count);
    inst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        dummy.position.set(x, -0.06, y);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        inst.setColorAt(idx, (x + y) % 2 === 0 ? FLOOR_LIGHT : FLOOR_ALT);
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.floorMesh = inst;
    this.scene.add(inst);
  }

  public async loadModels(): Promise<void> {
    const loadOne = (url: string): Promise<THREE.Group> =>
      new Promise((resolve, reject) => {
        this.loader.load(
          url,
          (gltf) => {
            const root = gltf.scene;
            root.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const m = obj as THREE.Mesh;
                m.castShadow = true;
                m.receiveShadow = true;
              }
            });
            // Normalize bottom to y = 0
            const box = new THREE.Box3().setFromObject(root);
            root.position.y -= box.min.y;
            const wrapper = new THREE.Group();
            wrapper.add(root);
            resolve(wrapper);
          },
          undefined,
          reject
        );
      });

    const [robot, crate, wall, target] = await Promise.all([
      loadOne('assets/models/robot.glb'),
      loadOne('assets/models/crate.glb'),
      loadOne('assets/models/wall.glb'),
      loadOne('assets/models/target.glb'),
    ]);

    this.robotTemplate = robot;
    this.crateTemplate = crate;
    this.wallTemplate = wall;
    this.targetTemplate = target;

    // Enrich crate & target materials so they pop clearly against the soft mint/cream floor
    this.crateTemplate.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat.name === 'CrateMain') mat.color.set('#ffc145');
        else if (mat.name === 'CrateFrame') mat.color.set('#ff9248');
      }
    });
    this.targetTemplate.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat.name === 'TargetPad') mat.color.set('#7ef0d2');
        else if (mat.name === 'TargetGlow') {
          mat.color.set('#14c99a');
          mat.emissive.set('#18e0ac');
          mat.emissiveIntensity = 0.85;
        }
      }
    });

    this.modelsReady = true;
  }

  public isReady(): boolean {
    return this.modelsReady;
  }

  public handleResize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  public syncStaticStage(grid: number[], isEdit: boolean): void {
    this.clearGroup(this.wallGroup);
    this.clearGroup(this.targetGroup);
    this.targetMeshes = [];

    const bounds = isEdit
      ? { minX: 0, maxX: GRID_W - 1, minY: 0, maxY: GRID_H - 1 }
      : computeStageFocusBounds(grid);

    const spanX = bounds.maxX - bounds.minX + 1;
    const spanY = bounds.maxY - bounds.minY + 1;
    this.focusCenter.set(
      (bounds.minX + bounds.maxX) * 0.5,
      0,
      (bounds.minY + bounds.maxY) * 0.5
    );
    this.focusRadius = Math.max(spanX * 0.65, spanY * 0.85, 6.5);

    // Collect wall positions for InstancedMesh (much faster for 25x20 perimeter + interior walls!)
    const wallPositions: GridPos[] = [];
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const p = grid[y * GRID_W + x];
        if (p === PartType.Wall) {
          wallPositions.push({ x, y });
        } else if (p === PartType.Target) {
          if (this.targetTemplate) {
            const tObj = this.targetTemplate.clone(true);
            tObj.position.set(x, 0.005, y);
            this.targetGroup.add(tObj);
            this.targetMeshes.push(tObj);
          }
        }
      }
    }

    if (wallPositions.length > 0 && this.wallTemplate) {
      // Create one InstancedMesh per sub-mesh inside wall.glb (2 meshes: WallBlock + WallTopCap)
      const subMeshes: THREE.Mesh[] = [];
      this.wallTemplate.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          subMeshes.push(o as THREE.Mesh);
        }
      });

      const dummy = new THREE.Object3D();
      for (let mIdx = 0; mIdx < subMeshes.length; mIdx++) {
        const src = subMeshes[mIdx];
        const mat = (src.material as THREE.MeshStandardMaterial).clone();
        // Use white base on body so instanceColor tints cleanly into pastel lavender/sky/coral
        if (mIdx === 0) {
          mat.color.setHex(0xffffff);
        }
        const inst = new THREE.InstancedMesh(src.geometry, mat, wallPositions.length);
        inst.castShadow = true;
        inst.receiveShadow = true;

        src.updateWorldMatrix(true, false);
        const localPos = new THREE.Vector3();
        const localQuat = new THREE.Quaternion();
        const localScale = new THREE.Vector3();
        src.matrixWorld.decompose(localPos, localQuat, localScale);

        for (let i = 0; i < wallPositions.length; i++) {
          const wp = wallPositions[i];
          dummy.position.set(wp.x + localPos.x, localPos.y, wp.y + localPos.z);
          dummy.quaternion.copy(localQuat);
          dummy.scale.copy(localScale);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          if (mIdx === 0) {
            const col = WALL_PALETTE[(wp.x + wp.y) % WALL_PALETTE.length];
            inst.setColorAt(i, col);
          }
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        this.wallGroup.add(inst);
      }
    }
  }

  public syncDynamicEntities(
    player: GridPos | null,
    playerDir: number,
    boxes: GridPos[],
    targets: Set<number>,
    instant: boolean
  ): void {
    // Player Robot
    if (player && this.robotTemplate) {
      if (!this.robotObj) {
        this.robotObj = this.robotTemplate.clone(true);
        this.stageGroup.add(this.robotObj);
      }
      this.robotObj.visible = true;
      this.robotTargetPos.set(player.x, 0, player.y);
      this.robotTargetYaw = playerDir;
      if (instant) {
        this.robotCurrentPos.copy(this.robotTargetPos);
        this.robotCurrentYaw = playerDir;
        this.robotObj.position.copy(this.robotCurrentPos);
        this.robotObj.rotation.set(0, this.robotCurrentYaw, 0);
      }
    } else if (this.robotObj) {
      this.robotObj.visible = false;
    }

    // Boxes: rebuild if count changed or instant reset, else update target positions smoothly
    if (instant || this.boxVisuals.length !== boxes.length) {
      this.clearGroup(this.boxGroup);
      this.boxVisuals = [];
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const group = new THREE.Group();
        if (this.crateTemplate) {
          const clone = this.crateTemplate.clone(true);
          // Clone materials per box so we can tint boxes that sit on targets!
          clone.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) {
              const mesh = o as THREE.Mesh;
              if (Array.isArray(mesh.material)) {
                mesh.material = mesh.material.map((m) => m.clone());
              } else {
                mesh.material = mesh.material.clone();
              }
            }
          });
          group.add(clone);
        }
        // Subtle glow halo ring shown when box is on target
        const ringGeo = new THREE.RingGeometry(0.42, 0.52, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xff6b7d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.y = 0.08;
        ringMesh.visible = false;
        group.add(ringMesh);

        group.position.set(b.x, 0, b.y);
        this.boxGroup.add(group);
        const onTarget = targets.has(b.y * GRID_W + b.x);
        const vis: BoxVisual = {
          group,
          currentPos: new THREE.Vector3(b.x, 0, b.y),
          targetPos: new THREE.Vector3(b.x, 0, b.y),
          onTarget,
          bounceT: 0,
          ringMesh,
        };
        this.applyBoxTargetStyle(vis, onTarget);
        this.boxVisuals.push(vis);
      }
    } else {
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const vis = this.boxVisuals[i];
        const moved = Math.abs(vis.targetPos.x - b.x) > 0.01 || Math.abs(vis.targetPos.z - b.y) > 0.01;
        vis.targetPos.set(b.x, 0, b.y);
        const onTarget = targets.has(b.y * GRID_W + b.x);
        if (onTarget !== vis.onTarget || moved) {
          vis.bounceT = 1.0;
        }
        if (onTarget !== vis.onTarget) {
          vis.onTarget = onTarget;
          this.applyBoxTargetStyle(vis, onTarget);
        }
      }
    }
  }

  private applyBoxTargetStyle(vis: BoxVisual, onTarget: boolean): void {
    vis.ringMesh.visible = onTarget;
    vis.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o !== vis.ringMesh) {
        const mesh = o as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const rawMat of mats) {
          const mat = rawMat as THREE.MeshStandardMaterial;
          if (!mat || !mat.color) continue;
          if (onTarget) {
            if (mat.name === 'CrateMain') {
              mat.color.set('#ff6b78');
            } else if (mat.name === 'CrateFrame') {
              mat.color.set('#e8485b');
            } else if (mat.name === 'CrateBadge') {
              mat.color.set('#fff0f2');
            } else {
              mat.color.set('#ff6b78');
            }
            if (mat.emissive) {
              mat.emissive.set('#ff4d63');
              mat.emissiveIntensity = 0.22;
            }
          } else {
            if (mat.name === 'CrateMain') {
              mat.color.set('#ffc145');
            } else if (mat.name === 'CrateFrame') {
              mat.color.set('#ff9248');
            } else if (mat.name === 'CrateBadge') {
              mat.color.set('#fff5e0');
            } else {
              mat.color.set('#ffc145');
            }
            if (mat.emissive) {
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0.0;
            }
          }
        }
      }
    });
  }

  public triggerPushAnim(): void {
    this.robotPushAnim = 1.0;
  }

  public triggerCelebration(): void {
    this.robotCelebrating = true;
    this.robotCelebrateTime = 0;
    this.spawnConfettiBurst();
  }

  public stopCelebration(): void {
    this.robotCelebrating = false;
    this.robotCelebrateTime = 0;
    this.clearGroup(this.confettiGroup);
    this.confetti = [];
  }

  private spawnConfettiBurst(): void {
    this.clearGroup(this.confettiGroup);
    this.confetti = [];
    const geo = new THREE.PlaneGeometry(0.24, 0.14);
    const origin = this.robotCurrentPos.clone().add(new THREE.Vector3(0, 1.0, 0));

    for (let i = 0; i < 75; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 4.5;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        4.5 + Math.random() * 4.5,
        Math.sin(angle) * speed
      );
      const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      );
      this.confettiGroup.add(mesh);
      this.confetti.push({ mesh, vel, rotVel, life: 3.5 + Math.random() * 1.5 });
    }
  }

  public setCameraState(mode: CameraMode, isEdit: boolean, isTitle: boolean, snap = false): void {
    this.cameraMode = mode;
    this.isEditCamera = isEdit;
    this.isTitleCamera = isTitle;
    this.editCursor.visible = isEdit && this.editCursorCell !== null;
    if (snap) {
      const { pos, look } = this.computeDesiredCamera();
      this.camPosCurrent.copy(pos);
      this.camLookCurrent.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
  }

  public resetEditCamera(snap = false): void {
    this.editPanTarget.set(GRID_W / 2 - 0.5, 0, GRID_H / 2 + 1.5);
    this.editZoom = 1.0;
    this.editYaw = 0;
    this.editPitch = 1.48;
    if (snap && this.isEditCamera) {
      const { pos, look } = this.computeDesiredCamera();
      this.camPosCurrent.copy(pos);
      this.camLookCurrent.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
  }

  public resetPlayCamera(snap = false): void {
    this.playZoom = 1.0;
    this.playYaw = 0;
    this.playPitchOffset = 0;
    if (snap && !this.isEditCamera && !this.isTitleCamera) {
      const { pos, look } = this.computeDesiredCamera();
      this.camPosCurrent.copy(pos);
      this.camLookCurrent.copy(look);
      this.camera.position.copy(pos);
      this.camera.lookAt(look);
    }
  }

  private getEditBaseFitDistance(): number {
    const aspect = Math.max(this.camera.aspect, 0.5);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const halfH = GRID_H * 0.65;
    const halfW = GRID_W * 0.55;
    const distV = halfH / Math.tan(fovRad / 2);
    const distH = halfW / (Math.tan(fovRad / 2) * aspect);
    return Math.max(distV, distH) * 1.12;
  }

  public zoomEditCamera(factor: number): void {
    this.editZoom = THREE.MathUtils.clamp(this.editZoom * factor, 0.22, 1.85);
  }

  public orbitEditCamera(dYaw: number, dPitch: number): void {
    this.editYaw += dYaw;
    this.editPitch = THREE.MathUtils.clamp(this.editPitch + dPitch, 0.35, 1.54);
  }

  public panEditCameraByPixels(dxPx: number, dyPx: number): void {
    const h = Math.max(this.canvas.clientHeight || window.innerHeight || 720, 200);
    const dist = this.getEditBaseFitDistance() * this.editZoom;
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const worldPerPx = (2 * dist * Math.tan(fovRad / 2)) / h;

    const cosY = Math.cos(this.editYaw);
    const sinY = Math.sin(this.editYaw);
    // Right vector on XZ: (cosY, -sinY), Forward vector on XZ: (-sinY, -cosY)
    const moveRight = -dxPx * worldPerPx;
    const moveForward = dyPx * worldPerPx;

    this.editPanTarget.x += cosY * moveRight - sinY * moveForward;
    this.editPanTarget.z += -sinY * moveRight - cosY * moveForward;
    this.editPanTarget.x = THREE.MathUtils.clamp(this.editPanTarget.x, -2, GRID_W + 1);
    this.editPanTarget.z = THREE.MathUtils.clamp(this.editPanTarget.z, -2, GRID_H + 2);
  }

  public panEditCameraByStick(stickX: number, stickY: number, dt: number): void {
    const speed = 18 * Math.max(0.35, this.editZoom);
    const cosY = Math.cos(this.editYaw);
    const sinY = Math.sin(this.editYaw);
    // stickX > 0 => pan right; stickY < 0 => pan forward (up on screen)
    const moveRight = stickX * speed * dt;
    const moveForward = -stickY * speed * dt;

    this.editPanTarget.x += cosY * moveRight - sinY * moveForward;
    this.editPanTarget.z += -sinY * moveRight - cosY * moveForward;
    this.editPanTarget.x = THREE.MathUtils.clamp(this.editPanTarget.x, -2, GRID_W + 1);
    this.editPanTarget.z = THREE.MathUtils.clamp(this.editPanTarget.z, -2, GRID_H + 2);
  }

  public zoomPlayCamera(factor: number): void {
    this.playZoom = THREE.MathUtils.clamp(this.playZoom * factor, 0.45, 2.2);
  }

  public orbitPlayCamera(dYaw: number, dPitch: number): void {
    this.playYaw += dYaw;
    const basePitch = this.cameraMode === 'thirdperson' ? Math.atan2(4.8, 5.8) : Math.atan2(1, 0.34);
    const minOffset = 0.28 - basePitch;
    const maxOffset = 1.52 - basePitch;
    this.playPitchOffset = THREE.MathUtils.clamp(this.playPitchOffset + dPitch, minOffset, maxOffset);
  }

  public getActiveCameraYaw(): number {
    if (this.isEditCamera) return this.editYaw;
    if (!this.isTitleCamera) return this.playYaw;
    return 0;
  }

  public getCameraDebugState(): { zoom: number; yaw: number; pitch: number } {
    if (this.isEditCamera) {
      return { zoom: this.editZoom, yaw: this.editYaw, pitch: this.editPitch };
    }
    const basePitch = this.cameraMode === 'thirdperson' ? Math.atan2(4.8, 5.8) : Math.atan2(1, 0.34);
    return { zoom: this.playZoom, yaw: this.playYaw, pitch: basePitch + this.playPitchOffset };
  }

  public setEditCursor(cell: GridPos | null): void {
    this.editCursorCell = cell;
    if (cell && this.isEditCamera) {
      this.editCursor.visible = true;
      this.editCursor.position.set(cell.x, 0, cell.y);
    } else {
      this.editCursor.visible = false;
    }
  }

  public screenToGridCell(clientX: number, clientY: number): GridPos | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return null;
    const gx = Math.round(hit.x);
    const gy = Math.round(hit.z);
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return null;
    return { x: gx, y: gy };
  }

  private computeDesiredCamera(): { pos: THREE.Vector3; look: THREE.Vector3 } {
    const aspect = Math.max(this.camera.aspect, 0.5);

    if (this.isTitleCamera) {
      const r = this.focusRadius * 1.45;
      const pos = new THREE.Vector3(
        this.focusCenter.x + Math.sin(this.titleOrbitAngle) * r * 0.72,
        r * 0.92,
        this.focusCenter.z + Math.cos(this.titleOrbitAngle) * r * 0.72
      );
      return { pos, look: this.focusCenter.clone() };
    }

    if (this.isEditCamera) {
      // Interactive spherical orbit + zoom + pan over the 25x20 grid
      const dist = this.getEditBaseFitDistance() * this.editZoom;
      const horiz = Math.cos(this.editPitch) * dist;
      const vert = Math.sin(this.editPitch) * dist;
      const look = this.editPanTarget.clone();
      const pos = new THREE.Vector3(
        look.x + Math.sin(this.editYaw) * horiz,
        Math.max(1.2, vert),
        look.z + Math.cos(this.editYaw) * horiz
      );
      return { pos, look };
    }

    if (this.cameraMode === 'thirdperson') {
      // Third-person camera orbiting around the robot with interactive zoom & tilt
      const baseDist = Math.hypot(4.8, 5.8);
      const basePitch = Math.atan2(4.8, 5.8);
      const dist = baseDist * this.playZoom;
      const pitch = THREE.MathUtils.clamp(basePitch + this.playPitchOffset, 0.28, 1.52);
      const horiz = Math.cos(pitch) * dist;
      const vert = Math.sin(pitch) * dist;
      const look = new THREE.Vector3(
        this.robotCurrentPos.x - Math.sin(this.playYaw) * 0.6,
        0.65,
        this.robotCurrentPos.z - Math.cos(this.playYaw) * 0.6
      );
      const pos = new THREE.Vector3(
        this.robotCurrentPos.x + Math.sin(this.playYaw) * horiz,
        Math.max(1.2, vert),
        this.robotCurrentPos.z + Math.cos(this.playYaw) * horiz
      );
      return { pos, look };
    }

    // Default Top-Down game camera: auto-fit active room with interactive zoom & orbit/tilt
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const distBase = (this.focusRadius * 0.88) / Math.tan(fovRad / 2);
    const aspectScale = aspect < 1 ? 1 / aspect : 1;
    const baseHeight = Math.max(8.8, distBase * Math.min(aspectScale, 1.42));
    const baseDist = Math.hypot(baseHeight, baseHeight * 0.34);
    const basePitch = Math.atan2(1, 0.34);
    const dist = baseDist * this.playZoom;
    const pitch = THREE.MathUtils.clamp(basePitch + this.playPitchOffset, 0.28, 1.52);
    const horiz = Math.cos(pitch) * dist;
    const vert = Math.sin(pitch) * dist;
    const pos = new THREE.Vector3(
      this.focusCenter.x + Math.sin(this.playYaw) * horiz,
      Math.max(2.0, vert),
      this.focusCenter.z + Math.cos(this.playYaw) * horiz
    );
    return { pos, look: this.focusCenter.clone() };
  }

  public update(dt: number): void {
    this.elapsed += dt;
    if (this.isTitleCamera) {
      this.titleOrbitAngle += dt * 0.25;
    }
    if (this.editCursor.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 6.5) * 0.035;
      this.editCursor.scale.set(pulse, 1, pulse);
    }

    // Smooth robot position & rotation
    const lerpSpeed = Math.min(1, dt * 16);
    this.robotCurrentPos.lerp(this.robotTargetPos, lerpSpeed);

    // Shortest angle interpolation
    let yawDiff = this.robotTargetYaw - this.robotCurrentYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.robotCurrentYaw += yawDiff * Math.min(1, dt * 18);

    if (this.robotPushAnim > 0) {
      this.robotPushAnim = Math.max(0, this.robotPushAnim - dt * 5.5);
    }

    if (this.robotObj) {
      const dist = this.robotCurrentPos.distanceTo(this.robotTargetPos);
      const walkBob = dist > 0.02 ? Math.abs(Math.sin(this.elapsed * 22)) * 0.09 : Math.sin(this.elapsed * 3.2) * 0.02;

      if (this.robotCelebrating) {
        this.robotCelebrateTime += dt;
        const jump = Math.abs(Math.sin(this.robotCelebrateTime * 7.5)) * 0.55;
        this.robotObj.position.set(
          this.robotCurrentPos.x,
          jump,
          this.robotCurrentPos.z
        );
        this.robotObj.rotation.set(0, this.robotCurrentYaw + this.robotCelebrateTime * 8.5, 0);
        const s = 1 + Math.sin(this.robotCelebrateTime * 15) * 0.06;
        this.robotObj.scale.set(s, 1 / s, s);
      } else {
        this.robotObj.position.set(
          this.robotCurrentPos.x,
          walkBob,
          this.robotCurrentPos.z
        );
        const lean = Math.sin(this.robotPushAnim * Math.PI) * 0.24;
        this.robotObj.rotation.set(lean, this.robotCurrentYaw, 0);
        this.robotObj.scale.set(1, 1, 1);
      }
    }

    // Smooth boxes + bounce on target snap
    for (const vis of this.boxVisuals) {
      vis.currentPos.lerp(vis.targetPos, lerpSpeed);
      if (vis.bounceT > 0) {
        vis.bounceT = Math.max(0, vis.bounceT - dt * 5.0);
      }
      const squash = Math.sin(vis.bounceT * Math.PI) * 0.12;
      vis.group.position.set(vis.currentPos.x, squash * 0.5, vis.currentPos.z);
      vis.group.scale.set(1 + squash * 0.5, 1 - squash * 0.35, 1 + squash * 0.5);
      if (vis.ringMesh.visible) {
        const pulse = 0.96 + Math.sin(this.elapsed * 4.5) * 0.08;
        vis.ringMesh.scale.set(pulse, pulse, 1);
      }
    }

    // Subtle target pulse
    const targetPulse = 1 + Math.sin(this.elapsed * 3.8) * 0.05;
    for (const tm of this.targetMeshes) {
      tm.scale.set(targetPulse, 1, targetPulse);
    }

    // Confetti physics
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vel.y -= 9.2 * dt;
      c.vel.multiplyScalar(1 - Math.min(0.4, dt * 0.5));
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotVel.x * dt;
      c.mesh.rotation.y += c.rotVel.y * dt;
      c.mesh.rotation.z += c.rotVel.z * dt;
      if (c.mesh.position.y < 0.05) {
        c.mesh.position.y = 0.05;
        c.vel.set(0, 0, 0);
        c.rotVel.set(0, 0, 0);
      }
      if (c.life <= 0) {
        this.confettiGroup.remove(c.mesh);
        this.confetti.splice(i, 1);
      }
    }

    // Smooth camera
    const desired = this.computeDesiredCamera();
    const camLerp = Math.min(1, dt * 7.5);
    this.camPosCurrent.lerp(desired.pos, camLerp);
    this.camLookCurrent.lerp(desired.look, camLerp);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.renderer.dispose();
  }
}
