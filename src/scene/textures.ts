import * as THREE from 'three';
import { formatTemp, formatTempShort, TemperatureUnit } from '../types/settings';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const singleCache = new Map<string, THREE.CanvasTexture>();
const pbrCache = new Map<string, PbrTextureSet>();

function configureTexture(
  canvas: HTMLCanvasElement,
  options?: { repeat?: [number, number]; srgb?: boolean }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 16;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = options?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (options?.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeat[0], options.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [canvas, ctx];
}

/**
 * Converts a grayscale heightmap canvas into a crisp tangent-space NormalMap
 * using a 3x3 Sobel gradient operator for razor-sharp micro-specular highlights.
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const dstImg = outCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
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

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(dstImg, 0, 0);
  return outCanvas;
}

function getOrCreateSingle(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options?: { repeat?: [number, number]; srgb?: boolean }
): THREE.CanvasTexture {
  const hit = singleCache.get(key);
  if (hit) return hit;
  const [canvas, ctx] = makeCanvas(w, h);
  draw(ctx, w, h);
  const tex = configureTexture(canvas, options);
  singleCache.set(key, tex);
  return tex;
}

function getOrCreatePbr(
  key: string,
  w: number,
  h: number,
  draw: (
    albedo: CanvasRenderingContext2D,
    height: CanvasRenderingContext2D,
    rough: CanvasRenderingContext2D,
    w: number,
    h: number
  ) => void,
  options?: { repeat?: [number, number]; normalStrength?: number }
): PbrTextureSet {
  const hit = pbrCache.get(key);
  if (hit) return hit;
  const [cA, ctxA] = makeCanvas(w, h);
  const [cH, ctxH] = makeCanvas(w, h);
  const [cR, ctxR] = makeCanvas(w, h);
  draw(ctxA, ctxH, ctxR, w, h);
  const cN = heightToNormalCanvas(cH, options?.normalStrength ?? 2.2);
  const set: PbrTextureSet = {
    map: configureTexture(cA, { repeat: options?.repeat, srgb: true }),
    normalMap: configureTexture(cN, { repeat: options?.repeat, srgb: false }),
    roughnessMap: configureTexture(cR, { repeat: options?.repeat, srgb: false }),
  };
  pbrCache.set(key, set);
  return set;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** 1024x1024 Anisotropic Brushed Aluminum PBR Set (True Sobel NormalMap) */
export function getBrushedMetalPBR(baseColor = '#8f96a0', dark = false): PbrTextureSet {
  return getOrCreatePbr(
    `pbr-v2-brushed-${baseColor}-${dark}`,
    1024,
    1024,
    (albedo, height, rough, w, h) => {
      albedo.fillStyle = baseColor;
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#808080';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = dark ? '#585858' : '#4a4a4a';
      rough.fillRect(0, 0, w, h);

      for (let y = 0; y < h; y++) {
        const n = hash2(y, 1.3);
        const wave = Math.sin(y * 0.28) * 0.35 + (n - 0.5) * 0.42;
        const aA = Math.abs(wave) * (dark ? 0.045 : 0.065);
        albedo.fillStyle = wave > 0 ? `rgba(255,255,255,${aA})` : `rgba(0,0,0,${aA})`;
        albedo.fillRect(0, y, w, 1);

        const hVal = Math.round(128 + wave * 18);
        height.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        height.fillRect(0, y, w, 1);

        const rVal = Math.round((dark ? 104 : 84) - wave * 14);
        rough.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        rough.fillRect(0, y, w, 1);
      }

      for (let i = 0; i < 240; i++) {
        const y = hash2(i, 4.1) * h;
        const x = hash2(i, 7.9) * w;
        const len = 120 + hash2(i, 11.3) * 420;
        const bright = hash2(i, 19.7) > 0.5;
        albedo.fillStyle = bright ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
        albedo.fillRect(x, y, len, 1.2);
        height.fillStyle = bright ? 'rgba(175,175,175,0.18)' : 'rgba(85,85,85,0.18)';
        height.fillRect(x, y, len, 1.2);
      }
    },
    { repeat: [1, 1], normalStrength: 0.7 }
  );
}

/** 512x512 Silky Smooth Anodized Satin Powder-Coat PBR Set (ZERO sparkle/glitter noise!) */
export function getPowderCoatPBR(baseColor = '#181a1f'): PbrTextureSet {
  return getOrCreatePbr(
    `pbr-v4-satin-powder-${baseColor}`,
    512,
    512,
    (albedo, height, rough, w, h) => {
      albedo.fillStyle = baseColor;
      albedo.fillRect(0, 0, w, h);

      // Smooth low-frequency satin tonal gradient (no per-pixel harsh glitter!)
      const grad = albedo.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, 'rgba(255,255,255,0.018)');
      grad.addColorStop(0.5, 'rgba(0,0,0,0.0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.022)');
      albedo.fillStyle = grad;
      albedo.fillRect(0, 0, w, h);

      // Gentle smooth micro-satin height & roughness using soft bilinear cell blending
      const imgH = height.createImageData(w, h);
      const imgR = rough.createImageData(w, h);
      const cell = 8;
      const gridW = Math.ceil(w / cell) + 1;
      const gridH = Math.ceil(h / cell) + 1;
      const grid = new Float32Array(gridW * gridH);
      for (let gy = 0; gy < gridH; gy++) {
        for (let gx = 0; gx < gridW; gx++) {
          grid[gy * gridW + gx] = hash2(gx % (gridW - 1), gy % (gridH - 1)) - 0.5;
        }
      }

      for (let y = 0; y < h; y++) {
        const gy = Math.floor(y / cell);
        const ty = (y % cell) / cell;
        const sy = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < w; x++) {
          const gx = Math.floor(x / cell);
          const tx = (x % cell) / cell;
          const sx = tx * tx * (3 - 2 * tx);

          const v00 = grid[gy * gridW + gx];
          const v10 = grid[gy * gridW + gx + 1];
          const v01 = grid[(gy + 1) * gridW + gx];
          const v11 = grid[(gy + 1) * gridW + gx + 1];
          const smooth = (v00 * (1 - sx) + v10 * sx) * (1 - sy) + (v01 * (1 - sx) + v11 * sx) * sy;

          const idx = (y * w + x) * 4;
          const b = Math.round(128 + smooth * 14);
          imgH.data[idx] = b;
          imgH.data[idx + 1] = b;
          imgH.data[idx + 2] = b;
          imgH.data[idx + 3] = 255;

          const r = Math.round(142 + smooth * 10);
          imgR.data[idx] = r;
          imgR.data[idx + 1] = r;
          imgR.data[idx + 2] = r;
          imgR.data[idx + 3] = 255;
        }
      }
      height.putImageData(imgH, 0, 0);
      rough.putImageData(imgR, 0, 0);
    },
    { repeat: [2, 2], normalStrength: 0.25 }
  );
}

/** 512x512 Woven Nylon Braided Cable Sleeve PBR Set */
export function getBraidedCablePBR(baseColor = '#16181d'): PbrTextureSet {
  return getOrCreatePbr(
    `pbr-v2-braid-${baseColor}`,
    512,
    512,
    (albedo, height, rough, w, h) => {
      albedo.fillStyle = baseColor;
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#383838';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = '#c8c8c8';
      rough.fillRect(0, 0, w, h);

      const step = 16;
      for (let i = -h; i < w + h; i += step) {
        albedo.strokeStyle = 'rgba(255,255,255,0.09)';
        albedo.lineWidth = 6;
        albedo.beginPath();
        albedo.moveTo(i, 0);
        albedo.lineTo(i + h, h);
        albedo.stroke();

        height.strokeStyle = '#dcdcdc';
        height.lineWidth = 6;
        height.beginPath();
        height.moveTo(i, 0);
        height.lineTo(i + h, h);
        height.stroke();

        rough.strokeStyle = '#888888';
        rough.lineWidth = 5;
        rough.beginPath();
        rough.moveTo(i, 0);
        rough.lineTo(i + h, h);
        rough.stroke();

        albedo.strokeStyle = 'rgba(255,255,255,0.065)';
        albedo.lineWidth = 5.5;
        albedo.beginPath();
        albedo.moveTo(i + h, 0);
        albedo.lineTo(i, h);
        albedo.stroke();

        height.strokeStyle = '#bcbcbc';
        height.lineWidth = 5.5;
        height.beginPath();
        height.moveTo(i + h, 0);
        height.lineTo(i, h);
        height.stroke();
      }
    },
    { repeat: [12, 2], normalStrength: 2.8 }
  );
}

/** 2K Multi-Layer Motherboard PCB PBR Set with exact aspect ratio for ATX / E-ATX / mATX / ITX */
export function getMotherboardPcbPBR(
  pcbColor = '#121418',
  aspectRatio = 1.0
): PbrTextureSet {
  const h = 2048;
  const w = Math.max(1024, Math.round(h * aspectRatio));
  const key = `pbr-v3-pcb-${pcbColor}-${w}x${h}`;
  return getOrCreatePbr(
    key,
    w,
    h,
    (albedo, height, rough, cw, ch) => {
      albedo.fillStyle = pcbColor;
      albedo.fillRect(0, 0, cw, ch);
      height.fillStyle = '#626262';
      height.fillRect(0, 0, cw, ch);
      rough.fillStyle = '#bababa';
      rough.fillRect(0, 0, cw, ch);

      // Subtle FR4 fiberglass micro-weave
      albedo.strokeStyle = 'rgba(255,255,255,0.018)';
      albedo.lineWidth = 1;
      for (let i = 0; i < cw; i += 10) {
        albedo.beginPath();
        albedo.moveTo(i, 0);
        albedo.lineTo(i, ch);
        albedo.stroke();
      }
      for (let i = 0; i < ch; i += 10) {
        albedo.beginPath();
        albedo.moveTo(0, i);
        albedo.lineTo(cw, i);
        albedo.stroke();
      }

      const sx = cw / 2048;
      const drawBus = (
        x0: number,
        y0: number,
        lanes: number,
        len1: number,
        diag: number,
        len2: number
      ) => {
        for (let t = 0; t < lanes; t++) {
          const off = t * 9;
          const trace = (ctx: CanvasRenderingContext2D, style: string, lw: number) => {
            ctx.strokeStyle = style;
            ctx.lineWidth = lw;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(x0 * sx + off, y0);
            ctx.lineTo(x0 * sx + off, y0 + len1);
            ctx.lineTo(x0 * sx + off + diag, y0 + len1 + Math.abs(diag));
            ctx.lineTo(x0 * sx + off + diag, y0 + len1 + Math.abs(diag) + len2);
            ctx.stroke();
          };
          trace(albedo, 'rgba(142, 168, 196, 0.24)', 3);
          trace(height, '#c8c8c8', 3.5);
          trace(rough, '#444444', 3.5);
        }
      };

      for (let b = 0; b < 28; b++) {
        const col = b % 7;
        const row = Math.floor(b / 7);
        drawBus(
          130 + col * 260,
          120 + row * 460,
          6,
          110 + (b % 3) * 40,
          (b % 2 === 0 ? 1 : -1) * 70,
          140
        );
      }

      for (let r = 0; r < 14; r++) {
        const y = 420 + r * 32;
        albedo.strokeStyle = 'rgba(136, 160, 186, 0.18)';
        albedo.lineWidth = 2.5;
        albedo.beginPath();
        albedo.moveTo(cw * 0.47, y);
        albedo.lineTo(cw * 0.67, y);
        albedo.stroke();

        height.strokeStyle = '#b4b4b4';
        height.lineWidth = 3;
        height.beginPath();
        height.moveTo(cw * 0.47, y);
        height.lineTo(cw * 0.67, y);
        height.stroke();
      }

      // Shielded Audio Isolation Trace
      albedo.strokeStyle = 'rgba(206, 162, 82, 0.52)';
      albedo.lineWidth = 5;
      albedo.beginPath();
      albedo.moveTo(cw * 0.11, 1380);
      albedo.lineTo(cw * 0.11, 1980);
      albedo.stroke();

      // Crisp circular gold micro-vias (1:1 aspect ratio -> perfectly round!)
      for (let i = 0; i < 620; i++) {
        const vx = 48 + hash2(i, 3.1) * (cw - 96);
        const vy = 48 + hash2(i, 9.7) * (ch - 96);
        albedo.fillStyle = 'rgba(202, 170, 96, 0.58)';
        albedo.beginPath();
        albedo.arc(vx, vy, 3.6, 0, Math.PI * 2);
        albedo.fill();
        albedo.fillStyle = '#060709';
        albedo.beginPath();
        albedo.arc(vx, vy, 1.5, 0, Math.PI * 2);
        albedo.fill();

        rough.fillStyle = '#262626';
        rough.beginPath();
        rough.arc(vx, vy, 3.6, 0, Math.PI * 2);
        rough.fill();

        height.fillStyle = '#e8e8e8';
        height.beginPath();
        height.arc(vx, vy, 3.6, 0, Math.PI * 2);
        height.fill();
      }

      // 9 Grounded ATX Mounting Screw Pads
      const screwCoords = [
        [68, 68],
        [cw / 2, 68],
        [cw - 68, 68],
        [68, ch / 2],
        [cw / 2, ch / 2],
        [cw - 68, ch / 2],
        [68, ch - 68],
        [cw / 2, ch - 68],
        [cw - 68, ch - 68],
      ];
      for (const [px, py] of screwCoords) {
        albedo.strokeStyle = '#cdd3dd';
        albedo.lineWidth = 6;
        albedo.beginPath();
        albedo.arc(px, py, 22, 0, Math.PI * 2);
        albedo.stroke();
        rough.strokeStyle = '#202020';
        rough.lineWidth = 7;
        rough.beginPath();
        rough.arc(px, py, 22, 0, Math.PI * 2);
        rough.stroke();
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          albedo.fillStyle = '#dae0ea';
          albedo.beginPath();
          albedo.arc(px + Math.cos(ang) * 28, py + Math.sin(ang) * 28, 3.5, 0, Math.PI * 2);
          albedo.fill();
        }
      }

      // Crisp 1:1 Unstretched Silkscreen Labels
      albedo.fillStyle = 'rgba(228, 235, 245, 0.36)';
      albedo.font = '600 26px JetBrains Mono, monospace';
      albedo.fillText('PCIEX16_1  GEN5 x16', cw * 0.14, 1230);
      albedo.fillText('M2_1  HYPER NVME', cw * 0.2, 1020);
      albedo.fillText('DIMM_A1 A2 B1 B2', cw * 0.62, 210);
      albedo.fillText('DIGI+ VRM', cw * 0.28, 175);
      albedo.fillText('COSMOS PCB REV 3.0', cw * 0.14, 1930);
      albedo.font = '500 18px JetBrains Mono, monospace';
      albedo.fillStyle = 'rgba(204, 214, 228, 0.26)';
      albedo.fillText('AUDIO_HD 120dB', cw * 0.14, 1860);
    },
    { normalStrength: 2.4 }
  );
}

/** 1024px Laser-Engraved Satin Nickel CPU IHS PBR Set (aspect-locked for square AM4/AM5 & rectangular LGA1700/1851) */
export function getCpuIhsPBR(
  lines: [string, string, string],
  brand: 'AMD' | 'Intel',
  aspectRatio = 1.0,
  socket = 'AM5'
): PbrTextureSet {
  const h = 1024;
  const w = Math.max(700, Math.round(h * aspectRatio));
  const isAm4 = socket === 'AM4';
  const key = `pbr-v4-cpu-ihs-${brand}-${socket}-${lines.join('|')}-${w}x${h}`;
  return getOrCreatePbr(
    key,
    w,
    h,
    (albedo, height, rough, cw, ch) => {
      const grad = albedo.createLinearGradient(0, 0, cw, ch);
      if (isAm4) {
        // Authentic AMD AM4 satin silver-champagne matte nickel IHS
        grad.addColorStop(0, '#cfd5de');
        grad.addColorStop(0.5, '#e2e7ef');
        grad.addColorStop(1, '#bcc3ce');
      } else if (brand === 'AMD') {
        grad.addColorStop(0, '#c8ced8');
        grad.addColorStop(0.45, '#e4e9f1');
        grad.addColorStop(1, '#aeb6c2');
      } else {
        // Authentic Intel slightly cooler mirror-satin nickel IHS
        grad.addColorStop(0, '#c2cad6');
        grad.addColorStop(0.45, '#e6ecf5');
        grad.addColorStop(1, '#a9b3c2');
      }
      albedo.fillStyle = grad;
      albedo.fillRect(0, 0, cw, ch);

      height.fillStyle = '#848484';
      height.fillRect(0, 0, cw, ch);

      rough.fillStyle = isAm4 ? '#424242' : '#363636';
      rough.fillRect(0, 0, cw, ch);

      for (let y = 0; y < ch; y += 2) {
        const n = hash2(y, 2.7) - 0.5;
        albedo.fillStyle = n > 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.045)';
        albedo.fillRect(0, y, cw, 1.5);
        const hVal = Math.round(132 + n * 22);
        height.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        height.fillRect(0, y, cw, 1.5);
      }

      // Subtle bevel edge border
      albedo.strokeStyle = isAm4 ? 'rgba(85, 92, 105, 0.28)' : 'rgba(72, 79, 92, 0.35)';
      albedo.lineWidth = isAm4 ? 8 : 10;
      albedo.strokeRect(36, 36, cw - 72, ch - 72);
      height.strokeStyle = '#484848';
      height.lineWidth = 10;
      height.strokeRect(36, 36, cw - 72, ch - 72);

      // Pin-1 Gold Corner Alignment Triangle
      albedo.fillStyle = '#ce9f3a';
      albedo.beginPath();
      albedo.moveTo(64, ch - 64);
      albedo.lineTo(132, ch - 64);
      albedo.lineTo(64, ch - 132);
      albedo.closePath();
      albedo.fill();

      const scaleTxt = Math.min(1, cw / 1000);
      const laserText = (
        text: string,
        sizePx: number,
        weight: number,
        family: string,
        x: number,
        y: number,
        color: string,
        align: CanvasTextAlign = 'center'
      ) => {
        const font = `${weight} ${Math.round(sizePx * scaleTxt)}px ${family}`;
        const maxW = cw - 130;
        [
          { ctx: albedo, fill: color },
          { ctx: height, fill: '#424242' },
          { ctx: rough, fill: '#bcbcbc' },
        ].forEach(({ ctx, fill }) => {
          ctx.fillStyle = fill;
          ctx.font = font;
          ctx.textAlign = align;
          ctx.textBaseline = 'middle';
          ctx.fillText(text, x, y, maxW);
        });
      };

      if (isAm4) {
        // Authentic AMD AM4 Ryzen IHS Layout: Giant bold "RYZEN" across upper middle + model + AMD mark!
        laserText('AMD', 46, 700, 'Inter, sans-serif', 110, ch * 0.14, '#242933', 'left');
        // Signature AMD corner arrow block
        albedo.strokeStyle = '#242933';
        albedo.lineWidth = 8;
        albedo.strokeRect(cw - 160, ch * 0.1, 64, 64);

        laserText('RYZEN', 152, 800, 'Inter, sans-serif', cw / 2, ch * 0.37, '#1a1e26');
        laserText(lines[1], 72, 700, 'Inter, sans-serif', cw / 2, ch * 0.56, '#232833');
        laserText(
          `100-000000457  ·  ${lines[2]}`,
          30,
          600,
          'JetBrains Mono, monospace',
          cw / 2,
          ch * 0.69,
          '#3c4352'
        );
        laserText(
          'DIFFUSED IN TAIWAN · MADE IN MALAYSIA',
          24,
          500,
          'JetBrains Mono, monospace',
          cw / 2,
          ch * 0.78,
          '#4c5464'
        );
      } else {
        laserText(lines[0], 64, 700, 'Inter, sans-serif', cw / 2, ch * 0.28, '#23272f');
        laserText(lines[1], 84, 700, 'Inter, sans-serif', cw / 2, ch * 0.46, '#1b1f26');
        laserText(lines[2], 42, 600, 'JetBrains Mono, monospace', cw / 2, ch * 0.61, '#353b46');
        laserText(
          brand === 'AMD' ? 'DIFFUSED IN TAIWAN | 100-000001084' : 'SRN48  X428K912  MALAY',
          26,
          500,
          'JetBrains Mono, monospace',
          cw / 2,
          ch * 0.76,
          '#474e5c'
        );
      }

      // Authentic 2D DataMatrix Square in lower-right corner
      const mx = cw - 178;
      const my = ch - 178;
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const border =
            r === 0 || c === 0 || (r === 9 && c % 2 === 0) || (c === 9 && r % 2 === 0);
          const bit = border || (r * 7 + c * 13) % 3 !== 0;
          if (bit) {
            albedo.fillStyle = '#252932';
            albedo.fillRect(mx + c * 10, my + r * 10, 8, 8);
            rough.fillStyle = '#b6b6b6';
            rough.fillRect(mx + c * 10, my + r * 10, 8, 8);
            height.fillStyle = '#4e4e4e';
            height.fillRect(mx + c * 10, my + r * 10, 8, 8);
          }
        }
      }
    },
    { normalStrength: 1.8 }
  );
}

/** 1024x1024 High-Density Gold LGA Contact Array / AM4 Pin Grid PBR Set */
export function getCpuUndersidePBR(socket: string): PbrTextureSet {
  const isPga = socket === 'AM4';
  return getOrCreatePbr(
    `pbr-v2-cpu-under-${socket}`,
    1024,
    1024,
    (albedo, height, rough, w, h) => {
      albedo.fillStyle = socket.startsWith('AM') ? '#104936' : '#0f394e';
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#3c3c3c';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = '#a8a8a8';
      rough.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const step = isPga ? 20 : 22;
      const padSize = isPga ? 10 : 13;

      for (let x = 44; x < w - 44; x += step) {
        for (let y = 44; y < h - 44; y += step) {
          if (Math.abs(x - cx) < 152 && Math.abs(y - cy) < 176) continue;
          albedo.fillStyle = isPga ? '#eab24b' : '#dfb34a';
          height.fillStyle = '#ededed';
          rough.fillStyle = '#222222';
          if (isPga) {
            for (const ctx of [albedo, height, rough]) {
              ctx.beginPath();
              ctx.arc(x, y, 5.2, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            albedo.fillRect(x, y, padSize, padSize);
            height.fillRect(x, y, padSize, padSize);
            rough.fillRect(x, y, padSize, padSize);
          }
        }
      }

      albedo.fillStyle = '#0c2633';
      albedo.fillRect(cx - 144, cy - 166, 288, 332);

      for (let r = -4; r <= 4; r++) {
        for (let c = -3; c <= 3; c++) {
          const px = cx + c * 38 - 11;
          const py = cy + r * 32 - 6;
          albedo.fillStyle = '#9c783e';
          albedo.fillRect(px, py, 22, 12);
          albedo.fillStyle = '#d4d8e0';
          albedo.fillRect(px, py, 5, 12);
          albedo.fillRect(px + 17, py, 5, 12);
          height.fillStyle = '#ffffff';
          height.fillRect(px, py, 22, 12);
          rough.fillStyle = '#2e2e2e';
          rough.fillRect(px, py, 22, 12);
        }
      }
    },
    { normalStrength: 2.6 }
  );
}

/** 1536x288 Ultra-Crisp GPU Side Nameplate */
export function getGpuSideLabelTexture(
  name: string,
  brand: string,
  accentColor: string
): THREE.CanvasTexture {
  const short = name
    .replace('NVIDIA GeForce ', 'GEFORCE ')
    .replace('AMD Radeon ', 'RADEON ')
    .replace('Intel ', 'INTEL ');
  return getOrCreateSingle(`hd-gpu-label-${short}-${accentColor}`, 1536, 288, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#171a21');
    grad.addColorStop(0.5, '#0f1116');
    grad.addColorStop(1, '#14171d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, w, 1);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(32, 22, w - 64, 2);
    ctx.fillStyle = accentColor;
    ctx.fillRect(32, h - 28, w - 64, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = short.length > 21 ? '700 72px Inter, sans-serif' : '700 84px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(short, 56, h * 0.48, w - 340);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 46px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(brand.toUpperCase(), w - 56, h * 0.48);
  });
}

/** Machined GPU Backplate PBR Set with exact aspect-ratio silkscreen (zero stretching on any GPU length!) */
export function getGpuBackplatePBR(
  brand: string,
  series: string,
  silver = false,
  aspectRatio = 2.4
): PbrTextureSet {
  const h = 512;
  const w = Math.max(768, Math.min(1536, Math.round(h * aspectRatio)));
  return getOrCreatePbr(
    `pbr-v3-gpu-bp-${brand}-${series}-${silver}-${w}x${h}`,
    w,
    h,
    (albedo, height, rough, cw, ch) => {
      albedo.fillStyle = silver ? '#484d58' : '#181b21';
      albedo.fillRect(0, 0, cw, ch);
      height.fillStyle = '#808080';
      height.fillRect(0, 0, cw, ch);
      rough.fillStyle = silver ? '#4a4a4a' : '#5e5e5e';
      rough.fillRect(0, 0, cw, ch);

      for (let y = 0; y < ch; y += 2) {
        const n = hash2(y, 5.1) - 0.5;
        albedo.fillStyle = n > 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
        albedo.fillRect(0, y, cw, 1.5);
        const hv = Math.round(128 + n * 28);
        height.fillStyle = `rgb(${hv},${hv},${hv})`;
        height.fillRect(0, y, cw, 1.5);
      }

      // Diagonal CNC chamfer grooves scaled cleanly
      albedo.strokeStyle = 'rgba(255,255,255,0.1)';
      albedo.lineWidth = 4;
      height.strokeStyle = '#323232';
      height.lineWidth = 6;
      for (const frac of [0.42, 0.445, 0.6]) {
        const gx = cw * frac;
        for (const ctx of [albedo, height]) {
          ctx.beginPath();
          ctx.moveTo(gx, 24);
          ctx.lineTo(gx + 90, ch - 24);
          ctx.stroke();
        }
      }

      // Flow-through vent slats on right side
      const ventStart = cw * 0.67;
      const ventSpan = cw * 0.27;
      const ventCount = 8;
      for (let i = 0; i < ventCount; i++) {
        const vx = ventStart + (i / ventCount) * ventSpan;
        const vw = Math.max(12, ventSpan / ventCount * 0.52);
        albedo.fillStyle = '#060709';
        albedo.fillRect(vx, 72, vw, ch - 144);
        height.fillStyle = '#121212';
        height.fillRect(vx, 72, vw, ch - 144);
        rough.fillStyle = '#e5e5e5';
        rough.fillRect(vx, 72, vw, ch - 144);
      }

      // Perfectly round perimeter screws
      const screws = [
        [34, 34],
        [34, ch - 34],
        [cw / 2, 34],
        [cw / 2, ch - 34],
        [cw - 34, 34],
        [cw - 34, ch - 34],
      ];
      for (const [sx, sy] of screws) {
        albedo.fillStyle = '#a4abb8';
        albedo.beginPath();
        albedo.arc(sx, sy, 9, 0, Math.PI * 2);
        albedo.fill();
        albedo.fillStyle = '#252930';
        albedo.fillRect(sx - 5, sy - 1.2, 10, 2.4);
        albedo.fillRect(sx - 1.2, sy - 5, 2.4, 10);
        rough.fillStyle = '#202020';
        rough.beginPath();
        rough.arc(sx, sy, 9, 0, Math.PI * 2);
        rough.fill();
      }

      albedo.fillStyle = 'rgba(226, 232, 240, 0.38)';
      albedo.font = '700 32px Inter, sans-serif';
      albedo.textAlign = 'left';
      albedo.fillText(`${brand.toUpperCase()}  ${series.toUpperCase()}`, 76, 86);
    },
    { normalStrength: 2.2 }
  );
}

/** 1024x1024 Anti-Aliased Hexagonal Steel Perforation Mesh PBR Set */
export function getHoneycombMeshPBR(dark = true): PbrTextureSet {
  return getOrCreatePbr(
    `pbr-v2-honeycomb-${dark}`,
    1024,
    1024,
    (albedo, height, rough, w, h) => {
      albedo.fillStyle = dark ? '#1c1f26' : '#2d313a';
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#e0e0e0';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = '#5c5c5c';
      rough.fillRect(0, 0, w, h);

      const r = 24;
      const dx = r * 1.78;
      const dy = r * 1.54;

      for (let row = -1; row < h / dy + 2; row++) {
        for (let col = -1; col < w / dx + 2; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx / 2);
          const cy = row * dy;

          albedo.strokeStyle = 'rgba(255,255,255,0.09)';
          albedo.lineWidth = 2;
          albedo.beginPath();
          for (let i = 0; i < 6; i++) {
            const ang = (Math.PI / 3) * i + Math.PI / 6;
            const px = cx + r * 0.8 * Math.cos(ang);
            const py = cy + r * 0.8 * Math.sin(ang);
            if (i === 0) albedo.moveTo(px, py);
            else albedo.lineTo(px, py);
          }
          albedo.closePath();
          albedo.fillStyle = '#030405';
          albedo.fill();
          albedo.stroke();

          for (const [ctx, fill] of [
            [height, '#080808'],
            [rough, '#f0f0f0'],
          ] as const) {
            ctx.fillStyle = fill;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const ang = (Math.PI / 3) * i + Math.PI / 6;
              const px = cx + r * 0.78 * Math.cos(ang);
              const py = cy + r * 0.78 * Math.sin(ang);
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    },
    { repeat: [4, 6], normalStrength: 3.0 }
  );
}

/** 1024x2048 Oiled Walnut Wood Grain PBR Set for Fractal Design North Slats */
export function getWoodPBR(): PbrTextureSet {
  return getOrCreatePbr(
    'pbr-v2-walnut-wood',
    1024,
    2048,
    (albedo, height, rough, w, h) => {
      const grad = albedo.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#4f321d');
      grad.addColorStop(0.28, '#6c4628');
      grad.addColorStop(0.55, '#593820');
      grad.addColorStop(0.82, '#754b2c');
      grad.addColorStop(1, '#462b18');
      albedo.fillStyle = grad;
      albedo.fillRect(0, 0, w, h);

      height.fillStyle = '#808080';
      height.fillRect(0, 0, w, h);

      rough.fillStyle = '#9a9a9a';
      rough.fillRect(0, 0, w, h);

      for (let x = 0; x < w; x += 2) {
        const f1 =
          Math.sin(x * 0.045) * 0.5 +
          Math.sin(x * 0.13 + 1.4) * 0.3 +
          (hash2(x, 2.2) - 0.5) * 0.4;
        const a = Math.abs(f1) * 0.22;
        albedo.fillStyle = f1 > 0 ? `rgba(212, 150, 94, ${a})` : `rgba(26, 12, 4, ${a * 1.15})`;
        albedo.fillRect(x, 0, 2, h);

        const hv = Math.round(128 + f1 * 52);
        height.fillStyle = `rgb(${hv},${hv},${hv})`;
        height.fillRect(x, 0, 2, h);

        const rv = Math.round(154 - f1 * 34);
        rough.fillStyle = `rgb(${rv},${rv},${rv})`;
        rough.fillRect(x, 0, 2, h);
      }

      for (let i = 0; i < 1600; i++) {
        const px = hash2(i, 1.7) * w;
        const py = hash2(i, 5.3) * h;
        const plen = 18 + hash2(i, 8.9) * 95;
        albedo.fillStyle = 'rgba(20, 9, 3, 0.28)';
        albedo.fillRect(px, py, 2.2, plen);
        height.fillStyle = '#2c2c2c';
        height.fillRect(px, py, 2.2, plen);
        rough.fillStyle = '#d8d8d8';
        rough.fillRect(px, py, 2.2, plen);
      }
    },
    { normalStrength: 2.4 }
  );
}

/** 1024x1024 OLED Cooler Temperature LCD (supports °C / °F live & Air vs AIO label!) */
export function getAioLcdTexture(
  cpuName: string,
  tempC: number,
  unit: TemperatureUnit = 'C',
  isAir = false
): THREE.CanvasTexture {
  const key = `hd-v2-aio-lcd-${cpuName}-${tempC}-${unit}-${isAir ? 'air' : 'aio'}`;
  return getOrCreateSingle(key, 1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
    bg.addColorStop(0, '#0d1016');
    bg.addColorStop(1, '#030406');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      const r1 = major ? 442 : 454;
      const r2 = 472;
      ctx.strokeStyle = major ? 'rgba(255,255,255,0.38)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = major ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#1b1f27';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(cx, cy, 404, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 404, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.28);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 44px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CPU PACKAGE', cx, 310);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 220px Inter, sans-serif';
    ctx.fillText(formatTempShort(tempC, unit), cx + 14, 520);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 38px JetBrains Mono, monospace';
    ctx.fillText(
      isAir ? 'AIR COOLING  ·  1450 RPM' : `LIQUID ${formatTemp(31, unit)}  ·  2100 RPM`,
      cx,
      706
    );

    ctx.fillStyle = '#475569';
    ctx.font = '500 30px Inter, sans-serif';
    ctx.fillText(cpuName.slice(0, 22), cx, 774);
  });
}

/** Exact-aspect 4K-Crisp HYTE Y70 Touch Vertical Corner Display (matches 0.84 x 4.34 plane = 1:5.16 -> 640x3304 -> ZERO stretching!) */
export function getHyteTouchScreenTexture(
  cpuShort: string,
  gpuShort: string,
  wattage: number,
  unit: TemperatureUnit = 'C',
  planeAspect = 0.84 / 4.34
): THREE.CanvasTexture {
  const w = 640;
  const h = Math.round(w / planeAspect);
  const key = `hd-v3-hyte-lcd-${cpuShort}-${gpuShort}-${wattage}-${unit}-${w}x${h}`;
  return getOrCreateSingle(key, w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#040507';
    ctx.fillRect(0, 0, cw, ch);

    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, cw - 48, ch - 48);

    // Header
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 56px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('COSMOS PC', 58, 132);

    ctx.fillStyle = '#737373';
    ctx.font = '500 26px JetBrains Mono, monospace';
    ctx.fillText('TELEMETRY  4K  TOUCH', 58, 186);

    ctx.fillStyle = '#262626';
    ctx.fillRect(58, 244, cw - 116, 3);

    // CPU Block (clean, unstretched 1:1 proportions)
    const yCpu = Math.round(ch * 0.14);
    ctx.fillStyle = '#8a8a8a';
    ctx.font = '600 28px JetBrains Mono, monospace';
    ctx.fillText('PROCESSOR', 58, yCpu);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 116px Inter, sans-serif';
    ctx.fillText(formatTemp(46, unit), 58, yCpu + 132);

    ctx.fillStyle = '#a3a3a3';
    ctx.font = '500 28px JetBrains Mono, monospace';
    ctx.fillText(cpuShort.slice(0, 22), 58, yCpu + 206);

    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(58, yCpu + 244, cw - 116, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(58, yCpu + 244, (cw - 116) * 0.42, 12);

    ctx.fillStyle = '#262626';
    ctx.fillRect(58, yCpu + 318, cw - 116, 3);

    // GPU Block
    const yGpu = Math.round(ch * 0.34);
    ctx.fillStyle = '#8a8a8a';
    ctx.font = '600 28px JetBrains Mono, monospace';
    ctx.fillText('GRAPHICS', 58, yGpu);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 116px Inter, sans-serif';
    ctx.fillText(formatTemp(58, unit), 58, yGpu + 132);

    ctx.fillStyle = '#a3a3a3';
    ctx.font = '500 28px JetBrains Mono, monospace';
    ctx.fillText(gpuShort.slice(0, 22), 58, yGpu + 206);

    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(58, yGpu + 244, cw - 116, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(58, yGpu + 244, (cw - 116) * 0.68, 12);

    ctx.fillStyle = '#262626';
    ctx.fillRect(58, yGpu + 318, cw - 116, 3);

    // Power Load Block
    const yPwr = Math.round(ch * 0.54);
    ctx.fillStyle = '#8a8a8a';
    ctx.font = '600 28px JetBrains Mono, monospace';
    ctx.fillText('TOTAL POWER', 58, yPwr);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 108px Inter, sans-serif';
    ctx.fillText(`${wattage} W`, 58, yPwr + 128);

    ctx.fillStyle = '#737373';
    ctx.font = '500 24px JetBrains Mono, monospace';
    ctx.fillText('COOLING  ·  SILENT 980 RPM', 58, yPwr + 196);

    ctx.fillStyle = '#262626';
    ctx.fillRect(58, yPwr + 260, cw - 116, 3);

    // Thermal Curve Bar Graph at bottom
    const yGraphLabel = Math.round(ch * 0.72);
    ctx.fillStyle = '#737373';
    ctx.font = '600 24px JetBrains Mono, monospace';
    ctx.fillText('LOAD HISTORY', 58, yGraphLabel);

    const bars = [0.34, 0.46, 0.41, 0.58, 0.55, 0.72, 0.66, 0.69, 0.57, 0.63, 0.71, 0.64];
    const availW = cw - 116;
    const gap = 14;
    const bw = (availW - gap * (bars.length - 1)) / bars.length;
    const baseLine = ch - 120;
    const maxBarH = Math.min(480, baseLine - yGraphLabel - 90);
    bars.forEach((v, idx) => {
      const bx = 58 + idx * (bw + gap);
      const bh = v * maxBarH;
      ctx.fillStyle = idx === bars.length - 1 ? '#ffffff' : '#333333';
      ctx.fillRect(bx, baseLine - bh, bw, bh);
    });
  });
}

/** 1536x480 Crisp High-DPI M.2 NVMe Label (exact 3.2:1 ratio) */
export function getSsdLabelTexture(
  brand: string,
  name: string,
  iface: string,
  accent: string
): THREE.CanvasTexture {
  return getOrCreateSingle(`hd-ssd-lbl-${name}`, 1536, 480, (ctx, w, h) => {
    ctx.fillStyle = '#0e1015';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 48, h);

    ctx.strokeStyle = '#242832';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 12, w - 60, h - 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px Inter, sans-serif';
    ctx.fillText(brand.toUpperCase(), 108, 152);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 62px JetBrains Mono, monospace';
    ctx.fillText(name.replace(brand, '').trim().slice(0, 26), 108, 276);

    ctx.fillStyle = '#8a94a6';
    ctx.font = '500 48px JetBrains Mono, monospace';
    ctx.fillText(`${iface}  ·  SOLID STATE DRIVE`, 108, 386);

    for (let i = 0; i < 24; i++) {
      const bw = (i * 7) % 3 === 0 ? 8 : 4;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(w - 260 + i * 9, 86, bw, 96);
    }
  });
}

/** 1280x816 Dedicated 2.5" SATA SSD Label (exact 0.88/0.56 = 1.57 ratio -> zero vertical stretch!) */
export function getSata25LabelTexture(
  brand: string,
  name: string,
  iface: string,
  accent: string
): THREE.CanvasTexture {
  return getOrCreateSingle(`hd-sata25-lbl-${name}`, 1280, 816, (ctx, w, h) => {
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 24);

    ctx.strokeStyle = '#242832';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 42, w - 48, h - 66);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 96px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(brand.toUpperCase(), 72, 186);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 54px Inter, sans-serif';
    ctx.fillText(name.replace(brand, '').trim().slice(0, 28), 72, 294);

    ctx.fillStyle = '#8a94a6';
    ctx.font = '500 38px JetBrains Mono, monospace';
    ctx.fillText(`${iface}  ·  2.5" SOLID STATE DRIVE`, 72, 376);

    ctx.fillStyle = '#242832';
    ctx.fillRect(72, 444, w - 144, 3);

    // Subtle geometric accent graphic + barcode
    ctx.fillStyle = accent;
    ctx.fillRect(72, 514, 180, 12);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 30px JetBrains Mono, monospace';
    ctx.fillText('SATA 6 Gb/s   ·   5V DC   ·   V-NAND', 72, 608);

    for (let i = 0; i < 36; i++) {
      const bw = (i * 7) % 3 === 0 ? 8 : 4;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(72 + i * 14, 654, bw, 84);
    }
  });
}

/** 1536x660 Crisp High-DPI PSU Spec Badge */
export function getPsuBadgeTexture(
  brand: string,
  wattage: number,
  efficiency: string
): THREE.CanvasTexture {
  return getOrCreateSingle(`hd-psu-badge-${brand}-${wattage}`, 1536, 660, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#14171d');
    grad.addColorStop(1, '#0d0f13');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#2d323c';
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '700 78px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(brand.toUpperCase(), 96, 186);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 204px Inter, sans-serif';
    ctx.fillText(`${wattage}W`, 96, 444);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 62px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(efficiency.toUpperCase(), w - 96, 186);

    ctx.fillStyle = '#71717a';
    ctx.font = '500 50px JetBrains Mono, monospace';
    ctx.fillText('ATX 3.1 / PCIE 5.1', w - 96, 444);

    ctx.fillStyle = '#3f4552';
    ctx.fillRect(96, 540, w - 192, 4);
  });
}

/** 1056x1024 Aspect-Locked 3.5" HDD Manufacturer Spec Label (exact 1.03 ratio matching 0.823 x 0.796 -> zero stretch!) */
export function getHddLabelTexture(
  brand: string,
  name: string,
  capacityGb: number,
  rpm: number,
  cacheMb: number,
  accent: string
): THREE.CanvasTexture {
  const capLabel = capacityGb >= 1000 ? `${capacityGb / 1000} TB` : `${capacityGb} GB`;
  return getOrCreateSingle(`hd-v3-hdd-lbl-${name}`, 1056, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, w, 240);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 220, w, 22);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 78px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(brand.toUpperCase(), 54, 152);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 88px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(capLabel, w - 54, 156);

    ctx.fillStyle = '#0f1218';
    ctx.font = '700 46px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(name.replace('3.5" HDD', '').trim(), 54, 348);

    ctx.fillStyle = '#475569';
    ctx.font = '600 32px JetBrains Mono, monospace';
    ctx.fillText(`SATA 6 Gb/s · ${rpm} RPM · ${cacheMb} MB`, 54, 424);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(54, 480, w - 108, 4);

    ctx.fillStyle = '#334155';
    ctx.font = '500 24px JetBrains Mono, monospace';
    ctx.fillText('S/N: WCC7K49281A4   P/N: 2H4001-302', 54, 556);
    ctx.fillText('DO NOT COVER BREATHER HOLE · 5V/12V', 54, 608);

    for (let i = 0; i < 42; i++) {
      const bw = (i * 11 + 3) % 4 === 0 ? 10 : (i * 5) % 2 === 0 ? 5 : 3;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(54 + i * 16, 686, bw, 146);
    }

    const qx = w - 230;
    const qy = 678;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        if (r === 0 || c === 0 || (r * 7 + c * 11) % 3 !== 0) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(qx + c * 16, qy + r * 16, 13, 13);
        }
      }
    }

    ctx.fillStyle = '#64748b';
    ctx.font = '600 24px JetBrains Mono, monospace';
    ctx.fillText('3.5-INCH DESKTOP / ENTERPRISE DRIVE', 54, 942);
  });
}

/**
 * 640x1920 (exact 1:3 aspect) Photorealistic Anodized Flagship Motherboard Rear I/O Shield PBR Set
 * Features authentic metallic EMI port bezels, inner contact wafers, RJ45 gold pins,
 * DisplayPort/HDMI cutouts, USB-C oval jacks, optical S/PDIF, 5 gold-rimmed audio jacks & laser legends.
 */
export function getRearIoShieldPBR(): PbrTextureSet {
  return getOrCreatePbr(
    'pbr-v4-rear-io-shield-640x1920',
    640,
    1920,
    (albedo, height, rough, w, h) => {
      // Dark brushed anodized aluminum baseplate
      albedo.fillStyle = '#181c24';
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#7c7c7c';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = '#686868';
      rough.fillRect(0, 0, w, h);

      // Fine vertical brushed aluminum grain
      for (let x = 0; x < w; x += 2) {
        const n = hash2(x, 2.7) - 0.5;
        albedo.fillStyle = n > 0 ? `rgba(255,255,255,${n * 0.05})` : `rgba(0,0,0,${-n * 0.06})`;
        albedo.fillRect(x, 0, 2, h);
        const hv = Math.round(124 + n * 24);
        height.fillStyle = `rgb(${hv},${hv},${hv})`;
        height.fillRect(x, 0, 2, h);
      }

      // Outer stamped stainless EMI perimeter flange
      albedo.strokeStyle = '#9aa3b2';
      albedo.lineWidth = 14;
      albedo.strokeRect(10, 10, w - 20, h - 20);
      height.strokeStyle = '#e4e4e4';
      height.lineWidth = 14;
      height.strokeRect(10, 10, w - 20, h - 20);
      rough.strokeStyle = '#282828';
      rough.lineWidth = 14;
      rough.strokeRect(10, 10, w - 20, h - 20);

      // Subtle inner hairline laser-etched frame
      albedo.strokeStyle = 'rgba(200,210,224,0.22)';
      albedo.lineWidth = 2;
      albedo.strokeRect(32, 32, w - 64, h - 64);

      const drawLabel = (text: string, x: number, y: number, align: CanvasTextAlign = 'left') => {
        albedo.fillStyle = '#aeb6c4';
        albedo.font = '600 18px JetBrains Mono, monospace';
        albedo.textAlign = align;
        albedo.fillText(text, x, y);
      };

      // Helper: realistic recessed metallic USB-A port with thin colored tongue (NOT a flat solid square!)
      const drawUsbA = (x: number, y: number, pw: number, ph: number, tongueColor: string) => {
        // Raised brushed stainless outer shell
        albedo.fillStyle = '#adb6c4';
        albedo.fillRect(x, y, pw, ph);
        height.fillStyle = '#e8e8e8';
        height.fillRect(x, y, pw, ph);
        rough.fillStyle = '#262626';
        rough.fillRect(x, y, pw, ph);

        // Deep dark recessed port interior cavity
        albedo.fillStyle = '#060709';
        albedo.fillRect(x + 8, y + 8, pw - 16, ph - 16);
        height.fillStyle = '#181818';
        height.fillRect(x + 8, y + 8, pw - 16, ph - 16);
        rough.fillStyle = '#d0d0d0';
        rough.fillRect(x + 8, y + 8, pw - 16, ph - 16);

        // Thin horizontal plastic contact wafer (only 28% of height!)
        const waferH = Math.max(10, Math.round((ph - 16) * 0.28));
        albedo.fillStyle = tongueColor;
        albedo.fillRect(x + 12, y + 11, pw - 24, waferH);
        // Tiny gold contact pins on wafer underside
        albedo.fillStyle = '#ddb84f';
        for (let p = 0; p < 4; p++) {
          albedo.fillRect(x + 22 + p * ((pw - 52) / 3), y + 11 + waferH, 10, 4);
        }
        // Metallic top spring-tab glint
        albedo.fillStyle = '#dce2ec';
        albedo.fillRect(x + pw * 0.28, y + 2, pw * 0.44, 4);
      };

      // Helper: realistic oval USB-C port
      const drawUsbC = (cx: number, cy: number, pw: number, ph: number) => {
        const r = ph / 2;
        const drawPill = (ctx: CanvasRenderingContext2D, x0: number, y0: number, w0: number, h0: number, rad: number) => {
          ctx.beginPath();
          ctx.moveTo(x0 + rad, y0);
          ctx.lineTo(x0 + w0 - rad, y0);
          ctx.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, rad);
          ctx.arcTo(x0 + w0, y0 + h0, x0 + w0 - rad, y0 + h0, rad);
          ctx.lineTo(x0 + rad, y0 + h0);
          ctx.arcTo(x0, y0 + h0, x0, y0, rad);
          ctx.arcTo(x0, y0, x0 + rad, y0, rad);
          ctx.closePath();
          ctx.fill();
        };
        albedo.fillStyle = '#b6bfce';
        drawPill(albedo, cx - pw / 2, cy - ph / 2, pw, ph, r);
        height.fillStyle = '#e4e4e4';
        drawPill(height, cx - pw / 2, cy - ph / 2, pw, ph, r);
        rough.fillStyle = '#242424';
        drawPill(rough, cx - pw / 2, cy - ph / 2, pw, ph, r);

        albedo.fillStyle = '#050608';
        drawPill(albedo, cx - pw / 2 + 6, cy - ph / 2 + 6, pw - 12, ph - 12, r - 6);
        height.fillStyle = '#181818';
        drawPill(height, cx - pw / 2 + 6, cy - ph / 2 + 6, pw - 12, ph - 12, r - 6);

        // Ultra-thin dark-silver center PCB tongue inside Type-C cavity
        albedo.fillStyle = '#64748b';
        albedo.fillRect(cx - pw / 2 + 14, cy - 3, pw - 28, 6);
      };

      // === 1. Top Service Zone: CLR CMOS & BIOS FLBK tactile buttons ===
      drawLabel('CLR CMOS', 110, 92, 'center');
      drawLabel('BIOS FLBK', 310, 92, 'center');
      for (const bx of [110, 310]) {
        albedo.fillStyle = '#8b93a2';
        albedo.beginPath();
        albedo.arc(bx, 134, 28, 0, Math.PI * 2);
        albedo.fill();
        albedo.fillStyle = '#161920';
        albedo.beginPath();
        albedo.arc(bx, 134, 21, 0, Math.PI * 2);
        albedo.fill();
        height.fillStyle = '#dcdcdc';
        height.beginPath();
        height.arc(bx, 134, 26, 0, Math.PI * 2);
        height.fill();
      }
      // Subtle ROG/COSMOS laser badge on top right
      drawLabel('COSMOS', 575, 118, 'right');
      drawLabel('SERIES I/O', 575, 142, 'right');

      // === 2. Video Outputs: HDMI 2.1 + DisplayPort 2.1 ===
      drawLabel('HDMI 2.1', 72, 224);
      drawLabel('DP 2.1', 350, 224);
      // HDMI notched bezel
      albedo.fillStyle = '#b4bdc9';
      albedo.fillRect(72, 240, 220, 74);
      albedo.fillStyle = '#060709';
      albedo.fillRect(82, 250, 200, 54);
      albedo.fillStyle = '#d4af37';
      albedo.fillRect(98, 272, 168, 8);
      height.fillStyle = '#e0e0e0';
      height.fillRect(72, 240, 220, 74);
      height.fillStyle = '#1a1a1a';
      height.fillRect(82, 250, 200, 54);

      // DisplayPort bezel
      albedo.fillStyle = '#b4bdc9';
      albedo.fillRect(344, 240, 224, 74);
      albedo.fillStyle = '#060709';
      albedo.fillRect(354, 250, 204, 54);
      albedo.fillStyle = '#d4af37';
      albedo.fillRect(370, 272, 172, 8);
      height.fillStyle = '#e0e0e0';
      height.fillRect(344, 240, 224, 74);
      height.fillStyle = '#1a1a1a';
      height.fillRect(354, 250, 204, 54);

      // === 3. USB 3.2 Gen 1 (Blue Tongue) + USB4 Type-C (40G) ===
      drawLabel('USB 5Gbps', 72, 378);
      drawLabel('USB4 40G', 456, 378, 'center');
      drawUsbA(72, 396, 224, 74, '#2563eb');
      drawUsbA(72, 488, 224, 74, '#2563eb');
      drawUsbC(456, 434, 152, 52);
      drawUsbC(456, 524, 152, 52);

      // === 4. Quad USB 3.2 Gen 2 (10Gbps Crimson Red Tongues) ===
      drawLabel('USB 10Gbps · HIGH-SPEED', 72, 628);
      drawUsbA(72, 646, 224, 74, '#dc2626');
      drawUsbA(344, 646, 224, 74, '#dc2626');
      drawUsbA(72, 740, 224, 74, '#dc2626');
      drawUsbA(344, 740, 224, 74, '#dc2626');

      // === 5. Dual USB 10G + 2.5G RJ45 Ethernet Port ===
      drawLabel('USB 10Gbps', 72, 882);
      drawLabel('2.5G LAN', 456, 882, 'center');
      drawUsbA(72, 900, 224, 74, '#0ea5e9');
      drawUsbA(72, 994, 224, 74, '#0ea5e9');

      // RJ45 Metallic Ethernet Jack with 8 gold spring pins + link LEDs
      const lx = 348;
      const ly = 900;
      const lw = 216;
      const lh = 168;
      albedo.fillStyle = '#b6bfce';
      albedo.fillRect(lx, ly, lw, lh);
      height.fillStyle = '#eaeaea';
      height.fillRect(lx, ly, lw, lh);
      rough.fillStyle = '#242424';
      rough.fillRect(lx, ly, lw, lh);

      albedo.fillStyle = '#060709';
      albedo.fillRect(lx + 16, ly + 22, lw - 32, lh - 38);
      albedo.fillRect(lx + 68, ly + 8, lw - 136, 24);
      height.fillStyle = '#141414';
      height.fillRect(lx + 16, ly + 22, lw - 32, lh - 38);

      // 8 fine vertical gold contact pins inside RJ45
      albedo.fillStyle = '#e2b84c';
      for (let p = 0; p < 8; p++) {
        albedo.fillRect(lx + 34 + p * 20, ly + lh - 46, 8, 26);
      }
      // Link & activity LED micro-windows
      albedo.fillStyle = '#22c55e';
      albedo.fillRect(lx + 16, ly + 8, 22, 11);
      albedo.fillStyle = '#f59e0b';
      albedo.fillRect(lx + lw - 38, ly + 8, 22, 11);

      // === 6. USB-C 20Gbps + Dual Wi-Fi 7 SMA Antenna Base Zone ===
      drawLabel('USB 20G', 184, 1140, 'center');
      drawLabel('Wi-Fi 7 · 6E', 456, 1140, 'center');
      drawUsbC(184, 1196, 158, 54);
      drawUsbA(72, 1258, 224, 72, '#dc2626');

      // Dual gold hex nut seats for 3D SMA coaxial connectors
      for (const sy of [1192, 1292]) {
        albedo.fillStyle = '#d8ae44';
        albedo.beginPath();
        albedo.arc(456, sy, 36, 0, Math.PI * 2);
        albedo.fill();
        albedo.fillStyle = '#181a20';
        albedo.beginPath();
        albedo.arc(456, sy, 18, 0, Math.PI * 2);
        albedo.fill();
        albedo.fillStyle = '#f3d06b';
        albedo.beginPath();
        albedo.arc(456, sy, 6, 0, Math.PI * 2);
        albedo.fill();
        height.fillStyle = '#f0f0f0';
        height.beginPath();
        height.arc(456, sy, 36, 0, Math.PI * 2);
        height.fill();
      }

      // === 7. Optical S/PDIF + 5 Gold-Plated 3.5mm Audio Jacks ===
      albedo.strokeStyle = 'rgba(200,210,224,0.18)';
      albedo.lineWidth = 2;
      albedo.beginPath();
      albedo.moveTo(54, 1384);
      albedo.lineTo(w - 54, 1384);
      albedo.stroke();

      drawLabel('S/PDIF OUT', 162, 1432, 'center');
      drawLabel('7.1 HD AUDIO', 454, 1432, 'center');

      // Optical TOSLINK port
      albedo.fillStyle = '#adb6c4';
      albedo.fillRect(102, 1464, 120, 110);
      albedo.fillStyle = '#090a0d';
      albedo.fillRect(116, 1478, 92, 82);
      albedo.fillStyle = '#1e222b';
      albedo.fillRect(126, 1492, 72, 54);
      height.fillStyle = '#dcdcdc';
      height.fillRect(102, 1464, 120, 110);
      height.fillStyle = '#181818';
      height.fillRect(116, 1478, 92, 82);

      // 5 Realistic Gold-Rimmed 3.5mm Audio Jacks
      const jacks = [
        { x: 374, y: 1500, ring: '#38bdf8', lbl: 'IN' },
        { x: 518, y: 1500, ring: '#22c55e', lbl: 'OUT' },
        { x: 374, y: 1646, ring: '#ec4899', lbl: 'MIC' },
        { x: 518, y: 1646, ring: '#f97316', lbl: 'C/SUB' },
        { x: 162, y: 1682, ring: '#475569', lbl: 'REAR' },
      ];
      for (const j of jacks) {
        // Color-coded plastic collar
        albedo.fillStyle = j.ring;
        albedo.beginPath();
        albedo.arc(j.x, j.y, 44, 0, Math.PI * 2);
        albedo.fill();
        // Gold-plated 3.5mm metal sleeve ring
        albedo.fillStyle = '#e0b548';
        albedo.beginPath();
        albedo.arc(j.x, j.y, 32, 0, Math.PI * 2);
        albedo.fill();
        // Deep dark circular jack bore
        albedo.fillStyle = '#050608';
        albedo.beginPath();
        albedo.arc(j.x, j.y, 19, 0, Math.PI * 2);
        albedo.fill();

        height.fillStyle = '#e8e8e8';
        height.beginPath();
        height.arc(j.x, j.y, 42, 0, Math.PI * 2);
        height.fill();
        height.fillStyle = '#101010';
        height.beginPath();
        height.arc(j.x, j.y, 20, 0, Math.PI * 2);
        height.fill();

        rough.fillStyle = '#242424';
        rough.beginPath();
        rough.arc(j.x, j.y, 32, 0, Math.PI * 2);
        rough.fill();

        drawLabel(j.lbl, j.x, j.y + 66, 'center');
      }
    },
    { normalStrength: 2.2 }
  );
}

/**
 * 1024x1024 True Alpha-Cutout Stamped Hexagonal Steel Rear Fan Grille!
 * Punched transparent hex holes let you literally see the spinning 9-blade fan
 * and RGB halo glowing right through the rear steel grille!
 */
export function getRearFanGrilleAlphaTexture(): THREE.CanvasTexture {
  return getOrCreateSingle('hd-v4-rear-fan-grille-alpha-1024', 1024, 1024, (ctx, w, h) => {
    // Clean gunmetal stamped steel grille plate
    ctx.fillStyle = '#262b35';
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic diagonal sheen
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.01)');
    grad.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Crisp outer stamped recess border
    ctx.strokeStyle = '#485060';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Punch REAL transparent hexagonal airflow cutouts inside circular fan aperture!
    const cx = w / 2;
    const cy = h / 2;
    const apertureR = w * 0.435;
    const hexR = 24;
    const dx = hexR * 1.88;
    const dy = hexR * 1.62;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000000';
    for (let row = -18; row <= 18; row++) {
      for (let col = -18; col <= 18; col++) {
        const hx = cx + col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
        const hy = cy + row * dy;
        const dist = Math.hypot(hx - cx, hy - cy);
        if (dist + hexR * 0.82 < apertureR) {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k + Math.PI / 6;
            const px = hx + Math.cos(ang) * (hexR * 0.84);
            const py = hy + Math.sin(ang) * (hexR * 0.84);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Crisp circular stamped rim around the hex vent opening
    ctx.strokeStyle = '#4f5869';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, apertureR, 0, Math.PI * 2);
    ctx.stroke();

    // 4 Authentic Slotted Oval Fan-Screw Adjustment Tracks in Corners
    const corners = [
      [88, 104],
      [w - 88, 104],
      [88, h - 104],
      [w - 88, h - 104],
    ];
    for (const [sx, sy] of corners) {
      ctx.fillStyle = '#090a0d';
      ctx.beginPath();
      ctx.roundRect(sx - 18, sy - 46, 36, 92, 18);
      ctx.fill();
      ctx.strokeStyle = '#5c6678';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  });
}

/**
 * 1024x1280 Photorealistic 7-Slot Rear PCIe Expansion Bay + Brushed GPU I/O Bracket PBR Set
 */
export function getRearPcieBayPBR(): PbrTextureSet {
  return getOrCreatePbr(
    'pbr-v4-rear-pcie-bay-1024x1280',
    1024,
    1280,
    (albedo, height, rough, w, h) => {
      // Deep stamped chassis steel recess
      albedo.fillStyle = '#0f1217';
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#282828';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = '#909090';
      rough.fillRect(0, 0, w, h);

      // Outer stamped bezel frame
      albedo.strokeStyle = '#383f4d';
      albedo.lineWidth = 18;
      albedo.strokeRect(12, 12, w - 24, h - 24);
      height.strokeStyle = '#c8c8c8';
      height.strokeRect(12, 12, w - 24, h - 24);

      const slots = 7;
      const marginTop = 58;
      const slotPitch = (h - marginTop * 2) / slots;

      for (let i = 0; i < slots; i++) {
        const y = marginTop + i * slotPitch;
        const sh = slotPitch - 24;
        const isGpuSlot = i === 1 || i === 2;

        // Horizontal expansion bracket bar
        albedo.fillStyle = isGpuSlot ? '#b6bfcd' : '#252a34';
        albedo.fillRect(46, y, w - 156, sh);
        height.fillStyle = isGpuSlot ? '#eaeaea' : '#a8a8a8';
        height.fillRect(46, y, w - 156, sh);
        rough.fillStyle = isGpuSlot ? '#282828' : '#585858';
        rough.fillRect(46, y, w - 156, sh);

        // Metallic bevel highlight along top edge of each bracket
        albedo.fillStyle = isGpuSlot ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.12)';
        albedo.fillRect(46, y, w - 156, 6);

        if (i === 1) {
          // Active GPU Primary I/O Row: 3x DisplayPort 2.1 + 1x HDMI 2.1
          const ports = [
            { x: 96, label: 'DP' },
            { x: 274, label: 'DP' },
            { x: 452, label: 'HDMI' },
            { x: 630, label: 'DP' },
          ];
          for (const p of ports) {
            // Outer EMI collar
            albedo.fillStyle = '#8b94a4';
            albedo.fillRect(p.x - 6, y + 26, 134, sh - 52);
            // Dark recessed port well
            albedo.fillStyle = '#060709';
            albedo.fillRect(p.x, y + 32, 122, sh - 64);
            height.fillStyle = '#141414';
            height.fillRect(p.x, y + 32, 122, sh - 64);
            // Gold inner contact wafer
            albedo.fillStyle = '#e0b548';
            albedo.fillRect(p.x + 14, y + sh / 2 - 4, 94, 8);
            // Crisp laser-etched label above port
            albedo.fillStyle = '#1e2430';
            albedo.font = '700 18px JetBrains Mono, monospace';
            albedo.textAlign = 'center';
            albedo.fillText(p.label, p.x + 61, y + 21);
          }
        } else {
          // Stamped Airflow Vent Cutouts (clean stadium/hex slots!)
          const ventCols = isGpuSlot ? 8 : 6;
          const vStep = (w - 246) / ventCols;
          for (let c = 0; c < ventCols; c++) {
            const vx = 84 + c * vStep;
            const vw = vStep - 22;
            const vh = sh * 0.48;
            const vy = y + (sh - vh) / 2;
            albedo.fillStyle = '#050608';
            albedo.beginPath();
            albedo.roundRect(vx, vy, vw, vh, vh * 0.35);
            albedo.fill();
            height.fillStyle = '#121212';
            height.beginPath();
            height.roundRect(vx, vy, vw, vh, vh * 0.35);
            height.fill();
          }
        }

        // Right-side bracket retaining screw head
        const sx = w - 70;
        const sy = y + sh / 2;
        albedo.fillStyle = '#cfd5e0';
        albedo.beginPath();
        albedo.arc(sx, sy, 20, 0, Math.PI * 2);
        albedo.fill();
        albedo.strokeStyle = '#334155';
        albedo.lineWidth = 4;
        albedo.beginPath();
        albedo.moveTo(sx - 10, sy);
        albedo.lineTo(sx + 10, sy);
        albedo.moveTo(sx, sy - 10);
        albedo.lineTo(sx, sy + 10);
        albedo.stroke();
        height.fillStyle = '#f2f2f2';
        height.beginPath();
        height.arc(sx, sy, 20, 0, Math.PI * 2);
        height.fill();
      }
    },
    { normalStrength: 2.3 }
  );
}

/**
 * 1280x768 Photorealistic Rear PSU Exhaust Plate PBR Set
 * High-contrast stamped hexagonal steel vent + laser-etched AC rating + Hybrid Fan switch + screws.
 */
export function getRearPsuPlatePBR(): PbrTextureSet {
  return getOrCreatePbr(
    'pbr-v4-rear-psu-plate-1280x768',
    1280,
    768,
    (albedo, height, rough, w, h) => {
      // Anodized dark steel PSU face
      albedo.fillStyle = '#1c2028';
      albedo.fillRect(0, 0, w, h);
      height.fillStyle = '#888888';
      height.fillRect(0, 0, w, h);
      rough.fillStyle = '#585858';
      rough.fillRect(0, 0, w, h);

      // Machined outer steel perimeter mounting frame
      albedo.strokeStyle = '#4e5768';
      albedo.lineWidth = 18;
      albedo.strokeRect(12, 12, w - 24, h - 24);
      height.strokeStyle = '#e0e0e0';
      height.lineWidth = 18;
      height.strokeRect(12, 12, w - 24, h - 24);

      // Right-hand 56%: crisp high-contrast stamped hexagonal airflow vent
      const ventX = 520;
      const ventY = 76;
      const ventW = w - ventX - 72;
      const ventH = h - 152;
      albedo.fillStyle = '#323845';
      albedo.fillRect(ventX, ventY, ventW, ventH);
      height.fillStyle = '#d4d4d4';
      height.fillRect(ventX, ventY, ventW, ventH);
      rough.fillStyle = '#383838';
      rough.fillRect(ventX, ventY, ventW, ventH);

      const hexR = 26;
      const dx = hexR * 1.9;
      const dy = hexR * 1.65;
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 16; col++) {
          const hx = ventX + 34 + col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const hy = ventY + 34 + row * dy;
          if (hx + hexR < ventX + ventW - 14 && hy + hexR < ventY + ventH - 14) {
            albedo.fillStyle = '#050608';
            albedo.beginPath();
            for (let k = 0; k < 6; k++) {
              const ang = (Math.PI / 3) * k + Math.PI / 6;
              const px = hx + Math.cos(ang) * (hexR * 0.8);
              const py = hy + Math.sin(ang) * (hexR * 0.8);
              if (k === 0) albedo.moveTo(px, py);
              else albedo.lineTo(px, py);
            }
            albedo.closePath();
            albedo.fill();

            height.fillStyle = '#101010';
            height.beginPath();
            for (let k = 0; k < 6; k++) {
              const ang = (Math.PI / 3) * k + Math.PI / 6;
              const px = hx + Math.cos(ang) * (hexR * 0.8);
              const py = hy + Math.sin(ang) * (hexR * 0.8);
              if (k === 0) height.moveTo(px, py);
              else height.lineTo(px, py);
            }
            height.closePath();
            height.fill();
          }
        }
      }

      // Left-hand technical silkscreen markings
      albedo.fillStyle = '#b6bfce';
      albedo.font = '600 26px JetBrains Mono, monospace';
      albedo.textAlign = 'left';
      albedo.fillText('AC INPUT', 74, 150);
      albedo.fillStyle = '#8b94a4';
      albedo.font = '500 22px JetBrains Mono, monospace';
      albedo.fillText('100-240V ~ 50/60Hz', 74, 186);

      albedo.fillStyle = '#b6bfce';
      albedo.font = '600 22px JetBrains Mono, monospace';
      albedo.fillText('HYBRID', 74, 624);
      albedo.fillText('FAN', 74, 652);
      // Small recessed hybrid fan pushbutton
      albedo.fillStyle = '#3a4150';
      albedo.fillRect(194, 600, 62, 62);
      albedo.fillStyle = '#0c0e12';
      albedo.fillRect(204, 610, 42, 42);

      // 4 Corner Hex-Head Mounting Screws
      const screws = [
        [56, 56],
        [w - 56, 56],
        [56, h - 56],
        [w - 56, h - 56],
      ];
      for (const [sx, sy] of screws) {
        albedo.fillStyle = '#d4dae4';
        albedo.beginPath();
        albedo.arc(sx, sy, 22, 0, Math.PI * 2);
        albedo.fill();
        albedo.fillStyle = '#262b35';
        albedo.beginPath();
        albedo.arc(sx, sy, 9, 0, Math.PI * 2);
        albedo.fill();
        height.fillStyle = '#f4f4f4';
        height.beginPath();
        height.arc(sx, sy, 22, 0, Math.PI * 2);
        height.fill();
      }
    },
    { normalStrength: 2.3 }
  );
}
