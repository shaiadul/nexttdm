import * as THREE from "three";

export interface ArenaTextureSet {
  floorColor: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  panelColor: THREE.CanvasTexture;
  panelBump: THREE.CanvasTexture;
  crateColor: THREE.CanvasTexture;
  hazardColor: THREE.CanvasTexture;
}

let cachedTextures: ArenaTextureSet | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/**
 * Generates high-detail procedural PBR CanvasTextures once and caches them.
 */
export function getArenaTextures(): ArenaTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Tactical Carbon-Slate Floor Color + Bump
  const [fCanvas, fCtx] = makeCanvas(512, 512);
  fCtx.fillStyle = "#111927";
  fCtx.fillRect(0, 0, 512, 512);

  // Subtle surface grit
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 14 + Math.floor(Math.random() * 20);
    fCtx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 18})`;
    fCtx.fillRect(x, y, 2, 2);
  }

  // Primary tile grid & chamfered corners
  fCtx.strokeStyle = "#080d16";
  fCtx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) {
    fCtx.beginPath();
    fCtx.moveTo(i, 0);
    fCtx.lineTo(i, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, i);
    fCtx.lineTo(512, i);
    fCtx.stroke();
  }

  // Inner tech inset & corner bolts
  for (let gx = 0; gx < 512; gx += 128) {
    for (let gy = 0; gy < 512; gy += 128) {
      fCtx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      fCtx.lineWidth = 1.5;
      fCtx.strokeRect(gx + 10, gy + 10, 108, 108);

      fCtx.fillStyle = "rgba(148, 163, 184, 0.25)";
      fCtx.fillRect(gx + 14, gy + 14, 4, 4);
      fCtx.fillRect(gx + 110, gy + 14, 4, 4);
      fCtx.fillRect(gx + 14, gy + 110, 4, 4);
      fCtx.fillRect(gx + 110, gy + 110, 4, 4);
    }
  }

  const [fbCanvas, fbCtx] = makeCanvas(512, 512);
  fbCtx.fillStyle = "#888888";
  fbCtx.fillRect(0, 0, 512, 512);
  fbCtx.strokeStyle = "#222222";
  fbCtx.lineWidth = 6;
  for (let i = 0; i <= 512; i += 128) {
    fbCtx.beginPath();
    fbCtx.moveTo(i, 0);
    fbCtx.lineTo(i, 512);
    fbCtx.stroke();
    fbCtx.beginPath();
    fbCtx.moveTo(0, i);
    fbCtx.lineTo(512, i);
    fbCtx.stroke();
  }

  // 2. Brushed Titanium Sci-Fi Wall Panels
  const [pCanvas, pCtx] = makeCanvas(512, 512);
  const grad = pCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#243247");
  grad.addColorStop(0.5, "#1b2638");
  grad.addColorStop(1, "#141d2c");
  pCtx.fillStyle = grad;
  pCtx.fillRect(0, 0, 512, 512);

  // Horizontal brushed lines
  for (let y = 0; y < 512; y += 3) {
    pCtx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.04)";
    pCtx.fillRect(0, y, 512, 1);
  }
  // Armor plate seams
  pCtx.strokeStyle = "#0b111c";
  pCtx.lineWidth = 6;
  pCtx.strokeRect(4, 4, 504, 248);
  pCtx.strokeRect(4, 260, 504, 248);
  pCtx.beginPath();
  pCtx.moveTo(256, 0);
  pCtx.lineTo(256, 252);
  pCtx.stroke();

  // Vent louvers
  pCtx.fillStyle = "#0b101b";
  for (let i = 0; i < 6; i++) {
    pCtx.fillRect(48 + i * 24, 300, 14, 110);
  }
  // Highlight edge
  pCtx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  pCtx.lineWidth = 2;
  pCtx.strokeRect(10, 10, 236, 236);

  const [pbCanvas, pbCtx] = makeCanvas(512, 512);
  pbCtx.fillStyle = "#909090";
  pbCtx.fillRect(0, 0, 512, 512);
  pbCtx.strokeStyle = "#202020";
  pbCtx.lineWidth = 8;
  pbCtx.strokeRect(4, 4, 504, 248);
  pbCtx.strokeRect(4, 260, 504, 248);
  pbCtx.fillStyle = "#181818";
  for (let i = 0; i < 6; i++) {
    pbCtx.fillRect(48 + i * 24, 300, 14, 110);
  }

  // 3. Tactical Crate / Cover Texture
  const [cCanvas, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = "#293549";
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = "#0f172a";
  cCtx.lineWidth = 14;
  cCtx.strokeRect(7, 7, 242, 242);
  cCtx.fillStyle = "#1e293b";
  cCtx.fillRect(28, 28, 200, 200);
  // Diagonal structural X-brace
  cCtx.strokeStyle = "#334155";
  cCtx.lineWidth = 10;
  cCtx.beginPath();
  cCtx.moveTo(28, 28);
  cCtx.lineTo(228, 228);
  cCtx.moveTo(228, 28);
  cCtx.lineTo(28, 228);
  cCtx.stroke();
  cCtx.fillStyle = "#38bdf8";
  cCtx.fillRect(112, 118, 32, 20);

  // 4. Hazard Stripe Texture
  const [hCanvas, hCtx] = makeCanvas(256, 64);
  hCtx.fillStyle = "#111827";
  hCtx.fillRect(0, 0, 256, 64);
  hCtx.fillStyle = "#f59e0b";
  for (let x = -64; x < 320; x += 44) {
    hCtx.beginPath();
    hCtx.moveTo(x, 64);
    hCtx.lineTo(x + 22, 64);
    hCtx.lineTo(x + 54, 0);
    hCtx.lineTo(x + 32, 0);
    hCtx.closePath();
    hCtx.fill();
  }

  cachedTextures = {
    floorColor: finalizeTexture(fCanvas, 18, 18, true),
    floorBump: finalizeTexture(fbCanvas, 18, 18, false),
    panelColor: finalizeTexture(pCanvas, 2, 1, true),
    panelBump: finalizeTexture(pbCanvas, 2, 1, false),
    crateColor: finalizeTexture(cCanvas, 1, 1, true),
    hazardColor: finalizeTexture(hCanvas, 4, 1, true),
  };

  return cachedTextures;
}
