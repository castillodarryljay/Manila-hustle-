import * as THREE from 'three';
import {
  InteriorMapDef,
  InteriorPropBox,
  ITILE_ACCENT,
  ITILE_FENCE,
  ITILE_FLOOR,
  ITILE_OUTDOOR,
  ITILE_WALL,
  ITILE_WATER,
} from './interiorMaps';
import { TILE_M, WORLD_SCALE } from './scale3d';
import { ManilaTexturePack } from './textures3d';
import { addLegoStuds, createLegoPlasticMat } from './legoMaterials';

/**
 * Builds a bespoke, true-to-human-scale (TILE_M = 3.0m, human = 1.70m) 3D interior
 * or grounds scene for ANY of Metro Manila's 13 non-school establishments!
 * Lazily constructed & cached per landmarkId inside Manila3DScene.
 */
export function buildEstablishmentInterior3D(
  def: InteriorMapDef,
  textures: ManilaTexturePack,
  isSoftwareGl: boolean
): THREE.Group {
  const root = new THREE.Group();
  const wM = def.cols * TILE_M;
  const hM = def.rows * TILE_M;

  // 1. Base LEGO Studded/Tiled Floor Slab
  const baseFloorMat = createLegoPlasticMat(def.floorColor, {
    map: def.openAir ? textures.sidewalkMap : textures.asphaltMap,
    bumpMap: def.openAir ? textures.sidewalkBump : textures.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.24,
  });
  const baseFloor = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), baseFloorMat);
  baseFloor.rotation.x = -Math.PI / 2;
  baseFloor.position.set(wM * 0.5, 0, hM * 0.5);
  baseFloor.receiveShadow = !isSoftwareGl;
  root.add(baseFloor);

  // Glossy Injection-Molded LEGO ABS Materials
  const wallMat = createLegoPlasticMat(def.wallColor, {
    map: textures.buildingFacadeMap,
    bumpMap: textures.buildingFacadeBump,
    bumpScale: 0.05,
    roughness: 0.24,
  });
  const trimMat = createLegoPlasticMat(def.trimColor, {
    map: textures.roofTileMap,
    bumpMap: textures.roofTileBump,
    bumpScale: 0.05,
    roughness: 0.22,
  });
  const accentFloorMat = createLegoPlasticMat(def.accentColor, {
    map: textures.sidewalkMap,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.04,
    roughness: 0.24,
  });
  const outdoorGrassMat = createLegoPlasticMat('#239a4b', {
    map: textures.grassMap,
    bumpMap: textures.grassBump,
    bumpScale: 0.06,
    roughness: 0.26,
  });
  const waterMat = createLegoPlasticMat('#0ea5e9', {
    map: textures.waterMap,
    bumpMap: textures.waterBump,
    bumpScale: 0.05,
    roughness: 0.14,
    clearcoat: 0.85,
  });
  const fenceMat = createLegoPlasticMat(def.theme === 'baywalk' ? '#cbd5e1' : '#334155', {
    roughness: 0.24,
  });

  // Collect tile coordinates for instanced floor strips, walls, fences, and water
  const wallTiles: Array<[number, number]> = [];
  const fenceTiles: Array<[number, number]> = [];
  const accentTiles: Array<[number, number]> = [];
  const grassTiles: Array<[number, number]> = [];
  const waterTiles: Array<[number, number]> = [];

  for (let ty = 0; ty < def.rows; ty++) {
    for (let tx = 0; tx < def.cols; tx++) {
      const tile = def.grid[ty * def.cols + tx];
      if (tile === ITILE_WALL) {
        wallTiles.push([tx, ty]);
      } else if (tile === ITILE_FENCE) {
        fenceTiles.push([tx, ty]);
      } else if (tile === ITILE_ACCENT) {
        accentTiles.push([tx, ty]);
      } else if (tile === ITILE_OUTDOOR) {
        grassTiles.push([tx, ty]);
      } else if (tile === ITILE_WATER) {
        waterTiles.push([tx, ty]);
      }
    }
  }

  const dummy = new THREE.Object3D();

  // Accent floor overlay tiles
  if (accentTiles.length > 0) {
    const geo = new THREE.BoxGeometry(TILE_M, 0.05, TILE_M);
    const inst = new THREE.InstancedMesh(geo, accentFloorMat, accentTiles.length);
    inst.receiveShadow = !isSoftwareGl;
    accentTiles.forEach(([tx, ty], i) => {
      dummy.position.set((tx + 0.5) * TILE_M, 0.025, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }

  // Outdoor lawns (Luneta Park & UP Diliman Oblation Plaza)
  if (grassTiles.length > 0) {
    const geo = new THREE.BoxGeometry(TILE_M, 0.06, TILE_M);
    const inst = new THREE.InstancedMesh(geo, outdoorGrassMat, grassTiles.length);
    inst.receiveShadow = !isSoftwareGl;
    grassTiles.forEach(([tx, ty], i) => {
      dummy.position.set((tx + 0.5) * TILE_M, 0.03, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }

  // Water tiles (Manila Baywalk Ocean!)
  if (waterTiles.length > 0) {
    const geo = new THREE.BoxGeometry(TILE_M, 0.14, TILE_M);
    const inst = new THREE.InstancedMesh(geo, waterMat, waterTiles.length);
    waterTiles.forEach(([tx, ty], i) => {
      dummy.position.set((tx + 0.5) * TILE_M, 0.07, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }

  // Solid Architectural Walls (4.6m tall so 1.70m student feels authentic room ceiling height, open-top for 3rd-person Chase Cam!)
  if (wallTiles.length > 0) {
    const wallH = 4.6;
    const wallGeo = new THREE.BoxGeometry(TILE_M, wallH, TILE_M);
    const inst = new THREE.InstancedMesh(wallGeo, wallMat, wallTiles.length);
    inst.castShadow = !isSoftwareGl;
    inst.receiveShadow = !isSoftwareGl;
    wallTiles.forEach(([tx, ty], i) => {
      dummy.position.set((tx + 0.5) * TILE_M, wallH * 0.5, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);

    // Top cornice trim strip on walls
    const capGeo = new THREE.BoxGeometry(TILE_M + 0.08, 0.34, TILE_M + 0.08);
    const capInst = new THREE.InstancedMesh(capGeo, trimMat, wallTiles.length);
    wallTiles.forEach(([tx, ty], i) => {
      dummy.position.set((tx + 0.5) * TILE_M, wallH + 0.17, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    });
    capInst.instanceMatrix.needsUpdate = true;
    root.add(capInst);
  }

  // Perimeter Fences / Seawall Parapet (1.35m high — human chest-height railing!)
  if (fenceTiles.length > 0) {
    const fenceH = def.theme === 'baywalk' ? 1.15 : 1.55;
    const geo = new THREE.BoxGeometry(TILE_M * 0.96, fenceH, TILE_M * 0.36);
    const inst = new THREE.InstancedMesh(geo, fenceMat, fenceTiles.length);
    fenceTiles.forEach(([tx, ty], i) => {
      const isVerticalEdge = tx === 0 || tx === def.cols - 1 || (def.theme === 'baywalk' && tx === 5);
      dummy.position.set((tx + 0.5) * TILE_M, fenceH * 0.5, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, isVerticalEdge ? Math.PI / 2 : 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  }

  // Exit Archway Pillars framing the South Exit Door
  const midX = Math.floor(def.cols / 2) * TILE_M;
  const exitZ = (def.rows - 0.5) * TILE_M;
  for (const dx of [-TILE_M * 1.15, TILE_M * 1.15]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 0.65), trimMat);
    pillar.position.set(midX + dx, 1.9, exitZ);
    root.add(pillar);
  }
  const exitHeader = new THREE.Mesh(
    new THREE.BoxGeometry(TILE_M * 2.9, 0.72, 0.72),
    new THREE.MeshStandardMaterial({
      color: '#16a34a',
      emissive: '#15803d',
      emissiveIntensity: 0.4,
      roughness: 0.4,
    })
  );
  exitHeader.position.set(midX, 4.16, exitZ);
  root.add(exitHeader);

  // 2. Theme-Specific 3D Props & Furniture (True Human-Scale!)
  for (const prop of def.props) {
    addPropMesh(root, prop, isSoftwareGl);
  }

  // 3. Extra Atmospheric Details per Establishment Theme
  if (def.theme === 'up_hall') {
    // Iconic UP Quezon Hall Neoclassical Colonnade along North edge!
    const colMat = new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.7 });
    for (let i = 0; i < 7; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.2, 8), colMat);
      col.position.set((4 + i * 2.3) * TILE_M, 3.1, 1.3 * TILE_M);
      root.add(col);
    }
    const pediment = new THREE.Mesh(new THREE.BoxGeometry(16 * TILE_M, 1.1, 1.6), trimMat);
    pediment.position.set(def.cols * 0.5 * TILE_M, 6.75, 1.3 * TILE_M);
    root.add(pediment);
  } else if (def.theme === 'baywalk') {
    // Iconic Manila Baywalk Sunset Lamp Posts along the seawall!
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.4,
    });
    for (const ty of [3, 8, 13]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 6), poleMat);
      pole.position.set(5.5 * TILE_M, 2.2, ty * TILE_M);
      root.add(pole);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), glowMat);
      globe.position.set(5.5 * TILE_M, 4.5, ty * TILE_M);
      root.add(globe);
    }
  } else if (def.theme === 'park') {
    // Shaded Acacia Trees framing Rizal Park Gardens!
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
    const crownMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });
    for (const [tx, ty] of [
      [3, 3],
      [18, 3],
      [3, 15],
      [18, 15],
    ]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 4.6, 6), trunkMat);
      trunk.position.set((tx + 0.5) * TILE_M, 2.3, (ty + 0.5) * TILE_M);
      root.add(trunk);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), crownMat);
      crown.position.set((tx + 0.5) * TILE_M, 5.4, (ty + 0.5) * TILE_M);
      root.add(crown);
    }
  } else if (def.theme === 'indie_lounge') {
    // Neon stage spotlight bar overhead at Vito Cruz Indie Lounge
    const neonColors = ['#ec4899', '#38bdf8', '#10b981', '#facc15'];
    neonColors.forEach((col, i) => {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.3, 0.3),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8 })
      );
      lamp.position.set((6.2 + i * 2.0) * TILE_M, 4.2, 2.5 * TILE_M);
      root.add(lamp);
    });
  } else if (def.theme === 'dorm') {
    // Classic Filipino standing electric fan beside the student desk!
    const fanMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.4, roughness: 0.4 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 1.2, 8), fanMat);
    stand.position.set(10.6 * TILE_M, 0.6, 2.6 * TILE_M);
    root.add(stand);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10), fanMat);
    cage.rotation.x = Math.PI / 2;
    cage.position.set(10.6 * TILE_M, 1.25, 2.6 * TILE_M);
    root.add(cage);
  }

  // 4. Crisp Ground Interaction Rings & Vertical Marker Posts for every Interior Zone!
  for (const z of def.zones) {
    const zx = z.interactX * WORLD_SCALE;
    const zz = z.interactY * WORLD_SCALE;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.38, 20),
      new THREE.MeshBasicMaterial({ color: z.color, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(zx, 0.08, zz);
    root.add(ring);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.92, 16),
      new THREE.MeshBasicMaterial({
        color: z.color,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(zx, 0.07, zz);
    root.add(disc);
  }

  // Subtle exterior apron plane so camera edges never show empty sky void below floor
  const surround = new THREE.Mesh(
    new THREE.PlaneGeometry(wM + 90, hM + 90),
    new THREE.MeshStandardMaterial({
      color: def.openAir ? '#1e3a5f' : '#111827',
      roughness: 0.95,
    })
  );
  surround.rotation.x = -Math.PI / 2;
  surround.position.set(wM * 0.5, -0.06, hM * 0.5);
  root.add(surround);

  return root;
}

function addPropMesh(root: THREE.Group, prop: InteriorPropBox, isSoftwareGl: boolean): void {
  const cx = (prop.tx + prop.w * 0.5) * TILE_M;
  const cz = (prop.ty + prop.h * 0.5) * TILE_M;
  const wM = prop.w * TILE_M - 0.35;
  const dM = prop.h * TILE_M - 0.35;

  const mainMat = createLegoPlasticMat(prop.color, {
    roughness: 0.24,
    clearcoat: 0.58,
  });
  const accentMat = createLegoPlasticMat(prop.accentColor ?? '#f8fafc', {
    roughness: 0.22,
    clearcoat: 0.62,
  });

  if (prop.kind === 'bed') {
    // Classic 2-level Filipino boarding house bunk bed!
    const frameMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.4 });
    const mattressLower = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.9, 0.34, dM * 0.86), mainMat);
    mattressLower.position.set(cx, 0.48, cz);
    mattressLower.castShadow = !isSoftwareGl;
    root.add(mattressLower);
    const mattressUpper = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.9, 0.34, dM * 0.86), mainMat);
    mattressUpper.position.set(cx, 1.56, cz);
    root.add(mattressUpper);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.25, 0.18, dM * 0.65), accentMat);
    pillow.position.set(cx - wM * 0.28, 0.72, cz);
    root.add(pillow);
    for (const dx of [-wM * 0.44, wM * 0.44]) {
      for (const dz of [-dM * 0.42, dM * 0.42]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.05, 0.12), frameMat);
        post.position.set(cx + dx, 1.02, cz + dz);
        root.add(post);
      }
    }
    return;
  }

  if (prop.kind === 'pc_station' || prop.kind === 'bpo_cubicle') {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(wM, 0.82, dM), mainMat);
    desk.position.set(cx, 0.41, cz);
    desk.castShadow = !isSoftwareGl;
    root.add(desk);
    const divider = new THREE.Mesh(new THREE.BoxGeometry(wM, 1.4, 0.14), mainMat);
    divider.position.set(cx, 0.7, cz - dM * 0.42);
    root.add(divider);
    const screenMat = new THREE.MeshStandardMaterial({
      color: prop.accentColor ?? '#38bdf8',
      emissive: prop.accentColor ?? '#38bdf8',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const screenCount = Math.max(1, Math.min(3, Math.floor(prop.w)));
    for (let i = 0; i < screenCount; i++) {
      const sx = cx - wM * 0.32 + (screenCount === 1 ? wM * 0.32 : (i / (screenCount - 1)) * wM * 0.64);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.1), screenMat);
      mon.position.set(sx, 1.12, cz);
      root.add(mon);
    }
    return;
  }

  if (prop.kind === 'market_stall' || prop.kind === 'booth' || prop.kind === 'cart') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.92, 1.0, dM * 0.85), accentMat);
    base.position.set(cx, 0.5, cz);
    base.castShadow = !isSoftwareGl;
    root.add(base);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.35, 0.25, dM + 0.35), mainMat);
    canopy.position.set(cx, prop.heightM, cz);
    canopy.castShadow = !isSoftwareGl;
    root.add(canopy);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.4, roughness: 0.5 });
    for (const dx of [-wM * 0.42, wM * 0.42]) {
      for (const dz of [-dM * 0.38, dM * 0.38]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, prop.heightM, 6), poleMat);
        p.position.set(cx + dx, prop.heightM * 0.5, cz + dz);
        root.add(p);
      }
    }
    return;
  }

  if (prop.kind === 'monument') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(wM, 1.2, dM), mainMat);
    plinth.position.set(cx, 0.6, cz);
    plinth.castShadow = !isSoftwareGl;
    root.add(plinth);
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.1, prop.heightM, 4),
      accentMat
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.set(cx, 1.2 + prop.heightM * 0.5, cz);
    spire.castShadow = !isSoftwareGl;
    root.add(spire);
    return;
  }

  if (prop.kind === 'fountain') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wM * 0.48, wM * 0.52, 0.72, 14), accentMat);
    rim.position.set(cx, 0.36, cz);
    root.add(rim);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(wM * 0.42, wM * 0.42, 0.65, 14), mainMat);
    water.position.set(cx, 0.42, cz);
    root.add(water);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 8), accentMat);
    spout.position.set(cx, 0.85, cz);
    root.add(spout);
    return;
  }

  if (prop.kind === 'stage') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(wM, prop.heightM, dM), mainMat);
    deck.position.set(cx, prop.heightM * 0.5, cz);
    root.add(deck);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.1, 0.12, dM + 0.1), accentMat);
    trim.position.set(cx, prop.heightM + 0.04, cz);
    root.add(trim);
    // Twin guitar amplifier cabinets on stage!
    const ampMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 });
    for (const dx of [-wM * 0.36, wM * 0.36]) {
      const amp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.7), ampMat);
      amp.position.set(cx + dx, prop.heightM + 0.58, cz - dM * 0.25);
      root.add(amp);
    }
    return;
  }

  if (prop.kind === 'planter') {
    const pot = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.78, 0.75, dM * 0.78), accentMat);
    pot.position.set(cx, 0.38, cz);
    root.add(pot);
    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.min(wM, dM) * 0.46, 0), mainMat);
    foliage.position.set(cx, 1.45, cz);
    root.add(foliage);
    return;
  }

  // Brick-built LEGO desk / counter / wardrobe / copier / bench / cafe table with physical studs on top!
  const body = new THREE.Mesh(new THREE.BoxGeometry(wM, prop.heightM, dM), mainMat);
  body.position.set(cx, prop.heightM * 0.5, cz);
  body.castShadow = !isSoftwareGl;
  body.receiveShadow = !isSoftwareGl;
  root.add(body);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.12, 0.14, dM + 0.12), accentMat);
  topCap.position.set(cx, prop.heightM + 0.07, cz);
  root.add(topCap);

  const studAnchor = new THREE.Group();
  studAnchor.position.set(cx, 0, cz);
  root.add(studAnchor);
  addLegoStuds(studAnchor, wM - 0.1, dM - 0.1, prop.heightM + 0.14, accentMat, 0.65, 5, 4, 0.62);
}
