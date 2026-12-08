import * as THREE from 'three';
import {
  SCHOOL_COLS,
  SCHOOL_GRID,
  SCHOOL_ROWS,
  SCHOOL_ZONES,
  STILE_CANTEEN,
  STILE_CLASSROOM,
  STILE_COURTYARD,
  STILE_GRASS,
  STILE_HALLWAY,
  STILE_LIBRARY,
  STILE_REGISTRAR,
  STILE_WALL,
} from './schoolMap';
import { ManilaTexturePack } from './textures3d';

const TILE_M = 2.0; // Matches scene3d.ts (24px * 1/12)

/**
 * Builds the dedicated separate 3D U-Belt State University Interior Campus map!
 * Features Central Quad & Flagpole, Room 201 Lecture Hall, Registrar Office,
 * University Library & ComLab, School Canteen, and University Main Gate Exit.
 */
export function buildSchoolCampus3D(
  textures: ManilaTexturePack,
  isSoftwareGl: boolean
): THREE.Group {
  const root = new THREE.Group();
  const dummy = new THREE.Object3D();

  // Floor tile buckets for tight instanced batching
  const hallwayTiles: Array<[number, number]> = [];
  const courtyardTiles: Array<[number, number]> = [];
  const grassTiles: Array<[number, number]> = [];
  const classroomTiles: Array<[number, number]> = [];
  const registrarTiles: Array<[number, number]> = [];
  const libraryTiles: Array<[number, number]> = [];
  const canteenTiles: Array<[number, number]> = [];
  const wallTiles: Array<[number, number]> = [];

  for (let y = 0; y < SCHOOL_ROWS; y++) {
    for (let x = 0; x < SCHOOL_COLS; x++) {
      const tile = SCHOOL_GRID[y * SCHOOL_COLS + x];
      if (tile === STILE_WALL) {
        wallTiles.push([x, y]);
      } else if (tile === STILE_COURTYARD) {
        courtyardTiles.push([x, y]);
      } else if (tile === STILE_GRASS) {
        grassTiles.push([x, y]);
      } else if (tile === STILE_CLASSROOM) {
        classroomTiles.push([x, y]);
      } else if (tile === STILE_REGISTRAR) {
        registrarTiles.push([x, y]);
      } else if (tile === STILE_LIBRARY) {
        libraryTiles.push([x, y]);
      } else if (tile === STILE_CANTEEN) {
        canteenTiles.push([x, y]);
      } else {
        hallwayTiles.push([x, y]);
      }
    }
  }

  const addInstanced = (
    coords: Array<[number, number]>,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    yPos: number,
    castShadow = false
  ) => {
    if (coords.length === 0) return;
    const mesh = new THREE.InstancedMesh(geo, mat, coords.length);
    mesh.castShadow = castShadow && !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    for (let i = 0; i < coords.length; i++) {
      const [tx, ty] = coords[i];
      dummy.position.set((tx + 0.5) * TILE_M, yPos, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  };

  // Surrounding campus grounds apron so camera edges never show empty void
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(SCHOOL_COLS * TILE_M * 0.5, -0.35, SCHOOL_ROWS * TILE_M * 0.5);
  root.add(apron);

  const floorGeo = new THREE.BoxGeometry(TILE_M + 0.02, 0.3, TILE_M + 0.02);
  const wallGeo = new THREE.BoxGeometry(TILE_M + 0.02, 4.0, TILE_M + 0.02);

  addInstanced(
    hallwayTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ map: textures.sidewalkMap, color: '#efe7d6', roughness: 0.55 }),
    -0.15
  );
  addInstanced(
    courtyardTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ map: textures.sidewalkMap, color: '#d6cbb8', roughness: 0.78 }),
    -0.15
  );
  addInstanced(
    grassTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ map: textures.grassMap, color: '#ffffff', roughness: 0.9 }),
    -0.12
  );
  addInstanced(
    classroomTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ color: '#c4a47c', roughness: 0.65 }),
    -0.15
  );
  addInstanced(
    registrarTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 }),
    -0.15
  );
  addInstanced(
    libraryTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ color: '#3b4d70', roughness: 0.85 }),
    -0.15
  );
  addInstanced(
    canteenTiles,
    floorGeo,
    new THREE.MeshStandardMaterial({ color: '#e2d4be', roughness: 0.58 }),
    -0.15
  );

  // Solid architectural university walls (cream stucco + crimson top molding)
  addInstanced(
    wallTiles,
    wallGeo,
    new THREE.MeshStandardMaterial({
      map: textures.buildingFacadeMap,
      color: '#e7dfd1',
      roughness: 0.75,
    }),
    2.0,
    true
  );

  const capGeo = new THREE.BoxGeometry(TILE_M + 0.08, 0.34, TILE_M + 0.08);
  addInstanced(
    wallTiles,
    capGeo,
    new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.6 }),
    4.12
  );

  // Shared PBR interior prop materials
  const woodMat = new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.7 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#5c3317', roughness: 0.78 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.65 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#b45309',
    emissiveIntensity: 0.22,
    roughness: 0.35,
    metalness: 0.5,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42,
  });
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  // ======================================================
  // 1. CENTRAL CAMPUS QUAD (Flagpole + Acacia Shade Trees + Benches)
  // ======================================================
  const quadCx = 18.0 * TILE_M;
  const quadCz = 17.0 * TILE_M;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.45, 8), metalMat);
  plinth.position.set(quadCx, 0.22, quadCz);
  root.add(plinth);
  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 11.5, 8), metalMat);
  flagpole.position.set(quadCx, 6.0, quadCz);
  root.add(flagpole);
  const flagBlue = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.68, 0.08),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.7 })
  );
  flagBlue.position.set(quadCx + 1.25, 11.1, quadCz);
  root.add(flagBlue);
  const flagRed = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.68, 0.08),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 })
  );
  flagRed.position.set(quadCx + 1.25, 10.42, quadCz);
  root.add(flagRed);

  // 4 Campus Quad Shade Trees in lawn corners
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });
  const treeCoords: Array<[number, number]> = [
    [15.5, 13.8],
    [20.5, 13.8],
    [15.5, 20.0],
    [20.5, 20.0],
  ];
  for (const [tx, ty] of treeCoords) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx * TILE_M, 0, ty * TILE_M);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.0, 6), trunkMat);
    trunk.position.y = 1.5;
    tGroup.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), leafMat);
    crown.position.y = 3.4;
    crown.scale.set(1.2, 0.8, 1.2);
    tGroup.add(crown);
    root.add(tGroup);
  }

  // ======================================================
  // 2. ROOM 201 — LECTURE CLASSROOM (Chalkboard, Podium, Desks)
  // ======================================================
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 7.6), darkWoodMat);
  boardFrame.position.set(1.12 * TILE_M, 2.15, 17.0 * TILE_M);
  root.add(boardFrame);
  const chalkboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 1.45, 7.2),
    new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.85 })
  );
  chalkboard.position.set(1.16 * TILE_M, 2.15, 17.0 * TILE_M);
  root.add(chalkboard);

  // Professor's wooden podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.18, 1.3), woodMat);
  podium.position.set(4.6 * TILE_M, 0.59, 16.0 * TILE_M);
  root.add(podium);

  // Rows of wooden student classroom desks (matching STILE_PROP_SOLID tiles)
  const deskSpots: Array<[number, number]> = [
    [3.5, 14.5],
    [4.5, 14.5],
    [3.5, 18.5],
    [4.5, 18.5],
    [3.5, 21.5],
    [4.5, 21.5],
    [7.5, 20.5],
    [8.5, 20.5],
  ];
  for (const [dx, dy] of deskSpots) {
    const desk = new THREE.Group();
    desk.position.set(dx * TILE_M, 0, dy * TILE_M);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.9), woodMat);
    top.position.y = 0.78;
    desk.add(top);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.7), metalMat);
    base.position.y = 0.36;
    desk.add(base);
    root.add(desk);
  }

  // ======================================================
  // 3. REGISTRAR & CASHIER OFFICE (Service Counter + Glass Windows)
  // ======================================================
  const regCounter = new THREE.Mesh(new THREE.BoxGeometry(19.6, 1.15, 1.35), darkWoodMat);
  regCounter.position.set(8.0 * TILE_M, 0.58, 3.5 * TILE_M);
  root.add(regCounter);
  const regGlass = new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.3, 0.12), glassMat);
  regGlass.position.set(8.0 * TILE_M, 1.8, 3.9 * TILE_M);
  root.add(regGlass);
  const regBanner = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.75, 0.25), crimsonMat);
  regBanner.position.set(8.0 * TILE_M, 3.35, 1.25 * TILE_M);
  root.add(regBanner);
  const regTrim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.14, 0.28), goldMat);
  regTrim.position.set(8.0 * TILE_M, 2.95, 1.25 * TILE_M);
  root.add(regTrim);

  // ======================================================
  // 4. UNIVERSITY LIBRARY & COMLAB (Bookshelves + Study Monitors)
  // ======================================================
  const shelfSpots: Array<[number, number, number, number]> = [
    [24.0, 2.5, 7.6, 1.2],
    [31.0, 2.5, 7.6, 1.2],
    [33.5, 5.0, 1.2, 7.6],
  ];
  for (const [sx, sy, sw, sd] of shelfSpots) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(sw, 2.8, sd), darkWoodMat);
    shelf.position.set(sx * TILE_M, 1.4, sy * TILE_M);
    root.add(shelf);
    const books = new THREE.Mesh(
      new THREE.BoxGeometry(sw * 0.9, 0.45, sd * 1.04),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.75 })
    );
    books.position.set(sx * TILE_M, 1.9, sy * TILE_M);
    root.add(books);
  }
  // Glowing computer study monitors along North-East library desk
  for (let m = 0; m < 3; m++) {
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.12), screenMat);
    mon.position.set((22.5 + m * 1.3) * TILE_M, 1.25, 2.95 * TILE_M);
    root.add(mon);
  }

  // ======================================================
  // 5. SCHOOL CANTEEN & TAMBAYAN (Serving Counter + Display + Tables)
  // ======================================================
  const cantCounter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 15.6), crimsonMat);
  cantCounter.position.set(32.5 * TILE_M, 0.52, 17.0 * TILE_M);
  root.add(cantCounter);
  const foodDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 11.0), glassMat);
  foodDisplay.position.set(32.2 * TILE_M, 1.42, 17.0 * TILE_M);
  root.add(foodDisplay);
  const cantAwning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 16.0), goldMat);
  cantAwning.position.set(32.2 * TILE_M, 3.1, 17.0 * TILE_M);
  root.add(cantAwning);

  // Guardhouse booth beside Main Gate (x=13..14, y=25)
  const booth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 1.7), crimsonMat);
  booth.position.set(14.0 * TILE_M, 1.3, 25.5 * TILE_M);
  root.add(booth);
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.9, 1.75), glassMat);
  boothWin.position.set(14.0 * TILE_M, 1.75, 25.5 * TILE_M);
  root.add(boothWin);

  // University Main Gate Archway over South Exit
  const gateL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.9), crimsonMat);
  gateL.position.set(15.6 * TILE_M, 2.3, 26.5 * TILE_M);
  root.add(gateL);
  const gateR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.6, 0.9), crimsonMat);
  gateR.position.set(20.4 * TILE_M, 2.3, 26.5 * TILE_M);
  root.add(gateR);
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.05, 1.1), goldMat);
  gateBeam.position.set(18.0 * TILE_M, 4.75, 26.5 * TILE_M);
  root.add(gateBeam);

  // Glowing floor interaction markers for all 5 interior school zones!
  for (const zone of SCHOOL_ZONES) {
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.28, 20),
      new THREE.MeshBasicMaterial({ color: zone.color, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(zone.interactX / 12, 0.05, zone.interactY / 12);
    root.add(pad);
  }

  return root;
}
