import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CHARACTER_UPGRADES,
  DEFAULT_CHARACTER,
  MISSIONS,
  SECTORS,
  TOOLS,
  UPGRADES,
  VEHICLES,
  getMaxBagCapacity,
  getXpForLevel,
} from './catalog';
import { CartoonCharacterRig, createCartoonCharacterRig } from './character';
import {
  VehicleRig,
  createBrokenRobotMesh,
  createCompanionDrone,
  createLunarBase,
  createOrbitalStation,
  createSpaceDebrisMesh,
  createVehicleRig,
} from './models';
import { LunarAudioEngine } from './audio';
import { CleanedPatchEvent, LunarMultiplayerClient } from './multiplayer';
import {
  CRATERS,
  REFINERY_TERMINAL_POS,
  TERRAIN_SIZE,
  WORLD_PLAYABLE_RADIUS,
  getSectorAt,
  groundHeightAt,
  groundNormalAt,
} from './terrain';
import {
  DynamicLunarSurfaceMap,
  ProceduralTextures,
  createProceduralTextures,
} from './textures';
import {
  CharacterReactionState,
  GameSettings,
  HudSnapshot,
  PlayerSaveData,
  RemotePlayerSnapshot,
  ToolId,
  VehicleId,
} from './types';

interface BrokenRobotEntity {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  repaired: boolean;
}

interface DebrisEntity {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  valueKg: number;
}

interface DustParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface RemoteVisual {
  id: string;
  astronaut: CartoonCharacterRig;
  customKey: string;
  vehicle: VehicleRig | null;
  vehicleId: VehicleId | null;
  label: THREE.Sprite;
  targetPos: THREE.Vector3;
  targetRotY: number;
  cleaning: boolean;
  toolId: ToolId;
}

interface LocalBot {
  id: string;
  name: string;
  color: string;
  x: number;
  z: number;
  rotY: number;
  targetX: number;
  targetZ: number;
  cleaning: boolean;
  timer: number;
  rig: CartoonCharacterRig;
  label: THREE.Sprite;
}

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _v3CamDir = new THREE.Vector3();
const _v3CamLook = new THREE.Vector3();
const _v3Up = new THREE.Vector3(0, 1, 0);
const _quatA = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _camHits: THREE.Intersection[] = [];

function createNameLabelSprite(text: string, hexColor: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(10, 14, 23, 0.82)';
  ctx.strokeStyle = hexColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(12, 12, 232, 40, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 18), 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 0.7, 1);
  return sprite;
}

export class MoonTycoonEngine {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private textures!: ProceduralTextures;
  private surfaceMap!: DynamicLunarSurfaceMap;
  public audio = new LunarAudioEngine();

  private playerRig!: CartoonCharacterRig;
  private companionDrone!: { group: THREE.Group; rotor: THREE.Object3D };
  private parkedVehicleRig: VehicleRig | null = null;
  private parkedVehiclePos = new THREE.Vector3(-8, 0, 18);
  private parkedVehicleRotY = 0;

  private earthGroup!: THREE.Group;
  private earthCloudsMesh!: THREE.Mesh;
  private orbitalStations: THREE.Group[] = [];
  private baseCommsDish!: THREE.Object3D;
  private baseBeacons: THREE.Mesh[] = [];

  private brokenRobots: BrokenRobotEntity[] = [];
  private debrisItems: DebrisEntity[] = [];

  // Particle Pool
  private readonly maxParticles = 180;
  private particles: DustParticle[] = [];
  private particleGeo!: THREE.BufferGeometry;
  private particlePositions!: Float32Array;
  private particlePoints!: THREE.Points;

  // Remote Multiplayer & Local Bots
  private remoteVisuals = new Map<string, RemoteVisual>();
  private localBots: LocalBot[] = [];
  private botsEnabled = false;

  // State & Input
  private save: PlayerSaveData;
  private mode: 'title' | 'playing' | 'paused' = 'title';
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onToast: (msg: string, tone?: 'info' | 'success' | 'warn') => void;
  private mpClient: LunarMultiplayerClient | null = null;

  private playerPos = new THREE.Vector3(0, 0, 14);
  private playerRotY = Math.PI;
  private playerVelX = 0;
  private playerVelY = 0;
  private playerVelZ = 0;
  private isGrounded = true;
  private inVehicle = false;
  private vehicleSpeed = 0;
  private vehicleSteer = 0;
  private stepTrackAccum = 0;
  private lastFootSide = 1;

  // Third-Person GTA-style Camera state
  private camYaw = 0;
  private camPitch = 0.28;
  private camDistance = 5.4;
  private camArmDist = 5.4;
  private camCurrentPos = new THREE.Vector3(0, 3.2, 19.4);
  private camCurrentLook = new THREE.Vector3(0, 1.15, 14);
  private camShake = 0;
  private lastCameraInputAt = 0;
  private cameraColliders: THREE.Object3D[] = [];
  private cameraRaycaster = new THREE.Raycaster();

  // Input flags
  private keys = new Set<string>();
  private mouseCleanHeld = false;
  private mouseDragging = false;
  private dragDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchMoveVec = { x: 0, y: 0 };
  private touchCleanHeld = false;
  private touchBoostHeld = false;
  private justPressedInteract = false;

  // Loop management
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private lastHudEmit = 0;
  private lastCleanBroadcast = 0;
  private pendingPatchRadius = 0;
  private pendingPatchKg = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private lastWarnReactionAt = 0;

  constructor(
    container: HTMLElement,
    initialSave: PlayerSaveData,
    onHudUpdate: (hud: HudSnapshot) => void,
    onToast: (msg: string, tone?: 'info' | 'success' | 'warn') => void,
  ) {
    this.container = container;
    this.save = initialSave;
    this.onHudUpdate = onHudUpdate;
    this.onToast = onToast;

    this.initRendererAndScene();
    this.buildWorld();
    this.buildPlayerAndEntities();
    this.bindEvents();

    // Start loop
    this.clock.start();
    this.tick();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene() {
    this.isSoftwareGl = this.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04060a);
    this.scene.fog = new THREE.FogExp2(0x05070c, 0.0021);

    // Mandatory studio PMREM environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight),
      0.15,
      1400,
    );

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso, this.save.settings.graphicsQuality);
    this.surfaceMap = new DynamicLunarSurfaceMap(this.save.settings.graphicsQuality);
  }

  private buildWorld() {
    // 3-Point Lunar Lighting Rig (Warm Solar Key + Cool Space Fill + Rim)
    const sunKey = new THREE.DirectionalLight(0xfff4e0, 2.4);
    sunKey.position.set(110, 95, 70);
    sunKey.castShadow = true;
    const shadowSize = this.save.settings.graphicsQuality === 'ultra' ? 2048 : 1024;
    sunKey.shadow.mapSize.set(shadowSize, shadowSize);
    sunKey.shadow.camera.near = 10;
    sunKey.shadow.camera.far = 340;
    const d = 85;
    sunKey.shadow.camera.left = -d;
    sunKey.shadow.camera.right = d;
    sunKey.shadow.camera.top = d;
    sunKey.shadow.camera.bottom = -d;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
    this.scene.add(sunKey);

    const earthFill = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 0.52);
    this.scene.add(earthFill);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-100, 45, -110);
    this.scene.add(rimLight);

    // Base landing beacon point light
    const baseLight = new THREE.PointLight(0xf59e0b, 14, 38, 1.5);
    baseLight.position.set(0, 7, 0);
    this.scene.add(baseLight);

    // Starfield Dome (2800 stars)
    const starCount = 2800;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 680 + Math.random() * 140;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 12;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = Math.random();
      if (tint > 0.8) _color.setHex(0xbae6fd);
      else if (tint > 0.6) _color.setHex(0xfef3c7);
      else _color.setHex(0xffffff);
      starCol[i * 3] = _color.r;
      starCol[i * 3 + 1] = _color.g;
      starCol[i * 3 + 2] = _color.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 1.8,
      vertexColors: true,
      sizeAttenuation: true,
      fog: false,
    });
    this.scene.add(new THREE.Points(starGeo, starMat));

    // Earthrise in the Lunar Sky
    this.earthGroup = new THREE.Group();
    this.earthGroup.position.set(140, 155, -390);
    const earthSphere = new THREE.Mesh(
      new THREE.SphereGeometry(46, 48, 36),
      new THREE.MeshStandardMaterial({
        map: this.textures.earthAlbedo,
        roughness: 0.65,
        metalness: 0.08,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.25,
      }),
    );
    this.earthCloudsMesh = new THREE.Mesh(
      new THREE.SphereGeometry(46.7, 48, 36),
      new THREE.MeshStandardMaterial({
        map: this.textures.earthClouds,
        transparent: true,
        opacity: 0.78,
        roughness: 0.9,
        depthWrite: false,
      }),
    );
    const earthAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(49.5, 36, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        side: THREE.BackSide,
      }),
    );
    this.earthGroup.add(earthSphere, this.earthCloudsMesh, earthAtmo);
    this.scene.add(this.earthGroup);

    // Orbital Lunar Gateway Space Stations
    for (let i = 0; i < 2; i++) {
      const st = createOrbitalStation(this.textures);
      st.scale.setScalar(i === 0 ? 1.4 : 0.9);
      this.scene.add(st);
      this.orbitalStations.push(st);
    }

    // Playable Lunar Terrain with Dynamic Dust & Track Shader Injection
    const segs = this.save.settings.graphicsQuality === 'ultra' ? 220 : 170;
    const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI * 0.5);

    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: this.textures.regolithAlbedo,
      normalMap: this.textures.regolithNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: this.textures.regolithRoughness,
      roughness: 0.92,
      metalness: 0.04,
    });

    const surfaceTex = this.surfaceMap.texture;
    terrainMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSurfaceMap = { value: surfaceTex };
      shader.uniforms.uTerrainSize = { value: TERRAIN_SIZE };

      shader.vertexShader =
        `varying vec3 vWorldPos;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          `,
        );

      shader.fragmentShader =
        `
        uniform sampler2D uSurfaceMap;
        uniform float uTerrainSize;
        varying vec3 vWorldPos;
        ` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec2 surfUv = vWorldPos.xz / uTerrainSize + 0.5;
          vec4 surfData = texture2D(uSurfaceMap, clamp(surfUv, 0.001, 0.999));
          float dustMask = surfData.r;
          float trackMask = surfData.g;

          // Uncleaned dust is darker ochre-charcoal regolith; cleaned area is bright silver basalt
          vec3 dustyTone = vec3(0.24, 0.21, 0.19);
          diffuseColor.rgb = mix(diffuseColor.rgb * 1.18, dustyTone, dustMask * 0.72);

          // Bootprints and rover tire tracks darken compressed regolith
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.09, 0.11), trackMask * 0.55);
          `,
        );
    };

    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.scene.add(terrainMesh);

    // Distant Outer Horizon Skirt so outdoor world never ends in an abrupt rectangle
    const outerGeo = new THREE.RingGeometry(TERRAIN_SIZE * 0.48, 950, 64, 6);
    outerGeo.rotateX(-Math.PI * 0.5);
    const outerPos = outerGeo.attributes.position;
    for (let i = 0; i < outerPos.count; i++) {
      const ox = outerPos.getX(i);
      const oz = outerPos.getZ(i);
      const dist = Math.hypot(ox, oz);
      const h =
        dist < TERRAIN_SIZE * 0.52
          ? groundHeightAt(ox, oz)
          : 26 + Math.sin(ox * 0.025) * 14 + Math.cos(oz * 0.022) * 12;
      outerPos.setY(i, h);
    }
    outerGeo.computeVertexNormals();
    const outerMesh = new THREE.Mesh(
      outerGeo,
      new THREE.MeshStandardMaterial({
        color: 0x3b3e45,
        roughness: 0.95,
        metalness: 0.02,
      }),
    );
    this.scene.add(outerMesh);

    // Instanced Lunar Rocks & Boulders (520 boulders with scale & color tint variation)
    const rockCount = 520;
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const rPos = rockGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const n = 0.78 + 0.35 * Math.sin(i * 1.7 + rPos.getX(i) * 3.1);
      rPos.setXYZ(i, rPos.getX(i) * n, rPos.getY(i) * (n * 0.72), rPos.getZ(i) * n);
    }
    rockGeo.computeVertexNormals();
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x8b8e96,
      roughness: 0.92,
      metalness: 0.06,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < rockCount * 3 && placed < rockCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rad = 28 + Math.random() * (WORLD_PLAYABLE_RADIUS - 20);
      const rx = Math.cos(angle) * rad;
      const rz = Math.sin(angle) * rad;
      const ry = groundHeightAt(rx, rz);
      const sc = 0.35 + Math.pow(Math.random(), 2.2) * 2.4;

      dummy.position.set(rx, ry + sc * 0.25, rz);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.scale.set(sc * (0.85 + Math.random() * 0.3), sc * (0.7 + Math.random() * 0.3), sc);
      dummy.updateMatrix();
      rocks.setMatrixAt(placed, dummy.matrix);

      const shade = 0.65 + Math.random() * 0.45;
      _color.setRGB(shade, shade * 0.98, shade * 0.95);
      rocks.setColorAt(placed, _color);
      placed++;
    }
    rocks.count = placed;
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);
    this.cameraColliders.push(rocks);

    // NASA Lunar Base at (0, 0, 0)
    const base = createLunarBase(this.textures);
    this.baseCommsDish = base.commsDish;
    this.baseBeacons = base.beaconLights;
    this.scene.add(base.group);
    this.cameraColliders.push(base.group);

    // Sector Marker Beacons
    for (const sec of SECTORS) {
      if (sec.id === 'tranquility') continue;
      const markerGroup = new THREE.Group();
      const my = groundHeightAt(sec.centerX, sec.centerZ);
      markerGroup.position.set(sec.centerX, my, sec.centerZ);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.45, 22, 12),
        new THREE.MeshBasicMaterial({
          color: sec.color,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
        }),
      );
      beam.position.y = 11;
      markerGroup.add(beam);
      this.scene.add(markerGroup);
    }

    // Pooled 3D Dust Particle System
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
      });
    }
    this.particleGeo = new THREE.BufferGeometry();
    this.particlePositions = new Float32Array(this.maxParticles * 3);
    this.particleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.particlePositions, 3),
    );
    const pMat = new THREE.PointsMaterial({
      size: 0.85,
      map: this.textures.dustParticle,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      color: 0xd6d3d1,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, pMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }

  private buildPlayerAndEntities() {
    this.playerRig = createCartoonCharacterRig(this.save.character);
    this.playerRig.setTool(this.save.equippedTool);
    this.playerPos.set(0, groundHeightAt(0, 14), 14);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.scene.add(this.playerRig.root);
    this.snapThirdPersonCameraBehindPlayer();

    this.companionDrone = createCompanionDrone();
    this.companionDrone.group.visible = this.save.equippedTool === 'robot_cleaner' || this.save.equippedTool === 'mega_harvester';
    this.scene.add(this.companionDrone.group);

    this.rebuildParkedVehicle();

    // Spawn 5 Broken Robots across sectors
    const robotCoords = [
      [48, -28],
      [96, -42],
      [-74, -52],
      [25, -128],
      [-38, 48],
    ];
    robotCoords.forEach(([rx, rz], idx) => {
      const mesh = createBrokenRobotMesh();
      mesh.position.set(rx, groundHeightAt(rx, rz), rz);
      mesh.rotation.y = idx * 1.4;
      this.scene.add(mesh);
      this.brokenRobots.push({
        id: `bot_repair_${idx}`,
        mesh,
        x: rx,
        z: rz,
        repaired: idx < this.save.robotsRepaired,
      });
      if (idx < this.save.robotsRepaired) {
        this.markRobotRepairedVisual(mesh);
      }
    });

    // Spawn 14 Space Debris Items
    const debrisCoords = [
      [26, 28],
      [-28, 22],
      [44, 18],
      [-45, -16],
      [75, -35],
      [112, -74],
      [-92, -64],
      [-125, -92],
      [12, -135],
      [-18, -162],
      [62, 60],
      [-68, 48],
      [130, 12],
      [-115, 25],
    ];
    debrisCoords.forEach(([dx, dz], idx) => {
      const mesh = createSpaceDebrisMesh(this.textures);
      mesh.position.set(dx, groundHeightAt(dx, dz), dz);
      const collected = idx < this.save.debrisCollected;
      mesh.visible = !collected;
      this.scene.add(mesh);
      this.debrisItems.push({
        id: `debris_${idx}`,
        mesh,
        x: dx,
        z: dz,
        collected,
        valueKg: 14,
      });
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private markRobotRepairedVisual(mesh: THREE.Group) {
    const beacon = mesh.getObjectByName('statusBeacon');
    if (beacon && beacon instanceof THREE.Mesh) {
      const mat = beacon.material as THREE.MeshStandardMaterial;
      mat.color.setHex(0x34d399);
      mat.emissive.setHex(0x10b981);
    }
    mesh.traverse((c) => {
      if (c instanceof THREE.Mesh && c.rotation.z !== 0) {
        c.rotation.z = 0;
      }
    });
  }

  private rebuildParkedVehicle() {
    if (this.parkedVehicleRig) {
      this.scene.remove(this.parkedVehicleRig.root);
      this.parkedVehicleRig = null;
    }
    if (!this.save.activeVehicle) {
      if (this.inVehicle) {
        this.inVehicle = false;
        this.playerRig.setSeatedMode(false);
        this.playerRig.root.visible = true;
      }
      return;
    }
    this.parkedVehicleRig = createVehicleRig(this.save.activeVehicle, this.textures);
    if (!this.inVehicle) {
      this.parkedVehiclePos.set(-8, groundHeightAt(-8, 18), 18);
      this.parkedVehicleRig.root.position.copy(this.parkedVehiclePos);
      this.parkedVehicleRig.root.rotation.y = this.parkedVehicleRotY;
    } else {
      this.parkedVehiclePos.copy(this.playerPos);
      this.parkedVehicleRig.root.position.copy(this.playerPos);
      this.parkedVehicleRig.root.rotation.y = this.playerRotY;
    }
    this.scene.add(this.parkedVehicleRig.root);
  }

  private snapThirdPersonCameraBehindPlayer() {
    this.camYaw = this.playerRotY + Math.PI;
    this.camPitch = 0.28;
    this.camArmDist = this.inVehicle ? this.camDistance * 1.45 : this.camDistance;
    const lookY = this.playerPos.y + (this.inVehicle ? 1.55 : 1.15);
    this.camCurrentLook.set(this.playerPos.x, lookY, this.playerPos.z);
    const ox = Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camArmDist;
    const oy = Math.sin(this.camPitch) * this.camArmDist;
    const oz = Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camArmDist;
    this.camCurrentPos.set(
      this.playerPos.x + ox,
      Math.max(groundHeightAt(this.playerPos.x + ox, this.playerPos.z + oz) + 0.65, lookY + oy),
      this.playerPos.z + oz,
    );
  }

  // Public API for React UI
  public setMode(mode: 'title' | 'playing' | 'paused') {
    const prevMode = this.mode;
    this.mode = mode;
    if (mode === 'playing' && prevMode === 'title') {
      this.snapThirdPersonCameraBehindPlayer();
    }
    if (mode !== 'playing') {
      this.keys.clear();
      this.mouseCleanHeld = false;
      this.mouseDragging = false;
      this.touchCleanHeld = false;
      this.audio.updateCleaningSound(false, 'scrub');
      this.audio.updateVehicleMotor(false, 0);
      this.audio.updateBaseProximity(999);
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }
  }

  public updateSave(nextSave: PlayerSaveData) {
    const prevTool = this.save.equippedTool;
    const prevVehicle = this.save.activeVehicle;
    const charChanged =
      JSON.stringify(this.save.character) !== JSON.stringify(nextSave.character);
    this.save = nextSave;
    this.audio.applySettings(nextSave.settings);

    if (charChanged) {
      this.playerRig.setCustomization(nextSave.character);
    }
    if (prevTool !== nextSave.equippedTool) {
      this.playerRig.setTool(nextSave.equippedTool);
      this.companionDrone.group.visible =
        nextSave.equippedTool === 'robot_cleaner' || nextSave.equippedTool === 'mega_harvester';
    }
    if (prevVehicle !== nextSave.activeVehicle) {
      this.rebuildParkedVehicle();
    }
  }

  public setTouchInput(partial: { moveX?: number; moveY?: number; clean?: boolean; boost?: boolean }) {
    if (partial.moveX !== undefined) this.touchMoveVec.x = partial.moveX;
    if (partial.moveY !== undefined) this.touchMoveVec.y = partial.moveY;
    if (partial.clean !== undefined) this.touchCleanHeld = partial.clean;
    if (partial.boost !== undefined) this.touchBoostHeld = partial.boost;
  }

  public addCameraDelta(dx: number, dy: number) {
    const sens = 0.0045 * this.save.settings.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, -0.14, 1.15);
    this.lastCameraInputAt = performance.now();
  }

  public triggerInteract() {
    this.justPressedInteract = true;
  }

  public triggerJump() {
    if (this.isGrounded && !this.inVehicle) {
      const bounceBonus =
        1 + this.save.characterUpgrades.bounce * (CHARACTER_UPGRADES[0].perLevelBonus / 100);
      this.playerVelY = 5.6 * bounceBonus;
      this.isGrounded = false;
      this.audio.playJump();
      this.spawnDustBurst(this.playerPos.x, this.playerPos.y, this.playerPos.z, 6, 0.7);
    }
  }

  public triggerEmote(state: CharacterReactionState, durationSec = 1.45) {
    if (!this.inVehicle) {
      this.playerRig.triggerReaction(state, durationSec);
    }
  }

  public toggleVehicleMount() {
    if (!this.save.activeVehicle || !this.parkedVehicleRig) {
      this.onToast('Avval Garajdan transport sotib oling va tanlang!', 'warn');
      return;
    }
    if (this.inVehicle) {
      this.inVehicle = false;
      this.vehicleSpeed = 0;
      this.playerRig.setSeatedMode(false);
      this.playerRig.root.visible = true;
      this.playerRig.root.quaternion.identity();
      const spawnX = this.parkedVehiclePos.x + 2.6;
      const spawnZ = this.parkedVehiclePos.z;
      this.playerPos.set(spawnX, groundHeightAt(spawnX, spawnZ) + 0.1, spawnZ);
      this.playerVelY = 4.2;
      this.isGrounded = false;
      this.playerRig.triggerReaction('mount', 0.65);
      this.onToast('Transportdan tushdingiz.', 'info');
    } else {
      const dist = this.playerPos.distanceTo(this.parkedVehiclePos);
      if (dist > 14) {
        this.parkedVehiclePos.set(
          this.playerPos.x + 2.5,
          groundHeightAt(this.playerPos.x + 2.5, this.playerPos.z),
          this.playerPos.z,
        );
        this.parkedVehicleRig.root.position.copy(this.parkedVehiclePos);
      }
      this.inVehicle = true;
      this.playerPos.copy(this.parkedVehiclePos);
      this.playerRotY = this.parkedVehicleRotY;
      if (this.save.activeVehicle === 'buggy') {
        this.playerRig.root.visible = true;
        this.playerRig.setSeatedMode(true);
      } else {
        this.playerRig.setSeatedMode(false);
        this.playerRig.root.visible = false;
      }
      this.playerRig.triggerReaction('mount', 0.6);
      this.onToast('Transport boshqaruviga o‘tdingiz!', 'success');
    }
  }

  public setLocalBotsEnabled(enabled: boolean) {
    this.botsEnabled = enabled;
    if (enabled && this.localBots.length === 0) {
      const botDefs = [
        {
          id: 'bot_1',
          name: '[BOT] Luni',
          color: '#38bdf8',
          x: 18,
          z: -18,
          custom: {
            preset: 'luni_cat' as const,
            suitColor: '#38bdf8',
            helmet: 'bubble' as const,
            face: 'cheerful' as const,
            outfit: 'bowtie' as const,
          },
        },
        {
          id: 'bot_2',
          name: '[BOT] Puff',
          color: '#34d399',
          x: -24,
          z: -12,
          custom: {
            preset: 'puff_bot' as const,
            suitColor: '#34d399',
            helmet: 'antenna' as const,
            face: 'starry' as const,
            outfit: 'cape' as const,
          },
        },
        {
          id: 'bot_3',
          name: '[BOT] Kiki',
          color: '#a78bfa',
          x: 34,
          z: 24,
          custom: {
            preset: 'kiki_alien' as const,
            suitColor: '#a78bfa',
            helmet: 'open' as const,
            face: 'glasses' as const,
            outfit: 'floaty' as const,
          },
        },
      ];
      for (const b of botDefs) {
        const rig = createCartoonCharacterRig(b.custom);
        rig.setTool('space_vacuum');
        const label = createNameLabelSprite(b.name, b.color);
        label.position.set(0, 2.35, 0);
        rig.root.add(label);
        rig.root.position.set(b.x, groundHeightAt(b.x, b.z), b.z);
        this.scene.add(rig.root);
        this.localBots.push({
          id: b.id,
          name: b.name,
          color: b.color,
          x: b.x,
          z: b.z,
          rotY: 0,
          targetX: b.x + 12,
          targetZ: b.z - 12,
          cleaning: true,
          timer: 2,
          rig,
          label,
        });
      }
    } else if (!enabled) {
      for (const b of this.localBots) {
        this.scene.remove(b.rig.root);
        b.rig.dispose();
      }
      this.localBots = [];
    }
  }

  public attachMultiplayer(mp: LunarMultiplayerClient) {
    this.mpClient = mp;
  }

  public syncRemotePlayers(players: RemotePlayerSnapshot[], selfId: string | null) {
    const activeIds = new Set<string>();
    for (const p of players) {
      if (p.id === selfId) continue;
      activeIds.add(p.id);

      const remoteChar = p.character || { ...DEFAULT_CHARACTER, suitColor: p.color || '#38bdf8' };
      const customKey = JSON.stringify(remoteChar);

      let rv = this.remoteVisuals.get(p.id);
      if (!rv) {
        const astronaut = createCartoonCharacterRig(remoteChar);
        const label = createNameLabelSprite(p.name, p.color);
        label.position.set(0, 2.4, 0);
        astronaut.root.add(label);
        astronaut.root.position.set(p.x, p.y, p.z);
        this.scene.add(astronaut.root);

        rv = {
          id: p.id,
          astronaut,
          customKey,
          vehicle: null,
          vehicleId: null,
          label,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          targetRotY: p.rotY,
          cleaning: p.cleaning,
          toolId: (p.toolId as ToolId) || 'toothbrush',
        };
        this.remoteVisuals.set(p.id, rv);
      } else if (rv.customKey !== customKey) {
        rv.customKey = customKey;
        rv.astronaut.setCustomization(remoteChar);
      }

      rv.targetPos.set(p.x, p.y, p.z);
      rv.targetRotY = p.rotY;
      rv.cleaning = p.cleaning;
      if (rv.toolId !== p.toolId) {
        rv.toolId = (p.toolId as ToolId) || 'toothbrush';
        rv.astronaut.setTool(rv.toolId);
      }

      const nextVid = (p.vehicleId as VehicleId) || null;
      if (rv.vehicleId !== nextVid) {
        if (rv.vehicle) {
          this.scene.remove(rv.vehicle.root);
          rv.vehicle = null;
        }
        rv.vehicleId = nextVid;
        if (nextVid) {
          rv.vehicle = createVehicleRig(nextVid, this.textures);
          rv.vehicle.root.position.copy(rv.targetPos);
          this.scene.add(rv.vehicle.root);
          rv.astronaut.root.visible = false;
        } else {
          rv.astronaut.root.visible = true;
        }
      }
    }

    for (const [id, rv] of this.remoteVisuals) {
      if (!activeIds.has(id)) {
        this.scene.remove(rv.astronaut.root);
        rv.astronaut.dispose();
        if (rv.vehicle) this.scene.remove(rv.vehicle.root);
        this.remoteVisuals.delete(id);
      }
    }
  }

  public applyRemoteCleanPatch(patch: CleanedPatchEvent) {
    this.surfaceMap.cleanAt(patch.x, patch.z, patch.r, 0.85);
  }

  private spawnDustBurst(x: number, y: number, z: number, count: number, spread = 1.6) {
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x + (Math.random() - 0.5) * spread;
        p.y = y + 0.15 + Math.random() * 0.35;
        p.z = z + (Math.random() - 0.5) * spread;
        p.vx = (Math.random() - 0.5) * 2.4;
        p.vy = 0.8 + Math.random() * 1.9;
        p.vz = (Math.random() - 0.5) * 2.4;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.45;
        spawned++;
      }
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onBlur = () => {
    this.keys.clear();
    this.mouseCleanHeld = false;
    this.mouseDragging = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.mode !== 'playing') return;
    // Ignore typing in chat inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.audio.initOnGesture();
    this.keys.add(e.code);

    if (e.code === this.save.settings.keyInteract) {
      this.justPressedInteract = true;
    } else if (e.code === 'KeyG') {
      this.triggerJump();
    } else if (e.code === 'KeyT' && !this.inVehicle) {
      this.playerRig.triggerReaction('fall', 1.35);
    } else if (e.code === 'KeyV' && !this.inVehicle) {
      this.playerRig.triggerReaction('celebrate', 1.5);
    } else if (e.code === 'KeyC') {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      } else {
        this.renderer.domElement.requestPointerLock?.();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    this.audio.initOnGesture();

    if (e.button === 0) {
      this.mouseCleanHeld = true;
      this.mouseDragging = true;
      this.dragDist = 0;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 2) {
      this.mouseDragging = true;
      this.dragDist = 0;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 1) {
      e.preventDefault();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      } else {
        this.renderer.domElement.requestPointerLock?.();
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.addCameraDelta(e.movementX, e.movementY);
      return;
    }
    if (this.mouseDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.dragDist += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.addCameraDelta(dx, dy);
    }
  };

  private onPointerUp = () => {
    this.mouseCleanHeld = false;
    this.mouseDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.0045, 3.6, 10.5);
  };

  private addXp(amount: number) {
    this.save.xp += amount;
    let needed = getXpForLevel(this.save.level);
    while (this.save.xp >= needed) {
      this.save.xp -= needed;
      this.save.level++;
      needed = getXpForLevel(this.save.level);
      this.onToast(`Yangi daraja! Daraja ${this.save.level} ga ko‘tarildingiz!`, 'success');
      this.audio.playCashChime();
      this.playerRig.triggerReaction('celebrate', 1.6);
    }
  }

  private getNearInteractable(): HudSnapshot['nearInteract'] {
    // 1. Base Refinery Sell Zone
    const distSell = Math.hypot(
      this.playerPos.x - (REFINERY_TERMINAL_POS.x),
      this.playerPos.z - (REFINERY_TERMINAL_POS.z + 4.8),
    );
    if (distSell < 7.5) {
      return {
        type: 'sell',
        label: this.save.dustInBag > 0
          ? `Changni sotish (${this.save.dustInBag.toFixed(1)} kg)`
          : 'Qayta ishlash terminali (Chang yig‘ing)',
        sublabel: 'E tugmasini bosing',
      };
    }

    // 2. Broken Robots
    for (const bot of this.brokenRobots) {
      if (bot.repaired) continue;
      if (Math.hypot(this.playerPos.x - bot.x, this.playerPos.z - bot.z) < 4.5) {
        return {
          type: 'robot',
          id: bot.id,
          label: 'Buzilgan robotni ta’mirlash',
          sublabel: '+$180 va +60 XP',
        };
      }
    }

    // 3. Vehicle mount/dismount
    if (this.inVehicle) {
      return {
        type: 'vehicle',
        label: 'Transportdan tushish',
        sublabel: 'E tugmasini bosing',
      };
    }
    if (this.save.activeVehicle && this.parkedVehicleRig) {
      const distVeh = this.playerPos.distanceTo(this.parkedVehiclePos);
      if (distVeh < 5.5) {
        const vDef = VEHICLES.find((v) => v.id === this.save.activeVehicle);
        return {
          type: 'vehicle',
          label: `${vDef?.name || 'Transport'} ga minish`,
          sublabel: 'E tugmasini bosing',
        };
      }
    }

    return null;
  }

  private handleInteract(near: HudSnapshot['nearInteract']) {
    if (!near) {
      // Allow E to toggle vehicle if owned even if slightly further? Only when near or via Garage button.
      return;
    }

    if (near.type === 'sell') {
      if (this.save.dustInBag <= 0.05) {
        this.onToast('Idishda sotish uchun Oy changi yo‘q!', 'warn');
        return;
      }
      const sectorMult = getSectorAt(this.playerPos.x, this.playerPos.z).valueMultiplier;
      const baseRate = 3.2; // $ per kg
      const levelBonus = 1 + (this.save.level - 1) * 0.06;
      const charismaBonus =
        1 + this.save.characterUpgrades.charisma * (CHARACTER_UPGRADES[1].perLevelBonus / 100);
      const teamBonus = 1 + Math.min(0.5, this.remoteVisuals.size * 0.1);
      const earned = Math.max(
        5,
        Math.round(
          this.save.dustInBag * baseRate * sectorMult * levelBonus * charismaBonus * teamBonus,
        ),
      );
      const soldKg = this.save.dustInBag;

      this.save.credits += earned;
      this.save.totalDustSold += soldKg;
      this.save.dustInBag = 0;
      this.addXp(Math.round(soldKg * 0.8 * charismaBonus));
      this.audio.playCashChime();
      this.playerRig.triggerReaction('celebrate', 1.65);
      this.onToast(`+${earned}$ ishlab topdingiz! (${soldKg.toFixed(1)} kg sotildi)`, 'success');
    } else if (near.type === 'robot') {
      const bot = this.brokenRobots.find((b) => b.id === near.id);
      if (bot && !bot.repaired) {
        bot.repaired = true;
        this.markRobotRepairedVisual(bot.mesh);
        this.save.robotsRepaired++;
        this.save.credits += 180;
        this.addXp(60);
        this.audio.playRepairWeld();
        this.playerRig.triggerReaction('celebrate', 1.45);
        this.spawnDustBurst(bot.x, groundHeightAt(bot.x, bot.z) + 1, bot.z, 18, 1.0);
        this.onToast('Robot ta’mirlandi! +180$ mukofot!', 'success');
      }
    } else if (near.type === 'vehicle') {
      this.toggleVehicleMount();
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    // World animations (always run even on Title Screen for atmospheric showcase)
    this.earthGroup.rotation.y += dt * 0.008;
    this.earthCloudsMesh.rotation.y += dt * 0.012;
    this.baseCommsDish.rotation.y = Math.sin(elapsed * 0.35) * 0.7;

    this.orbitalStations.forEach((st, idx) => {
      const orbitAngle = elapsed * (idx === 0 ? 0.035 : -0.024) + idx * 2.5;
      const r = idx === 0 ? 220 : 285;
      st.position.set(Math.cos(orbitAngle) * r, 118 + idx * 35, Math.sin(orbitAngle) * r);
      st.rotation.y = -orbitAngle;
    });

    if (this.mode === 'title') {
      const panAngle = elapsed * 0.16;
      this.camera.position.set(
        Math.sin(panAngle) * 34,
        14 + Math.sin(elapsed * 0.25) * 2.5,
        Math.cos(panAngle) * 34,
      );
      this.camera.lookAt(0, 3.2, -4);
      this.playerRig.animate(dt, elapsed, 0, false, 'scrub', true, 0);
    } else if (this.mode === 'playing') {
      this.updateSimulation(dt, elapsed);
    }

    this.surfaceMap.flush(performance.now());
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number, elapsed: number) {
    const s = this.save.settings;
    const tool = TOOLS.find((t) => t.id === this.save.equippedTool) || TOOLS[0];
    const vehicleDef = this.save.activeVehicle
      ? VEHICLES.find((v) => v.id === this.save.activeVehicle) || null
      : null;

    // Input axes
    let fwd = 0;
    let strafe = 0;
    if (this.keys.has(s.keyForward) || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has(s.keyBackward) || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has(s.keyLeft) || this.keys.has('ArrowLeft')) strafe -= 1;
    if (this.keys.has(s.keyRight) || this.keys.has('ArrowRight')) strafe += 1;

    fwd += -this.touchMoveVec.y;
    strafe += this.touchMoveVec.x;

    const len = Math.hypot(fwd, strafe);
    if (len > 1) {
      fwd /= len;
      strafe /= len;
    }

    const sprinting = this.keys.has(s.keySprint) || this.keys.has('ShiftRight') || this.touchBoostHeld;
    const sprintCharBonus =
      1 + this.save.characterUpgrades.sprint * (CHARACTER_UPGRADES[2].perLevelBonus / 100);
    const speedMult =
      (1 + this.save.upgrades.speed * (UPGRADES[1].perLevelBonus / 100)) * sprintCharBonus;
    const powerMult = 1 + this.save.upgrades.power * (UPGRADES[2].perLevelBonus / 100);
    const maxCap = getMaxBagCapacity(this.save);

    const wantsClean =
      this.keys.has(s.keyClean) ||
      this.mouseCleanHeld ||
      this.touchCleanHeld;

    let currentMoveSpeed = 0;
    let activelyCleaning = false;

    if (this.inVehicle && vehicleDef && this.parkedVehicleRig) {
      // Vehicle driving physics
      const maxSpd = vehicleDef.maxSpeed * speedMult * (sprinting ? 1.25 : 1.0);
      const accel = maxSpd * 1.8;
      if (Math.abs(fwd) > 0.05) {
        this.vehicleSpeed = THREE.MathUtils.damp(this.vehicleSpeed, fwd * maxSpd, 4.5, dt);
      } else {
        this.vehicleSpeed = THREE.MathUtils.damp(this.vehicleSpeed, 0, 3.2, dt);
      }

      const targetSteer = -strafe * 0.48;
      this.vehicleSteer = THREE.MathUtils.damp(this.vehicleSteer, targetSteer, 10, dt);

      if (Math.abs(this.vehicleSpeed) > 0.35) {
        const dirSign = this.vehicleSpeed >= 0 ? 1 : -1;
        this.playerRotY += this.vehicleSteer * vehicleDef.turnSpeed * dirSign * dt;
      }

      const nextX = this.playerPos.x + Math.sin(this.playerRotY) * this.vehicleSpeed * dt;
      const nextZ = this.playerPos.z + Math.cos(this.playerRotY) * this.vehicleSpeed * dt;
      this.applyBoundaryAndSectorLock(nextX, nextZ);

      const gy = groundHeightAt(this.playerPos.x, this.playerPos.z);
      this.playerPos.y = gy;
      this.parkedVehiclePos.copy(this.playerPos);
      this.parkedVehicleRotY = this.playerRotY;

      this.parkedVehicleRig.root.position.copy(this.playerPos);
      // Terrain slope alignment
      const norm = groundNormalAt(this.playerPos.x, this.playerPos.z, _v3A);
      _quatA.setFromUnitVectors(_v3Up, norm);
      this.parkedVehicleRig.root.quaternion.slerp(_quatA, 1 - Math.exp(-10 * dt));
      this.parkedVehicleRig.chassis.rotation.y = 0;
      this.parkedVehicleRig.root.rotateY(this.playerRotY);

      currentMoveSpeed = Math.abs(this.vehicleSpeed);
      this.audio.updateVehicleMotor(true, this.vehicleSpeed / maxSpd);

      // Stamp tire tracks & clean wide swath
      this.stepTrackAccum += currentMoveSpeed * dt;
      if (this.stepTrackAccum > 0.55) {
        this.stepTrackAccum = 0;
        const sideOffset = 1.1;
        const cosR = Math.cos(this.playerRotY);
        const sinR = Math.sin(this.playerRotY);
        this.surfaceMap.stampTrack(
          this.playerPos.x - cosR * sideOffset,
          this.playerPos.z + sinR * sideOffset,
          0.45,
          this.playerRotY,
          true,
        );
        this.surfaceMap.stampTrack(
          this.playerPos.x + cosR * sideOffset,
          this.playerPos.z - sinR * sideOffset,
          0.45,
          this.playerRotY,
          true,
        );
        if (currentMoveSpeed > 8) {
          this.spawnDustBurst(this.playerPos.x, gy, this.playerPos.z, 2, 1.8);
        }
      }

      if ((wantsClean || currentMoveSpeed > 2.2) && this.save.dustInBag < maxCap) {
        activelyCleaning = true;
        const sweeperX = this.playerPos.x + Math.sin(this.playerRotY) * 2.2;
        const sweeperZ = this.playerPos.z + Math.cos(this.playerRotY) * 2.2;
        this.performClean(
          sweeperX,
          sweeperZ,
          vehicleDef.cleanRadius,
          vehicleDef.cleanSpeed * powerMult,
          dt,
          maxCap,
        );
      }
      this.parkedVehicleRig.animate(dt, this.vehicleSpeed, this.vehicleSteer, activelyCleaning);
      if (this.save.activeVehicle === 'buggy') {
        this.playerRig.root.visible = true;
        this.playerRig.setSeatedMode(true);
        _v3B.set(0, 0.56, -0.06);
        _v3B.applyQuaternion(this.parkedVehicleRig.root.quaternion);
        this.playerRig.root.position.copy(this.parkedVehicleRig.root.position).add(_v3B);
        this.playerRig.root.quaternion.copy(this.parkedVehicleRig.root.quaternion);
        this.playerRig.animate(dt, elapsed, currentMoveSpeed, false, 'scrub', true, 0);
      }
      this.audio.updateCleaningSound(activelyCleaning && wantsClean, 'suction');
    } else {
      // Cartoon character walking / sprinting with lunar momentum & jump physics
      this.audio.updateVehicleMotor(false, 0);
      const baseSpeed = (sprinting ? 11.2 : 6.4) * speedMult;

      let targetVx = 0;
      let targetVz = 0;
      if (len > 0.05) {
        const moveAngle = Math.atan2(strafe, -fwd) + this.camYaw;
        targetVx = Math.sin(moveAngle) * baseSpeed;
        targetVz = Math.cos(moveAngle) * baseSpeed;

        // Smooth character rotation toward movement direction
        let diff = moveAngle - this.playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerRotY += diff * Math.min(1, dt * 12);
      }

      // Ground regolith traction vs low-gravity mid-air inertia
      const traction = this.isGrounded ? 14 : 2.6;
      this.playerVelX = THREE.MathUtils.damp(this.playerVelX, targetVx, traction, dt);
      this.playerVelZ = THREE.MathUtils.damp(this.playerVelZ, targetVz, traction, dt);
      currentMoveSpeed = Math.hypot(this.playerVelX, this.playerVelZ);

      if (currentMoveSpeed > 0.05) {
        const nextX = this.playerPos.x + this.playerVelX * dt;
        const nextZ = this.playerPos.z + this.playerVelZ * dt;
        this.applyBoundaryAndSectorLock(nextX, nextZ);

        if (this.isGrounded && len > 0.05) {
          this.audio.playFootstep(sprinting);
          this.stepTrackAccum += currentMoveSpeed * dt;
          if (this.stepTrackAccum > 0.95) {
            this.stepTrackAccum = 0;
            this.lastFootSide *= -1;
            const bx = this.playerPos.x + Math.cos(this.playerRotY) * 0.22 * this.lastFootSide;
            const bz = this.playerPos.z - Math.sin(this.playerRotY) * 0.22 * this.lastFootSide;
            this.surfaceMap.stampTrack(bx, bz, 0.34, this.playerRotY, false);
          }
        }
      }

      // Low-gravity lunar vertical physics & slope grounding
      const groundY = groundHeightAt(this.playerPos.x, this.playerPos.z);
      if (!this.isGrounded) {
        this.playerVelY -= 5.4 * dt; // Authentic buoyant Moon gravity
        this.playerPos.y += this.playerVelY * dt;
        if (this.playerPos.y <= groundY) {
          const impactVel = this.playerVelY;
          this.playerPos.y = groundY;
          this.playerVelY = 0;
          this.isGrounded = true;
          this.playerRig.triggerLandSquash();
          this.audio.playLand(impactVel < -7.4);
          if (impactVel < -7.4) {
            this.playerRig.triggerReaction('fall', 1.35);
            this.onToast('Voy! Sirpanib yiqildingiz!', 'warn');
          }
          this.spawnDustBurst(this.playerPos.x, groundY, this.playerPos.z, 6, 0.8);
        }
      } else {
        if (this.playerPos.y - groundY > 0.35) {
          this.isGrounded = false;
        } else {
          this.playerPos.y = groundY;
        }
      }

      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.set(0, this.playerRotY, 0);

      if (wantsClean && this.save.dustInBag < maxCap) {
        activelyCleaning = true;
        const reach = 1.15;
        const cx = this.playerPos.x + Math.sin(this.playerRotY) * reach;
        const cz = this.playerPos.z + Math.cos(this.playerRotY) * reach;
        this.performClean(cx, cz, tool.radius, tool.cleanSpeed * powerMult, dt, maxCap);
      } else if (wantsClean && this.save.dustInBag >= maxCap) {
        const nowWarn = performance.now();
        if (nowWarn - this.lastWarnReactionAt > 2000) {
          this.lastWarnReactionAt = nowWarn;
          this.playerRig.triggerReaction('surprised', 1.0);
        }
        this.onToast('Chang idishi to‘ldi! Bazaga borib soting.', 'warn');
      }

      this.playerRig.animate(
        dt,
        elapsed,
        currentMoveSpeed,
        activelyCleaning,
        tool.animStyle,
        this.isGrounded,
        this.playerVelY,
      );
      this.audio.updateCleaningSound(activelyCleaning, tool.animStyle);
    }

    this.audio.updateBaseProximity(Math.hypot(this.playerPos.x, this.playerPos.z));

    // Companion Drone auto-cleans nearby when equipped
    if (this.companionDrone.group.visible) {
      const targetDx = this.playerPos.x + Math.cos(elapsed * 1.4) * 2.4;
      const targetDz = this.playerPos.z + Math.sin(elapsed * 1.4) * 2.4;
      const targetDy = groundHeightAt(targetDx, targetDz) + 1.1 + Math.sin(elapsed * 3) * 0.18;
      this.companionDrone.group.position.lerp(_v3A.set(targetDx, targetDy, targetDz), 1 - Math.exp(-5 * dt));
      this.companionDrone.rotor.rotation.y += dt * 18;

      if (this.save.dustInBag < maxCap && Math.random() < dt * 3.5) {
        this.performClean(targetDx, targetDz, 2.4, 14 * powerMult, 0.28, maxCap);
      }
    }

    // Auto-collect Space Debris & Magnet pull
    const magnetRange = 2.6 + this.save.upgrades.magnet * UPGRADES[3].perLevelBonus;
    for (const deb of this.debrisItems) {
      if (deb.collected) continue;
      const dist = Math.hypot(this.playerPos.x - deb.x, this.playerPos.z - deb.z);
      if (dist < magnetRange) {
        if (dist < 2.2) {
          deb.collected = true;
          deb.mesh.visible = false;
          this.save.debrisCollected++;
          this.save.credits += 95;
          this.save.dustInBag = Math.min(maxCap, this.save.dustInBag + deb.valueKg);
          this.addXp(45);
          this.audio.playCashChime();
          this.playerRig.triggerReaction('collect', 0.85);
          this.spawnDustBurst(deb.x, groundHeightAt(deb.x, deb.z) + 0.5, deb.z, 10, 1.0);
          this.onToast(`Kosmik chiqindi yig‘ildi! +95$ va +${deb.valueKg} kg`, 'success');
        } else {
          // Pull gently toward player
          deb.x = THREE.MathUtils.damp(deb.x, this.playerPos.x, 4.5, dt);
          deb.z = THREE.MathUtils.damp(deb.z, this.playerPos.z, 4.5, dt);
          deb.mesh.position.set(deb.x, groundHeightAt(deb.x, deb.z) + 0.2, deb.z);
        }
      } else {
        deb.mesh.rotation.y += dt * 0.8;
      }
    }

    // Interact Trigger
    const nearInteract = this.getNearInteractable();
    if (this.justPressedInteract) {
      this.justPressedInteract = false;
      this.handleInteract(nearInteract);
    }

    // Update Local AI Bots (if enabled)
    for (const bot of this.localBots) {
      bot.timer -= dt;
      const distT = Math.hypot(bot.targetX - bot.x, bot.targetZ - bot.z);
      if (bot.timer <= 0 || distT < 1.5) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 18 + Math.random() * 48;
        bot.targetX = Math.cos(ang) * rad;
        bot.targetZ = Math.sin(ang) * rad;
        bot.timer = 4 + Math.random() * 5;
      }
      const dx = bot.targetX - bot.x;
      const dz = bot.targetZ - bot.z;
      const d = Math.hypot(dx, dz) || 1;
      const spd = 4.2;
      bot.x += (dx / d) * spd * dt;
      bot.z += (dz / d) * spd * dt;
      bot.rotY = Math.atan2(dx, dz);
      bot.rig.root.position.set(bot.x, groundHeightAt(bot.x, bot.z), bot.z);
      bot.rig.root.rotation.y = bot.rotY;
      bot.rig.animate(dt, elapsed, spd, true, 'plasma', true, 0);
      if (Math.random() < dt * 2.5) {
        this.surfaceMap.cleanAt(bot.x, bot.z, 2.2, 0.7);
      }
    }

    // Interpolate Remote Multiplayer Players
    for (const rv of this.remoteVisuals.values()) {
      const targetObj = rv.vehicle ? rv.vehicle.root : rv.astronaut.root;
      targetObj.position.lerp(rv.targetPos, 1 - Math.exp(-10 * dt));
      let rDiff = rv.targetRotY - targetObj.rotation.y;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      targetObj.rotation.y += rDiff * Math.min(1, dt * 10);

      if (rv.vehicle) {
        rv.vehicle.animate(dt, 6, 0, rv.cleaning);
      } else {
        rv.astronaut.animate(dt, elapsed, 4, rv.cleaning, 'suction', true, 0);
      }
    }

    // Send network transform
    this.mpClient?.sendMove({
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      rotY: this.playerRotY,
      toolId: this.save.equippedTool,
      vehicleId: this.inVehicle ? this.save.activeVehicle : null,
      cleaning: activelyCleaning,
      level: this.save.level,
      character: this.save.character,
    });

    // Update Pooled Dust Particles
    let anyParticle = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.particlePositions[i * 3 + 1] = -999;
        continue;
      }
      anyParticle = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.particlePositions[i * 3 + 1] = -999;
        continue;
      }
      p.vy -= 2.4 * dt; // Lunar gentle gravity
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      this.particlePositions[i * 3] = p.x;
      this.particlePositions[i * 3 + 1] = p.y;
      this.particlePositions[i * 3 + 2] = p.z;
    }
    if (anyParticle) {
      this.particleGeo.attributes.position.needsUpdate = true;
    }

    // GTA 5 Style Third-Person Spring-Arm Camera + Collision Avoidance
    const nowMs = performance.now();
    if (this.inVehicle && Math.abs(this.vehicleSpeed) > 1.2 && nowMs - this.lastCameraInputAt > 1400) {
      const targetYaw = this.playerRotY + Math.PI;
      let yDiff = targetYaw - this.camYaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      this.camYaw += yDiff * (1 - Math.exp(-2.4 * dt));
    }

    const targetFov = this.inVehicle && currentMoveSpeed > 10 ? 70 : sprinting ? 65 : 62;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    // Subtle over-right-shoulder framing on foot so character body is clearly visible and unobstructed
    const shoulderOffset = this.inVehicle ? 0 : 0.26;
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    const lookHeight = this.inVehicle ? 1.55 : activelyCleaning ? 0.95 : 1.15;
    _v3CamLook.set(
      this.playerPos.x + rightX * shoulderOffset,
      this.playerPos.y + lookHeight,
      this.playerPos.z + rightZ * shoulderOffset,
    );

    const targetArm = this.inVehicle ? this.camDistance * 1.45 : this.camDistance;
    const cosPitch = Math.cos(this.camPitch);
    _v3CamDir
      .set(
        Math.sin(this.camYaw) * cosPitch,
        Math.sin(this.camPitch),
        Math.cos(this.camYaw) * cosPitch,
      )
      .normalize();

    // 1. Raycast against buildings, domes, towers, and lunar boulders
    let safeDist = targetArm;
    if (this.cameraColliders.length > 0) {
      this.cameraRaycaster.set(_v3CamLook, _v3CamDir);
      this.cameraRaycaster.near = 0.35;
      this.cameraRaycaster.far = targetArm;
      _camHits.length = 0;
      this.cameraRaycaster.intersectObjects(this.cameraColliders, true, _camHits);
      if (_camHits.length > 0) {
        safeDist = Math.min(safeDist, Math.max(1.75, _camHits[0].distance - 0.45));
      }
    }

    // 2. Terrain ray-march check along spring arm so steep crater rims never occlude camera
    for (let sIdx = 1; sIdx <= 6; sIdx++) {
      const frac = (sIdx / 6) * safeDist;
      const sx = _v3CamLook.x + _v3CamDir.x * frac;
      const sy = _v3CamLook.y + _v3CamDir.y * frac;
      const sz = _v3CamLook.z + _v3CamDir.z * frac;
      const minH = groundHeightAt(sx, sz) + 0.55;
      if (sy < minH - 0.25) {
        safeDist = Math.min(safeDist, Math.max(1.85, frac * 0.85));
        break;
      }
    }

    // Asymmetric GTA spring-arm damping: snap in fast on walls, ease back out smoothly
    const armLambda = safeDist < this.camArmDist ? 26 : 8;
    this.camArmDist = THREE.MathUtils.damp(this.camArmDist, safeDist, armLambda, dt);

    const idealCamX = _v3CamLook.x + _v3CamDir.x * this.camArmDist;
    const idealCamZ = _v3CamLook.z + _v3CamDir.z * this.camArmDist;
    const groundUnderCam = groundHeightAt(idealCamX, idealCamZ);
    const idealCamY = Math.max(
      groundUnderCam + 0.65,
      _v3CamLook.y + _v3CamDir.y * this.camArmDist,
    );

    this.camCurrentPos.lerp(_v3A.set(idealCamX, idealCamY, idealCamZ), 1 - Math.exp(-16 * dt));
    this.camCurrentLook.lerp(_v3CamLook, 1 - Math.exp(-18 * dt));

    this.camera.position.copy(this.camCurrentPos);
    if (this.camShake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
      this.camShake = THREE.MathUtils.damp(this.camShake, 0, 14, dt);
    }
    this.camera.lookAt(this.camCurrentLook);

    // Throttled HUD Snapshot emit (~12 Hz)
    if (nowMs - this.lastHudEmit > 85) {
      this.lastHudEmit = nowMs;
      this.emitHudSnapshot(nearInteract, currentMoveSpeed);
    }
  }

  private resolveWorldObstacles(x: number, z: number, radius: number): [number, number] {
    let rx = x;
    let rz = z;

    // Habitat Dome at (-14, -12) radius 7.8
    const dHab = Math.hypot(rx - -14, rz - -12);
    const minHab = 7.8 + radius;
    if (dHab < minHab && dHab > 0.0001) {
      rx = -14 + ((rx - -14) / dHab) * minHab;
      rz = -12 + ((rz - -12) / dHab) * minHab;
    }

    // Airlock corridor at (-14, -4.5) size 3.2 x 5.2
    const airMinX = -15.6 - radius;
    const airMaxX = -12.4 + radius;
    const airMinZ = -7.2 - radius;
    const airMaxZ = -1.9 + radius;
    if (rx > airMinX && rx < airMaxX && rz > airMinZ && rz < airMaxZ) {
      const dxL = Math.abs(rx - airMinX);
      const dxR = Math.abs(airMaxX - rx);
      const dzT = Math.abs(rz - airMinZ);
      const dzB = Math.abs(airMaxZ - rz);
      const m = Math.min(dxL, dxR, dzT, dzB);
      if (m === dxL) rx = airMinX;
      else if (m === dxR) rx = airMaxX;
      else if (m === dzT) rz = airMinZ;
      else rz = airMaxZ;
    }

    // Comms Dish Tower (-14, -22) & Solar Masts (-24, -16), (24, -16)
    const towers: [number, number, number][] = [
      [-14, -22, 1.15],
      [-24, -16, 1.0],
      [24, -16, 1.0],
    ];
    for (const [tx, tz, tr] of towers) {
      const d = Math.hypot(rx - tx, rz - tz);
      const minD = tr + radius;
      if (d < minD && d > 0.0001) {
        rx = tx + ((rx - tx) / d) * minD;
        rz = tz + ((rz - tz) / d) * minD;
      }
    }

    // Refinery Silos & Kiosk block at (14, 12), leaving Sell Pad at z=16.8 open
    const refMinX = 9.2 - radius;
    const refMaxX = 18.8 + radius;
    const refMinZ = 8.2 - radius;
    const refMaxZ = 14.8 + radius;
    if (rx > refMinX && rx < refMaxX && rz > refMinZ && rz < refMaxZ) {
      const dxL = Math.abs(rx - refMinX);
      const dxR = Math.abs(refMaxX - rx);
      const dzT = Math.abs(rz - refMinZ);
      const dzB = Math.abs(refMaxZ - rz);
      const m = Math.min(dxL, dxR, dzT, dzB);
      if (m === dxL) rx = refMinX;
      else if (m === dxR) rx = refMaxX;
      else if (m === dzT) rz = refMinZ;
      else rz = refMaxZ;
    }

    return [rx, rz];
  }

  private applyBoundaryAndSectorLock(nextX: number, nextZ: number) {
    const radial = Math.hypot(nextX, nextZ);
    if (radial > WORLD_PLAYABLE_RADIUS) {
      const scale = WORLD_PLAYABLE_RADIUS / radial;
      nextX *= scale;
      nextZ *= scale;
    }

    const [colX, colZ] = this.resolveWorldObstacles(nextX, nextZ, this.inVehicle ? 1.85 : 0.65);

    const nextSec = getSectorAt(colX, colZ);
    if (!this.save.unlockedSectors.includes(nextSec.id)) {
      const nowWarn = performance.now();
      if (nowWarn - this.lastWarnReactionAt > 2000 && !this.inVehicle) {
        this.lastWarnReactionAt = nowWarn;
        this.playerRig.triggerReaction('surprised', 1.0);
      }
      this.onToast(`${nextSec.name} qulflangan! Do‘kondan oching ($${nextSec.unlockPrice}).`, 'warn');
      return;
    }

    this.playerPos.x = colX;
    this.playerPos.z = colZ;
  }

  private performClean(
    cx: number,
    cz: number,
    radius: number,
    kgPerSec: number,
    dt: number,
    maxCap: number,
  ) {
    const sector = getSectorAt(cx, cz);
    const cleanedArea = this.surfaceMap.cleanAt(cx, cz, radius, 1.0);
    const kgGain = kgPerSec * sector.dustDensity * dt;
    const actualGain = Math.min(maxCap - this.save.dustInBag, kgGain);

    if (actualGain > 0) {
      this.save.dustInBag += actualGain;
      this.save.totalDustCollected += actualGain;
      this.save.totalAreaCleaned += cleanedArea;
      this.save.craterCleanProgress = Math.max(
        this.save.craterCleanProgress,
        this.surfaceMap.getCraterCleanPercent(),
      );
      this.addXp(actualGain * 0.35);
      this.camShake = Math.max(this.camShake, 0.015);

      if (Math.random() < 0.45) {
        this.spawnDustBurst(cx, groundHeightAt(cx, cz), cz, 2, radius * 0.65);
      }

      this.pendingPatchRadius = Math.max(this.pendingPatchRadius, radius);
      this.pendingPatchKg += actualGain;

      const now = performance.now();
      if (now - this.lastCleanBroadcast > 220 && this.pendingPatchKg > 0.1) {
        this.lastCleanBroadcast = now;
        this.mpClient?.sendCleanPatch(cx, cz, this.pendingPatchRadius, this.pendingPatchKg);
        this.pendingPatchRadius = 0;
        this.pendingPatchKg = 0;
      }
    }
  }

  private emitHudSnapshot(nearInteract: HudSnapshot['nearInteract'], speedMs: number) {
    const sector = getSectorAt(this.playerPos.x, this.playerPos.z);
    const tool = TOOLS.find((t) => t.id === this.save.equippedTool) || TOOLS[0];
    const vehicle = this.save.activeVehicle
      ? VEHICLES.find((v) => v.id === this.save.activeVehicle) || null
      : null;
    const maxCapacity = getMaxBagCapacity(this.save);

    const markers: HudSnapshot['minimapMarkers'] = [
      { x: REFINERY_TERMINAL_POS.x, z: REFINERY_TERMINAL_POS.z + 4.8, kind: 'base', label: 'Baza', color: '#34d399' },
      { x: CRATERS[0].x, z: CRATERS[0].z, kind: 'crater', label: 'Krater', color: '#f59e0b' },
    ];
    for (const bot of this.brokenRobots) {
      if (!bot.repaired) markers.push({ x: bot.x, z: bot.z, kind: 'robot', color: '#ef4444' });
    }
    for (const deb of this.debrisItems) {
      if (!deb.collected) markers.push({ x: deb.x, z: deb.z, kind: 'debris', color: '#38bdf8' });
    }
    if (this.save.activeVehicle && !this.inVehicle) {
      markers.push({ x: this.parkedVehiclePos.x, z: this.parkedVehiclePos.z, kind: 'vehicle', color: '#facc15' });
    }
    for (const rv of this.remoteVisuals.values()) {
      markers.push({ x: rv.targetPos.x, z: rv.targetPos.z, kind: 'player', color: '#22d3ee' });
    }
    for (const lb of this.localBots) {
      markers.push({ x: lb.x, z: lb.z, kind: 'bot', color: '#a78bfa' });
    }

    this.onHudUpdate({
      credits: this.save.credits,
      xp: this.save.xp,
      level: this.save.level,
      xpToNext: getXpForLevel(this.save.level),
      dustInBag: this.save.dustInBag,
      maxCapacity,
      isBagFull: this.save.dustInBag >= maxCapacity - 0.1,
      currentSector: sector,
      equippedTool: tool,
      activeVehicle: vehicle,
      inVehicle: this.inVehicle,
      vehicleSpeedKmh: Math.round(speedMs * 3.6),
      nearInteract,
      totalAreaCleaned: Math.round(this.save.totalAreaCleaned),
      totalDustCollected: Math.round(this.save.totalDustCollected),
      totalDustSold: Math.round(this.save.totalDustSold),
      robotsRepaired: this.save.robotsRepaired,
      debrisCollected: this.save.debrisCollected,
      craterCleanProgress: this.save.craterCleanProgress,
      playerPos: { x: this.playerPos.x, z: this.playerPos.z, rotY: this.playerRotY },
      minimapMarkers: markers,
      fps: this.currentFps,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    this.audio.dispose();
    this.textures.dispose();
    this.surfaceMap.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
