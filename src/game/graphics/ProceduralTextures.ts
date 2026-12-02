import * as THREE from "three";

export interface ArenaTextureSet {
  asphaltColor: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  containerBlueColor: THREE.CanvasTexture;
  containerRedColor: THREE.CanvasTexture;
  containerSandColor: THREE.CanvasTexture;
  containerBump: THREE.CanvasTexture;
  woodCrateColor: THREE.CanvasTexture;
  steelDeckColor: THREE.CanvasTexture;
  hazardColor: THREE.CanvasTexture;
}

let cachedTextures: ArenaTextureSet | null = null;

function makeCanvas(
  w: number,
  h: number
): [HTMLCanvasElement, CanvasRenderingContext2D] {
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

function createContainerCanvas(baseHex: string, darkHex: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated steel vertical ribs
  for (let x = 0; x < 512; x += 24) {
    const g = ctx.createLinearGradient(x, 0, x + 24, 0);
    g.addColorStop(0, "rgba(255,255,255,0.12)");
    g.addColorStop(0.45, "rgba(0,0,0,0.02)");
    g.addColorStop(0.55, darkHex);
    g.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 14, 24, 228);
  }

  // Top & bottom structural rails + corner castings
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 240, 512, 16);
  ctx.fillRect(0, 0, 18, 256);
  ctx.fillRect(494, 0, 18, 256);

  // Subtle weathering grit
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)";
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 3, 2);
  }
  return canvas;
}

/**
 * Procedural realistic daylight PBR textures (asphalt, concrete, corrugated containers, wood crates, steel).
 */
export function getArenaTextures(): ArenaTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Weathered Asphalt / Concrete Courtyard Floor
  const [aCanvas, aCtx] = makeCanvas(512, 512);
  aCtx.fillStyle = "#525860";
  aCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 65 + Math.floor(Math.random() * 38);
    aCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
    aCtx.fillRect(x, y, 2, 2);
  }
  // Concrete slab expansion joints
  aCtx.strokeStyle = "rgba(32, 36, 42, 0.55)";
  aCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    aCtx.beginPath();
    aCtx.moveTo(i, 0);
    aCtx.lineTo(i, 512);
    aCtx.stroke();
    aCtx.beginPath();
    aCtx.moveTo(0, i);
    aCtx.lineTo(512, i);
    aCtx.stroke();
  }

  const [abCanvas, abCtx] = makeCanvas(512, 512);
  abCtx.fillStyle = "#808080";
  abCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const v = 100 + Math.floor(Math.random() * 56);
    abCtx.fillStyle = `rgb(${v},${v},${v})`;
    abCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  abCtx.strokeStyle = "#2b2b2b";
  abCtx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) {
    abCtx.beginPath();
    abCtx.moveTo(i, 0);
    abCtx.lineTo(i, 512);
    abCtx.stroke();
    abCtx.beginPath();
    abCtx.moveTo(0, i);
    abCtx.lineTo(512, i);
    abCtx.stroke();
  }

  // 2. Poured Concrete Walls & Jersey Barriers
  const [cCanvas, cCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = "#9aa0a6";
  cCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 135 + Math.floor(Math.random() * 40);
    cCtx.fillStyle = `rgb(${v},${v},${v - 3})`;
    cCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  cCtx.strokeStyle = "rgba(60, 65, 70, 0.45)";
  cCtx.lineWidth = 4;
  cCtx.strokeRect(4, 4, 504, 248);
  cCtx.strokeRect(4, 260, 504, 248);
  // Formwork tie holes
  cCtx.fillStyle = "rgba(50,54,58,0.5)";
  [64, 192, 320, 448].forEach((x) => {
    cCtx.beginPath();
    cCtx.arc(x, 128, 5, 0, Math.PI * 2);
    cCtx.arc(x, 384, 5, 0, Math.PI * 2);
    cCtx.fill();
  });

  const [cbCanvas, cbCtx] = makeCanvas(512, 512);
  cbCtx.fillStyle = "#888888";
  cbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const v = 110 + Math.floor(Math.random() * 40);
    cbCtx.fillStyle = `rgb(${v},${v},${v})`;
    cbCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // 3. Corrugated Shipping Containers (Navy Blue, Rust Red, Olive/Sand)
  const blueContainer = createContainerCanvas("#2c4c6e", "rgba(18, 32, 48, 0.45)");
  const redContainer = createContainerCanvas("#87342c", "rgba(54, 20, 16, 0.45)");
  const sandContainer = createContainerCanvas("#7e7459", "rgba(48, 44, 32, 0.45)");

  const [contBumpCanvas, contBumpCtx] = makeCanvas(512, 256);
  contBumpCtx.fillStyle = "#808080";
  contBumpCtx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 24) {
    contBumpCtx.fillStyle = "#d0d0d0";
    contBumpCtx.fillRect(x, 14, 12, 228);
    contBumpCtx.fillStyle = "#404040";
    contBumpCtx.fillRect(x + 12, 14, 12, 228);
  }

  // 4. Military Timber Supply Crate
  const [wCanvas, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = "#8f6d46";
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = y % 64 === 0 ? "#82613c" : "#96734b";
    wCtx.fillRect(0, y, 256, 30);
    wCtx.fillStyle = "#4d3820";
    wCtx.fillRect(0, y + 30, 256, 2);
  }
  // Wooden outer frame & diagonal plank
  wCtx.strokeStyle = "#694d2e";
  wCtx.lineWidth = 18;
  wCtx.strokeRect(9, 9, 238, 238);
  wCtx.beginPath();
  wCtx.moveTo(18, 18);
  wCtx.lineTo(238, 238);
  wCtx.stroke();

  // 5. Steel Diamond-Plate Bridge Deck
  const [sCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = "#474f59";
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.fillStyle = "#626b77";
  for (let y = 8; y < 256; y += 16) {
    for (let x = 8; x < 256; x += 16) {
      sCtx.fillRect(x - 2, y - 1, 5, 2);
      sCtx.fillRect(x + 6, y + 7, 2, 5);
    }
  }

  // 6. Yellow/Black Safety Stripe
  const [hCanvas, hCtx] = makeCanvas(256, 64);
  hCtx.fillStyle = "#22252a";
  hCtx.fillRect(0, 0, 256, 64);
  hCtx.fillStyle = "#d99b1e";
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
    asphaltColor: finalizeTexture(aCanvas, 18, 18, true),
    asphaltBump: finalizeTexture(abCanvas, 18, 18, false),
    concreteColor: finalizeTexture(cCanvas, 2, 1, true),
    concreteBump: finalizeTexture(cbCanvas, 2, 1, false),
    containerBlueColor: finalizeTexture(blueContainer, 1, 1, true),
    containerRedColor: finalizeTexture(redContainer, 1, 1, true),
    containerSandColor: finalizeTexture(sandContainer, 1, 1, true),
    containerBump: finalizeTexture(contBumpCanvas, 1, 1, false),
    woodCrateColor: finalizeTexture(wCanvas, 1, 1, true),
    steelDeckColor: finalizeTexture(sCanvas, 4, 4, true),
    hazardColor: finalizeTexture(hCanvas, 4, 1, true),
  };

  return cachedTextures;
}
