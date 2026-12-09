import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  LANDMARKS,
  MANILA_GRID,
  MAP_COLS,
  MAP_ROWS,
  TILE_BRIDGE,
  TILE_BUILDING,
  TILE_FLOOD_ROAD,
  TILE_GRASS,
  TILE_LRT_TRACK,
  TILE_ROAD,
  TILE_ROAD_HIGHWAY,
  TILE_SAND_WALK,
  TILE_SIDEWALK,
  TILE_TREE,
  TILE_WATER,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getLandmarkById,
  getTileAt,
} from './manilaMap';
import { STORY_QUESTS } from './storyData';
import { createManilaTexturePack, ManilaTexturePack } from './textures3d';
import { buildSchoolCampus3D } from './schoolScene3d';
import { getSchoolTileAt, isSchoolTileSolid, SCHOOL_ZONES } from './schoolMap';
import {
  getInteriorMap,
  getInteriorTileAt,
  InteriorMapDef,
  isInteriorTileSolid,
} from './interiorMaps';
import { buildEstablishmentInterior3D } from './interiorScene3d';
import { GameSettings, DEFAULT_SETTINGS } from './settings';
import { HUMAN_EYE_HEIGHT_M, TILE_M, WORLD_SCALE } from './scale3d';
import {
  ActiveMapId,
  CameraMode,
  CharacterCustomization,
  Landmark,
  NpcEntity,
  StudentProgressState,
  VehicleEntity,
} from './types';
import { applyCameraSwipeDelta, WorldSimulation } from './worldEngine';

export { WORLD_SCALE };
const WORLD_W_M = WORLD_WIDTH * WORLD_SCALE; // 336m
const WORLD_H_M = WORLD_HEIGHT * WORLD_SCALE; // 264m
const MAX_PARTICLES = 200;

interface VehicleRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Object3D[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  contactShadow: THREE.Mesh;
}

interface StudentRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  torsoMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  bagMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  hairTop: THREE.Mesh;
  hairBack: THREE.Mesh;
  hairSpikes: THREE.Group;
  glassesGroup: THREE.Group;
  capGroup: THREE.Group;
  headbandMesh: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

interface NpcRig {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

export class Manila3DScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly isSoftwareGl: boolean;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: ManilaTexturePack;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  // Lighting
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly ambientNightGlow: THREE.PointLight;

  // Animated environment elements
  private readonly waterMesh: THREE.Mesh;
  private readonly floodMesh: THREE.Mesh;
  private readonly floodMat: THREE.MeshStandardMaterial;
  private readonly lrtTrainGroup: THREE.Group;
  private readonly beaconGroup: THREE.Group;
  private readonly beaconRing: THREE.Mesh;
  private readonly beaconBeam: THREE.Mesh;
  private readonly hustleBeaconGroup: THREE.Group;
  private readonly hustleBeaconRing: THREE.Mesh;
  private readonly hustleBeaconBeam: THREE.Mesh;
  private readonly streetlampBulbMat: THREE.MeshStandardMaterial;
  private readonly windowGlowMat: THREE.MeshStandardMaterial;

  // Multi-World Roots (Instantaneous switching between Metro Manila, School Campus & all 13 Establishment Interiors!)
  private readonly manilaRoot: THREE.Group;
  private readonly schoolRoot: THREE.Group;
  private readonly interiorRoots = new Map<string, THREE.Group>();
  private readonly interiorNpcRigs = new Map<string, Map<string, NpcRig>>();

  // Dynamic entity rigs
  private readonly studentRig: StudentRig;
  private readonly vehicleRigs = new Map<string, VehicleRig>();
  private readonly manilaNpcRigs = new Map<string, NpcRig>();
  private readonly schoolNpcRigs = new Map<string, NpcRig>();
  private midnightJeepRig: VehicleRig | null = null;
  private midnightNpcRig: NpcRig | null = null;
  private midnightUnderglow: THREE.Mesh | null = null;
  private midnightGlowLight: THREE.PointLight | null = null;
  private readonly particleMesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();
  private readonly flashColor = new THREE.Color('#e0f2fe');
  private readonly scratchTargetPos = new THREE.Vector3();
  private readonly scratchTargetLook = new THREE.Vector3();

  // Camera & live user settings state
  private camPos = new THREE.Vector3(176, 5.2, 28);
  private camLook = new THREE.Vector3(192, 1.7, 34);
  // Start facing East-Southeast down open España Blvd: frames Student, parked Sarao Jeepney & U-Belt Clocktower!
  private chaseYaw = 0.16;
  private lookPitch = 0.04; // vertical look tilt in radians
  private vehicleLookOffset = 0; // free-look yaw offset while driving
  private isoYaw = -Math.PI / 2; // North-up default for Isometric, freely rotatable via swipe!
  private lastSwipeTime = -10;
  private cameraForwardXZ = { x: Math.cos(0.16), z: Math.sin(0.16) };
  private wasTitleTour = true;
  private lastCameraMode: CameraMode = 'chase';
  private lastActiveMap: ActiveMapId = 'manila';
  private lastInteriorId: string | null = null;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private elapsed = 0;
  private contextLost = false;

  // Bound event listeners for clean disposal
  private readonly onContextLost: (e: Event) => void;
  private readonly onContextRestored: () => void;

  constructor(mountEl: HTMLElement) {
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else {
      this.renderer.shadowMap.enabled = false;
    }

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    mountEl.innerHTML = '';
    mountEl.appendChild(this.renderer.domElement);

    this.onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.onContextRestored = () => {
      this.contextLost = false;
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored, false);

    // Scene & Tropical Atmospheric Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7dd3fc');
    this.scene.fog = new THREE.Fog('#93c5fd', 85, 290);

    // Camera
    const aspect = (mountEl.clientWidth || window.innerWidth) / Math.max(1, mountEl.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.35, 540);
    this.camera.position.copy(this.camPos);

    // PBR Environment Map (RoomEnvironment — zero external HDR network fetches)
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.65;

    // Textures
    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createManilaTexturePack(maxAniso);

    // Lights (same intensity on GPU & software GL)
    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#78614c', 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff5e0', 2.0);
    this.sunLight.position.set(220, 110, 90);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 300;
      const d = 76;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.04;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#60a5fa', 0.48);
    this.rimLight.position.set(-70, 32, -50);
    this.scene.add(this.rimLight);

    this.ambientNightGlow = new THREE.PointLight('#fbbf24', 0, 26, 1.4);
    this.scene.add(this.ambientNightGlow);

    // Shared emissive materials for dynamic night lighting
    this.streetlampBulbMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    this.windowGlowMat = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fbbf24',
      emissiveIntensity: 0.15,
      roughness: 0.3,
    });

    // Create separate Manila and School Campus scene roots
    this.manilaRoot = new THREE.Group();
    this.scene.add(this.manilaRoot);

    this.schoolRoot = buildSchoolCampus3D(this.textures, this.isSoftwareGl);
    this.schoolRoot.visible = false;
    this.scene.add(this.schoolRoot);

    // Build Metro Manila 3D World inside manilaRoot!
    this.waterMesh = this.buildOceanAndRiver();
    const floodBuilt = this.buildTerrainAndCity();
    this.floodMesh = floodBuilt.floodMesh;
    this.floodMat = floodBuilt.floodMat;
    this.buildElevatedLrtViaduct();
    this.lrtTrainGroup = this.buildLrtTrain();
    this.manilaRoot.add(this.lrtTrainGroup);

    const beacon = this.buildMissionBeacon('#facc15', '#fde047');
    this.beaconGroup = beacon.group;
    this.beaconRing = beacon.ring;
    this.beaconBeam = beacon.beam;
    this.scene.add(this.beaconGroup);

    const hustleBeacon = this.buildMissionBeacon('#22d3ee', '#38bdf8');
    this.hustleBeaconGroup = hustleBeacon.group;
    this.hustleBeaconRing = hustleBeacon.ring;
    this.hustleBeaconBeam = hustleBeacon.beam;
    this.hustleBeaconGroup.visible = false;
    this.scene.add(this.hustleBeaconGroup);

    this.studentRig = this.buildStudentRig();
    this.scene.add(this.studentRig.root);

    // Instanced 3D Particle Pool (tire smoke, rain drops, flood splash, sparks)
    const pGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const pMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);
  }

  public applySceneSettings(next: GameSettings): void {
    this.settings = { ...next };
    if (!this.isSoftwareGl) {
      const cap = next.graphicsQuality === 'low' ? 1 : next.graphicsQuality === 'medium' ? 1.5 : 2;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      this.renderer.shadowMap.enabled = next.graphicsQuality !== 'low';
      this.sunLight.castShadow = next.graphicsQuality !== 'low';
    }
  }

  public getCameraForwardXZ(): { x: number; z: number } {
    return this.cameraForwardXZ;
  }

  public resetCamera(): void {
    this.chaseYaw = 0.16;
    this.lookPitch = 0.04;
    this.vehicleLookOffset = 0;
    this.isoYaw = -Math.PI / 2;
    this.lastSwipeTime = -10;
    this.cameraForwardXZ = { x: Math.cos(0.16), z: Math.sin(0.16) };
    this.wasTitleTour = true;
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /**
   * Software-WebGL safe frame completion hook using WebGL2 fenceSync so SwiftShader
   * never starves Playwright screenshots or browser input.
   */
  public afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
        gl.deleteSync(sync);
        window.setTimeout(cb, 80);
      } else if (status === gl.WAIT_FAILED) {
        gl.deleteSync(sync);
        window.setTimeout(cb, 80);
      } else {
        window.setTimeout(poll, 16);
      }
    };
    window.setTimeout(poll, 16);
  }

  private buildOceanAndRiver(): THREE.Mesh {
    // Extended Manila Bay Ocean plane stretching far into matching horizon fog (natural coastal perimeter!)
    const waterTex = this.textures.waterMap.clone();
    waterTex.needsUpdate = true;
    waterTex.repeat.set(135, 135);
    const waterGeo = new THREE.PlaneGeometry(1100, 1100);
    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: '#0e7490',
      roughness: 0.28,
      metalness: 0.18,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(WORLD_W_M * 0.25, -0.36, WORLD_H_M * 0.5);
    water.receiveShadow = !this.isSoftwareGl;
    this.manilaRoot.add(water);
    return water;
  }

  private buildTerrainAndCity(): {
    floodMesh: THREE.Mesh;
    floodMat: THREE.MeshStandardMaterial;
  } {
    // Collect tile coordinates by surface category for tight instanced batching!
    const roadTiles: Array<[number, number]> = [];
    const highwayTiles: Array<[number, number]> = [];
    const bridgeTiles: Array<[number, number]> = [];
    const sidewalkTiles: Array<[number, number]> = [];
    const sandTiles: Array<[number, number]> = [];
    const grassTiles: Array<[number, number]> = [];
    const floodTiles: Array<[number, number]> = [];
    const treeTiles: Array<[number, number, boolean]> = []; // [x, y, isPalm]

    // Track which building tiles belong to named landmarks so filler buildings don't overlap them
    const landmarkMask = new Uint8Array(MAP_COLS * MAP_ROWS);
    for (const lm of LANDMARKS) {
      for (let y = lm.tileY; y < lm.tileY + lm.height; y++) {
        for (let x = lm.tileX; x < lm.tileX + lm.width; x++) {
          if (x >= 0 && x < MAP_COLS && y >= 0 && y < MAP_ROWS) {
            landmarkMask[y * MAP_COLS + x] = 1;
          }
        }
      }
    }

    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const tile = MANILA_GRID[y * MAP_COLS + x];
        if (tile === TILE_WATER) continue;
        if (tile === TILE_ROAD || tile === TILE_LRT_TRACK) {
          roadTiles.push([x, y]);
        } else if (tile === TILE_FLOOD_ROAD) {
          roadTiles.push([x, y]);
          floodTiles.push([x, y]);
        } else if (tile === TILE_ROAD_HIGHWAY) {
          highwayTiles.push([x, y]);
        } else if (tile === TILE_BRIDGE) {
          bridgeTiles.push([x, y]);
        } else if (tile === TILE_SAND_WALK) {
          sandTiles.push([x, y]);
        } else if (tile === TILE_GRASS) {
          grassTiles.push([x, y]);
        } else if (tile === TILE_TREE) {
          if (x <= 15) {
            sandTiles.push([x, y]);
            treeTiles.push([x, y, true]);
          } else {
            grassTiles.push([x, y]);
            treeTiles.push([x, y, false]);
          }
        } else {
          // TILE_SIDEWALK or TILE_BUILDING base
          sidewalkTiles.push([x, y]);
        }
      }
    }

    const addInstancedTiles = (
      coords: Array<[number, number]>,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      yPos: number,
      receiveShadow = true
    ) => {
      if (coords.length === 0) return;
      const mesh = new THREE.InstancedMesh(geo, mat, coords.length);
      mesh.receiveShadow = receiveShadow && !this.isSoftwareGl;
      for (let i = 0; i < coords.length; i++) {
        const [tx, ty] = coords[i];
        this.dummy.position.set((tx + 0.5) * TILE_M, yPos, (ty + 0.5) * TILE_M);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      this.manilaRoot.add(mesh);
    };

    const flatTileGeo = new THREE.BoxGeometry(TILE_M + 0.02, 0.36, TILE_M + 0.02);
    const curbTileGeo = new THREE.BoxGeometry(TILE_M + 0.02, 0.46, TILE_M + 0.02);
    const bridgeGeo = new THREE.BoxGeometry(TILE_M + 0.04, 0.52, TILE_M + 0.04);

    // Asphalt Roads
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.04,
      roughness: 0.88,
      metalness: 0.04,
    });
    addInstancedTiles(roadTiles, flatTileGeo, roadMat, -0.18);

    // EDSA Highway (slightly darker rich asphalt)
    const highwayMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.04,
      color: '#94a3b8',
      roughness: 0.85,
      metalness: 0.06,
    });
    addInstancedTiles(highwayTiles, flatTileGeo, highwayMat, -0.17);

    // Pasig River Bridges (elevated slightly with concrete rails)
    const bridgeMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalkMap,
      color: '#cbd5e1',
      roughness: 0.8,
    });
    addInstancedTiles(bridgeTiles, bridgeGeo, bridgeMat, -0.1);

    // Concrete Sidewalks (slightly raised curbs!)
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalkMap,
      roughness: 0.86,
      metalness: 0.02,
    });
    addInstancedTiles(sidewalkTiles, curbTileGeo, sidewalkMat, -0.14);

    // Baywalk Sand / Seawall Promenade
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalkMap,
      color: '#e6d5b8',
      roughness: 0.9,
    });
    addInstancedTiles(sandTiles, curbTileGeo, sandMat, -0.13);

    // Parks & Campus Grass
    const grassMat = new THREE.MeshStandardMaterial({
      map: this.textures.grassMap,
      roughness: 0.92,
    });
    addInstancedTiles(grassTiles, curbTileGeo, grassMat, -0.13);

    // Crisp Yellow & White Manila Road Lane Markings (instanced)
    this.buildRoadMarkings();

    // Dynamic Floodwater Surface over España & Taft low spots
    const floodMat = new THREE.MeshStandardMaterial({
      map: this.textures.waterMap,
      color: '#38bdf8',
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.0,
    });
    const floodGeo = new THREE.PlaneGeometry(TILE_M + 0.04, TILE_M + 0.04);
    floodGeo.rotateX(-Math.PI / 2);
    const floodMesh = new THREE.InstancedMesh(floodGeo, floodMat, Math.max(1, floodTiles.length));
    for (let i = 0; i < floodTiles.length; i++) {
      const [tx, ty] = floodTiles[i];
      this.dummy.position.set((tx + 0.5) * TILE_M, 0.06, (ty + 0.5) * TILE_M);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      floodMesh.setMatrixAt(i, this.dummy.matrix);
    }
    floodMesh.instanceMatrix.needsUpdate = true;
    floodMesh.visible = false;
    floodMesh.frustumCulled = false;
    this.manilaRoot.add(floodMesh);

    // Distant Metro Manila Hinterland Backdrop (soft green hills/suburbs East/North/South so world never ends in an abrupt cliff)
    const apronMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.95 });
    const eastApron = new THREE.Mesh(new THREE.PlaneGeometry(360, 840), apronMat);
    eastApron.rotation.x = -Math.PI / 2;
    eastApron.position.set(WORLD_W_M + 178, -0.4, WORLD_H_M * 0.5);
    this.manilaRoot.add(eastApron);

    // Instanced Filler Urban Manila Skyline Buildings
    this.buildFillerBuildings();

    // Bespoke Multi-Part 3D Hero Landmarks (All 14 real Metro Manila landmarks!)
    for (const lm of LANDMARKS) {
      this.buildLandmark3D(lm);
    }

    // Instanced Coconut Palms & Tropical Acacia Trees
    this.buildTrees(treeTiles);

    // Instanced Manila Streetlamps along major avenues
    this.buildStreetlamps();

    return { floodMesh, floodMat };
  }

  private buildRoadMarkings(): void {
    const dashes: Array<[number, number, boolean, boolean]> = []; // [x, z, horizontal, isYellow]
    // España Blvd center yellow dashes
    for (let tx = 31; tx < 87; tx += 3) dashes.push([(tx + 0.5) * TILE_M, 11.5 * TILE_M, true, true]);
    // Recto Ave center dashes
    for (let tx = 16; tx < 87; tx += 3) dashes.push([(tx + 0.5) * TILE_M, 15.5 * TILE_M, true, true]);
    // Buendia / Ayala Ave center dashes
    for (let tx = 16; tx < 106; tx += 3) dashes.push([(tx + 0.5) * TILE_M, 54.5 * TILE_M, true, true]);
    // EDSA vertical multi-lane dashes
    for (let ty = 4; ty < 84; ty += 3) {
      dashes.push([87.0 * TILE_M, (ty + 0.5) * TILE_M, false, true]);
      dashes.push([88.5 * TILE_M, (ty + 0.5) * TILE_M, false, false]);
    }
    // Roxas Blvd vertical dashes
    for (let ty = 6; ty < 82; ty += 3) dashes.push([14.5 * TILE_M, (ty + 0.5) * TILE_M, false, true]);
    // Taft Ave vertical dashes
    for (let ty = 16; ty < 82; ty += 3) dashes.push([38.5 * TILE_M, (ty + 0.5) * TILE_M, false, false]);

    const yellowDashes = dashes.filter((d) => d[3]);
    const whiteDashes = dashes.filter((d) => !d[3]);

    const dashGeo = new THREE.BoxGeometry(3.8, 0.04, 0.34);
    const makeDashInst = (arr: typeof dashes, color: string) => {
      if (arr.length === 0) return;
      const mat = new THREE.MeshBasicMaterial({ color });
      const inst = new THREE.InstancedMesh(dashGeo, mat, arr.length);
      arr.forEach((d, idx) => {
        this.dummy.position.set(d[0], 0.025, d[1]);
        this.dummy.rotation.set(0, d[2] ? 0 : Math.PI / 2, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        inst.setMatrixAt(idx, this.dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.manilaRoot.add(inst);
    };
    makeDashInst(yellowDashes, '#facc15');
    makeDashInst(whiteDashes, '#e2e8f0');
  }

  private buildFillerBuildings(): void {
    // Matches fillerBlocks in manilaMap.ts with true-to-human architectural Manila heights (3.6m per story!)
    const blocks: Array<[number, number, number, number, number, boolean, string]> = [
      // [tileX, tileY, w, h, heightM, isGlassTower, tint]
      [45, 5, 5, 4, 12.5, false, '#e5d8c5'],
      [52, 5, 5, 4, 15.0, false, '#d8ccb8'],
      [68, 5, 6, 4, 13.8, false, '#e0d3be'],
      [76, 5, 6, 4, 17.5, false, '#cbd5e1'],
      [17, 5, 8, 6, 12.0, false, '#f2d9b8'],
      [66, 18, 6, 5, 16.5, false, '#d9cfc1'],
      [19, 68, 7, 5, 14.5, false, '#e2d7c5'],
      [28, 68, 6, 5, 17.0, false, '#d6dee8'],
      [44, 46, 8, 5, 19.5, false, '#d9d3c7'],
      [54, 46, 8, 5, 22.5, false, '#cbd5e1'],
      // Makati glass skyscrapers
      [54, 58, 8, 8, 42.0, true, '#bae6fd'],
      [79, 58, 4, 9, 48.0, true, '#93c5fd'],
      [68, 78, 12, 6, 36.0, true, '#e0f2fe'],
      [44, 78, 14, 6, 25.5, false, '#cbd5e1'],
      // Ortigas towers
      [94, 32, 10, 8, 39.0, true, '#bfdbfe'],
      [94, 43, 10, 7, 33.0, true, '#bae6fd'],
      // BGC modern mid-highrises
      [96, 78, 10, 6, 30.0, true, '#e0f2fe'],
    ];

    const concreteMat = new THREE.MeshStandardMaterial({
      map: this.textures.buildingFacadeMap,
      bumpMap: this.textures.buildingFacadeBump,
      bumpScale: 0.08,
      roughness: 0.78,
      metalness: 0.05,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      map: this.textures.glassTowerMap,
      roughness: 0.22,
      metalness: 0.65,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: this.textures.roofTileMap,
      color: '#64748b',
      roughness: 0.8,
    });
    const acUnitMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.6, metalness: 0.3 });

    for (const [bx, by, bw, bh, heightM, isGlass, tint] of blocks) {
      const wM = bw * TILE_M - 0.3;
      const dM = bh * TILE_M - 0.3;
      const cx = (bx + bw * 0.5) * TILE_M;
      const cz = (by + bh * 0.5) * TILE_M;

      const mat = (isGlass ? glassMat : concreteMat).clone();
      mat.color = new THREE.Color(tint);

      const body = new THREE.Mesh(new THREE.BoxGeometry(wM, heightM, dM), mat);
      body.position.set(cx, heightM * 0.5, cz);
      body.castShadow = !this.isSoftwareGl;
      body.receiveShadow = !this.isSoftwareGl;
      this.manilaRoot.add(body);

      // Rooftop parapet trim + mechanical penthouse / water tank for authentic Manila skyline silhouette
      const cap = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.35, 0.55, dM + 0.35), roofMat);
      cap.position.set(cx, heightM + 0.22, cz);
      this.manilaRoot.add(cap);

      const penthouse = new THREE.Mesh(
        new THREE.BoxGeometry(wM * 0.42, isGlass ? 2.2 : 1.4, dM * 0.42),
        acUnitMat
      );
      penthouse.position.set(cx + wM * 0.12, heightM + (isGlass ? 1.4 : 0.9), cz - dM * 0.1);
      this.manilaRoot.add(penthouse);
    }
  }

  private buildLandmark3D(lm: Landmark): void {
    const group = new THREE.Group();
    const wM = lm.width * TILE_M;
    const dM = lm.height * TILE_M;
    const cx = (lm.tileX + lm.width * 0.5) * TILE_M;
    const cz = (lm.tileY + lm.height * 0.5) * TILE_M;
    group.position.set(cx, 0, cz);

    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.buildingFacadeMap,
      bumpMap: this.textures.buildingFacadeBump,
      bumpScale: 0.08,
      color: lm.color,
      roughness: 0.72,
      metalness: 0.06,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: this.textures.roofTileMap,
      color: lm.roofColor,
      roughness: 0.65,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#d97706',
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.6,
    });

    if (lm.id === 'ubelt_campus') {
      // Grand Historic U-Belt State University (True-to-life 3-story 14.5m main building + 34m central clocktower!)
      const mainH = 14.2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.8, mainH, dM - 0.8), wallMat);
      base.position.y = mainH * 0.5;
      base.castShadow = !this.isSoftwareGl;
      base.receiveShadow = !this.isSoftwareGl;
      group.add(base);

      // Crimson pitched/terraced roof deck
      const roof = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.4, 1.5, dM + 0.4), roofMat);
      roof.position.y = mainH + 0.75;
      group.add(roof);

      // Iconic Tall Central University Clocktower (Hero Spawn Sightline Landmark!)
      const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 18.0, 7.2), wallMat);
      tower.position.set(0, mainH + 1.5 + 9.0, -dM * 0.14);
      tower.castShadow = !this.isSoftwareGl;
      group.add(tower);

      const towerCap = new THREE.Mesh(new THREE.ConeGeometry(5.6, 6.6, 4), roofMat);
      towerCap.rotation.y = Math.PI / 4;
      towerCap.position.set(0, mainH + 1.5 + 18.0 + 3.3, -dM * 0.14);
      group.add(towerCap);

      // Glowing Clock Faces (North & South)
      const clockGeo = new THREE.CylinderGeometry(1.9, 1.9, 0.35, 12);
      clockGeo.rotateX(Math.PI / 2);
      const clockN = new THREE.Mesh(clockGeo, goldMat);
      clockN.position.set(0, mainH + 1.5 + 14.2, -dM * 0.14 - 3.65);
      group.add(clockN);
      const clockS = new THREE.Mesh(clockGeo, goldMat);
      clockS.position.set(0, mainH + 1.5 + 14.2, -dM * 0.14 + 3.65);
      group.add(clockS);

      // Grand Neoclassical Entrance Portico Columns along España side (North edge -Z)
      const porticoZ = -dM * 0.5 - 0.35;
      for (let i = -3; i <= 3; i++) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 9.2, 8), trimMat);
        pillar.position.set(i * 3.2, 4.6, porticoZ);
        group.add(pillar);
      }
      const archBanner = new THREE.Mesh(new THREE.BoxGeometry(22.4, 1.8, 1.8), trimMat);
      archBanner.position.set(0, 10.1, porticoZ);
      group.add(archBanner);

      const extGableShape = new THREE.Shape();
      extGableShape.moveTo(-11.6, 0);
      extGableShape.lineTo(0, 3.1);
      extGableShape.lineTo(11.6, 0);
      extGableShape.closePath();
      const extGableGeo = new THREE.ExtrudeGeometry(extGableShape, { depth: 2.1, bevelEnabled: false });
      extGableGeo.translate(0, 0, -1.05);
      const extPediment = new THREE.Mesh(extGableGeo, roofMat);
      extPediment.position.set(0, 11.0, porticoZ);
      group.add(extPediment);
    } else if (lm.id === 'sampaloc_dorm') {
      // Aling Nena's 3-Story Sampaloc Bedspace (true 11.4m height, balcony & overhead blue water tank!)
      const h = 11.4;
      const body = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.6, h, dM - 0.6), wallMat);
      body.position.y = h * 0.5;
      body.castShadow = !this.isSoftwareGl;
      body.receiveShadow = !this.isSoftwareGl;
      group.add(body);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.5, 1.0, dM + 0.5), roofMat);
      roof.position.y = h + 0.5;
      group.add(roof);

      // Street-facing 2nd-floor balcony + awning
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.72, 0.5, 2.1), trimMat);
      balcony.position.set(0, 5.4, dM * 0.5 + 0.55);
      group.add(balcony);

      // Classic Philippine rooftop blue water drum tank
      const tankMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4, metalness: 0.1 });
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.8, 10), tankMat);
      tank.position.set(wM * 0.25, h + 2.4, -dM * 0.15);
      group.add(tank);
    } else if (lm.id === 'makati_bpo') {
      // Makati CBD Twin Glass Skyscrapers (52m & 40m!) + Glowing 'H' Helipad!
      const glassMat = new THREE.MeshStandardMaterial({
        map: this.textures.glassTowerMap,
        color: '#bae6fd',
        roughness: 0.18,
        metalness: 0.72,
      });
      const towerA = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.52, 52, dM * 0.75), glassMat);
      towerA.position.set(-wM * 0.2, 26, 0);
      towerA.castShadow = !this.isSoftwareGl;
      group.add(towerA);

      const towerB = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.4, 40, dM * 0.65), glassMat);
      towerB.position.set(wM * 0.26, 20, 1.2);
      towerB.castShadow = !this.isSoftwareGl;
      group.add(towerB);

      // Rooftop Helipad Pad & Beacon Spire
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.45, 12), trimMat);
      pad.position.set(-wM * 0.2, 52.3, 0);
      group.add(pad);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 11.0, 6), goldMat);
      spire.position.set(wM * 0.26, 45.5, 1.2);
      group.add(spire);
    } else if (lm.id === 'luneta_park') {
      // Iconic Rizal Monument Obelisk & Giant Flagpole!
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.0, 8.2), trimMat);
      plinth.position.y = 1.0;
      group.add(plinth);
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.4, 4.6), wallMat);
      pedestal.position.y = 4.2;
      group.add(pedestal);
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.65, 20.0, 4), trimMat);
      obelisk.rotation.y = Math.PI / 4;
      obelisk.position.y = 16.2;
      obelisk.castShadow = !this.isSoftwareGl;
      group.add(obelisk);
      // Giant Philippine Flagpole beside monument
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 26, 6), trimMat);
      pole.position.set(-8.5, 13, 0);
      group.add(pole);
      const flagBlue = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 1.4, 0.16),
        new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.7 })
      );
      flagBlue.position.set(-6.0, 24.8, 0);
      group.add(flagBlue);
      const flagRed = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 1.4, 0.16),
        new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 })
      );
      flagRed.position.set(-6.0, 23.4, 0);
      group.add(flagRed);
    } else if (lm.id === 'baywalk_sunset') {
      // Open Manila Baywalk Promenade with Fishball Kiosk & Seawall Benches
      const kioskMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 });
      const kiosk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 5.4), kioskMat);
      kiosk.position.set(0, 1.4, 0);
      group.add(kiosk);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 6.4), roofMat);
      awning.position.set(0, 3.05, 0);
      group.add(awning);
    } else if (lm.id === 'quiapo_hub') {
      // Quiapo Basilica inspired Cream Baroque Facade + Twin Bell Towers + Dome
      const body = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.6, 14.5, dM - 0.6), wallMat);
      body.position.y = 7.25;
      body.castShadow = !this.isSoftwareGl;
      group.add(body);
      for (const sx of [-wM * 0.32, wM * 0.32]) {
        const belfry = new THREE.Mesh(new THREE.BoxGeometry(3.8, 8.2, 3.8), wallMat);
        belfry.position.set(sx, 18.2, dM * 0.25);
        group.add(belfry);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), roofMat);
        cap.position.set(sx, 22.8, dM * 0.25);
        group.add(cap);
      }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 10, 8), roofMat);
      dome.position.set(0, 16.0, -dM * 0.15);
      group.add(dome);
    } else if (lm.id === 'divisoria_market') {
      // Divisoria Bustling Market Hall + Vibrant Striped Street Stalls
      const hall = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.8, 10.8, dM - 0.8), wallMat);
      hall.position.y = 5.4;
      hall.castShadow = !this.isSoftwareGl;
      group.add(hall);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.4, 1.3, dM + 0.4), roofMat);
      roof.position.y = 11.4;
      group.add(roof);
      const stallColors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'];
      for (let i = 0; i < 4; i++) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 0.36, 2.5),
          new THREE.MeshStandardMaterial({ color: stallColors[i], roughness: 0.7 })
        );
        awning.position.set(-wM * 0.34 + i * (wM * 0.23), 3.3, dM * 0.5 + 0.9);
        group.add(awning);
      }
    } else if (lm.id === 'intramuros_cafe') {
      // Intramuros Walled City Heritage Bastion & Spanish-era Watchtower
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#b5a385', roughness: 0.9 });
      const fort = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.6, 9.5, dM - 0.6), stoneMat);
      fort.position.y = 4.75;
      fort.castShadow = !this.isSoftwareGl;
      group.add(fort);
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 13.0, 8), stoneMat);
      watch.position.set(-wM * 0.4, 6.5, dM * 0.38);
      group.add(watch);
      const turretCap = new THREE.Mesh(new THREE.ConeGeometry(3.0, 3.4, 8), roofMat);
      turretCap.position.set(-wM * 0.4, 14.5, dM * 0.38);
      group.add(turretCap);
    } else if (lm.id === 'up_katipunan') {
      // UP Diliman Palma/Quezon Hall Colonnade & Oblation Plaza
      const hall = new THREE.Mesh(new THREE.BoxGeometry(wM - 1.0, 13.2, dM * 0.72), wallMat);
      hall.position.set(0, 6.6, -dM * 0.12);
      hall.castShadow = !this.isSoftwareGl;
      group.add(hall);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(wM, 1.5, dM * 0.78), roofMat);
      roof.position.set(0, 13.9, -dM * 0.12);
      group.add(roof);
      for (let i = -3; i <= 3; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 12.2, 8), trimMat);
        col.position.set(i * 4.2, 6.1, dM * 0.28);
        group.add(col);
      }
      const oblationPed = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.2, 3.4, 8), trimMat);
      oblationPed.position.set(0, 1.7, dM * 0.46);
      group.add(oblationPed);
    } else {
      // Detailed multi-story commercial / transit / medical / BGC buildings
      const h = lm.id === 'bgc_cafe' ? 22.0 : lm.id === 'pgh_taft' ? 17.5 : 13.8;
      const body = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.6, h, dM - 0.6), wallMat);
      body.position.y = h * 0.5;
      body.castShadow = !this.isSoftwareGl;
      body.receiveShadow = !this.isSoftwareGl;
      group.add(body);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.4, 1.2, dM + 0.4), roofMat);
      roof.position.y = h + 0.6;
      group.add(roof);

      const sign = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.6, 2.2, 0.7), goldMat);
      sign.position.set(0, h + 2.3, 0);
      group.add(sign);
    }

    // Glowing Interact Pad on the ground at landmark's interactX / interactY
    const padColor =
      lm.category === 'campus'
        ? '#facc15'
        : lm.category === 'home'
        ? '#34d399'
        : lm.category === 'job'
        ? '#38bdf8'
        : lm.category === 'romance'
        ? '#f472b6'
        : '#fb923c';
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.9, 18),
      new THREE.MeshBasicMaterial({ color: padColor, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(lm.interactX * WORLD_SCALE, 0.06, lm.interactY * WORLD_SCALE);
    this.manilaRoot.add(pad);

    this.manilaRoot.add(group);
  }

  private buildElevatedLrtViaduct(): void {
    // Elevated LRT-1 Concrete Guideway along Taft Ave (6.8m clear height above road!)
    const xM = 37.5 * TILE_M;
    const startZ = 16 * TILE_M;
    const endZ = 82 * TILE_M;
    const length = endZ - startZ;

    const concreteMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.65 });

    // Overhead deck slab
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, length), concreteMat);
    deck.position.set(xM, 6.8, (startZ + endZ) * 0.5);
    deck.castShadow = !this.isSoftwareGl;
    deck.receiveShadow = !this.isSoftwareGl;
    this.manilaRoot.add(deck);

    // Side safety parapets + steel tracks
    for (const sx of [-1.95, 1.95]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, length), concreteMat);
      parapet.position.set(xM + sx, 7.45, (startZ + endZ) * 0.5);
      this.manilaRoot.add(parapet);
    }
    for (const rx of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, length), railMat);
      rail.position.set(xM + rx, 7.36, (startZ + endZ) * 0.5);
      this.manilaRoot.add(rail);
    }

    // Concrete T-Piers spaced every 4 tiles (12m) — instanced!
    const pierZ: number[] = [];
    for (let ty = 16; ty <= 82; ty += 4) {
      pierZ.push(ty * TILE_M);
    }
    const pierGeo = new THREE.BoxGeometry(1.45, 6.6, 1.45);
    const pierInst = new THREE.InstancedMesh(pierGeo, concreteMat, pierZ.length);
    pierInst.castShadow = !this.isSoftwareGl;
    pierZ.forEach((pz, i) => {
      this.dummy.position.set(xM, 3.3, pz);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      pierInst.setMatrixAt(i, this.dummy.matrix);
    });
    pierInst.instanceMatrix.needsUpdate = true;
    pierInst.computeBoundingSphere();
    this.manilaRoot.add(pierInst);
  }

  private buildLrtTrain(): THREE.Group {
    const group = new THREE.Group();
    const carMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.25 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 });
    const greenStripeMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.4 });
    const winMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });

    for (let c = -1; c <= 1; c++) {
      const car = new THREE.Group();
      car.position.set(0, 0, c * 8.4);

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.85, 7.8), carMat);
      body.position.y = 1.5;
      body.castShadow = !this.isSoftwareGl;
      car.add(body);

      const yellowBand = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.48, 7.85), stripeMat);
      yellowBand.position.y = 0.78;
      car.add(yellowBand);

      const greenBand = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.28, 7.85), greenStripeMat);
      greenBand.position.y = 1.24;
      car.add(greenBand);

      const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.96, 6.8), winMat);
      winBand.position.y = 2.02;
      car.add(winBand);

      group.add(car);
    }

    group.position.set(37.5 * TILE_M, 7.42, 22 * TILE_M);
    return group;
  }

  private buildTrees(treeTiles: Array<[number, number, boolean]>): void {
    if (treeTiles.length === 0) return;

    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 5.4, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.92 });
    const crownGeo = new THREE.DodecahedronGeometry(2.75, 0);
    const palmMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.82 });
    const acaciaMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeTiles.length);
    trunks.castShadow = !this.isSoftwareGl;

    const palms = treeTiles.filter((t) => t[2]);
    const acacias = treeTiles.filter((t) => !t[2]);

    treeTiles.forEach(([tx, ty, isPalm], idx) => {
      const x = (tx + 0.5) * TILE_M;
      const z = (ty + 0.5) * TILE_M;
      this.dummy.position.set(x, isPalm ? 3.5 : 2.6, z);
      this.dummy.rotation.set(0, (tx * 3 + ty) * 0.7, isPalm ? 0.1 : 0);
      this.dummy.scale.set(1, isPalm ? 1.38 : 0.96, 1);
      this.dummy.updateMatrix();
      trunks.setMatrixAt(idx, this.dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    this.manilaRoot.add(trunks);

    if (palms.length > 0) {
      const palmCrowns = new THREE.InstancedMesh(crownGeo, palmMat, palms.length);
      palmCrowns.castShadow = !this.isSoftwareGl;
      palms.forEach(([tx, ty], i) => {
        this.dummy.position.set((tx + 0.5) * TILE_M, 7.6, (ty + 0.5) * TILE_M);
        this.dummy.rotation.set(0, i * 1.1, 0);
        this.dummy.scale.set(1.25, 0.52, 1.25);
        this.dummy.updateMatrix();
        palmCrowns.setMatrixAt(i, this.dummy.matrix);
      });
      palmCrowns.instanceMatrix.needsUpdate = true;
      palmCrowns.computeBoundingSphere();
      this.manilaRoot.add(palmCrowns);
    }

    if (acacias.length > 0) {
      const acaciaCrowns = new THREE.InstancedMesh(crownGeo, acaciaMat, acacias.length);
      acaciaCrowns.castShadow = !this.isSoftwareGl;
      acacias.forEach(([tx, ty], i) => {
        this.dummy.position.set((tx + 0.5) * TILE_M, 6.2, (ty + 0.5) * TILE_M);
        this.dummy.rotation.set(0, i * 0.9, 0);
        this.dummy.scale.set(1.5, 0.85, 1.5);
        this.dummy.updateMatrix();
        acaciaCrowns.setMatrixAt(i, this.dummy.matrix);
      });
      acaciaCrowns.instanceMatrix.needsUpdate = true;
      acaciaCrowns.computeBoundingSphere();
      this.manilaRoot.add(acaciaCrowns);
    }
  }

  private buildStreetlamps(): void {
    const spots: Array<[number, number]> = [];
    // Along España Blvd, Recto Ave, Roxas Blvd, and EDSA
    for (let tx = 32; tx <= 84; tx += 9) spots.push([tx * TILE_M, 9.6 * TILE_M]);
    for (let tx = 20; tx <= 82; tx += 11) spots.push([tx * TILE_M, 17.3 * TILE_M]);
    for (let ty = 12; ty <= 78; ty += 10) spots.push([12.6 * TILE_M, ty * TILE_M]);
    for (let ty = 10; ty <= 78; ty += 11) spots.push([84.4 * TILE_M, ty * TILE_M]);

    // Real Manila avenue streetlamps (~6.8m tall!)
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.18, 6.8, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.6 });
    const bulbGeo = new THREE.BoxGeometry(0.85, 0.32, 0.48);

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, spots.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, this.streetlampBulbMat, spots.length);

    spots.forEach(([x, z], idx) => {
      this.dummy.position.set(x, 3.4, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      poles.setMatrixAt(idx, this.dummy.matrix);

      this.dummy.position.set(x, 6.85, z);
      this.dummy.updateMatrix();
      bulbs.setMatrixAt(idx, this.dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    bulbs.instanceMatrix.needsUpdate = true;
    bulbs.computeBoundingSphere();
    this.manilaRoot.add(poles);
    this.manilaRoot.add(bulbs);
  }

  private buildMissionBeacon(
    ringColor: string,
    beamColor: string
  ): { group: THREE.Group; ring: THREE.Mesh; beam: THREE.Mesh } {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.22, 8, 24),
      new THREE.MeshBasicMaterial({ color: ringColor })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;
    group.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.65, 32, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 16;
    group.add(beam);

    return { group, ring, beam };
  }

  private buildStudentRig(): StudentRig {
    // True-to-human 1.70m Filipino university student proportions
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const skinMat = new THREE.MeshStandardMaterial({ color: '#d8a47f', roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1f1713', roughness: 0.8 });
    const torsoMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
    const bagMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });

    // Grounded Contact Shadow
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.04;
    root.add(contactShadow);

    // Legs (pivoted at hips, y = 0.64m -> feet at y = 0.00m)
    const legGeo = new THREE.BoxGeometry(0.18, 0.56, 0.2);
    legGeo.translate(0, -0.28, 0);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(0, 0.64, -0.12);
    leftLeg.castShadow = !this.isSoftwareGl;
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0, 0.64, 0.12);
    rightLeg.castShadow = !this.isSoftwareGl;

    const shoeGeo = new THREE.BoxGeometry(0.28, 0.12, 0.2);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0.04, -0.58, 0);
    leftLeg.add(leftShoe);
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0.04, -0.58, 0);
    rightLeg.add(rightShoe);

    bodyGroup.add(leftLeg, rightLeg);

    // Torso (school uniform / polo) + Student Backpack
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.46), torsoMat);
    torso.position.set(0, 0.92, 0);
    torso.castShadow = !this.isSoftwareGl;
    bodyGroup.add(torso);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.36), bagMat);
    backpack.position.set(-0.22, 0.94, 0);
    backpack.castShadow = !this.isSoftwareGl;
    bodyGroup.add(backpack);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.16, 0.46, 0.16);
    armGeo.translate(0, -0.22, 0);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(0, 1.14, -0.31);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0, 1.14, 0.31);
    bodyGroup.add(leftArm, rightArm);

    // Head + Stylized HD-Pixel Hair + Crisp Eyes (top of hair at exactly 1.70m!)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
    head.position.set(0, 1.42, 0);
    head.castShadow = !this.isSoftwareGl;
    bodyGroup.add(head);

    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.15, 0.41), hairMat);
    hairTop.position.set(-0.02, 1.625, 0);
    bodyGroup.add(hairTop);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.39), hairMat);
    hairBack.position.set(-0.17, 1.48, 0);
    bodyGroup.add(hairBack);

    // Extra Spiky Hair Crest (shown when hairStyle === 'spiky')
    const hairSpikes = new THREE.Group();
    for (const [sx, sy, sz] of [
      [0.06, 1.72, -0.09],
      [0.08, 1.75, 0],
      [0.06, 1.72, 0.09],
      [-0.08, 1.71, 0],
    ]) {
      const spike = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.09), hairMat);
      spike.position.set(sx, sy, sz);
      hairSpikes.add(spike);
    }
    hairSpikes.visible = false;
    bodyGroup.add(hairSpikes);

    // Accessories: Glasses, Cap, Headband (toggled cleanly by syncStudentAppearance!)
    const glassesGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.5 });
    const lensMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 });
    for (const gz of [-0.085, 0.085]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.11), frameMat);
      rim.position.set(0.19, 1.44, gz);
      glassesGroup.add(rim);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.08), lensMat);
      lens.position.set(0.192, 1.44, gz);
      glassesGroup.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.07), frameMat);
    bridge.position.set(0.19, 1.45, 0);
    glassesGroup.add(bridge);
    glassesGroup.visible = false;
    bodyGroup.add(glassesGroup);

    const capGroup = new THREE.Group();
    const capMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
    const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.13, 0.43), capMat);
    capCrown.position.set(0, 1.66, 0);
    capGroup.add(capCrown);
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.4), capMat);
    capBrim.position.set(0.24, 1.61, 0);
    capGroup.add(capBrim);
    capGroup.visible = false;
    bodyGroup.add(capGroup);

    const headbandMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.07, 0.42),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.6 })
    );
    headbandMesh.position.set(0, 1.56, 0);
    headbandMesh.visible = false;
    bodyGroup.add(headbandMesh);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat);
    eyeL.position.set(0.17, 1.44, -0.08);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat);
    eyeR.position.set(0.17, 1.44, 0.08);
    bodyGroup.add(eyeL, eyeR);

    return {
      root,
      bodyGroup,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      torsoMat,
      pantsMat,
      bagMat,
      skinMat,
      hairMat,
      hairTop,
      hairBack,
      hairSpikes,
      glassesGroup,
      capGroup,
      headbandMesh,
      contactShadow,
    };
  }

  public syncStudentAppearance(profile: CharacterCustomization): void {
    this.studentRig.skinMat.color.set(profile.skinTone);
    this.studentRig.hairMat.color.set(profile.hairColor);
    this.studentRig.torsoMat.color.set(profile.outfitColor);
    this.studentRig.pantsMat.color.set(profile.pantsColor ?? '#1e293b');
    this.studentRig.bagMat.color.set(profile.backpackColor ?? '#f59e0b');

    const style = profile.hairStyle ?? 'classic';
    this.studentRig.hairSpikes.visible = style === 'spiky';
    if (style === 'long') {
      this.studentRig.hairTop.scale.set(1.04, 1.05, 1.08);
      this.studentRig.hairBack.scale.set(1.2, 2.05, 1.08);
      this.studentRig.hairBack.position.set(-0.18, 1.32, 0);
      this.studentRig.hairBack.visible = true;
    } else if (style === 'bob') {
      this.studentRig.hairTop.scale.set(1.08, 1.08, 1.12);
      this.studentRig.hairBack.scale.set(1.15, 1.42, 1.12);
      this.studentRig.hairBack.position.set(-0.17, 1.42, 0);
      this.studentRig.hairBack.visible = true;
    } else if (style === 'fade') {
      this.studentRig.hairTop.scale.set(0.95, 0.72, 0.95);
      this.studentRig.hairBack.visible = false;
    } else {
      // classic or spiky base
      this.studentRig.hairTop.scale.set(1, 1, 1);
      this.studentRig.hairBack.scale.set(1, 1, 1);
      this.studentRig.hairBack.position.set(-0.17, 1.48, 0);
      this.studentRig.hairBack.visible = true;
    }

    const acc = profile.accessory ?? 'none';
    this.studentRig.glassesGroup.visible = acc === 'glasses';
    this.studentRig.capGroup.visible = acc === 'cap';
    this.studentRig.headbandMesh.visible = acc === 'headband';
  }

  /**
   * Builds a composite multi-part 3D Human NPC rig calibrated to true 1.68m human height.
   */
  private buildNpcRig(npc: NpcEntity, parentGroup: THREE.Group): NpcRig {
    const root = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: npc.skinTone, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: npc.hairColor, roughness: 0.82 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: npc.shirtColor, roughness: 0.62 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: npc.pantsColor, roughness: 0.82 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.04;
    root.add(contactShadow);

    const legGeo = new THREE.BoxGeometry(0.17, 0.55, 0.19);
    legGeo.translate(0, -0.275, 0);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(0, 0.62, -0.11);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0, 0.62, 0.11);

    const shoeGeo = new THREE.BoxGeometry(0.26, 0.11, 0.19);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0.04, -0.56, 0);
    leftLeg.add(leftShoe);
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0.04, -0.56, 0);
    rightLeg.add(rightShoe);
    root.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.55, 0.44), shirtMat);
    torso.position.set(0, 0.9, 0);
    torso.castShadow = !this.isSoftwareGl;
    root.add(torso);

    if (npc.hasBackpack) {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.42, 0.34),
        new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 })
      );
      bag.position.set(-0.21, 0.92, 0);
      root.add(bag);
    }

    const armGeo = new THREE.BoxGeometry(0.15, 0.45, 0.15);
    armGeo.translate(0, -0.21, 0);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(0, 1.12, -0.29);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0, 1.12, 0.29);
    root.add(leftArm, rightArm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), skinMat);
    head.position.set(0, 1.4, 0);
    root.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.4), hairMat);
    hair.position.set(-0.02, 1.6, 0);
    root.add(hair);

    // Stylish long flowing hair for Luna (11 PM Midnight Jeepney Muse!)
    if (npc.id === 'npc_midnight_luna') {
      const longBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.4), hairMat);
      longBack.position.set(-0.19, 1.32, 0);
      root.add(longBack);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.08), hairMat);
      sideL.position.set(0.02, 1.36, -0.19);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.08), hairMat);
      sideR.position.set(0.02, 1.36, 0.19);
      root.add(sideL, sideR);
    }

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.05), eyeMat);
    eyeL.position.set(0.165, 1.42, -0.075);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, 0.05), eyeMat);
    eyeR.position.set(0.165, 1.42, 0.075);
    root.add(eyeL, eyeR);

    parentGroup.add(root);
    return { root, leftLeg, rightLeg, leftArm, rightArm };
  }

  private syncNpcList(
    npcs: NpcEntity[],
    rigMap: Map<string, NpcRig>,
    parentGroup: THREE.Group
  ): void {
    for (const npc of npcs) {
      let rig = rigMap.get(npc.id);
      if (!rig) {
        rig = this.buildNpcRig(npc, parentGroup);
        rigMap.set(npc.id, rig);
      }
      rig.root.position.set(npc.x * WORLD_SCALE, 0, npc.y * WORLD_SCALE);
      rig.root.rotation.y = -Math.atan2(npc.facingY, npc.facingX);
      const stride = npc.speed > 0 && npc.pauseTimer <= 0 ? Math.sin(npc.walkDist * 0.25) * 0.48 : 0;
      rig.leftLeg.rotation.z = stride;
      rig.rightLeg.rotation.z = -stride;
      rig.leftArm.rotation.z = -stride * 0.75;
      rig.rightArm.rotation.z = stride * 0.75;
    }
  }

  private buildVehicleRig(v: VehicleEntity): VehicleRig {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const primaryMat = new THREE.MeshStandardMaterial({
      color: v.primaryColor,
      roughness: 0.38,
      metalness: 0.28,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: v.accentColor,
      roughness: 0.35,
      metalness: 0.22,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.18,
      metalness: 0.88,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.15,
      metalness: 0.65,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
    const hubMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.7 });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fef08a',
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });

    const wheels: THREE.Object3D[] = [];
    const makeWheel = (x: number, y: number, z: number, radius = 0.34, width = 0.22) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(x, y, z);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 10), tireMat);
      tire.rotation.x = Math.PI / 2;
      wGroup.add(tire);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.9, radius * 0.28, width + 0.04), hubMat);
      wGroup.add(hub);
      body.add(wGroup);
      wheels.push(wGroup);
    };

    let shadowW = 5.2;
    let shadowD = 2.6;

    if (v.kind === 'jeepney') {
      // Iconic Philippine Sarao Jeepney! True real-world scale: 5.60m L x 2.16m W x 2.38m H (taller than 1.70m human!)
      shadowW = 6.2;
      shadowD = 2.8;

      // Rear passenger cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.65, 1.76, 2.12), primaryMat);
      cabin.position.set(-0.82, 1.38, 0);
      cabin.castShadow = !this.isSoftwareGl;
      body.add(cabin);

      // Fiesta side stripes
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.36, 2.2), accentMat);
      stripe.position.set(-0.82, 1.12, 0);
      body.add(stripe);

      // Iconic stainless steel Chrome Hood & Radiator Grille!
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.16, 1.88), chromeMat);
      hood.position.set(1.75, 1.08, 0);
      hood.castShadow = !this.isSoftwareGl;
      body.add(hood);

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 2.22), chromeMat);
      bumper.position.set(2.68, 0.62, 0);
      body.add(bumper);

      // Windshield + Route Signboard
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 1.86), glassMat);
      windshield.position.set(1.02, 1.88, 0);
      body.add(windshield);

      const signboard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 1.15), accentMat);
      signboard.position.set(1.08, 1.62, 0.14);
      body.add(signboard);

      // Extended Roof + Chrome Top Rack (reaches 2.38m!)
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.22, 2.2), chromeMat);
      roof.position.set(-0.48, 2.27, 0);
      body.add(roof);

      // Headlights & Taillights
      for (const lz of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.28), headlightMat);
        hl.position.set(2.58, 1.02, lz);
        body.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.26), taillightMat);
        tl.position.set(-2.68, 0.94, lz);
        body.add(tl);
      }

      makeWheel(1.65, 0.44, -1.04, 0.44, 0.28);
      makeWheel(1.65, 0.44, 1.04, 0.44, 0.28);
      makeWheel(-1.65, 0.44, -1.04, 0.44, 0.28);
      makeWheel(-1.65, 0.44, 1.04, 0.44, 0.28);
    } else if (v.kind === 'tricycle') {
      // TODA Philippine Tricycle (True real-world scale: 2.75m L x 1.90m W x 1.86m H!)
      shadowW = 3.2;
      shadowD = 2.4;

      const motoBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.66, 0.56), primaryMat);
      motoBody.position.set(0, 0.78, -0.58);
      motoBody.castShadow = !this.isSoftwareGl;
      body.add(motoBody);

      const sidecar = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.96, 1.16), primaryMat);
      sidecar.position.set(-0.08, 0.9, 0.48);
      sidecar.castShadow = !this.isSoftwareGl;
      body.add(sidecar);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 1.44), accentMat);
      canopy.position.set(-0.06, 1.77, 0.36);
      body.add(canopy);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 1.02), glassMat);
      windshield.position.set(0.86, 1.44, 0.48);
      body.add(windshield);

      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.24), headlightMat);
      hl.position.set(1.14, 0.94, -0.58);
      body.add(hl);

      makeWheel(0.92, 0.34, -0.58, 0.34, 0.2);
      makeWheel(-0.92, 0.34, -0.58, 0.34, 0.2);
      makeWheel(-0.12, 0.34, 1.1, 0.34, 0.2);
    } else if (v.kind === 'motorbike') {
      // Commuter Motorbike (2.15m L x 0.78m W x 1.18m H)
      shadowW = 2.6;
      shadowD = 1.2;

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 0.52), primaryMat);
      chassis.position.set(0, 0.72, 0);
      chassis.castShadow = !this.isSoftwareGl;
      body.add(chassis);

      const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.6), accentMat);
      fairing.position.set(0.72, 1.0, 0);
      body.add(fairing);

      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.26), headlightMat);
      hl.position.set(1.04, 1.04, 0);
      body.add(hl);

      makeWheel(0.84, 0.34, 0, 0.34, 0.22);
      makeWheel(-0.84, 0.34, 0, 0.34, 0.22);
    } else {
      // Taxi Sedan (4.45m x 1.86m x 1.58m) or UV Express Van (4.90m x 1.96m x 2.12m)
      const isVan = v.kind === 'uv_express';
      shadowW = isVan ? 5.5 : 4.9;
      shadowD = 2.5;

      const lower = new THREE.Mesh(
        new THREE.BoxGeometry(isVan ? 4.85 : 4.4, isVan ? 0.92 : 0.78, isVan ? 1.96 : 1.86),
        primaryMat
      );
      lower.position.set(0, isVan ? 0.86 : 0.76, 0);
      lower.castShadow = !this.isSoftwareGl;
      body.add(lower);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(isVan ? 4.1 : 2.45, isVan ? 0.96 : 0.62, isVan ? 1.82 : 1.66),
        isVan ? primaryMat : glassMat
      );
      upper.position.set(isVan ? -0.15 : -0.22, isVan ? 1.68 : 1.38, 0);
      upper.castShadow = !this.isSoftwareGl;
      body.add(upper);

      const sideStripe = new THREE.Mesh(
        new THREE.BoxGeometry(isVan ? 4.9 : 4.45, 0.22, isVan ? 2.02 : 1.92),
        accentMat
      );
      sideStripe.position.set(0, isVan ? 0.88 : 0.78, 0);
      body.add(sideStripe);

      if (v.kind === 'taxi') {
        const taxiTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.78), accentMat);
        taxiTop.position.set(-0.14, 1.8, 0);
        body.add(taxiTop);
      }

      for (const lz of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.34), headlightMat);
        hl.position.set(isVan ? 2.44 : 2.22, 0.84, lz);
        body.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.34), taillightMat);
        tl.position.set(isVan ? -2.44 : -2.22, 0.84, lz);
        body.add(tl);
      }

      const wx = isVan ? 1.56 : 1.38;
      const wz = isVan ? 0.98 : 0.92;
      const wr = isVan ? 0.4 : 0.38;
      makeWheel(wx, wr, -wz, wr, 0.25);
      makeWheel(wx, wr, wz, wr, 0.25);
      makeWheel(-wx, wr, -wz, wr, 0.25);
      makeWheel(-wx, wr, wz, wr, 0.25);
    }

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(shadowW, shadowD),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.03;
    root.add(contactShadow);

    this.manilaRoot.add(root);
    return { root, body, wheels, headlightMat, taillightMat, contactShadow };
  }

  private updateAtmosphere(progress: StudentProgressState, lightningFlash: number, dt: number): void {
    const h = progress.hour;
    const isRainy = progress.weather === 'habagat_rain' || progress.weather === 'typhoon';
    const isOvercast = progress.weather === 'overcast';

    // Sky, Fog, Sun & Hemisphere transitions across Metro Manila's 24h cycle (including famous Manila Bay sunset!)
    let skyHex = '#67b8f7';
    let fogHex = '#93c5fd';
    let sunHex = '#fff5e0';
    let sunIntensity = 2.05;
    let hemiIntensity = 0.74;
    let nightFactor = 0;

    if (h >= 19.5 || h < 5.0) {
      skyHex = '#0f172a';
      fogHex = '#1e293b';
      sunHex = '#60a5fa';
      sunIntensity = 0.45;
      hemiIntensity = 0.42;
      nightFactor = 1.0;
    } else if (h >= 17.0 && h < 19.5) {
      // Golden / Crimson Manila Bay Sunset!
      const t = (h - 17.0) / 2.5;
      skyHex = t < 0.55 ? '#f97316' : '#4c1d95';
      fogHex = t < 0.55 ? '#fdba74' : '#312e81';
      sunHex = '#fb923c';
      sunIntensity = 1.65 - t * 0.9;
      hemiIntensity = 0.62 - t * 0.16;
      nightFactor = t;
    } else if (h >= 5.0 && h < 7.0) {
      // Early Manila Dawn
      const t = (h - 5.0) / 2.0;
      skyHex = t < 0.5 ? '#312e81' : '#fb923c';
      fogHex = t < 0.5 ? '#4338ca' : '#fde68a';
      sunHex = '#fde047';
      sunIntensity = 0.8 + t * 1.1;
      hemiIntensity = 0.55 + t * 0.18;
      nightFactor = 1 - t;
    }

    if (isRainy) {
      skyHex = progress.weather === 'typhoon' ? '#1e293b' : '#475569';
      fogHex = progress.weather === 'typhoon' ? '#334155' : '#64748b';
      sunIntensity *= 0.55;
      hemiIntensity *= 0.85;
    } else if (isOvercast) {
      skyHex = '#94a3b8';
      fogHex = '#cbd5e1';
      sunIntensity *= 0.78;
    }

    // Apply Typhoon Lightning Flash
    if (lightningFlash > 0.05) {
      this.tmpColor.set(skyHex).lerp(this.flashColor, lightningFlash * 0.85);
      (this.scene.background as THREE.Color).copy(this.tmpColor);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(this.tmpColor);
      }
      this.sunLight.intensity = sunIntensity + lightningFlash * 2.5;
    } else {
      (this.scene.background as THREE.Color).lerp(this.tmpColor.set(skyHex), Math.min(1, dt * 3));
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.lerp(this.tmpColor.set(fogHex), Math.min(1, dt * 3));
        this.scene.fog.near = progress.weather === 'typhoon' ? 42 : 85;
        this.scene.fog.far = progress.weather === 'typhoon' ? 185 : 290;
      }
      this.sunLight.intensity = sunIntensity;
    }

    this.sunLight.color.set(sunHex);
    this.hemiLight.intensity = hemiIntensity;

    // Streetlamps & vehicle headlight emissive boost at night or heavy storm
    const glow = Math.max(nightFactor, isRainy ? 0.65 : 0);
    this.streetlampBulbMat.emissiveIntensity = 0.25 + glow * 2.2;
    this.windowGlowMat.emissiveIntensity = 0.1 + glow * 1.4;
    this.ambientNightGlow.intensity = glow * 1.4;

    // Animated Water & Floodwater on España/Taft
    const waterMat = this.waterMesh.material as THREE.MeshStandardMaterial;
    if (waterMat.map) {
      waterMat.map.offset.x = (this.elapsed * 0.04) % 1;
      waterMat.map.offset.y = (this.elapsed * 0.025) % 1;
    }

    const targetFloodOpacity =
      progress.weather === 'typhoon' ? 0.72 : progress.weather === 'habagat_rain' ? 0.52 : 0;
    this.floodMat.opacity += (targetFloodOpacity - this.floodMat.opacity) * Math.min(1, dt * 2.5);
    this.floodMesh.visible = this.floodMat.opacity > 0.03;
  }

  private ensureInteriorRoot(def: InteriorMapDef): THREE.Group {
    let root = this.interiorRoots.get(def.landmarkId);
    if (!root) {
      root = buildEstablishmentInterior3D(def, this.textures, this.isSoftwareGl);
      root.visible = false;
      this.scene.add(root);
      this.interiorRoots.set(def.landmarkId, root);
    }
    return root;
  }

  public render(
    world: WorldSimulation,
    progress: StudentProgressState,
    dt: number,
    isTitleTour: boolean,
    cameraMode: CameraMode
  ): void {
    if (this.contextLost) return;
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;

    const inSchool = world.activeMap === 'school' && !isTitleTour;
    const activeInteriorDef =
      world.activeMap === 'interior' && !isTitleTour
        ? getInteriorMap(world.activeInteriorId)
        : null;
    const inInterior = Boolean(activeInteriorDef);

    this.manilaRoot.visible = !inSchool && !inInterior;
    this.schoolRoot.visible = inSchool;
    this.interiorRoots.forEach((grp, id) => {
      grp.visible = inInterior && activeInteriorDef?.landmarkId === id;
    });

    if (inInterior && activeInteriorDef) {
      const root = this.ensureInteriorRoot(activeInteriorDef);
      root.visible = true;

      // Cohesive themed lighting inside each establishment (warm cozy interior vs bright sunlit open-air plaza!)
      (this.scene.background as THREE.Color).set(activeInteriorDef.skyColor);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.set(activeInteriorDef.skyColor);
        this.scene.fog.near = activeInteriorDef.openAir ? 75 : 55;
        this.scene.fog.far = activeInteriorDef.openAir ? 220 : 145;
      }
      this.sunLight.intensity = activeInteriorDef.openAir ? 1.95 : 1.9;
      this.sunLight.color.set(activeInteriorDef.theme === 'baywalk' ? '#fed7aa' : '#fff7ed');
      this.hemiLight.intensity = activeInteriorDef.openAir ? 0.95 : 1.38;
      this.ambientNightGlow.intensity = activeInteriorDef.openAir ? 0.4 : 0.95;

      // Sync Indoor Human NPCs!
      let npcMap = this.interiorNpcRigs.get(activeInteriorDef.landmarkId);
      if (!npcMap) {
        npcMap = new Map<string, NpcRig>();
        this.interiorNpcRigs.set(activeInteriorDef.landmarkId, npcMap);
      }
      this.syncNpcList(world.interiorNpcs, npcMap, root);

      // Position Golden Quest Beacon on matching interior station if active quest targets this establishment!
      const quest = STORY_QUESTS[progress.storyIndex];
      if (quest && quest.targetLandmarkId === activeInteriorDef.landmarkId) {
        const matchZone =
          activeInteriorDef.zones.find((z) =>
            quest.actionType === 'sleep'
              ? z.actionKind === 'dorm_sleep'
              : quest.actionType === 'wakeup'
              ? z.actionKind === 'dorm_study'
              : quest.actionType === 'study_quiz'
              ? z.actionKind === 'campus_class' || z.actionKind === 'dorm_study'
              : quest.actionType === 'hangout'
              ? z.actionKind === 'romance_date'
              : quest.miniGameId
              ? z.actionKind === 'minigame'
              : z.actionKind !== 'exit_door' && z.actionKind !== 'wardrobe'
          ) ?? activeInteriorDef.zones.find((z) => z.actionKind !== 'exit_door');

        if (matchZone) {
          this.beaconGroup.visible = true;
          this.beaconGroup.position.set(
            matchZone.interactX * WORLD_SCALE,
            0,
            matchZone.interactY * WORLD_SCALE
          );
          const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.16;
          this.beaconRing.scale.set(pulse, pulse, 1);
          this.beaconRing.rotation.z = this.elapsed * 1.4;
          this.beaconBeam.rotation.y = this.elapsed * 0.8;
        } else {
          this.beaconGroup.visible = false;
        }
      } else {
        this.beaconGroup.visible = false;
      }

      // Position Cyan Side-Hustle Beacon on counter if player is carrying a delivery for this establishment!
      if (
        progress.activeHustle &&
        progress.activeHustle.dropoffLandmarkId === activeInteriorDef.landmarkId
      ) {
        const dropZone =
          activeInteriorDef.zones.find(
            (z) =>
              z.actionKind === 'side_hustle' ||
              z.actionKind === 'quest_hub' ||
              z.actionKind === 'campus_tuition' ||
              z.actionKind === 'eat_meal'
          ) ?? activeInteriorDef.zones.find((z) => z.actionKind !== 'exit_door');
        if (dropZone) {
          this.hustleBeaconGroup.visible = true;
          this.hustleBeaconGroup.position.set(
            dropZone.interactX * WORLD_SCALE,
            0,
            dropZone.interactY * WORLD_SCALE
          );
          const hPulse = 1 + Math.sin(this.elapsed * 5.2 + 1.1) * 0.18;
          this.hustleBeaconRing.scale.set(hPulse, hPulse, 1);
          this.hustleBeaconRing.rotation.z = -this.elapsed * 1.6;
          this.hustleBeaconBeam.rotation.y = -this.elapsed * 0.9;
        }
      } else {
        this.hustleBeaconGroup.visible = false;
      }
    } else if (inSchool) {
      // Bright, warm sunlit Philippine university courtyard lighting inside U-Belt Campus!
      (this.scene.background as THREE.Color).set('#93c5fd');
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.set('#bfdbfe');
        this.scene.fog.near = 88;
        this.scene.fog.far = 255;
      }
      this.sunLight.intensity = 1.95;
      this.sunLight.color.set('#fff7ed');
      this.hemiLight.intensity = 0.92;
      this.ambientNightGlow.intensity = 0.35;

      // Sync Campus Human NPCs!
      this.syncNpcList(world.schoolNpcs, this.schoolNpcRigs, this.schoolRoot);

      // Position Golden Quest Beacon inside matching School Room if active quest is at U-Belt Campus!
      const quest = STORY_QUESTS[progress.storyIndex];
      if (quest && quest.targetLandmarkId === 'ubelt_campus') {
        const targetZoneId =
          quest.miniGameId === 'registrar_rush'
            ? 'school_registrar'
            : quest.actionType === 'study_quiz' || quest.id === 'q16_final_defense'
            ? 'school_classroom'
            : 'school_classroom';
        const z = SCHOOL_ZONES.find((sz) => sz.id === targetZoneId);
        if (z) {
          this.beaconGroup.visible = true;
          this.beaconGroup.position.set(z.interactX * WORLD_SCALE, 0, z.interactY * WORLD_SCALE);
          const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.16;
          this.beaconRing.scale.set(pulse, pulse, 1);
          this.beaconRing.rotation.z = this.elapsed * 1.4;
          this.beaconBeam.rotation.y = this.elapsed * 0.8;
        }
      } else {
        this.beaconGroup.visible = false;
      }
      this.hustleBeaconGroup.visible = false;
    } else {
      this.updateAtmosphere(progress, world.lightningFlash, clampedDt);

      // Sync Elevated LRT-1 Train (gliding smoothly atop the 6.8m concrete viaduct!)
      this.lrtTrainGroup.position.set(
        world.lrtTrain.x * WORLD_SCALE,
        7.42,
        world.lrtTrain.y * WORLD_SCALE
      );

      // Sync Golden Quest Beacon at active progressive quest target
      const quest = STORY_QUESTS[progress.storyIndex];
      if (quest) {
        const lm = getLandmarkById(quest.targetLandmarkId);
        this.beaconGroup.visible = true;
        this.beaconGroup.position.set(lm.interactX * WORLD_SCALE, 0, lm.interactY * WORLD_SCALE);
        const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.16;
        this.beaconRing.scale.set(pulse, pulse, 1);
        this.beaconRing.rotation.z = this.elapsed * 1.4;
        this.beaconBeam.rotation.y = this.elapsed * 0.8;
      } else {
        this.beaconGroup.visible = false;
      }

      // Sync Cyan Side-Hustle Delivery Beacon when a physical hustle contract is active
      if (progress.activeHustle) {
        const dropLm = getLandmarkById(progress.activeHustle.dropoffLandmarkId);
        this.hustleBeaconGroup.visible = true;
        this.hustleBeaconGroup.position.set(
          dropLm.interactX * WORLD_SCALE,
          0,
          dropLm.interactY * WORLD_SCALE
        );
        const hPulse = 1 + Math.sin(this.elapsed * 5.2 + 1.1) * 0.18;
        this.hustleBeaconRing.scale.set(hPulse, hPulse, 1);
        this.hustleBeaconRing.rotation.z = -this.elapsed * 1.6;
        this.hustleBeaconBeam.rotation.y = -this.elapsed * 0.9;
      } else {
        this.hustleBeaconGroup.visible = false;
      }

      // Sync All Vehicles (Create 3D rig lazily for every entity)
      const isDark = progress.hour >= 18 || progress.hour < 6 || progress.weather === 'typhoon';
      for (const v of world.vehicles) {
        let rig = this.vehicleRigs.get(v.id);
        if (!rig) {
          rig = this.buildVehicleRig(v);
          this.vehicleRigs.set(v.id, rig);
        }

        rig.root.position.set(v.x * WORLD_SCALE, 0, v.y * WORLD_SCALE);
        rig.root.rotation.y = -v.angle;

        // Apply 3D Suspension Physics (pitch, roll, bounceY) & spinning wheels!
        rig.body.position.y = v.bounceY * WORLD_SCALE;
        rig.body.rotation.z = -v.pitch;
        rig.body.rotation.x = v.roll;

        for (const w of rig.wheels) {
          w.rotation.z = -v.wheelSpin;
        }

        rig.headlightMat.emissiveIntensity = isDark ? 2.4 : 0.45;
        rig.taillightMat.emissiveIntensity = v.drifting || isDark ? 2.0 : 0.4;
      }

      // Sync Metro Manila Street Human NPCs!
      this.syncNpcList(world.npcs, this.manilaNpcRigs, this.manilaRoot);

      // Sync 11:00 PM Hidden Neon Midnight Jeepney + Luna NPC!
      const egg = world.midnightEgg;
      if (egg.active) {
        if (!this.midnightJeepRig) {
          this.midnightJeepRig = this.buildVehicleRig({
            id: 'v_midnight_secret_jeep',
            kind: 'jeepney',
            x: egg.jeepX,
            y: egg.jeepY,
            vx: 0,
            vy: 0,
            angle: egg.jeepAngle,
            speed: 0,
            maxSpeed: 0,
            pitch: 0,
            roll: 0,
            bounceY: 0,
            wheelSpin: 0,
            drifting: false,
            primaryColor: '#4c1d95',
            accentColor: '#ec4899',
            signboard: 'MIDNIGHT',
            isPlayerDriven: false,
            parkedByPlayer: true,
            aiAxis: 'h',
            aiDir: -1,
            corridor: 'espana',
            honkCooldown: 99,
          });
          // Add neon magenta/gold roof fairy lights & pulsing asphalt underglow!
          const neonPinkMat = new THREE.MeshStandardMaterial({
            color: '#f472b6',
            emissive: '#ec4899',
            emissiveIntensity: 2.2,
            roughness: 0.2,
          });
          const neonGoldMat = new THREE.MeshStandardMaterial({
            color: '#fef08a',
            emissive: '#facc15',
            emissiveIntensity: 1.9,
            roughness: 0.2,
          });
          for (const sideZ of [-1.12, 1.12]) {
            const strip = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, 0.1), neonPinkMat);
            strip.position.set(-0.48, 2.38, sideZ);
            this.midnightJeepRig.body.add(strip);
            for (let lx = -2.2; lx <= 1.2; lx += 0.85) {
              const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), neonGoldMat);
              bulb.position.set(lx, 2.48, sideZ);
              this.midnightJeepRig.body.add(bulb);
            }
          }
          const underglow = new THREE.Mesh(
            new THREE.RingGeometry(1.9, 3.3, 24),
            new THREE.MeshBasicMaterial({
              color: '#ec4899',
              transparent: true,
              opacity: 0.45,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          underglow.rotation.x = -Math.PI / 2;
          underglow.position.y = 0.06;
          this.midnightJeepRig.root.add(underglow);
          this.midnightUnderglow = underglow;

          const glowLight = new THREE.PointLight('#f472b6', 2.4, 18, 1.4);
          glowLight.position.set(0, 2.6, 0);
          this.midnightJeepRig.root.add(glowLight);
          this.midnightGlowLight = glowLight;
        }
        if (!this.midnightNpcRig) {
          this.midnightNpcRig = this.buildNpcRig(egg.npc, this.manilaRoot);
        }

        this.midnightJeepRig.root.visible = true;
        this.midnightJeepRig.root.position.set(egg.jeepX * WORLD_SCALE, 0, egg.jeepY * WORLD_SCALE);
        this.midnightJeepRig.root.rotation.y = -egg.jeepAngle;
        // Side-to-side rocking suspension roll + vertical bounce during the 10s wiggle!
        this.midnightJeepRig.body.position.y = egg.bounceY * WORLD_SCALE;
        this.midnightJeepRig.body.rotation.x = egg.roll;
        this.midnightJeepRig.body.rotation.z =
          egg.phase === 'wiggling' ? Math.sin(egg.wiggleElapsed * 7.2) * 0.05 : 0;
        this.midnightJeepRig.headlightMat.emissiveIntensity =
          egg.phase === 'wiggling' ? 3.2 : 2.2;
        this.midnightJeepRig.taillightMat.emissiveIntensity =
          egg.phase === 'wiggling' ? 2.8 : 1.8;

        if (this.midnightUnderglow) {
          const pulse =
            egg.phase === 'wiggling'
              ? 1 + Math.abs(Math.sin(egg.wiggleElapsed * 14.5)) * 0.25
              : 1 + Math.sin(this.elapsed * 3.5) * 0.1;
          this.midnightUnderglow.scale.set(pulse, pulse, 1);
          this.midnightUnderglow.rotation.z = this.elapsed * (egg.phase === 'wiggling' ? 3.5 : 1.0);
        }
        if (this.midnightGlowLight) {
          this.midnightGlowLight.intensity = egg.phase === 'wiggling' ? 4.2 : 2.4;
        }

        // Luna stands beside the jeepney when idle, and hops INSIDE (hidden!) while wiggling!
        this.midnightNpcRig.root.visible = egg.phase === 'idle';
        if (egg.phase === 'idle') {
          this.midnightNpcRig.root.position.set(
            egg.npc.x * WORLD_SCALE,
            0,
            egg.npc.y * WORLD_SCALE
          );
          this.midnightNpcRig.root.rotation.y = -Math.atan2(egg.npc.facingY, egg.npc.facingX);
          // Playful welcoming wave/sway while waiting by her midnight jeepney
          this.midnightNpcRig.rightArm.rotation.z = -0.35 + Math.sin(this.elapsed * 4.5) * 0.25;
          this.midnightNpcRig.leftArm.rotation.z = 0.08;
        }
      } else {
        if (this.midnightJeepRig) {
          this.midnightJeepRig.root.visible = false;
        }
        if (this.midnightNpcRig) {
          this.midnightNpcRig.root.visible = false;
        }
        if (this.midnightGlowLight) {
          this.midnightGlowLight.intensity = 0;
        }
      }
    }

    // Sync Customizable 3D HD-Pixel Student (hidden when driving, inside wiggling 11 PM jeepney, OR in First-Person POV mode!)
    const p = world.player;
    const insideMidnightJeep = world.midnightEgg.phase === 'wiggling';
    if (p.inVehicleId || insideMidnightJeep || (cameraMode === 'pov' && !isTitleTour)) {
      this.studentRig.root.visible = false;
    } else {
      this.studentRig.root.visible = true;
      const px = p.x * WORLD_SCALE;
      const pz = p.y * WORLD_SCALE;
      const py = p.zHeight * WORLD_SCALE;
      this.studentRig.root.position.set(px, 0, pz);
      this.studentRig.root.rotation.y = -Math.atan2(p.facingY, p.facingX);

      // Jump elevation + Squash-and-stretch + Walk stride cycle!
      this.studentRig.bodyGroup.position.y = py;
      const invSquash = 1 / Math.sqrt(Math.max(0.5, p.squashY));
      this.studentRig.bodyGroup.scale.set(invSquash, p.squashY, invSquash);

      const stride = p.zHeight > 1 ? 0.65 : Math.sin(p.walkDist * 0.26) * 0.55;
      this.studentRig.leftLeg.rotation.z = stride;
      this.studentRig.rightLeg.rotation.z = -stride;
      this.studentRig.leftArm.rotation.z = -stride * 0.85;
      this.studentRig.rightArm.rotation.z = stride * 0.85;

      // Shrink contact shadow subtly when jumping high
      const shadowScale = Math.max(0.45, 1 - py * 0.15);
      this.studentRig.contactShadow.scale.set(shadowScale, shadowScale, 1);
    }

    // Sync 3D Particle Pool
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = world.particles[i];
      if (!pt.active) {
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.set(0.001, 0.001, 0.001);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      } else {
        const lifeFrac = Math.max(0.05, pt.life / Math.max(0.01, pt.maxLife));
        const s = pt.size * 0.34 * lifeFrac;
        this.dummy.position.set(pt.x * WORLD_SCALE, Math.max(0.1, pt.zHeight * WORLD_SCALE), pt.y * WORLD_SCALE);
        this.dummy.rotation.set(0, this.elapsed * 2 + i, 0);
        this.dummy.scale.set(s, pt.vz < -100 ? s * 4.2 : s, s);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        this.tmpColor.set(pt.color);
        this.particleMesh.setColorAt(i, this.tmpColor);
      }
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }

    // Update 3D Camera (Title Flyover / 3D Chase Cam / 3D Isometric GTA Cam)
    this.updateCamera(world, isTitleTour, cameraMode, clampedDt);

    // Move directional sun shadow frustum to track player/camera smoothly
    const focusX = this.camLook.x;
    const focusZ = this.camLook.z;
    const sunAngle = ((progress.hour - 6) / 12) * Math.PI;
    const sunY = Math.max(24, Math.sin(Math.max(0.15, Math.min(Math.PI - 0.15, sunAngle))) * 76);
    const sunXOff = Math.cos(sunAngle) * 58;
    this.sunLight.position.set(focusX + sunXOff, sunY, focusZ + 38);
    this.sunLight.target.position.set(focusX, 0, focusZ);
    this.ambientNightGlow.position.set(focusX, 4.5, focusZ);

    this.renderer.render(this.scene, this.camera);
  }

  private isCameraPosInsideBuilding(
    xM: number,
    yM: number,
    zM: number,
    activeMap: ActiveMapId,
    activeInteriorId: string | null
  ): boolean {
    const tx = Math.floor(xM / TILE_M);
    const ty = Math.floor(zM / TILE_M);
    if (activeMap === 'school') {
      if (yM > 7.6) return false;
      return isSchoolTileSolid(getSchoolTileAt(tx, ty));
    }
    if (activeMap === 'interior' && activeInteriorId) {
      if (yM > 5.0) return false;
      const def = getInteriorMap(activeInteriorId);
      if (!def) return false;
      return isInteriorTileSolid(getInteriorTileAt(def, tx, ty));
    }
    if (yM > 22.0) return false;
    return getTileAt(tx, ty) === TILE_BUILDING;
  }

  private resolveCameraOcclusion(
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    desiredPos: THREE.Vector3,
    activeMap: ActiveMapId,
    activeInteriorId: string | null
  ): void {
    const samples = 6;
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const sx = anchorX + (desiredPos.x - anchorX) * t;
      const sy = anchorY + (desiredPos.y - anchorY) * t;
      const sz = anchorZ + (desiredPos.z - anchorZ) * t;
      if (this.isCameraPosInsideBuilding(sx, sy, sz, activeMap, activeInteriorId)) {
        const safeT = Math.max(0.36, (i - 1) / samples);
        desiredPos.x = anchorX + (desiredPos.x - anchorX) * safeT;
        desiredPos.z = anchorZ + (desiredPos.z - anchorZ) * safeT;
        desiredPos.y = Math.max(
          desiredPos.y,
          (activeMap === 'manila' ? 7.2 : 5.4) + (1 - safeT) * 3.8
        );
        return;
      }
    }
  }

  /**
   * Smooth 360° touch-swipe & mouse-drag camera look across Chase, First-Person POV, and Isometric views!
   */
  public rotateCameraBySwipe(
    deltaX: number,
    deltaY: number,
    cameraMode: CameraMode,
    inVehicle: boolean
  ): void {
    this.lastSwipeTime = this.elapsed;
    const sens = this.settings.lookSensitivity;
    const ySign = this.settings.invertLookY ? 1 : -1;
    if (cameraMode === 'isometric') {
      const next = applyCameraSwipeDelta(
        this.isoYaw,
        this.lookPitch,
        deltaX,
        deltaY * ySign,
        -0.25,
        0.35,
        0.006 * sens
      );
      this.isoYaw = next.yaw;
      this.lookPitch = next.pitch;
      return;
    }

    if (inVehicle) {
      const minP = cameraMode === 'pov' ? -0.25 : -0.3;
      const maxP = cameraMode === 'pov' ? 0.45 : 0.48;
      const next = applyCameraSwipeDelta(
        this.vehicleLookOffset,
        this.lookPitch,
        deltaX,
        deltaY * ySign,
        minP,
        maxP,
        0.0068 * sens
      );
      this.vehicleLookOffset = next.yaw;
      this.lookPitch = next.pitch;
    } else {
      const minP = cameraMode === 'pov' ? -0.45 : -0.3;
      const maxP = cameraMode === 'pov' ? 0.68 : 0.45;
      const next = applyCameraSwipeDelta(
        this.chaseYaw,
        this.lookPitch,
        deltaX,
        deltaY * ySign,
        minP,
        maxP,
        0.0068 * sens
      );
      this.chaseYaw = next.yaw;
      this.lookPitch = next.pitch;
    }
  }

  private updateCamera(
    world: WorldSimulation,
    isTitleTour: boolean,
    cameraMode: CameraMode,
    dt: number
  ): void {
    const targetPos = this.scratchTargetPos;
    const targetLook = this.scratchTargetLook;
    const fovDelta = this.settings.fovBase - 50;
    let targetFov = 48 + fovDelta;
    const mapChanged =
      this.lastActiveMap !== world.activeMap ||
      this.lastInteriorId !== world.activeInteriorId;
    if (mapChanged && (world.activeMap === 'school' || world.activeMap === 'interior')) {
      // Face straight North into the Campus Quad or Establishment Interior!
      this.chaseYaw = -Math.PI / 2;
      this.lookPitch = 0.05;
      this.isoYaw = -Math.PI / 2;
    }
    const snapNow =
      this.wasTitleTour !== isTitleTour || this.lastCameraMode !== cameraMode || mapChanged;
    this.wasTitleTour = isTitleTour;
    this.lastCameraMode = cameraMode;
    this.lastActiveMap = world.activeMap;
    this.lastInteriorId = world.activeInteriorId;

    const activeVeh = world.player.inVehicleId
      ? world.vehicles.find((v) => v.id === world.player.inVehicleId) ?? null
      : null;

    if (activeVeh && activeVeh.speed > 45 && this.elapsed - this.lastSwipeTime > 2.4) {
      this.vehicleLookOffset *= Math.exp(-2.8 * dt);
    } else if (!activeVeh) {
      this.vehicleLookOffset = 0;
    }

    if (isTitleTour) {
      const cx = world.cameraX * WORLD_SCALE;
      const cz = world.cameraY * WORLD_SCALE;
      const orbitAng = this.elapsed * 0.18;
      targetPos.set(
        cx + Math.cos(orbitAng) * 34,
        24.0 + Math.sin(this.elapsed * 0.4) * 3.0,
        cz + Math.sin(orbitAng) * 34
      );
      targetLook.set(cx, 4.5, cz);
      targetFov = 46;
      this.cameraForwardXZ = { x: 0, z: -1 };
    } else if (world.midnightEgg.phase === 'wiggling' && world.activeMap === 'manila') {
      // Cinematic 10-second exterior camera framing the rocking 11 PM neon jeepney side-to-side!
      const jx = world.midnightEgg.jeepX * WORLD_SCALE;
      const jz = world.midnightEgg.jeepY * WORLD_SCALE;
      const orbit = 0.65 + Math.sin(world.midnightEgg.wiggleElapsed * 0.55) * 0.45;
      targetPos.set(
        jx + Math.cos(orbit) * 8.6,
        3.6 + Math.abs(world.midnightEgg.roll) * 1.4,
        jz + Math.sin(orbit) * 8.6
      );
      targetLook.set(jx, 1.45, jz);
      targetFov = 48;
      this.cameraForwardXZ = { x: -Math.cos(orbit), z: -Math.sin(orbit) };
    } else if (cameraMode === 'pov') {
      if (activeVeh) {
        this.chaseYaw = activeVeh.angle;
        const lookYaw = activeVeh.angle + this.vehicleLookOffset;
        const vfx = Math.cos(activeVeh.angle);
        const vfz = Math.sin(activeVeh.angle);
        const lfx = Math.cos(lookYaw);
        const lfz = Math.sin(lookYaw);
        const vx = activeVeh.x * WORLD_SCALE;
        const vz = activeVeh.y * WORLD_SCALE;
        const speedFrac = Math.min(1, activeVeh.speed / Math.max(1, activeVeh.maxSpeed));

        const forwardOff =
          activeVeh.kind === 'jeepney'
            ? 1.24
            : activeVeh.kind === 'uv_express'
            ? 1.55
            : activeVeh.kind === 'taxi'
            ? 0.72
            : 0.45;
        const eyeY =
          (activeVeh.kind === 'jeepney'
            ? 1.92
            : activeVeh.kind === 'uv_express'
            ? 1.76
            : activeVeh.kind === 'tricycle'
            ? 1.48
            : 1.38) +
          activeVeh.bounceY * WORLD_SCALE;

        targetPos.set(vx + vfx * forwardOff, eyeY, vz + vfz * forwardOff);
        const pitchTotal = this.lookPitch - activeVeh.pitch * 0.45;
        const cosP = Math.cos(pitchTotal);
        targetLook.set(
          targetPos.x + lfx * cosP * 18,
          Math.max(0.25, targetPos.y + Math.sin(pitchTotal) * 18),
          targetPos.z + lfz * cosP * 18
        );
        targetFov = Math.min(85, 68 + fovDelta * 0.6 + speedFrac * 7 + (activeVeh.drifting ? 4 : 0));
        this.cameraForwardXZ = { x: lfx, z: lfz };
      } else {
        const px = world.player.x * WORLD_SCALE;
        const pz = world.player.y * WORLD_SCALE;
        const py = world.player.zHeight * WORLD_SCALE;
        const walkBob =
          world.player.zHeight <= 0.5 ? Math.sin(world.player.walkDist * 0.34) * 0.04 : 0;
        const eyeY = HUMAN_EYE_HEIGHT_M + py + walkBob;
        const fx = Math.cos(this.chaseYaw);
        const fz = Math.sin(this.chaseYaw);
        const cosP = Math.cos(this.lookPitch);

        targetPos.set(px, eyeY, pz);
        targetLook.set(
          px + fx * cosP * 16,
          Math.max(0.15, eyeY + Math.sin(this.lookPitch) * 16),
          pz + fz * cosP * 16
        );
        targetFov = Math.min(82, 66 + fovDelta * 0.6);
        this.cameraForwardXZ = { x: fx, z: fz };
      }
    } else if (cameraMode === 'chase') {
      if (activeVeh) {
        let diff = activeVeh.angle - this.chaseYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.chaseYaw += diff * Math.min(1, dt * 4.5);

        const viewYaw = this.chaseYaw + this.vehicleLookOffset;
        const fx = Math.cos(viewYaw);
        const fz = Math.sin(viewYaw);
        const vx = activeVeh.x * WORLD_SCALE;
        const vz = activeVeh.y * WORLD_SCALE;
        const speedFrac = Math.min(1, activeVeh.speed / Math.max(1, activeVeh.maxSpeed));

        const camDist = 11.4 + speedFrac * 2.8;
        const camHeight = Math.max(3.0, Math.min(11.5, 5.8 + speedFrac * 0.6 - this.lookPitch * 5.2));
        targetPos.set(vx - fx * camDist, camHeight, vz - fz * camDist);
        this.resolveCameraOcclusion(
          vx,
          1.8,
          vz,
          targetPos,
          world.activeMap,
          world.activeInteriorId
        );
        targetLook.set(vx + fx * 8.5, 2.0 + this.lookPitch * 4.8, vz + fz * 8.5);
        targetFov = Math.min(80, 50 + fovDelta + speedFrac * 8 + (activeVeh.drifting ? 4 : 0));
        this.cameraForwardXZ = { x: fx, z: fz };
      } else {
        const px = world.player.x * WORLD_SCALE;
        const pz = world.player.y * WORLD_SCALE;
        const py = world.player.zHeight * WORLD_SCALE;
        const fx = Math.cos(this.chaseYaw);
        const fz = Math.sin(this.chaseYaw);

        const camDist =
          world.activeMap === 'interior' ? 6.4 : world.activeMap === 'school' ? 7.2 : 7.6;
        const camHeight = Math.max(2.1, Math.min(9.0, 4.2 + py * 0.45 - this.lookPitch * 4.2));
        targetPos.set(px - fx * camDist, camHeight, pz - fz * camDist);
        this.resolveCameraOcclusion(
          px,
          1.4 + py,
          pz,
          targetPos,
          world.activeMap,
          world.activeInteriorId
        );
        targetLook.set(px + fx * 7.2, 1.65 + py * 0.35 + this.lookPitch * 4.5, pz + fz * 7.2);
        targetFov = Math.min(76, 50 + fovDelta);
        this.cameraForwardXZ = { x: fx, z: fz };
      }
    } else {
      const px = world.player.x * WORLD_SCALE;
      const pz = world.player.y * WORLD_SCALE;
      const fx = Math.cos(this.isoYaw);
      const fz = Math.sin(this.isoYaw);
      const isoDist = world.activeMap === 'interior' ? 16.0 : 22.0;
      const isoHeight = Math.max(
        22.0,
        Math.min(48.0, (world.activeMap === 'interior' ? 28.0 : 38.0) - this.lookPitch * 12.0)
      );
      targetPos.set(px - fx * isoDist, isoHeight, pz - fz * isoDist);
      targetLook.set(px + fx * 2.0, 1.2, pz + fz * 2.0);
      targetFov = Math.min(62, 42 + fovDelta * 0.5);
      this.cameraForwardXZ = { x: fx, z: fz };
    }

    // In POV mode, snap tightly to head/hood so there's zero motion-sick lag!
    if (snapNow || this.elapsed < 0.12 || cameraMode === 'pov') {
      this.camPos.copy(targetPos);
      this.camLook.copy(targetLook);
    } else {
      const smooth = 1 - Math.exp(-10.5 * dt);
      this.camPos.lerp(targetPos, smooth);
      this.camLook.lerp(targetLook, smooth);
    }

    const shake = world.trauma * world.trauma * (cameraMode === 'pov' ? 0.25 : 0.65);
    const sx = shake > 0.01 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0.01 ? (Math.random() - 0.5) * shake : 0;

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);

    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
      this.camera.updateProjectionMatrix();
    }
  }

  public dispose(): void {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    if (this.waterMesh.material instanceof THREE.MeshStandardMaterial && this.waterMesh.material.map) {
      this.waterMesh.material.map.dispose();
    }
    this.textures.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
