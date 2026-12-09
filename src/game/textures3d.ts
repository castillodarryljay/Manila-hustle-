import * as THREE from 'three';

export interface ManilaTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  buildingFacadeMap: THREE.CanvasTexture;
  buildingFacadeBump: THREE.CanvasTexture;
  glassTowerMap: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  waterMap: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureLegoTex(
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
  // Smooth glossy injection-molded ABS plastic filtering (no jagged pixelation)
  tex.magFilter = THREE.LinearFilter;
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
  ctx.imageSmoothingEnabled = true;
  return [c, ctx];
}

/**
 * Draws realistic circular injection-molded LEGO baseplate studs onto both
 * an albedo canvas and a matching linear height/bump canvas!
 */
function drawStudGrid(
  colorCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  size: number,
  cells: number,
  baseColor: string,
  studTopColor: string,
  highlightColor: string,
  shadowColor: string,
  seamColor?: string
): void {
  colorCtx.fillStyle = baseColor;
  colorCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#707070';
  bumpCtx.fillRect(0, 0, size, size);

  const cell = size / cells;
  const r = cell * 0.32;

  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const cx = (col + 0.5) * cell;
      const cy = (row + 0.5) * cell;

      // Subtle molded plate grid seam
      if (seamColor) {
        colorCtx.strokeStyle = seamColor;
        colorCtx.lineWidth = 1;
        colorCtx.strokeRect(col * cell + 0.5, row * cell + 0.5, cell - 1, cell - 1);
      }

      // Soft cast drop shadow under each plastic stud
      colorCtx.fillStyle = shadowColor;
      colorCtx.beginPath();
      colorCtx.arc(cx + cell * 0.06, cy + cell * 0.08, r * 1.08, 0, Math.PI * 2);
      colorCtx.fill();

      // Raised stud cylinder body
      colorCtx.fillStyle = studTopColor;
      colorCtx.beginPath();
      colorCtx.arc(cx, cy, r, 0, Math.PI * 2);
      colorCtx.fill();

      // Glossy top-left ABS specular ring highlight
      colorCtx.strokeStyle = highlightColor;
      colorCtx.lineWidth = Math.max(1.2, cell * 0.06);
      colorCtx.beginPath();
      colorCtx.arc(cx, cy, r * 0.84, Math.PI * 0.9, Math.PI * 1.85);
      colorCtx.stroke();

      // Subtle inner molded cap recess
      colorCtx.strokeStyle = shadowColor;
      colorCtx.lineWidth = 1;
      colorCtx.beginPath();
      colorCtx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
      colorCtx.stroke();

      // Matching bump height (bright = raised stud)
      bumpCtx.fillStyle = '#484848';
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
      bumpCtx.fill();

      bumpCtx.fillStyle = '#f2f2f2';
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
      bumpCtx.fill();

      bumpCtx.fillStyle = '#d4d4d4';
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  }
}

export function createManilaTexturePack(anisotropy: number): ManilaTexturePack {
  // 1. Realistic LEGO Dark Bluish Gray Road Baseplate Tiles (smooth driving lanes + beveled plate seams)
  const [aspC, aspCtx] = makeCanvas(256);
  const [aspBumpC, aspBumpCtx] = makeCanvas(256);
  aspCtx.fillStyle = '#373e47';
  aspCtx.fillRect(0, 0, 256, 256);
  aspBumpCtx.fillStyle = '#848484';
  aspBumpCtx.fillRect(0, 0, 256, 256);

  // Smooth LEGO City 2x2 / 4x4 road tile seams with glossy edge bevels
  const tileStep = 64;
  for (let ty = 0; ty < 256; ty += tileStep) {
    for (let tx = 0; tx < 256; tx += tileStep) {
      aspCtx.fillStyle = ((tx + ty) / tileStep) % 2 === 0 ? '#3b424c' : '#353c45';
      aspCtx.fillRect(tx + 2, ty + 2, tileStep - 4, tileStep - 4);
      // Plastic bevel rim
      aspCtx.strokeStyle = 'rgba(255,255,255,0.08)';
      aspCtx.lineWidth = 1.5;
      aspCtx.strokeRect(tx + 2.5, ty + 2.5, tileStep - 5, tileStep - 5);
      // Dark seam groove
      aspCtx.strokeStyle = '#232830';
      aspCtx.lineWidth = 2;
      aspCtx.strokeRect(tx + 1, ty + 1, tileStep - 2, tileStep - 2);

      aspBumpCtx.strokeStyle = '#3c3c3c';
      aspBumpCtx.lineWidth = 3;
      aspBumpCtx.strokeRect(tx + 1, ty + 1, tileStep - 2, tileStep - 2);
    }
  }
  const asphaltMap = configureLegoTex(aspC, anisotropy, true, 1, 1);
  const asphaltBump = configureLegoTex(aspBumpC, anisotropy, false, 1, 1);

  // 2. Realistic LEGO Light Bluish Gray Studded Sidewalk Plate (8x8 studs)
  const [swC, swCtx] = makeCanvas(256);
  const [swBumpC, swBumpCtx] = makeCanvas(256);
  drawStudGrid(
    swCtx,
    swBumpCtx,
    256,
    8,
    '#9aa5b1',
    '#adb8c4',
    'rgba(255,255,255,0.48)',
    'rgba(24,32,44,0.34)',
    'rgba(60,70,84,0.22)'
  );
  const sidewalkMap = configureLegoTex(swC, anisotropy, true, 1, 1);
  const sidewalkBump = configureLegoTex(swBumpC, anisotropy, false, 1, 1);

  // 3. Realistic Classic LEGO Bright Green Studded Baseplate (8x8 studs)
  const [grC, grCtx] = makeCanvas(256);
  const [grBumpC, grBumpCtx] = makeCanvas(256);
  drawStudGrid(
    grCtx,
    grBumpCtx,
    256,
    8,
    '#237841',
    '#2c914f',
    'rgba(187,247,208,0.45)',
    'rgba(10,42,22,0.42)',
    'rgba(16,66,34,0.2)'
  );
  const grassMap = configureLegoTex(grC, anisotropy, true, 1, 1);
  const grassBump = configureLegoTex(grBumpC, anisotropy, false, 1, 1);

  // 4. Realistic LEGO Stacked ABS Brick Masonry Facade + Window Bricks (256x256)
  const [facC, facCtx] = makeCanvas(256);
  const [facBumpC, facBumpCtx] = makeCanvas(256);
  facCtx.fillStyle = '#e7dcc8';
  facCtx.fillRect(0, 0, 256, 256);
  facBumpCtx.fillStyle = '#9a9a9a';
  facBumpCtx.fillRect(0, 0, 256, 256);

  // Draw authentic running-bond LEGO 1x2 & 1x4 plastic brick courses
  const brickH = 16;
  const brickW = 32;
  for (let row = 0; row < 16; row++) {
    const by = row * brickH;
    const stagger = (row % 2) * (brickW / 2);
    for (let x = -brickW; x < 256 + brickW; x += brickW) {
      const bx = x + stagger;
      const shade = ((row * 7 + x) % 3 === 0) ? '#efe6d6' : ((row + x) % 2 === 0 ? '#e6dbc7' : '#ded2bc');
      facCtx.fillStyle = shade;
      facCtx.fillRect(bx + 1, by + 1, brickW - 2, brickH - 2);
      // Top glossy plastic edge catchlight
      facCtx.fillStyle = 'rgba(255,255,255,0.34)';
      facCtx.fillRect(bx + 1, by + 1, brickW - 2, 2);
      // Crisp horizontal + vertical brick seam
      facCtx.strokeStyle = 'rgba(42,36,28,0.36)';
      facCtx.lineWidth = 1.5;
      facCtx.strokeRect(bx + 0.5, by + 0.5, brickW - 1, brickH - 1);

      facBumpCtx.strokeStyle = '#383838';
      facBumpCtx.lineWidth = 2;
      facBumpCtx.strokeRect(bx + 0.5, by + 0.5, brickW - 1, brickH - 1);
      facBumpCtx.fillStyle = '#bcbcbc';
      facBumpCtx.fillRect(bx + 2, by + 2, brickW - 4, 2);
    }
  }

  // Molded LEGO 1x4x3 window frame inserts on 4 floor tiers
  for (let floor = 0; floor < 4; floor++) {
    const fy = floor * 64;
    // White LEGO plate floor trim
    facCtx.fillStyle = '#f8fafc';
    facCtx.fillRect(0, fy, 256, 7);
    facCtx.fillStyle = 'rgba(0,0,0,0.22)';
    facCtx.fillRect(0, fy + 7, 256, 2);
    facBumpCtx.fillStyle = '#e5e5e5';
    facBumpCtx.fillRect(0, fy, 256, 7);

    for (let col = 0; col < 4; col++) {
      const wx = col * 64 + 12;
      const wy = fy + 16;
      // Molded LEGO window frame
      facCtx.fillStyle = '#ffffff';
      facCtx.fillRect(wx - 3, wy - 3, 46, 38);
      facCtx.strokeStyle = '#64748b';
      facCtx.lineWidth = 2;
      facCtx.strokeRect(wx - 3, wy - 3, 46, 38);

      // Trans-clear / warm interior brick glass
      const lit = (floor * 3 + col * 5) % 4 === 0;
      facCtx.fillStyle = lit ? '#fde047' : '#38bdf8';
      facCtx.fillRect(wx + 1, wy + 1, 38, 30);

      // Diagonal plastic window gloss reflection
      facCtx.fillStyle = lit ? 'rgba(255,255,255,0.6)' : 'rgba(224,242,254,0.48)';
      facCtx.beginPath();
      facCtx.moveTo(wx + 3, wy + 2);
      facCtx.lineTo(wx + 18, wy + 2);
      facCtx.lineTo(wx + 6, wy + 28);
      facCtx.lineTo(wx + 2, wy + 28);
      facCtx.closePath();
      facCtx.fill();

      // White plastic window mullions (cross)
      facCtx.fillStyle = '#f1f5f9';
      facCtx.fillRect(wx + 18, wy + 1, 4, 30);
      facCtx.fillRect(wx + 1, wy + 14, 38, 3);

      // Recessed window bump
      facBumpCtx.fillStyle = '#2a2a2a';
      facBumpCtx.fillRect(wx, wy, 40, 32);
    }
  }
  const buildingFacadeMap = configureLegoTex(facC, anisotropy, true, 1, 1);
  const buildingFacadeBump = configureLegoTex(facBumpC, anisotropy, false, 1, 1);

  // 5. Realistic LEGO Trans-Light-Blue Skyscraper Brick Curtain Wall (Makati / BGC)
  const [glC, glCtx] = makeCanvas(256);
  glCtx.fillStyle = '#1e3a5f';
  glCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const gx = c * 32 + 2;
      const gy = r * 32 + 2;
      const lit = (r * 7 + c * 11) % 6 === 0;
      glCtx.fillStyle = lit ? '#fef08a' : (r + c) % 2 === 0 ? '#38bdf8' : '#0ea5e9';
      glCtx.fillRect(gx, gy, 28, 28);
      // Molded transparent brick glossy bevel
      glCtx.fillStyle = 'rgba(255,255,255,0.35)';
      glCtx.fillRect(gx + 2, gy + 2, 24, 5);
      glCtx.fillStyle = 'rgba(255,255,255,0.2)';
      glCtx.fillRect(gx + 2, gy + 2, 5, 22);
      glCtx.strokeStyle = '#0f172a';
      glCtx.lineWidth = 2;
      glCtx.strokeRect(gx - 0.5, gy - 0.5, 29, 29);
    }
  }
  const glassTowerMap = configureLegoTex(glC, anisotropy, true, 1, 1);

  // 6. Realistic LEGO Studded Roof Plate Texture + Bump (8x8 studs)
  const [rfC, rfCtx] = makeCanvas(256);
  const [rfBumpC, rfBumpCtx] = makeCanvas(256);
  drawStudGrid(
    rfCtx,
    rfBumpCtx,
    256,
    8,
    '#b93822',
    '#d1442c',
    'rgba(255,230,210,0.48)',
    'rgba(55,14,8,0.45)',
    'rgba(80,22,12,0.22)'
  );
  const roofTileMap = configureLegoTex(rfC, anisotropy, true, 1, 1);
  const roofTileBump = configureLegoTex(rfBumpC, anisotropy, false, 1, 1);

  // 7. Realistic LEGO Translucent Blue Water Stud Baseplate (Manila Bay & Pasig River!)
  const [wtC, wtCtx] = makeCanvas(256);
  const [wtBumpC, wtBumpCtx] = makeCanvas(256);
  drawStudGrid(
    wtCtx,
    wtBumpCtx,
    256,
    8,
    '#0284c7',
    '#0ea5e9',
    'rgba(224,242,254,0.65)',
    'rgba(7,52,86,0.4)',
    'rgba(12,74,110,0.25)'
  );
  const waterMap = configureLegoTex(wtC, anisotropy, true, 1, 1);
  const waterBump = configureLegoTex(wtBumpC, anisotropy, false, 1, 1);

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
    sidewalkBump,
    grassMap,
    grassBump,
    buildingFacadeMap,
    buildingFacadeBump,
    glassTowerMap,
    roofTileMap,
    roofTileBump,
    waterMap,
    waterBump,
    contactShadowMap,
    dispose() {
      asphaltMap.dispose();
      asphaltBump.dispose();
      sidewalkMap.dispose();
      sidewalkBump.dispose();
      grassMap.dispose();
      grassBump.dispose();
      buildingFacadeMap.dispose();
      buildingFacadeBump.dispose();
      glassTowerMap.dispose();
      roofTileMap.dispose();
      roofTileBump.dispose();
      waterMap.dispose();
      waterBump.dispose();
      contactShadowMap.dispose();
    },
  };
}
