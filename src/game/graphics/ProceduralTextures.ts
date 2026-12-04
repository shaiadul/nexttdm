import * as THREE from "three";

export interface ArenaTextureSet {
  asphaltColor: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  courtyardDecal: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  containerBlueColor: THREE.CanvasTexture;
  containerRedColor: THREE.CanvasTexture;
  containerSandColor: THREE.CanvasTexture;
  containerNormal: THREE.CanvasTexture;
  woodCrateColor: THREE.CanvasTexture;
  woodCrateNormal: THREE.CanvasTexture;
  steelDeckColor: THREE.CanvasTexture;
  hazardColor: THREE.CanvasTexture;
  sandbagColor: THREE.CanvasTexture;
  gunMetalColor: THREE.CanvasTexture;
  gunMetalNormal: THREE.CanvasTexture;
  camoAlphaColor: THREE.CanvasTexture;
  camoOmegaColor: THREE.CanvasTexture;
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

/**
 * Converts a grayscale height canvas into a true RGB tangent-space Normal Map using Sobel gradients.
 */
function heightCanvasToNormalCanvas(
  heightCanvas: HTMLCanvasElement,
  strength = 2.4
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext("2d")!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

function createWeatheredContainerCanvas(
  baseRgb: [number, number, number],
  ribShade: string
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = `rgb(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]})`;
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated vertical ribs with realistic bevel lighting
  for (let x = 0; x < 512; x += 24) {
    const g = ctx.createLinearGradient(x, 0, x + 24, 0);
    g.addColorStop(0, "rgba(255,255,255,0.09)");
    g.addColorStop(0.35, "rgba(0,0,0,0.02)");
    g.addColorStop(0.55, ribShade);
    g.addColorStop(0.9, "rgba(0,0,0,0.28)");
    g.addColorStop(1, "rgba(255,255,255,0.05)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 16, 24, 224);
  }

  // Heavy top/bottom frame rails
  ctx.fillStyle = "rgba(18, 20, 22, 0.52)";
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 240, 512, 16);
  ctx.fillRect(0, 0, 18, 256);
  ctx.fillRect(494, 0, 18, 256);

  // Fine rust streaks & paint chipping
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle =
      Math.random() > 0.55 ? "rgba(24,20,16,0.12)" : "rgba(220,215,205,0.05)";
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  for (let x = 18; x < 492; x += 36) {
    const rust = ctx.createLinearGradient(0, 195, 0, 244);
    rust.addColorStop(0, "rgba(95, 45, 22, 0)");
    rust.addColorStop(1, "rgba(88, 40, 18, 0.55)");
    ctx.fillStyle = rust;
    ctx.fillRect(x, 195, 16, 49);
  }

  // Faded military cargo stencil
  ctx.fillStyle = "rgba(225, 220, 210, 0.34)";
  ctx.font = "bold 18px monospace";
  ctx.fillText("MIL-C7 // 44092", 34, 54);
  ctx.fillStyle = "rgba(180, 130, 45, 0.55)";
  ctx.fillRect(34, 62, 68, 5);
  return canvas;
}

function createCamoCanvas(palette: string[]): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = palette[1 + (i % (palette.length - 1))];
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 10 + Math.random() * 28;
    const h = 6 + Math.random() * 18;
    ctx.fillRect(x, y, w, h);
  }
  // Micro fabric weave
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(0, y, 256, 1);
  }
  return canvas;
}

/**
 * Generates desaturated photorealistic PBR Albedo, Normal, and Roughness CanvasTextures.
 */
export function getArenaTextures(): ArenaTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Real Weathered Asphalt Aggregate (Color, Height->Normal, Roughness)
  const [aCanvas, aCtx] = makeCanvas(512, 512);
  const [ahCanvas, ahCtx] = makeCanvas(512, 512);
  aCtx.fillStyle = "#484845";
  aCtx.fillRect(0, 0, 512, 512);
  ahCtx.fillStyle = "#808080";
  ahCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const sz = Math.random() > 0.85 ? 3 : 2;
    const v = 54 + Math.floor(Math.random() * 42);
    aCtx.fillStyle = `rgb(${v + 2}, ${v + 1}, ${v - 2})`;
    aCtx.fillRect(x, y, sz, sz);

    const hv = 88 + Math.floor(Math.random() * 80);
    ahCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    ahCtx.fillRect(x, y, sz, sz);
  }

  // Subtle dusty patches & expansion cracks (NOT a grid!)
  for (let i = 0; i < 18; i++) {
    const cx = Math.random() * 512;
    const cy = Math.random() * 512;
    const rad = 28 + Math.random() * 64;
    const g = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, "rgba(110, 102, 90, 0.22)");
    g.addColorStop(1, "rgba(110, 102, 90, 0)");
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    aCtx.fill();
  }
  aCtx.strokeStyle = "rgba(28, 28, 26, 0.55)";
  aCtx.lineWidth = 2;
  ahCtx.strokeStyle = "#303030";
  ahCtx.lineWidth = 3;
  // Subtle single slab seam
  aCtx.strokeRect(1, 1, 510, 510);
  ahCtx.strokeRect(1, 1, 510, 510);

  const aNormCanvas = heightCanvasToNormalCanvas(ahCanvas, 2.2);

  // Asphalt specular roughness map
  const [arCanvas, arCtx] = makeCanvas(512, 512);
  arCtx.fillStyle = "#dcdcdc";
  arCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 32; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 20 + Math.random() * 56;
    const g = arCtx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, "rgba(85, 85, 85, 0.7)");
    g.addColorStop(1, "rgba(220, 220, 220, 0)");
    arCtx.fillStyle = g;
    arCtx.beginPath();
    arCtx.arc(px, py, rad, 0, Math.PI * 2);
    arCtx.fill();
  }

  // 2. Sun-Bleached Poured Concrete Walls (Color + Normal)
  const [cCanvas, cCtx] = makeCanvas(512, 512);
  const [chCanvas, chCtx] = makeCanvas(512, 512);
  cCtx.fillStyle = "#8d887e";
  cCtx.fillRect(0, 0, 512, 512);
  chCtx.fillStyle = "#828282";
  chCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 118 + Math.floor(Math.random() * 44);
    cCtx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 8})`;
    cCtx.fillRect(x, y, 2, 2);

    const hv = 105 + Math.floor(Math.random() * 46);
    chCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    chCtx.fillRect(x, y, 2, 2);
  }
  // Rain runoff weathering streaks from top
  for (let x = 0; x < 512; x += 28) {
    const g = cCtx.createLinearGradient(0, 0, 0, 170);
    g.addColorStop(0, "rgba(48, 44, 38, 0.35)");
    g.addColorStop(1, "rgba(48, 44, 38, 0)");
    cCtx.fillStyle = g;
    cCtx.fillRect(x + Math.random() * 12, 0, 10, 170);
  }
  cCtx.strokeStyle = "rgba(52, 48, 44, 0.45)";
  cCtx.lineWidth = 4;
  cCtx.strokeRect(4, 4, 504, 248);
  cCtx.strokeRect(4, 260, 504, 248);
  chCtx.strokeStyle = "#353535";
  chCtx.lineWidth = 5;
  chCtx.strokeRect(4, 4, 504, 248);
  chCtx.strokeRect(4, 260, 504, 248);

  const cNormCanvas = heightCanvasToNormalCanvas(chCanvas, 2.5);

  // 3. Desaturated Real-World Corrugated Containers (Slate Navy, Oxidized Rust, Military Khaki)
  const blueContainer = createWeatheredContainerCanvas(
    [54, 72, 90],
    "rgba(18, 26, 34, 0.48)"
  );
  const redContainer = createWeatheredContainerCanvas(
    [112, 56, 46],
    "rgba(45, 20, 16, 0.48)"
  );
  const sandContainer = createWeatheredContainerCanvas(
    [114, 107, 86],
    "rgba(44, 40, 32, 0.48)"
  );

  const [contHeightCanvas, contHeightCtx] = makeCanvas(512, 256);
  contHeightCtx.fillStyle = "#808080";
  contHeightCtx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 24) {
    contHeightCtx.fillStyle = "#dcdcdc";
    contHeightCtx.fillRect(x, 16, 12, 224);
    contHeightCtx.fillStyle = "#3a3a3a";
    contHeightCtx.fillRect(x + 12, 16, 12, 224);
  }
  const contNormCanvas = heightCanvasToNormalCanvas(contHeightCanvas, 3.0);

  // 4. Weathered Military Timber Supply Crate (Color + Normal)
  const [wCanvas, wCtx] = makeCanvas(256, 256);
  const [whCanvas, whCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = "#7a6144";
  wCtx.fillRect(0, 0, 256, 256);
  whCtx.fillStyle = "#909090";
  whCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = y % 64 === 0 ? "#70593d" : "#806648";
    wCtx.fillRect(0, y, 256, 30);
    wCtx.fillStyle = "#3f301e";
    wCtx.fillRect(0, y + 30, 256, 2);
    whCtx.fillStyle = "#282828";
    whCtx.fillRect(0, y + 30, 256, 2);
  }
  // Subtle wood grain lines
  for (let i = 0; i < 650; i++) {
    wCtx.fillStyle = "rgba(38, 28, 16, 0.14)";
    wCtx.fillRect(Math.random() * 256, Math.random() * 256, 18, 1);
  }
  wCtx.strokeStyle = "#5c462e";
  wCtx.lineWidth = 18;
  wCtx.strokeRect(9, 9, 238, 238);
  wCtx.beginPath();
  wCtx.moveTo(18, 18);
  wCtx.lineTo(238, 238);
  wCtx.stroke();
  const wNormCanvas = heightCanvasToNormalCanvas(whCanvas, 2.2);

  // 5. Industrial Steel Diamond-Plate Deck
  const [sCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = "#484d52";
  sCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    sCtx.fillStyle = "rgba(255,255,255,0.04)";
    sCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  sCtx.fillStyle = "#626870";
  for (let y = 8; y < 256; y += 16) {
    for (let x = 8; x < 256; x += 16) {
      sCtx.fillRect(x - 2, y - 1, 5, 2);
      sCtx.fillRect(x + 6, y + 7, 2, 5);
    }
  }

  // 6. Weathered Industrial Caution Trim
  const [hCanvas, hCtx] = makeCanvas(256, 64);
  hCtx.fillStyle = "#242422";
  hCtx.fillRect(0, 0, 256, 64);
  hCtx.fillStyle = "#b08228";
  for (let x = -64; x < 320; x += 44) {
    hCtx.beginPath();
    hCtx.moveTo(x, 64);
    hCtx.lineTo(x + 22, 64);
    hCtx.lineTo(x + 54, 0);
    hCtx.lineTo(x + 32, 0);
    hCtx.closePath();
    hCtx.fill();
  }
  for (let i = 0; i < 300; i++) {
    hCtx.fillStyle = "rgba(30,28,24,0.28)";
    hCtx.fillRect(Math.random() * 256, Math.random() * 64, 4, 2);
  }

  // 7. Sun-Faded Courtyard Tactical Markings Decal
  const [dCanvas, dCtx] = makeCanvas(1024, 1024);
  dCtx.clearRect(0, 0, 1024, 1024);
  for (let i = 0; i < 75; i++) {
    const ox = 80 + Math.random() * 864;
    const oy = 80 + Math.random() * 864;
    const rad = 14 + Math.random() * 44;
    const g = dCtx.createRadialGradient(ox, oy, 2, ox, oy, rad);
    g.addColorStop(0, "rgba(18, 17, 15, 0.34)");
    g.addColorStop(1, "rgba(18, 17, 15, 0)");
    dCtx.fillStyle = g;
    dCtx.beginPath();
    dCtx.arc(ox, oy, rad, 0, Math.PI * 2);
    dCtx.fill();
  }
  // Faded painted helipad circle
  dCtx.strokeStyle = "rgba(196, 155, 65, 0.36)";
  dCtx.lineWidth = 6;
  dCtx.setLineDash([24, 16]);
  dCtx.beginPath();
  dCtx.arc(512, 512, 130, 0, Math.PI * 2);
  dCtx.stroke();
  dCtx.setLineDash([]);

  dCtx.strokeStyle = "rgba(215, 210, 200, 0.2)";
  dCtx.lineWidth = 4;
  dCtx.beginPath();
  dCtx.arc(512, 512, 104, 0, Math.PI * 2);
  dCtx.stroke();

  // Faded road markings
  dCtx.strokeStyle = "rgba(215, 210, 200, 0.16)";
  dCtx.lineWidth = 4;
  dCtx.setLineDash([22, 22]);
  dCtx.beginPath();
  dCtx.moveTo(235, 110);
  dCtx.lineTo(235, 914);
  dCtx.moveTo(789, 110);
  dCtx.lineTo(789, 914);
  dCtx.stroke();
  dCtx.setLineDash([]);

  dCtx.fillStyle = "rgba(215, 210, 200, 0.14)";
  for (let x = 360; x <= 664; x += 38) {
    dCtx.fillRect(x, 150, 20, 38);
    dCtx.fillRect(x, 836, 20, 38);
  }
  dCtx.fillStyle = "rgba(215, 210, 200, 0.28)";
  dCtx.font = "bold 28px monospace";
  dCtx.textAlign = "center";
  dCtx.fillText("NORTH GATE // A-01", 512, 120);
  dCtx.fillText("SOUTH GATE // O-02", 512, 922);

  // 8. Woven Burlap Sandbag Texture
  const [sbCanvas, sbCtx] = makeCanvas(256, 256);
  sbCtx.fillStyle = "#8f8066";
  sbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    sbCtx.fillStyle = y % 10 === 0 ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.06)";
    sbCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 5) {
    sbCtx.fillStyle = "rgba(0,0,0,0.08)";
    sbCtx.fillRect(x, 0, 2, 256);
  }

  // 9. Brushed Anodized Gunmetal (for Realistic Weapons)
  const [gmCanvas, gmCtx] = makeCanvas(256, 256);
  const [gmhCanvas, gmhCtx] = makeCanvas(256, 256);
  gmCtx.fillStyle = "#22252a";
  gmCtx.fillRect(0, 0, 256, 256);
  gmhCtx.fillStyle = "#808080";
  gmhCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 30 + Math.floor(Math.random() * 14);
    gmCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
    gmCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 3200; i++) {
    const v = 100 + Math.floor(Math.random() * 55);
    gmhCtx.fillStyle = `rgb(${v},${v},${v})`;
    gmhCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 1);
  }
  const gmNormCanvas = heightCanvasToNormalCanvas(gmhCanvas, 1.4);

  // 10. Military BDU Camouflage Uniforms
  const camoAlpha = createCamoCanvas(["#2d3844", "#222a33", "#3d4956", "#1b2128"]);
  const camoOmega = createCamoCanvas(["#6d634c", "#544c3a", "#81765c", "#423c2f"]);

  cachedTextures = {
    asphaltColor: finalizeTexture(aCanvas, 16, 16, true),
    asphaltNormal: finalizeTexture(aNormCanvas, 16, 16, false),
    asphaltRoughness: finalizeTexture(arCanvas, 6, 6, false),
    courtyardDecal: finalizeTexture(dCanvas, 1, 1, true),
    concreteColor: finalizeTexture(cCanvas, 2, 1, true),
    concreteNormal: finalizeTexture(cNormCanvas, 2, 1, false),
    containerBlueColor: finalizeTexture(blueContainer, 1, 1, true),
    containerRedColor: finalizeTexture(redContainer, 1, 1, true),
    containerSandColor: finalizeTexture(sandContainer, 1, 1, true),
    containerNormal: finalizeTexture(contNormCanvas, 1, 1, false),
    woodCrateColor: finalizeTexture(wCanvas, 1, 1, true),
    woodCrateNormal: finalizeTexture(wNormCanvas, 1, 1, false),
    steelDeckColor: finalizeTexture(sCanvas, 4, 4, true),
    hazardColor: finalizeTexture(hCanvas, 4, 1, true),
    sandbagColor: finalizeTexture(sbCanvas, 1, 1, true),
    gunMetalColor: finalizeTexture(gmCanvas, 1, 1, true),
    gunMetalNormal: finalizeTexture(gmNormCanvas, 1, 1, false),
    camoAlphaColor: finalizeTexture(camoAlpha, 1, 1, true),
    camoOmegaColor: finalizeTexture(camoOmega, 1, 1, true),
  };

  return cachedTextures;
}
