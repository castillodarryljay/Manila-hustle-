import * as THREE from 'three';
import { AccessoryId, HairStyleId, VehicleKind } from './types';

/**
 * Authentic injection-molded LEGO ABS plastic PBR material factories,
 * reusable stud geometry builders, realistic LEGO Minifigure rig, and
 * realistic LEGO brick vehicles (including the Grab Delivery Motorbike!).
 */

export interface LegoPlasticOptions {
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  map?: THREE.Texture;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  metalness?: number;
}

/** Smooth glossy injection-molded LEGO ABS plastic material */
export function createLegoPlasticMat(
  color: THREE.ColorRepresentation,
  opts: LegoPlasticOptions = {}
): THREE.MeshPhysicalMaterial {
  const params: THREE.MeshPhysicalMaterialParameters = {
    color,
    roughness: opts.roughness ?? 0.24,
    metalness: opts.metalness ?? 0.0,
    clearcoat: opts.clearcoat ?? 0.58,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.14,
    reflectivity: 0.65,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  };
  if (opts.map) params.map = opts.map;
  if (opts.bumpMap) {
    params.bumpMap = opts.bumpMap;
    params.bumpScale = opts.bumpScale ?? 0.04;
  }
  if (opts.emissive !== undefined) {
    params.emissive = new THREE.Color(opts.emissive);
    params.emissiveIntensity = opts.emissiveIntensity ?? 0.5;
  }
  return new THREE.MeshPhysicalMaterial(params);
}

/** Matte LEGO Technic rubber tire material */
export function createLegoRubberMat(color: THREE.ColorRepresentation = 0x161a20): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.04,
  });
}

/** Metallic LEGO chrome silver/gold material (jeepney hoods, handlebars, rims) */
export function createLegoChromeMat(color: THREE.ColorRepresentation = 0xe2e8f0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.16,
    metalness: 0.88,
  });
}

/** Translucent LEGO polycarbonate window / headlight piece */
export function createLegoTransMat(
  color: THREE.ColorRepresentation = 0x7dd3fc,
  opacity = 0.62
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity,
  });
}

// Shared low-poly smooth cylinder geometry for molded LEGO studs (reused across all rigs!)
let sharedStudGeo: THREE.CylinderGeometry | null = null;
export function getSharedLegoStudGeo(): THREE.CylinderGeometry {
  if (!sharedStudGeo) {
    sharedStudGeo = new THREE.CylinderGeometry(0.19, 0.195, 0.12, 12);
  }
  return sharedStudGeo;
}

/**
 * Places a tidy grid of physical 3D molded LEGO studs on top of any brick/roof/counter!
 * Automatically caps total studs per surface so draw calls stay ultra-fast.
 */
export function addLegoStuds(
  parent: THREE.Object3D,
  widthM: number,
  depthM: number,
  topY: number,
  mat: THREE.Material,
  spacing = 0.56,
  maxCols = 8,
  maxRows = 8,
  studScale = 1
): void {
  const cols = Math.min(maxCols, Math.max(1, Math.floor(widthM / spacing)));
  const rows = Math.min(maxRows, Math.max(1, Math.floor(depthM / spacing)));
  const count = cols * rows;
  const geo = getSharedLegoStudGeo();
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const spanX = (cols - 1) * spacing;
  const spanZ = (rows - 1) * spacing;

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(
        -spanX / 2 + c * spacing,
        topY + 0.055 * studScale,
        -spanZ / 2 + r * spacing
      );
      dummy.scale.set(studScale, studScale, studScale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = true;
  parent.add(inst);
}

/**
 * Generates a crisp printed LEGO Minifigure smiling face texture!
 */
const faceTexCache = new Map<string, THREE.CanvasTexture>();
export function getLegoFaceTexture(
  skinHex: string,
  expression: 'smile' | 'wink' | 'cool' = 'smile'
): THREE.CanvasTexture {
  const key = `${skinHex}_${expression}`;
  const cached = faceTexCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // Fill full wrap with skin color
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 128);

  // Front of cylinder maps around u = 0.5 (x = 128) or u = 0.25 depending on rotation;
  // we orient the head cylinder so x = 128 faces +Z!
  const cx = 128;
  const cy = 62;

  // Classic LEGO eyebrows
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy - 20);
  ctx.quadraticCurveTo(cx - 17, cy - 25, cx - 9, cy - 20);
  ctx.moveTo(cx + 9, cy - 20);
  ctx.quadraticCurveTo(cx + 17, cy - 25, cx + 26, cy - 20);
  ctx.stroke();

  // Classic LEGO glossy black eyes with white specular dot
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx - 17, cy - 6, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 19.5, cy - 8.5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  if (expression === 'wink') {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + 10, cy - 6);
    ctx.quadraticCurveTo(cx + 17, cy - 12, cx + 24, cy - 6);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx + 17, cy - 6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + 14.5, cy - 8.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Classic friendly LEGO smile
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy + 7, 17, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  // Subtle rosy cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
  ctx.beginPath();
  ctx.arc(cx - 27, cy + 8, 5.5, 0, Math.PI * 2);
  ctx.arc(cx + 27, cy + 8, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceTexCache.set(key, tex);
  return tex;
}

/**
 * Generates a crisp printed LEGO Grab green delivery box decal texture!
 */
let grabBoxTex: THREE.CanvasTexture | null = null;
export function getGrabBoxTexture(): THREE.CanvasTexture {
  if (grabBoxTex) return grabBoxTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#00b14f';
  ctx.fillRect(0, 0, 256, 256);
  // Reflective safety stripes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 32, 256, 18);
  ctx.fillRect(0, 206, 256, 18);
  // Crisp printed "GRAB EXPRESS" label
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GRAB', 128, 118);
  ctx.fillStyle = '#dcfce7';
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillText('MANILA EXPRESS', 128, 166);

  // Subtle molded brick edge border
  ctx.strokeStyle = '#047857';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  grabBoxTex = tex;
  return tex;
}

export interface LegoMinifigRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  skinMat: THREE.MeshPhysicalMaterial;
  headMat: THREE.MeshPhysicalMaterial;
  hairMat: THREE.MeshPhysicalMaterial;
  shirtMat: THREE.MeshPhysicalMaterial;
  pantsMat: THREE.MeshPhysicalMaterial;
  packMat: THREE.MeshPhysicalMaterial;
  hairGroups: Record<HairStyleId, THREE.Group>;
  accessoryGroups: Record<Exclude<AccessoryId, 'none'>, THREE.Group>;
  setCustomization: (opts: {
    skinTone: string;
    hairColor: string;
    outfitColor: string;
    pantsColor: string;
    backpackColor: string;
    hairStyle: HairStyleId;
    accessory: AccessoryId;
  }) => void;
}

/**
 * Builds an authentic, true-scale (1.72m tall) injection-molded LEGO Minifigure!
 * Features: dual articulated brick legs + hip block, tapered LEGO torso with collar print,
 * angled hinged arms with iconic C-claw hands, cylindrical head with printed face + top stud,
 * swappable molded LEGO hairpieces & accessories, and a studded LEGO backpack!
 */
export function buildLegoMinifigureRig(
  skinHex: string,
  hairHex: string,
  shirtHex: string,
  pantsHex: string,
  backpackHex = '#f59e0b',
  hasBackpack = true,
  contactShadowMap?: THREE.Texture,
  expression: 'smile' | 'wink' | 'cool' = 'smile'
): LegoMinifigRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  if (contactShadowMap) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({
        map: contactShadowMap,
        transparent: true,
        depthWrite: false,
      })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    group.add(sh);
  }

  const skinMat = createLegoPlasticMat(skinHex, { roughness: 0.22, clearcoat: 0.65 });
  const headMat = createLegoPlasticMat('#ffffff', {
    map: getLegoFaceTexture(skinHex, expression),
    roughness: 0.2,
    clearcoat: 0.72,
  });
  const hairMat = createLegoPlasticMat(hairHex, { roughness: 0.28, clearcoat: 0.45 });
  const shirtMat = createLegoPlasticMat(shirtHex, { roughness: 0.24, clearcoat: 0.58 });
  const pantsMat = createLegoPlasticMat(pantsHex, { roughness: 0.26, clearcoat: 0.52 });
  const packMat = createLegoPlasticMat(backpackHex, { roughness: 0.26, clearcoat: 0.55 });
  const shoeMat = createLegoPlasticMat('#1e293b', { roughness: 0.3 });

  // ---- HIP BLOCK (Y = 0.68) ----
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.29), pantsMat);
  hips.position.y = 0.70;
  hips.castShadow = true;
  bodyGroup.add(hips);
  const hipDivider = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.30), pantsMat);
  hipDivider.position.y = 0.62;
  bodyGroup.add(hipDivider);

  // ---- DUAL ARTICULATED LEGO LEGS (pivot at Y = 0.66) ----
  const buildLeg = (xOff: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.66, 0);
    // Upper rounded leg hinge
    const hinge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.23, 12),
      pantsMat
    );
    hinge.rotation.z = Math.PI / 2;
    legPivot.add(hinge);
    // Brick leg shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.54, 0.26), pantsMat);
    shaft.position.set(0, -0.30, 0);
    shaft.castShadow = true;
    legPivot.add(shaft);
    // Iconic LEGO protruding foot toe block
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.13, 0.34), shoeMat);
    foot.position.set(0, -0.59, 0.04);
    foot.castShadow = true;
    legPivot.add(foot);
    return legPivot;
  };
  const leftLeg = buildLeg(-0.14);
  const rightLeg = buildLeg(0.14);
  bodyGroup.add(leftLeg, rightLeg);

  // ---- TAPERED LEGO TORSO (Y = 0.77..1.25) ----
  // Lower torso wider, shoulders slightly narrower — unmistakable LEGO silhouette!
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.29), shirtMat);
  torso.position.y = 1.01;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Subtle printed LEGO jacket lapel / collar badge
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.09, 0.305),
    createLegoPlasticMat('#f8fafc', { roughness: 0.25 })
  );
  collar.position.set(0, 1.21, 0);
  bodyGroup.add(collar);
  const neckPeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.10, 0.12, 12),
    skinMat
  );
  neckPeg.position.y = 1.29;
  bodyGroup.add(neckPeg);

  // ---- HINGED LEGO ARMS WITH ICONIC C-CLAW HANDS ----
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.34, 1.18, 0);

    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 8),
      shirtMat
    );
    armPivot.add(shoulder);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.08, 0.32, 10),
      shirtMat
    );
    upperArm.position.set(side * 0.03, -0.17, 0.02);
    upperArm.rotation.z = side * 0.14;
    upperArm.rotation.x = -0.12;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    // Wrist peg
    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.09, 10),
      skinMat
    );
    wrist.position.set(side * 0.055, -0.35, 0.05);
    armPivot.add(wrist);

    // Classic LEGO C-claw hand (open torus arc!)
    const claw = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.028, 8, 14, Math.PI * 1.45),
      skinMat
    );
    claw.position.set(side * 0.055, -0.43, 0.07);
    claw.rotation.y = Math.PI / 2;
    claw.rotation.z = Math.PI * 0.85;
    claw.castShadow = true;
    armPivot.add(claw);

    return armPivot;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyGroup.add(leftArm, rightArm);

  // ---- ICONIC CYLINDRICAL LEGO MINIFIGURE HEAD + TOP STUD (Y = 1.48) ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  bodyGroup.add(headGroup);

  const headCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.21, 0.34, 20),
    headMat
  );
  // Rotate so UV x=0.5 (face center) points directly forward along +Z!
  headCyl.rotation.y = Math.PI;
  headCyl.castShadow = true;
  headGroup.add(headCyl);

  // Smooth rounded top & bottom bevel caps on the LEGO head
  const headTopCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.21, 0.045, 20),
    skinMat
  );
  headTopCap.position.y = 0.19;
  headGroup.add(headTopCap);
  const headBotCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.16, 0.045, 20),
    skinMat
  );
  headBotCap.position.y = -0.19;
  headGroup.add(headBotCap);

  // Iconic top molded LEGO head stud!
  const headStud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16),
    skinMat
  );
  headStud.position.y = 0.245;
  headGroup.add(headStud);

  // ---- SWAPPABLE MOLDED LEGO HAIRPIECES (snap cleanly over the top head stud!) ----
  const hairClassic = new THREE.Group();
  const hClassicTop = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.232, 0.18, 16), hairMat);
  hClassicTop.position.set(0, 0.21, -0.01);
  const hClassicBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 0.16), hairMat);
  hClassicBack.position.set(0, 0.06, -0.16);
  const hClassicBang = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.12), hairMat);
  hClassicBang.position.set(0, 0.17, 0.17);
  hairClassic.add(hClassicTop, hClassicBack, hClassicBang);

  const hairSpiky = new THREE.Group();
  const hSpikyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.232, 0.17, 14), hairMat);
  hSpikyBase.position.set(0, 0.205, -0.02);
  hairSpiky.add(hSpikyBase);
  for (let s = -1; s <= 1; s++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), hairMat);
    spike.position.set(s * 0.11, 0.31, 0.04 - Math.abs(s) * 0.05);
    spike.rotation.x = 0.25;
    hairSpiky.add(spike);
  }

  const hairLong = new THREE.Group();
  const hLongTop = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.235, 0.18, 16), hairMat);
  hLongTop.position.set(0, 0.21, -0.01);
  const hLongBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.16), hairMat);
  hLongBack.position.set(0, -0.06, -0.17);
  const hLongL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.22), hairMat);
  hLongL.position.set(-0.21, -0.03, -0.04);
  const hLongR = hLongL.clone();
  hLongR.position.x = 0.21;
  hairLong.add(hLongTop, hLongBack, hLongL, hLongR);

  const hairBob = new THREE.Group();
  const hBobTop = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hBobTop.position.set(0, 0.10, -0.02);
  const hBobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.12, 14), hairMat);
  hBobCap.position.set(0, 0.24, -0.01);
  const hBobBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.16), hairMat);
  hBobBack.position.set(0, 0.0, -0.15);
  hairBob.add(hBobTop, hBobCap, hBobBack);

  const hairFade = new THREE.Group();
  const hFadeTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.36), hairMat);
  hFadeTop.position.set(0, 0.235, 0);
  hairFade.add(hFadeTop);

  const hairGroups: Record<HairStyleId, THREE.Group> = {
    classic: hairClassic,
    spiky: hairSpiky,
    long: hairLong,
    bob: hairBob,
    fade: hairFade,
  };
  Object.entries(hairGroups).forEach(([k, g]) => {
    g.visible = k === 'classic';
    headGroup.add(g);
  });

  // ---- SWAPPABLE MOLDED LEGO ACCESSORIES ----
  const accGlasses = new THREE.Group();
  const glassFrameMat = createLegoPlasticMat('#0f172a', { roughness: 0.2 });
  const lensMat = createLegoTransMat('#bae6fd', 0.5);
  const lLens = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), lensMat);
  lLens.position.set(-0.085, 0.02, 0.22);
  const rLens = lLens.clone();
  rLens.position.x = 0.085;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.03), glassFrameMat);
  bridge.position.set(0, 0.03, 0.225);
  accGlasses.add(lLens, rLens, bridge);
  accGlasses.visible = false;
  headGroup.add(accGlasses);

  const accCap = new THREE.Group();
  const capMat = createLegoPlasticMat('#dc2626', { roughness: 0.24 });
  const capDome = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.15, 16), capMat);
  capDome.position.set(0, 0.19, 0);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.22), capMat);
  capBrim.position.set(0, 0.13, 0.22);
  const capStud = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), createLegoPlasticMat('#facc15'));
  capStud.position.set(0, 0.28, 0);
  accCap.add(capDome, capBrim, capStud);
  accCap.visible = false;
  headGroup.add(accCap);

  const accHeadband = new THREE.Group();
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.218, 0.03, 8, 20),
    createLegoPlasticMat('#f59e0b', { roughness: 0.22 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.12;
  accHeadband.add(band);
  accHeadband.visible = false;
  headGroup.add(accHeadband);

  const accessoryGroups: Record<Exclude<AccessoryId, 'none'>, THREE.Group> = {
    glasses: accGlasses,
    cap: accCap,
    headband: accHeadband,
  };

  // ---- MOLDED LEGO STUDDED BACKPACK ----
  if (hasBackpack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.18), packMat);
    pack.position.set(0, 1.02, -0.24);
    pack.castShadow = true;
    bodyGroup.add(pack);
    const packPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.05),
      createLegoPlasticMat('#fef08a', { roughness: 0.25 })
    );
    packPocket.position.set(0, 0.94, -0.34);
    bodyGroup.add(packPocket);
    // Two authentic LEGO studs on top of the backpack
    const studGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10);
    const s1 = new THREE.Mesh(studGeo, packMat);
    s1.position.set(-0.10, 1.255, -0.24);
    const s2 = new THREE.Mesh(studGeo, packMat);
    s2.position.set(0.10, 1.255, -0.24);
    bodyGroup.add(s1, s2);
  }

  return {
    group,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    skinMat,
    headMat,
    hairMat,
    shirtMat,
    pantsMat,
    packMat,
    hairGroups,
    accessoryGroups,
    setCustomization(opts) {
      skinMat.color.set(opts.skinTone);
      headMat.map = getLegoFaceTexture(opts.skinTone, expression);
      headMat.needsUpdate = true;
      hairMat.color.set(opts.hairColor);
      shirtMat.color.set(opts.outfitColor);
      pantsMat.color.set(opts.pantsColor);
      packMat.color.set(opts.backpackColor);
      (Object.keys(hairGroups) as HairStyleId[]).forEach((k) => {
        hairGroups[k].visible = k === opts.hairStyle && opts.accessory !== 'cap';
      });
      (Object.keys(accessoryGroups) as Exclude<AccessoryId, 'none'>[]).forEach((k) => {
        accessoryGroups[k].visible = k === opts.accessory;
      });
    },
  };
}

export interface LegoVehicleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
}

/**
 * Helper to create an authentic chunky LEGO Technic tire + silver hub rim!
 */
function createLegoWheel(radius: number, width: number): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = createLegoRubberMat(0x14171c);
  const rimMat = createLegoChromeMat(0xe2e8f0);

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 16),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 12),
    rimMat
  );
  rim.rotation.z = Math.PI / 2;
  wheel.add(rim);

  // Center Technic axle stud pin
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.06, 8),
    createLegoPlasticMat(0x334155)
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  return wheel;
}

/**
 * Builds realistic LEGO brick vehicles for Metro Manila:
 * - 'motorbike': Bright-green LEGO Grab Delivery Motorbike with rear insulated GRAB thermal box!
 * - 'jeepney': Iconic multi-plate LEGO Sarao Jeepney with chrome grille, round stud headlights & studded roof!
 * - 'tricycle': Classic LEGO TODA Tricycle with brick sidecar & striped canopy!
 * - 'taxi': White LEGO Sedan Taxi with yellow studded roof beacon!
 * - 'uv_express': White LEGO UV Express commuter van with studded top plate!
 */
export function buildLegoVehicleRig(
  kind: VehicleKind,
  primaryColor: string,
  accentColor: string,
  contactShadowMap?: THREE.Texture,
  isGrabDelivery = false
): LegoVehicleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const wheels: THREE.Object3D[] = [];

  const mainMat = createLegoPlasticMat(primaryColor, { roughness: 0.22, clearcoat: 0.62 });
  const accentMat = createLegoPlasticMat(accentColor, { roughness: 0.22, clearcoat: 0.62 });
  const darkBrickMat = createLegoPlasticMat('#1e293b', { roughness: 0.28, clearcoat: 0.45 });
  const chromeMat = createLegoChromeMat('#e2e8f0');
  const glassMat = createLegoTransMat('#7dd3fc', 0.62);
  const headLightMat = createLegoPlasticMat('#fef08a', {
    emissive: '#fef08a',
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  const tailLightMat = createLegoPlasticMat('#ef4444', {
    emissive: '#ef4444',
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });

  if (kind === 'motorbike') {
    // ===========================================================
    // REALISTIC LEGO GRAB DELIVERY MOTORBIKE / SCOOTER!
    // ===========================================================
    const grabGreen = isGrabDelivery ? '#00b14f' : primaryColor;
    const bikeMat = createLegoPlasticMat(grabGreen, { roughness: 0.2, clearcoat: 0.68 });
    const whiteTrimMat = createLegoPlasticMat('#f8fafc', { roughness: 0.22, clearcoat: 0.6 });

    if (contactShadowMap) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 2.7),
        new THREE.MeshBasicMaterial({ map: contactShadowMap, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      group.add(sh);
    }

    // Front & rear chunky LEGO motorbike wheels (radius 0.34)
    const frontWheel = createLegoWheel(0.34, 0.20);
    frontWheel.position.set(0, 0.34, 0.78);
    const rearWheel = createLegoWheel(0.34, 0.22);
    rearWheel.position.set(0, 0.34, -0.74);
    bodyGroup.add(frontWheel, rearWheel);
    wheels.push(frontWheel, rearWheel);

    // Lower scooter chassis brick plate + floorboards
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 1.55), darkBrickMat);
    chassis.position.set(0, 0.46, 0.0);
    chassis.castShadow = true;
    bodyGroup.add(chassis);

    // Molded LEGO green fairing sides
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 1.15), bikeMat);
    fairing.position.set(0, 0.66, -0.08);
    fairing.castShadow = true;
    bodyGroup.add(fairing);

    // White reflective scooter stripe brick
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 1.05), whiteTrimMat);
    stripe.position.set(0, 0.64, -0.06);
    bodyGroup.add(stripe);

    // Front mudguard & steering column
    const frontCowling = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.32), bikeMat);
    frontCowling.position.set(0, 0.90, 0.62);
    frontCowling.rotation.x = -0.22;
    frontCowling.castShadow = true;
    bodyGroup.add(frontCowling);

    // Translucent windshield plate
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.06), glassMat);
    shield.position.set(0, 1.32, 0.56);
    shield.rotation.x = -0.3;
    bodyGroup.add(shield);

    // Chrome handlebars + grips
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.18, 0.52);
    bodyGroup.add(bar);

    // Round LEGO 1x1 headlight stud + rear brake stud
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12), headLightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.98, 0.80);
    bodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.08), tailLightMat);
    tl.position.set(0, 0.72, -0.82);
    bodyGroup.add(tl);

    // Black LEGO rider seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.62), darkBrickMat);
    seat.position.set(0, 0.91, 0.05);
    bodyGroup.add(seat);

    // ICONIC REAR LEGO GRAB INSULATED THERMAL DELIVERY BOX (with printed GRAB decal + top studs!)
    const boxMat = createLegoPlasticMat('#ffffff', {
      map: getGrabBoxTexture(),
      roughness: 0.22,
      clearcoat: 0.65,
    });
    const grabBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.66, 0.72), boxMat);
    grabBox.position.set(0, 1.18, -0.64);
    grabBox.castShadow = true;
    grabBox.receiveShadow = true;
    bodyGroup.add(grabBox);

    // Green lid plate + 2x2 physical LEGO studs on top of the Grab box!
    const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.09, 0.76), bikeMat);
    boxLid.position.set(0, 1.54, -0.64);
    bodyGroup.add(boxLid);
    const lidAnchor = new THREE.Group();
    lidAnchor.position.set(0, 0, -0.64);
    bodyGroup.add(lidAnchor);
    addLegoStuds(lidAnchor, 0.64, 0.62, 1.585, bikeMat, 0.28, 2, 2, 0.55);

    // Exhaust muffler pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.30, 0.38, -0.52);
    bodyGroup.add(exhaust);

    return { group, bodyGroup, wheels };
  }

  if (kind === 'tricycle') {
    // ===========================================================
    // REALISTIC LEGO TODA TRICYCLE (BIKE + BRICK SIDECAR!)
    // ===========================================================
    if (contactShadowMap) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 2.9),
        new THREE.MeshBasicMaterial({ map: contactShadowMap, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      group.add(sh);
    }

    const wF = createLegoWheel(0.32, 0.20);
    wF.position.set(-0.55, 0.32, 0.78);
    const wR = createLegoWheel(0.32, 0.20);
    wR.position.set(-0.55, 0.32, -0.74);
    const wSide = createLegoWheel(0.30, 0.18);
    wSide.position.set(0.74, 0.30, -0.25);
    bodyGroup.add(wF, wR, wSide);
    wheels.push(wF, wR, wSide);

    // Left motorcycle frame
    const bikeBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 1.68), darkBrickMat);
    bikeBody.position.set(-0.55, 0.64, 0.0);
    bikeBody.castShadow = true;
    bodyGroup.add(bikeBody);

    // Right brick passenger sidecar cab
    const sideCab = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.76, 1.48), mainMat);
    sideCab.position.set(0.28, 0.72, -0.08);
    sideCab.castShadow = true;
    bodyGroup.add(sideCab);

    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.14, 1.50), accentMat);
    sideStripe.position.set(0.28, 0.72, -0.08);
    bodyGroup.add(sideStripe);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.50, 0.08), glassMat);
    sideGlass.position.set(0.28, 1.32, 0.58);
    bodyGroup.add(sideGlass);

    // Studded LEGO canopy roof over sidecar & rider!
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.66), accentMat);
    roof.position.set(0.04, 1.68, -0.06);
    roof.castShadow = true;
    bodyGroup.add(roof);
    const roofAnchor = new THREE.Group();
    roofAnchor.position.set(0.04, 0, -0.06);
    bodyGroup.add(roofAnchor);
    addLegoStuds(roofAnchor, 1.5, 1.4, 1.75, accentMat, 0.42, 4, 4, 0.72);

    // Roof support pillars
    for (const [px, pz] of [
      [-0.74, 0.62],
      [0.82, 0.62],
      [-0.74, -0.74],
      [0.82, -0.74],
    ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.08), chromeMat);
      post.position.set(px, 1.32, pz);
      bodyGroup.add(post);
    }

    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), headLightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(-0.55, 0.88, 0.88);
    bodyGroup.add(hl);

    return { group, bodyGroup, wheels };
  }

  // ===========================================================
  // REALISTIC LEGO SARAO JEEPNEY / TAXI / UV EXPRESS
  // ===========================================================
  const isJeep = kind === 'jeepney';
  const isUv = kind === 'uv_express';
  const w = isJeep ? 2.15 : isUv ? 2.0 : 1.92;
  const len = isJeep ? 4.95 : isUv ? 4.4 : 3.9;
  const bodyH = isJeep ? 1.02 : isUv ? 0.96 : 0.72;
  const cabinH = isJeep ? 0.92 : isUv ? 0.86 : 0.66;

  if (contactShadowMap) {
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.8, len + 0.8),
      new THREE.MeshBasicMaterial({ map: contactShadowMap, transparent: true, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    group.add(sh);
  }

  // Lower dark Technic chassis baseplate
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.24, len - 0.18), darkBrickMat);
  chassis.position.y = 0.36;
  chassis.castShadow = true;
  bodyGroup.add(chassis);

  // Main painted ABS brick hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, len), mainMat);
  hull.position.y = 0.48 + bodyH / 2;
  hull.castShadow = true;
  hull.receiveShadow = true;
  bodyGroup.add(hull);

  // Bold LEGO accent stripe course around waist
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.22, len + 0.02), accentMat);
  stripe.position.y = 0.48 + bodyH * 0.56;
  bodyGroup.add(stripe);

  // Chrome front bumper & iconic Sarao hood/grille!
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.22, 0.24), chromeMat);
  fBumper.position.set(0, 0.44, len / 2 + 0.06);
  bodyGroup.add(fBumper);
  const rBumper = fBumper.clone();
  rBumper.position.z = -len / 2 - 0.06;
  bodyGroup.add(rBumper);

  if (isJeep) {
    // Raised chrome Sarao jeepney engine hood with LEGO studs & stainless horse hood ornament
    const hood = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.26, 1.25), chromeMat);
    hood.position.set(0, 0.48 + bodyH + 0.12, len / 2 - 0.68);
    hood.castShadow = true;
    bodyGroup.add(hood);
    const hoodAnchor = new THREE.Group();
    hoodAnchor.position.set(0, 0, len / 2 - 0.68);
    bodyGroup.add(hoodAnchor);
    addLegoStuds(hoodAnchor, w * 0.6, 1.0, 0.48 + bodyH + 0.25, chromeMat, 0.42, 3, 2, 0.68);
  }

  // Translucent LEGO cabin window block
  const cabLen = isJeep ? len * 0.68 : isUv ? len * 0.78 : len * 0.52;
  const cabZ = isJeep ? -0.52 : isUv ? -0.18 : -0.15;
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, cabinH, cabLen), glassMat);
  cabGlass.position.set(0, 0.48 + bodyH + cabinH / 2, cabZ);
  bodyGroup.add(cabGlass);

  // Corner window pillars
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, cabinH + 0.04, 0.14), mainMat);
      pillar.position.set(sx * (w / 2 - 0.12), 0.48 + bodyH + cabinH / 2, cabZ + sz * (cabLen / 2 - 0.08));
      bodyGroup.add(pillar);
    }
  }

  // Solid brick roof plate WITH authentic physical 3D LEGO studs on top!
  const roofY = 0.48 + bodyH + cabinH;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.04, 0.16, cabLen + 0.16),
    isJeep ? chromeMat : mainMat
  );
  roof.position.set(0, roofY + 0.08, cabZ);
  roof.castShadow = true;
  bodyGroup.add(roof);

  const roofStudAnchor = new THREE.Group();
  roofStudAnchor.position.set(0, 0, cabZ);
  bodyGroup.add(roofStudAnchor);
  addLegoStuds(
    roofStudAnchor,
    w - 0.32,
    cabLen - 0.18,
    roofY + 0.16,
    isJeep ? accentMat : mainMat,
    0.48,
    4,
    6,
    0.78
  );

  // Taxi yellow roof beacon sign!
  if (kind === 'taxi') {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.24, 0.34),
      createLegoPlasticMat('#facc15', { emissive: '#f59e0b', emissiveIntensity: 0.55 })
    );
    sign.position.set(0, roofY + 0.32, cabZ + 0.1);
    bodyGroup.add(sign);
  }

  // Glowing round 1x1 LEGO stud headlights & taillights
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.10, 12), headLightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx * (w * 0.34), 0.88, len / 2 + 0.03);
    bodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), tailLightMat);
    tl.position.set(sx * (w * 0.34), 0.88, -len / 2 - 0.02);
    bodyGroup.add(tl);
  }

  // 4 Chunky LEGO Technic rubber wheels
  const wheelR = isJeep ? 0.42 : 0.38;
  const zFront = len * 0.31;
  const zBack = -len * 0.31;
  for (const [wx, wz] of [
    [-w / 2 - 0.04, zFront],
    [w / 2 + 0.04, zFront],
    [-w / 2 - 0.04, zBack],
    [w / 2 + 0.04, zBack],
  ]) {
    const wheel = createLegoWheel(wheelR, 0.28);
    wheel.position.set(wx, wheelR, wz);
    bodyGroup.add(wheel);
    wheels.push(wheel);
  }

  return { group, bodyGroup, wheels };
}
