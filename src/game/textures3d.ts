import * as THREE from 'three';

export interface ManilaTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  buildingFacadeMap: THREE.CanvasTexture;
  buildingFacadeBump: THREE.CanvasTexture;
  glassTowerMap: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  waterMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureHdPixelTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  // Crisp HD-Pixel look: sharp nearest texels up close + clean mipmap filtering at grazing angles!
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function createManilaTexturePack(anisotropy: number): ManilaTexturePack {
  // 1. HD-Pixel Asphalt Road + Bump (128x128 crisp pixel grain)
  const [aspC, aspCtx] = makeCanvas(128);
  const [aspBumpC, aspBumpCtx] = makeCanvas(128);
  aspCtx.fillStyle = '#282e37';
  aspCtx.fillRect(0, 0, 128, 128);
  aspBumpCtx.fillStyle = '#808080';
  aspBumpCtx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const n = ((x * 37 + y * 91) ^ (x * y)) & 15;
      if (n < 3) {
        aspCtx.fillStyle = '#20262e';
        aspCtx.fillRect(x, y, 2, 2);
        aspBumpCtx.fillStyle = '#686868';
        aspBumpCtx.fillRect(x, y, 2, 2);
      } else if (n > 12) {
        aspCtx.fillStyle = '#343c48';
        aspCtx.fillRect(x, y, 2, 2);
        aspBumpCtx.fillStyle = '#9a9a9a';
        aspBumpCtx.fillRect(x, y, 2, 2);
      }
    }
  }
  // Subtle road seam
  aspCtx.fillStyle = '#1d2229';
  aspCtx.fillRect(0, 62, 128, 2);
  aspCtx.fillRect(62, 0, 2, 128);

  const asphaltMap = configureHdPixelTex(aspC, anisotropy, true, 1, 1);
  const asphaltBump = configureHdPixelTex(aspBumpC, anisotropy, false, 1, 1);

  // 2. HD-Pixel Concrete Sidewalk Pavers (128x128)
  const [swC, swCtx] = makeCanvas(128);
  swCtx.fillStyle = '#6c7684';
  swCtx.fillRect(0, 0, 128, 128);
  for (let py = 0; py < 128; py += 16) {
    for (let px = 0; px < 128; px += 16) {
      const shade = ((px + py) / 16) % 2 === 0 ? '#778290' : '#6f7a88';
      swCtx.fillStyle = shade;
      swCtx.fillRect(px + 1, py + 1, 14, 14);
      swCtx.fillStyle = '#8792a0';
      swCtx.fillRect(px + 1, py + 1, 14, 2);
      swCtx.fillStyle = '#535c68';
      swCtx.fillRect(px, py + 15, 16, 1);
      swCtx.fillRect(px + 15, py, 1, 16);
    }
  }
  const sidewalkMap = configureHdPixelTex(swC, anisotropy, true, 1, 1);

  // 3. HD-Pixel Tropical Grass Turf (128x128)
  const [grC, grCtx] = makeCanvas(128);
  grCtx.fillStyle = '#256b38';
  grCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const h = (x * 19 + y * 53) % 11;
      if (h === 0 || h === 1) {
        grCtx.fillStyle = '#2f8245';
        grCtx.fillRect(x, y, 4, 4);
      } else if (h === 2) {
        grCtx.fillStyle = '#1c562c';
        grCtx.fillRect(x, y, 4, 4);
      } else if (h === 3) {
        grCtx.fillStyle = '#3b9a54';
        grCtx.fillRect(x + 1, y, 2, 4);
      }
    }
  }
  const grassMap = configureHdPixelTex(grC, anisotropy, true, 1, 1);

  // 4. HD-Pixel Manila Concrete Building Window Facade + Bump (128x128)
  const [facC, facCtx] = makeCanvas(128);
  const [facBumpC, facBumpCtx] = makeCanvas(128);
  facCtx.fillStyle = '#d4c9b8';
  facCtx.fillRect(0, 0, 128, 128);
  facBumpCtx.fillStyle = '#909090';
  facBumpCtx.fillRect(0, 0, 128, 128);

  // Story floors (4 floors per tile)
  for (let floor = 0; floor < 4; floor++) {
    const fy = floor * 32;
    // Horizontal concrete ledge
    facCtx.fillStyle = '#b7ab98';
    facCtx.fillRect(0, fy, 128, 4);
    facCtx.fillStyle = '#e7dfd1';
    facCtx.fillRect(0, fy + 4, 128, 2);
    facBumpCtx.fillStyle = '#d0d0d0';
    facBumpCtx.fillRect(0, fy, 128, 5);

    // 4 crisp pixel windows per floor with AC units & sills
    for (let col = 0; col < 4; col++) {
      const wx = col * 32 + 6;
      const wy = fy + 9;
      // Window recess frame
      facCtx.fillStyle = '#334155';
      facCtx.fillRect(wx, wy, 20, 16);
      // Warm interior / blue sky reflection pane
      const lit = (floor * 3 + col * 5) % 4 === 0;
      facCtx.fillStyle = lit ? '#fde68a' : '#475569';
      facCtx.fillRect(wx + 2, wy + 2, 16, 12);
      // Mullion + glass highlight
      facCtx.fillStyle = lit ? '#fef9c3' : '#94a3b8';
      facCtx.fillRect(wx + 3, wy + 3, 5, 4);
      facCtx.fillStyle = '#1e293b';
      facCtx.fillRect(wx + 9, wy + 2, 2, 12);
      // Window sill
      facCtx.fillStyle = '#94a3b8';
      facCtx.fillRect(wx - 1, wy + 16, 22, 2);

      facBumpCtx.fillStyle = '#353535';
      facBumpCtx.fillRect(wx, wy, 20, 16);
    }
  }
  const buildingFacadeMap = configureHdPixelTex(facC, anisotropy, true, 1, 1);
  const buildingFacadeBump = configureHdPixelTex(facBumpC, anisotropy, false, 1, 1);

  // 5. HD-Pixel Makati / BGC Glass Curtain Skyscraper Facade (128x128)
  const [glC, glCtx] = makeCanvas(128);
  glCtx.fillStyle = '#1e293b';
  glCtx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const gx = c * 16 + 1;
      const gy = r * 16 + 1;
      const lit = (r * 7 + c * 13) % 5 === 0;
      glCtx.fillStyle = lit ? '#fef08a' : (r + c) % 2 === 0 ? '#38bdf8' : '#0284c7';
      glCtx.fillRect(gx, gy, 14, 13);
      // Crisp pixel glass reflection streak
      glCtx.fillStyle = lit ? '#ffffff' : '#7dd3fc';
      glCtx.fillRect(gx + 2, gy + 2, 4, 3);
    }
  }
  const glassTowerMap = configureHdPixelTex(glC, anisotropy, true, 1, 1);

  // 6. HD-Pixel Corrugated / Terracotta Roof Texture (128x128)
  const [rfC, rfCtx] = makeCanvas(128);
  rfCtx.fillStyle = '#9a3412';
  rfCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    rfCtx.fillStyle = '#b45309';
    rfCtx.fillRect(0, y, 128, 3);
    rfCtx.fillStyle = '#7c2d12';
    rfCtx.fillRect(0, y + 6, 128, 2);
  }
  const roofTileMap = configureHdPixelTex(rfC, anisotropy, true, 1, 1);

  // 7. HD-Pixel Manila Bay & Pasig River Water Texture (128x128)
  const [wtC, wtCtx] = makeCanvas(128);
  wtCtx.fillStyle = '#0c5c84';
  wtCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 16) {
      const off = (y / 8) % 2 === 0 ? 0 : 8;
      wtCtx.fillStyle = '#0e7490';
      wtCtx.fillRect((x + off) % 128, y, 12, 4);
      if ((x + y) % 32 === 0) {
        wtCtx.fillStyle = '#38bdf8';
        wtCtx.fillRect((x + off + 2) % 128, y + 2, 8, 2);
      }
    }
  }
  const waterMap = configureHdPixelTex(wtC, anisotropy, true, 1, 1);

  // 8. Soft Radial Contact Shadow Disc (64x64)
  const [shC, shCtx] = makeCanvas(64);
  const grad = shCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.3)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 64, 64);
  const contactShadowMap = new THREE.CanvasTexture(shC);
  contactShadowMap.needsUpdate = true;

  return {
    asphaltMap,
    asphaltBump,
    sidewalkMap,
    grassMap,
    buildingFacadeMap,
    buildingFacadeBump,
    glassTowerMap,
    roofTileMap,
    waterMap,
    contactShadowMap,
    dispose() {
      asphaltMap.dispose();
      asphaltBump.dispose();
      sidewalkMap.dispose();
      grassMap.dispose();
      buildingFacadeMap.dispose();
      buildingFacadeBump.dispose();
      glassTowerMap.dispose();
      roofTileMap.dispose();
      waterMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
