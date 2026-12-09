import * as THREE from 'three';
import {
  SCHOOL_COLS,
  SCHOOL_GRID,
  SCHOOL_ROWS,
  SCHOOL_ZONES,
  STILE_CANTEEN,
  STILE_CLASSROOM,
  STILE_COURT,
  STILE_COURTYARD,
  STILE_FENCE,
  STILE_GRASS,
  STILE_HALLWAY,
  STILE_LIBRARY,
  STILE_REGISTRAR,
  STILE_WALL,
} from './schoolMap';
import { TILE_M, WORLD_SCALE } from './scale3d';
import { ManilaTexturePack } from './textures3d';
import { createLegoPlasticMat, createLegoTransMat } from './legoMaterials';

/**
 * Builds the true-to-human-scale 3D U-Belt State University Campus (168m x 138m).
 * Calibrated against a 1.70m Filipino university student:
 * - Wide 6.0m covered Philippine university colonnade breezeways
 * - Grand 2-story Neoclassical Administration & Library Building (North Wing)
 * - Spacious Room 201 Lecture Hall with cream stucco walls, sage wainscot, chalkboard & armchair desks (West Wing)
 * - Open-Air Covered Canteen Pavilion & Painted Basketball Half-Court with 3.05m hoop (East Wing)
 * - Expansive 84m x 72m Central Academic Quadrangle with 16.5m Philippine Flagpole & 9m Acacia Trees
 * - Wrought-iron South Perimeter Fence, 8.2m University Main Gate Archway & Guardhouse Booth
 */
export function buildSchoolCampus3D(
  textures: ManilaTexturePack,
  isSoftwareGl: boolean
): THREE.Group {
  const root = new THREE.Group();
  const dummy = new THREE.Object3D();

  const worldW = SCHOOL_COLS * TILE_M; // 168m
  const worldH = SCHOOL_ROWS * TILE_M; // 138m

  // Surrounding sunlit tropical campus ground apron so horizon looks open & natural beyond fence
  const apronMat = new THREE.MeshStandardMaterial({
    map: textures.grassMap,
    color: '#2d6a3e',
    roughness: 0.94,
  });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(520, 480), apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(worldW * 0.5, -0.25, worldH * 0.5);
  root.add(apron);

  // Categorize floor tiles and architectural walls for clean instanced rendering
  const hallTiles: Array<[number, number]> = [];
  const quadTiles: Array<[number, number]> = [];
  const grassTiles: Array<[number, number]> = [];
  const classTiles: Array<[number, number]> = [];
  const regTiles: Array<[number, number]> = [];
  const libTiles: Array<[number, number]> = [];
  const cantTiles: Array<[number, number]> = [];
  const courtTiles: Array<[number, number]> = [];
  const tallWallTiles: Array<[number, number]> = []; // 2-story perimeter / north facade (7.8m)
  const roomWallTiles: Array<[number, number]> = []; // interior partition walls (5.0m)
  const fenceTiles: Array<[number, number]> = [];

  for (let y = 0; y < SCHOOL_ROWS; y++) {
    for (let x = 0; x < SCHOOL_COLS; x++) {
      const t = SCHOOL_GRID[y * SCHOOL_COLS + x];
      if (t === STILE_WALL) {
        const isNorthAdminOuter = y <= 2 || x === 0 || x === SCHOOL_COLS - 1;
        if (isNorthAdminOuter) {
          tallWallTiles.push([x, y]);
        } else {
          roomWallTiles.push([x, y]);
        }
        quadTiles.push([x, y]);
      } else if (t === STILE_FENCE) {
        fenceTiles.push([x, y]);
        quadTiles.push([x, y]);
      } else if (t === STILE_HALLWAY) {
        hallTiles.push([x, y]);
      } else if (t === STILE_GRASS) {
        grassTiles.push([x, y]);
      } else if (t === STILE_CLASSROOM) {
        classTiles.push([x, y]);
      } else if (t === STILE_REGISTRAR) {
        regTiles.push([x, y]);
      } else if (t === STILE_LIBRARY) {
        libTiles.push([x, y]);
      } else if (t === STILE_CANTEEN) {
        cantTiles.push([x, y]);
      } else if (t === STILE_COURT) {
        courtTiles.push([x, y]);
      } else {
        // STILE_COURTYARD or STILE_PROP_SOLID underlying floor
        if (y <= 10 && x >= 8 && x <= 22) {
          regTiles.push([x, y]);
        } else if (y <= 10 && x >= 33 && x <= 47) {
          libTiles.push([x, y]);
        } else if (x <= 10 && y >= 19 && y <= 30) {
          classTiles.push([x, y]);
        } else if (x >= 44 && y >= 14 && y <= 26) {
          cantTiles.push([x, y]);
        } else if (x >= 44 && y >= 29 && y <= 41) {
          courtTiles.push([x, y]);
        } else {
          quadTiles.push([x, y]);
        }
      }
    }
  }

  const addFloorInst = (
    coords: Array<[number, number]>,
    mat: THREE.Material,
    yPos = -0.1,
    thickness = 0.24
  ) => {
    if (coords.length === 0) return;
    const geo = new THREE.BoxGeometry(TILE_M + 0.03, thickness, TILE_M + 0.03);
    const inst = new THREE.InstancedMesh(geo, mat, coords.length);
    inst.receiveShadow = !isSoftwareGl;
    coords.forEach(([tx, ty], i) => {
      dummy.position.set((tx + 0.5) * TILE_M, yPos, (ty + 0.5) * TILE_M);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  };

  // Floor Surface Materials (Realistic glossy LEGO studded baseplates & smooth LEGO tiles!)
  addFloorInst(
    hallTiles,
    createLegoPlasticMat('#ece6d8', {
      map: textures.sidewalkMap,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.04,
      roughness: 0.24,
    }),
    -0.08
  );
  addFloorInst(
    quadTiles,
    createLegoPlasticMat('#cbd5e1', {
      map: textures.sidewalkMap,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.05,
      roughness: 0.28,
    }),
    -0.11
  );
  addFloorInst(
    grassTiles,
    createLegoPlasticMat('#2f9e52', {
      map: textures.grassMap,
      bumpMap: textures.grassBump,
      bumpScale: 0.06,
      roughness: 0.26,
    }),
    -0.07
  );
  addFloorInst(
    classTiles,
    createLegoPlasticMat('#e5cfa5', {
      map: textures.asphaltMap,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.03,
      roughness: 0.22,
    }),
    -0.08
  );
  addFloorInst(
    regTiles,
    createLegoPlasticMat('#d1d8e0', {
      map: textures.sidewalkMap,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.04,
      roughness: 0.24,
    }),
    -0.08
  );
  addFloorInst(
    libTiles,
    createLegoPlasticMat('#6366f1', {
      map: textures.sidewalkMap,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.04,
      roughness: 0.3,
    }),
    -0.08
  );
  addFloorInst(
    cantTiles,
    createLegoPlasticMat('#f5c99b', {
      map: textures.sidewalkMap,
      bumpMap: textures.sidewalkBump,
      bumpScale: 0.04,
      roughness: 0.24,
    }),
    -0.08
  );
  addFloorInst(
    courtTiles,
    createLegoPlasticMat('#1d4ed8', {
      map: textures.asphaltMap,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.025,
      roughness: 0.2,
      clearcoat: 0.72,
    }),
    -0.07
  );

  // =========================================================================
  // REALISTIC LEGO ABS BRICK UNIVERSITY WALLS & STUDDED CRIMSON ROOFS
  // =========================================================================
  const creamStuccoMat = createLegoPlasticMat('#f5efe0', {
    map: textures.buildingFacadeMap,
    bumpMap: textures.buildingFacadeBump,
    bumpScale: 0.05,
    roughness: 0.24,
  });
  const wainscotMat = createLegoPlasticMat('#991b1b', {
    roughness: 0.22,
    clearcoat: 0.62,
  });
  const corniceRoofMat = createLegoPlasticMat('#b91c1c', {
    map: textures.roofTileMap,
    bumpMap: textures.roofTileBump,
    bumpScale: 0.06,
    roughness: 0.22,
    clearcoat: 0.65,
  });
  const whiteColumnMat = createLegoPlasticMat('#f8fafc', {
    roughness: 0.2,
    clearcoat: 0.65,
  });
  const woodMat = createLegoPlasticMat('#92400e', { roughness: 0.26 });
  const lightWoodMat = createLegoPlasticMat('#d97706', { roughness: 0.24 });
  const darkSlateMat = createLegoPlasticMat('#1e293b', { roughness: 0.26 });
  const goldMat = createLegoPlasticMat('#facc15', {
    emissive: '#b45309',
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.35,
  });
  const glassMat = createLegoTransMat('#7dd3fc', 0.52);

  const buildStuccoWalls = (coords: Array<[number, number]>, wallH: number, capHeight: number) => {
    if (coords.length === 0) return;
    const wallGeo = new THREE.BoxGeometry(TILE_M + 0.03, wallH, TILE_M + 0.03);
    const wallInst = new THREE.InstancedMesh(wallGeo, creamStuccoMat, coords.length);
    wallInst.castShadow = !isSoftwareGl;
    wallInst.receiveShadow = !isSoftwareGl;

    const baseGeo = new THREE.BoxGeometry(TILE_M + 0.07, 1.15, TILE_M + 0.07);
    const baseInst = new THREE.InstancedMesh(baseGeo, wainscotMat, coords.length);

    const capGeo = new THREE.BoxGeometry(TILE_M + 0.14, capHeight, TILE_M + 0.14);
    const capInst = new THREE.InstancedMesh(capGeo, corniceRoofMat, coords.length);

    coords.forEach(([tx, ty], i) => {
      const wx = (tx + 0.5) * TILE_M;
      const wz = (ty + 0.5) * TILE_M;

      dummy.position.set(wx, wallH * 0.5, wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, 0.58, wz);
      dummy.updateMatrix();
      baseInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, wallH + capHeight * 0.5, wz);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    });

    wallInst.instanceMatrix.needsUpdate = true;
    wallInst.computeBoundingSphere();
    baseInst.instanceMatrix.needsUpdate = true;
    baseInst.computeBoundingSphere();
    capInst.instanceMatrix.needsUpdate = true;
    capInst.computeBoundingSphere();
    root.add(wallInst, baseInst, capInst);
  };

  // Perimeter / 2-story outer facade walls = 7.4m tall; Interior room partitions = 4.9m tall (clean camera visibility!)
  buildStuccoWalls(tallWallTiles, 7.4, 0.55);
  buildStuccoWalls(roomWallTiles, 4.9, 0.45);

  // =========================================================================
  // SOUTH WROUGHT-IRON PERIMETER FENCE + GRAND 8.2m UNIVERSITY GATE ARCHWAY
  // =========================================================================
  if (fenceTiles.length > 0) {
    const lowWallGeo = new THREE.BoxGeometry(TILE_M + 0.02, 1.1, 0.65);
    const lowWallInst = new THREE.InstancedMesh(lowWallGeo, creamStuccoMat, fenceTiles.length);
    const ironBarGeo = new THREE.BoxGeometry(TILE_M, 1.9, 0.12);
    const ironMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.65,
    });
    const ironInst = new THREE.InstancedMesh(ironBarGeo, ironMat, fenceTiles.length);
    const railGeo = new THREE.BoxGeometry(TILE_M + 0.02, 0.14, 0.24);
    const railInst = new THREE.InstancedMesh(railGeo, ironMat, fenceTiles.length);

    fenceTiles.forEach(([tx, ty], i) => {
      const wx = (tx + 0.5) * TILE_M;
      const wz = (ty + 0.5) * TILE_M;
      // Leave wide open driveway gap at Main Gate (x = 24..31)
      const isGateGap = tx >= 24 && tx <= 31;
      dummy.position.set(wx, isGateGap ? -10 : 0.55, wz);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      lowWallInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, isGateGap ? -10 : 2.0, wz);
      dummy.updateMatrix();
      ironInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, isGateGap ? -10 : 2.95, wz);
      dummy.updateMatrix();
      railInst.setMatrixAt(i, dummy.matrix);
    });
    lowWallInst.instanceMatrix.needsUpdate = true;
    ironInst.instanceMatrix.needsUpdate = true;
    railInst.instanceMatrix.needsUpdate = true;
    root.add(lowWallInst, ironInst, railInst);

    // Stone fence piers every 4 tiles (12m)
    const pierXs: number[] = [];
    for (let tx = 1; tx < SCHOOL_COLS - 1; tx += 4) {
      if (tx >= 24 && tx <= 31) continue;
      pierXs.push((tx + 0.5) * TILE_M);
    }
    const pierGeo = new THREE.BoxGeometry(0.95, 3.4, 0.95);
    const pierInst = new THREE.InstancedMesh(pierGeo, creamStuccoMat, pierXs.length);
    pierXs.forEach((px, i) => {
      dummy.position.set(px, 1.7, 45.5 * TILE_M);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pierInst.setMatrixAt(i, dummy.matrix);
    });
    pierInst.instanceMatrix.needsUpdate = true;
    root.add(pierInst);
  }

  // Grand 8.2m-Tall University Main Gate Archway spanning the 24m South Entrance!
  const gateGroup = new THREE.Group();
  const gateX = 28 * TILE_M;
  const gateZ = 45.1 * TILE_M;
  for (const sx of [-12.2, 12.2]) {
    const gateTower = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.6, 2.4), creamStuccoMat);
    gateTower.position.set(gateX + sx, 3.8, gateZ);
    gateTower.castShadow = !isSoftwareGl;
    gateGroup.add(gateTower);

    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.6), wainscotMat);
    towerBase.position.set(gateX + sx, 0.7, gateZ);
    gateGroup.add(towerBase);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.8, 4), corniceRoofMat);
    finial.rotation.y = Math.PI / 4;
    finial.position.set(gateX + sx, 8.5, gateZ);
    gateGroup.add(finial);
  }
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(26.8, 1.8, 1.8), wainscotMat);
  gateBeam.position.set(gateX, 7.0, gateZ);
  gateGroup.add(gateBeam);
  const gateGoldPlaque = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.9, 1.95), goldMat);
  gateGoldPlaque.position.set(gateX, 7.0, gateZ);
  gateGroup.add(gateGoldPlaque);
  root.add(gateGroup);

  // Security Guardhouse Booth beside Main Gate (x = 21..22, y = 41..42)
  const guardGroup = new THREE.Group();
  const gx = 22.0 * TILE_M;
  const gz = 42.0 * TILE_M;
  const guardBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 4.6), creamStuccoMat);
  guardBase.position.set(gx, 0.6, gz);
  guardGroup.add(guardBase);
  const guardGlass = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.6, 4.3), glassMat);
  guardGlass.position.set(gx, 2.0, gz);
  guardGroup.add(guardGlass);
  const guardRoof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 5.8), corniceRoofMat);
  guardRoof.position.set(gx, 3.025, gz);
  guardGroup.add(guardRoof);
  // Yellow security barrier arm extending slightly into driveway
  const barrierArm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 0.18), goldMat);
  barrierArm.position.set(gx + 3.8, 1.15, gz + 1.4);
  guardGroup.add(barrierArm);
  root.add(guardGroup);

  // =========================================================================
  // COVERED PHILIPPINE UNIVERSITY COLONNADE BREEZEWAYS (PILLARS + VERANDA EAVES)
  // =========================================================================
  const colPositions: Array<[number, number]> = [];
  // North Administration Building Front Colonnade along z = 13.75 * TILE_M (aligned flush under northEave!)
  const northColXs = [13.75, 16.5, 19.5, 22.5, 24.5, 26.5, 29.5, 31.5, 33.5, 36.5, 39.5, 42.25];
  for (const tx of northColXs) {
    colPositions.push([tx * TILE_M, 13.75 * TILE_M]);
  }
  // West Academic Hall Covered Breezeway Colonnade along x = 13.75 * TILE_M
  for (let ty = 16.5; ty <= 37.5; ty += 3) {
    colPositions.push([13.75 * TILE_M, ty * TILE_M]);
  }
  // East Canteen & Walkway Colonnade along x = 42.25 * TILE_M
  for (let ty = 16.5; ty <= 37.5; ty += 3) {
    colPositions.push([42.25 * TILE_M, ty * TILE_M]);
  }

  const colGeo = new THREE.CylinderGeometry(0.32, 0.38, 4.4, 8);
  const colInst = new THREE.InstancedMesh(colGeo, whiteColumnMat, colPositions.length);
  colInst.castShadow = !isSoftwareGl;
  colPositions.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 2.2, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  });
  colInst.instanceMatrix.needsUpdate = true;
  root.add(colInst);

  // Shaded Crimson Breezeway Eave Beams (exact tile-aligned soffit at y = 4.40m, top at y = 4.84m, zero corner overlap!)
  const northEave = new THREE.Mesh(new THREE.BoxGeometry(32 * TILE_M, 0.44, 2.0 * TILE_M), corniceRoofMat);
  northEave.position.set(28.0 * TILE_M, 4.62, 13.0 * TILE_M);
  root.add(northEave);

  const westEave = new THREE.Mesh(new THREE.BoxGeometry(2.0 * TILE_M, 0.44, 24 * TILE_M), corniceRoofMat);
  westEave.position.set(13.0 * TILE_M, 4.62, 26.0 * TILE_M);
  root.add(westEave);

  const eastEave = new THREE.Mesh(new THREE.BoxGeometry(2.0 * TILE_M, 0.44, 24 * TILE_M), corniceRoofMat);
  eastEave.position.set(43.0 * TILE_M, 4.62, 26.0 * TILE_M);
  root.add(eastEave);

  // =========================================================================
  // GRAND NORTH ADMINISTRATION BUILDING CLASSICAL PEDIMENT & FACADE SIGNAGE
  // =========================================================================
  const pedimentGroup = new THREE.Group();
  const centerX = 28.0 * TILE_M;
  const porticoZ = 12.8 * TILE_M; // Spans z = 11.6..14.0 * TILE_M (flush on North wall & colonnade!)
  const porticoW = 30.6;
  const porticoD = 2.4 * TILE_M; // 7.2m

  // Classical entablature frieze resting flush on northEave top (y = 4.84m -> 7.14m)
  const porticoHeader = new THREE.Mesh(new THREE.BoxGeometry(porticoW, 2.3, porticoD), creamStuccoMat);
  porticoHeader.position.set(centerX, 5.99, porticoZ);
  pedimentGroup.add(porticoHeader);

  // Stepped classical cornice ledge (y = 7.14m -> 7.52m)
  const porticoCornice = new THREE.Mesh(
    new THREE.BoxGeometry(porticoW + 1.2, 0.38, porticoD + 0.6),
    whiteColumnMat
  );
  porticoCornice.position.set(centerX, 7.33, porticoZ);
  pedimentGroup.add(porticoCornice);

  // True Axis-Aligned Neoclassical Triangular Gable Pediment Roof (zero shear, flush at y = 7.52m!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-16.2, 0);
  gableShape.lineTo(0, 4.1);
  gableShape.lineTo(16.2, 0);
  gableShape.closePath();
  const gableDepth = porticoD + 1.0;
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: gableDepth,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -gableDepth * 0.5);
  const porticoRoof = new THREE.Mesh(gableGeo, corniceRoofMat);
  porticoRoof.position.set(centerX, 7.52, porticoZ);
  porticoRoof.castShadow = !isSoftwareGl;
  pedimentGroup.add(porticoRoof);

  // Cream Stucco Front Tympanum Inset on the South (Courtyard-facing) side of the Gable
  const tympanumShape = new THREE.Shape();
  tympanumShape.moveTo(-14.2, 0.22);
  tympanumShape.lineTo(0, 3.3);
  tympanumShape.lineTo(14.2, 0.22);
  tympanumShape.closePath();
  const tympanumGeo = new THREE.ShapeGeometry(tympanumShape);
  const tympanum = new THREE.Mesh(tympanumGeo, creamStuccoMat);
  tympanum.position.set(centerX, 7.52, porticoZ + gableDepth * 0.5 + 0.04);
  pedimentGroup.add(tympanum);

  // Golden University Seal Emblem centered cleanly on the front frieze face
  const mainSeal = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.24, 16), goldMat);
  mainSeal.rotation.x = Math.PI / 2;
  mainSeal.position.set(centerX, 6.0, porticoZ + porticoD * 0.5 + 0.12);
  pedimentGroup.add(mainSeal);

  // Registrar & Library Wing Overhead Header Plaques mounted flush on the courtyard-facing North eave
  const regSign = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.72, 0.24), goldMat);
  regSign.position.set(17.5 * TILE_M, 4.62, 14.0 * TILE_M + 0.14);
  pedimentGroup.add(regSign);
  const libSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.72, 0.24),
    new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.45 })
  );
  libSign.position.set(38.5 * TILE_M, 4.62, 14.0 * TILE_M + 0.14);
  pedimentGroup.add(libSign);
  root.add(pedimentGroup);

  // =========================================================================
  // CENTRAL ACADEMIC QUADRANGLE: 16.5m PHILIPPINE FLAGPOLE, ACACIA TREES & BENCHES
  // =========================================================================
  const quadCenterX = 28.0 * TILE_M;
  const quadCenterZ = 25.0 * TILE_M;

  // Tiered Marble Flagpole Plinth (matches STILE_PROP_SOLID at x=27..28, y=24..25)
  const plinthLower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.65, 5.6), whiteColumnMat);
  plinthLower.position.set(quadCenterX, 0.32, quadCenterZ);
  root.add(plinthLower);
  const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 3.4), creamStuccoMat);
  plinthUpper.position.set(quadCenterX, 1.05, quadCenterZ);
  root.add(plinthUpper);

  // Soaring 16.5m Flagpole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 16.5, 8), whiteColumnMat);
  pole.position.set(quadCenterX, 9.5, quadCenterZ);
  root.add(pole);
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), goldMat);
  finialOrb.position.set(quadCenterX, 17.85, quadCenterZ);
  root.add(finialOrb);

  // Philippine National Flag (Blue top, Red bottom, White hoist + Golden Sun!)
  const flagBlue = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.95, 0.08),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.72 })
  );
  flagBlue.position.set(quadCenterX + 2.2, 16.8, quadCenterZ);
  const flagRed = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.95, 0.08),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.72 })
  );
  flagRed.position.set(quadCenterX + 2.2, 15.85, quadCenterZ);
  const flagWhite = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.9, 0.1),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 })
  );
  flagWhite.position.set(quadCenterX + 0.75, 16.32, quadCenterZ);
  const flagSun = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10), goldMat);
  flagSun.rotation.x = Math.PI / 2;
  flagSun.position.set(quadCenterX + 0.65, 16.32, quadCenterZ);
  root.add(flagBlue, flagRed, flagWhite, flagSun);

  // 8 Towering Tropical Acacia Trees (8.5m–10m tall!) shading the 4 campus lawns
  const treeCoords: Array<[number, number, number]> = [
    [18.5, 18.0, 1.0],
    [22.0, 20.0, 0.88],
    [33.5, 18.0, 1.05],
    [37.5, 20.0, 0.92],
    [18.5, 30.5, 1.08],
    [22.2, 33.8, 0.95],
    [33.8, 30.5, 1.02],
    [37.5, 33.8, 0.9],
    [7.0, 42.0, 0.92],
    [15.0, 42.0, 0.96],
    [38.0, 42.5, 0.94],
  ];
  // Brick-Built Stacked LEGO Acacia Trees (cylinder brick trunks + tiered LEGO plate foliage!)
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.56, 4.8, 10);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, woodMat, treeCoords.length);
  const crownBaseGeo = new THREE.BoxGeometry(5.8, 1.5, 5.8);
  const crownTopGeo = new THREE.BoxGeometry(3.8, 1.35, 3.8);
  const crownMat = createLegoPlasticMat('#16a34a', {
    map: textures.grassMap,
    bumpMap: textures.grassBump,
    bumpScale: 0.06,
    roughness: 0.24,
  });
  const crownInst = new THREE.InstancedMesh(crownBaseGeo, crownMat, treeCoords.length);
  const crownTopInst = new THREE.InstancedMesh(crownTopGeo, crownMat, treeCoords.length);
  crownInst.castShadow = !isSoftwareGl;
  crownTopInst.castShadow = !isSoftwareGl;

  treeCoords.forEach(([tx, ty, sc], i) => {
    const x = tx * TILE_M;
    const z = ty * TILE_M;
    dummy.position.set(x, 2.4 * sc, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 5.4 * sc, z);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 6.75 * sc, z);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    crownTopInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  crownTopInst.instanceMatrix.needsUpdate = true;
  root.add(trunkInst, crownInst, crownTopInst);

  // Concrete Student Tambayan Benches lining the Central Quad walkways (0.48m seat height)
  const benchCoords: Array<[number, number, number]> = [
    [25.2, 18.5, Math.PI / 2],
    [30.8, 18.5, Math.PI / 2],
    [25.2, 31.5, Math.PI / 2],
    [30.8, 31.5, Math.PI / 2],
    [20.0, 22.8, 0],
    [36.0, 22.8, 0],
    [20.0, 27.2, 0],
    [36.0, 27.2, 0],
  ];
  const benchMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.78 });
  const benchGeo = new THREE.BoxGeometry(2.4, 0.48, 0.72);
  const benchInst = new THREE.InstancedMesh(benchGeo, benchMat, benchCoords.length);
  benchCoords.forEach(([bx, bz, rotY], i) => {
    dummy.position.set(bx * TILE_M, 0.24, bz * TILE_M);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchInst.setMatrixAt(i, dummy.matrix);
  });
  benchInst.instanceMatrix.needsUpdate = true;
  root.add(benchInst);

  // =========================================================================
  // WING A (WEST): ROOM 201 MAIN LECTURE HALL (TRUE-TO-HUMAN CLASSROOM PROPS)
  // =========================================================================
  // Giant Green Chalkboard along West wall (x = 2.02 * TILE_M, centered at y = 25 * TILE_M)
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.2, 10.5), woodMat);
  boardFrame.position.set(2.08 * TILE_M, 2.15, 25.0 * TILE_M);
  const boardSlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 1.9, 10.0),
    new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.88 })
  );
  boardSlate.position.set(2.12 * TILE_M, 2.15, 25.0 * TILE_M);
  root.add(boardFrame, boardSlate);

  // Room 201 Hanging Corridor Sign above wide archway
  const roomSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.9, 6.2),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45 })
  );
  roomSign.position.set(11.6 * TILE_M, 4.3, 25.0 * TILE_M);
  root.add(roomSign);

  // Raised Wooden Teacher's Dais & Lecture Podium (x=3, y=24..25)
  const dais = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 5.4), lightWoodMat);
  dais.position.set(3.5 * TILE_M, 0.14, 25.0 * TILE_M);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 1.5), woodMat);
  podium.position.set(3.5 * TILE_M, 0.85, 24.5 * TILE_M);
  root.add(dais, podium);

  // Realistic Philippine Wooden Student Armchair Desks (0.76m desk height, 0.46m seat height!)
  const deskRowCoords: Array<[number, number]> = [
    [7.5, 20.5],
    [8.5, 20.5],
    [7.5, 22.5],
    [8.5, 22.5],
    [7.5, 28.5],
    [8.5, 28.5],
    [7.5, 30.5],
    [8.5, 30.5],
  ];
  for (const [dx, dy] of deskRowCoords) {
    const cx = dx * TILE_M;
    const cz = dy * TILE_M;
    // Two side-by-side desks per tile block
    for (const zOff of [-0.65, 0.65]) {
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.92), lightWoodMat);
      deskTop.position.set(cx - 0.15, 0.76, cz + zOff);
      const deskSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), woodMat);
      deskSeat.position.set(cx + 0.32, 0.46, cz + zOff);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.62), woodMat);
      seatBack.position.set(cx + 0.62, 0.7, cz + zOff);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.45, 0.76), darkSlateMat);
      frame.position.set(cx + 0.05, 0.23, cz + zOff);
      root.add(deskTop, deskSeat, seatBack, frame);
    }
  }

  // =========================================================================
  // WING B (NORTH-WEST): REGISTRAR & CASHIER OFFICE COUNTERS & GLASS WINDOWS
  // =========================================================================
  const regCounterLen = 11 * TILE_M;
  const regCounterX = 15.5 * TILE_M;
  const regCounterZ = 5.5 * TILE_M;

  const regBase = new THREE.Mesh(new THREE.BoxGeometry(regCounterLen, 1.08, 1.3), woodMat);
  regBase.position.set(regCounterX, 0.54, regCounterZ);
  const regTop = new THREE.Mesh(new THREE.BoxGeometry(regCounterLen + 0.2, 0.1, 1.5), whiteColumnMat);
  regTop.position.set(regCounterX, 1.12, regCounterZ);
  const regGlass = new THREE.Mesh(new THREE.BoxGeometry(regCounterLen - 0.4, 1.35, 0.12), glassMat);
  regGlass.position.set(regCounterX, 1.85, regCounterZ + 0.45);
  const regHeader = new THREE.Mesh(new THREE.BoxGeometry(regCounterLen, 0.65, 0.45), wainscotMat);
  regHeader.position.set(regCounterX, 2.75, regCounterZ + 0.45);
  root.add(regBase, regTop, regGlass, regHeader);

  // =========================================================================
  // WING C (NORTH-EAST): UNIVERSITY LIBRARY BOOKSHELVES & COMLAB PCS
  // =========================================================================
  const bookColors = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#7c3aed'];
  const buildBookshelf = (cx: number, cz: number, lengthM: number, rotatedY = false) => {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(cx, 0, cz);
    if (rotatedY) shelfGroup.rotation.y = Math.PI / 2;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(lengthM, 2.7, 0.88), woodMat);
    frame.position.y = 1.35;
    shelfGroup.add(frame);

    for (let row = 0; row < 4; row++) {
      const books = new THREE.Mesh(
        new THREE.BoxGeometry(lengthM - 0.35, 0.36, 0.94),
        new THREE.MeshStandardMaterial({
          color: bookColors[(row + Math.round(cx)) % bookColors.length],
          roughness: 0.78,
        })
      );
      books.position.y = 0.48 + row * 0.58;
      shelfGroup.add(books);
    }
    root.add(shelfGroup);
  };

  buildBookshelf(37.0 * TILE_M, 4.5 * TILE_M, 11.4, false);
  buildBookshelf(44.0 * TILE_M, 4.5 * TILE_M, 11.4, false);
  buildBookshelf(46.5 * TILE_M, 7.5 * TILE_M, 8.4, true);

  // ComLab Study Desk + Glowing Monitors (x = 34..35, y = 8)
  const comDesk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.76, 1.35), lightWoodMat);
  comDesk.position.set(35.0 * TILE_M, 0.38, 8.5 * TILE_M);
  root.add(comDesk);
  const monitorScreenMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    emissive: '#38bdf8',
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  for (const mx of [-1.7, 0, 1.7]) {
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.1), monitorScreenMat);
    mon.position.set(35.0 * TILE_M + mx, 1.18, 8.5 * TILE_M);
    root.add(mon);
  }

  // =========================================================================
  // WING D (EAST-NORTH): OPEN-AIR CAMPUS CANTEEN PAVILION & TURO-TURO COUNTER
  // =========================================================================
  const canteenCounterX = 52.5 * TILE_M;
  const canteenCounterZ = 20.5 * TILE_M;
  const canteenCounter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 9 * TILE_M), lightWoodMat);
  canteenCounter.position.set(canteenCounterX, 0.52, canteenCounterZ);
  const sneezeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 8.6 * TILE_M), glassMat);
  sneezeGlass.position.set(canteenCounterX - 0.65, 1.4, canteenCounterZ);
  const canteenBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.85, 14.0),
    new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.5 })
  );
  canteenBanner.position.set(canteenCounterX - 0.5, 3.3, canteenCounterZ);
  root.add(canteenCounter, sneezeGlass, canteenBanner);

  // Canteen Picnic Dining Tables & Attached Benches (0.76m tall)
  const diningTables: Array<[number, number]> = [
    [47.0, 16.5],
    [50.0, 16.5],
    [47.0, 24.5],
    [50.0, 24.5],
  ];
  for (const [tx, ty] of diningTables) {
    const cx = tx * TILE_M;
    const cz = ty * TILE_M;
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 1.25), lightWoodMat);
    top.position.set(cx, 0.76, cz);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.72, 0.9), darkSlateMat);
    legs.position.set(cx, 0.36, cz);
    const benchN = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.44, 0.42), woodMat);
    benchN.position.set(cx, 0.22, cz - 0.95);
    const benchS = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.44, 0.42), woodMat);
    benchS.position.set(cx, 0.22, cz + 0.95);
    root.add(top, legs, benchN, benchS);
  }

  // =========================================================================
  // WING E (EAST-SOUTH): CLASSIC PHILIPPINE CAMPUS BASKETBALL HALF-COURT!
  // =========================================================================
  const courtCenterX = 49.0 * TILE_M;
  const courtNorthZ = 30.2 * TILE_M;
  const whitePaintMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const keyPaintMat = new THREE.MeshBasicMaterial({ color: '#b91c1c' });

  // Painted Crimson Free-Throw Key
  const keyLane = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 11.0), keyPaintMat);
  keyLane.position.set(courtCenterX, 0.06, courtNorthZ + 6.2);
  root.add(keyLane);

  // Crisp White Court Perimeter & Free-Throw Circle Lines
  const baseline = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.05, 0.22), whitePaintMat);
  baseline.position.set(courtCenterX, 0.08, courtNorthZ + 0.6);
  const midcourtLine = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.05, 0.22), whitePaintMat);
  midcourtLine.position.set(courtCenterX, 0.08, 41.2 * TILE_M);
  const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 32.8), whitePaintMat);
  leftSide.position.set(courtCenterX - 12.0, 0.08, 35.8 * TILE_M);
  const rightSide = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 32.8), whitePaintMat);
  rightSide.position.set(courtCenterX + 12.0, 0.08, 35.8 * TILE_M);
  const ftCircle = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.55, 24), whitePaintMat);
  ftCircle.rotation.x = -Math.PI / 2;
  ftCircle.position.set(courtCenterX, 0.09, courtNorthZ + 11.7);
  root.add(baseline, midcourtLine, leftSide, rightSide, ftCircle);

  // Regulation 3.05m Basketball Hoop Stanchion, Clear Acrylic Backboard & Orange Rim!
  const hoopPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.9, 0.45), darkSlateMat);
  hoopPost.position.set(courtCenterX, 1.95, courtNorthZ + 0.15);
  const hoopArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1.8), darkSlateMat);
  hoopArm.position.set(courtCenterX, 3.55, courtNorthZ + 1.0);
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.3, 0.1), glassMat);
  backboard.position.set(courtCenterX, 3.55, courtNorthZ + 1.85);
  const boardRimFrame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.14), whiteColumnMat);
  boardRimFrame.position.set(courtCenterX, 2.9, courtNorthZ + 1.85);
  const orangeRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 6, 16),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 })
  );
  orangeRim.rotation.x = Math.PI / 2;
  orangeRim.position.set(courtCenterX, 3.05, courtNorthZ + 2.25);
  root.add(hoopPost, hoopArm, backboard, boardRimFrame, orangeRim);

  // Concrete Spectator Bleachers along East Sideline (x = 53, y = 33..37)
  for (let tier = 0; tier < 3; tier++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48 + tier * 0.42, 14.5), benchMat);
    step.position.set(53.0 * TILE_M + tier * 0.72, (0.48 + tier * 0.42) * 0.5, 35.5 * TILE_M);
    root.add(step);
  }

  // =========================================================================
  // INTERACTIVE SCHOOL ZONE FLOOR RINGS (ALL 5 CAMPUS ZONES)
  // =========================================================================
  for (const zone of SCHOOL_ZONES) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.75, 24),
      new THREE.MeshBasicMaterial({ color: zone.color, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(zone.interactX * WORLD_SCALE, 0.08, zone.interactY * WORLD_SCALE);
    root.add(ring);
  }

  return root;
}
