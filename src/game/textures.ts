import * as THREE from 'three';
import { CRATERS, TERRAIN_SIZE } from './terrain';

export interface ProceduralTextures {
  regolithAlbedo: THREE.CanvasTexture;
  regolithNormal: THREE.CanvasTexture;
  regolithRoughness: THREE.CanvasTexture;
  earthAlbedo: THREE.CanvasTexture;
  earthClouds: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  hazardPad: THREE.CanvasTexture;
  habPanel: THREE.CanvasTexture;
  dustParticle: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(
  maxAnisotropy: number,
  quality: 'ultra' | 'high' | 'medium',
): ProceduralTextures {
  const texSize = quality === 'ultra' ? 1024 : quality === 'high' ? 768 : 512;
  const rand = seededRandom(42069);

  // 1. Clean Lunar Regolith Albedo + Height buffer for Normal Map
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = texSize;
  albedoCanvas.height = texSize;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = texSize;
  roughCanvas.height = texSize;
  const rCtx = roughCanvas.getContext('2d')!;

  const heightBuf = new Float32Array(texSize * texSize);

  const aImg = aCtx.createImageData(texSize, texSize);
  const rImg = rCtx.createImageData(texSize, texSize);

  for (let y = 0; y < texSize; y++) {
    for (let x = 0; x < texSize; x++) {
      const idx = y * texSize + x;
      const nx = x / texSize;
      const ny = y / texSize;
      const wave =
        Math.sin(nx * Math.PI * 6) * Math.cos(ny * Math.PI * 6) * 0.5 +
        Math.sin((nx + ny) * Math.PI * 14) * 0.25 +
        Math.cos((nx - ny) * Math.PI * 22) * 0.15;
      const grain = (rand() - 0.5) * 0.42;
      const micro = (rand() - 0.5) * 0.22;
      const val = THREE.MathUtils.clamp(0.56 + wave * 0.12 + grain * 0.28 + micro * 0.18, 0.18, 0.92);
      heightBuf[idx] = val;

      // Crisp pale basalt/anorthosite lunar gray when clean
      const lum = Math.round(135 + val * 85);
      aImg.data[idx * 4] = lum;
      aImg.data[idx * 4 + 1] = Math.round(lum * 0.99);
      aImg.data[idx * 4 + 2] = Math.round(lum * 0.97);
      aImg.data[idx * 4 + 3] = 255;

      const rLum = Math.round(205 + (1 - val) * 45);
      rImg.data[idx * 4] = rLum;
      rImg.data[idx * 4 + 1] = rLum;
      rImg.data[idx * 4 + 2] = rLum;
      rImg.data[idx * 4 + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Stamp micro-pebbles & tiny impact pockmarks
  for (let i = 0; i < 650; i++) {
    const px = rand() * texSize;
    const py = rand() * texSize;
    const pr = 1 + rand() * 5.5;
    const dark = rand() > 0.45;
    aCtx.fillStyle = dark ? 'rgba(65,68,75,0.28)' : 'rgba(225,228,235,0.22)';
    aCtx.beginPath();
    aCtx.arc(px, py, pr, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Derive Normal Map from heightBuf
  const normCanvas = document.createElement('canvas');
  normCanvas.width = texSize;
  normCanvas.height = texSize;
  const nCtx = normCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(texSize, texSize);
  const strength = 2.6;

  for (let y = 0; y < texSize; y++) {
    for (let x = 0; x < texSize; x++) {
      const xm = (x - 1 + texSize) % texSize;
      const xp = (x + 1) % texSize;
      const ym = (y - 1 + texSize) % texSize;
      const yp = (y + 1) % texSize;

      const dx = (heightBuf[y * texSize + xp] - heightBuf[y * texSize + xm]) * strength;
      const dy = (heightBuf[yp * texSize + x] - heightBuf[ym * texSize + x]) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

      const i4 = (y * texSize + x) * 4;
      nImg.data[i4] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nImg.data[i4 + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      nImg.data[i4 + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      nImg.data[i4 + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const regolithAlbedo = new THREE.CanvasTexture(albedoCanvas);
  regolithAlbedo.colorSpace = THREE.SRGBColorSpace;
  regolithAlbedo.wrapS = THREE.RepeatWrapping;
  regolithAlbedo.wrapT = THREE.RepeatWrapping;
  regolithAlbedo.repeat.set(36, 36);
  regolithAlbedo.anisotropy = maxAnisotropy;

  const regolithNormal = new THREE.CanvasTexture(normCanvas);
  regolithNormal.wrapS = THREE.RepeatWrapping;
  regolithNormal.wrapT = THREE.RepeatWrapping;
  regolithNormal.repeat.set(36, 36);
  regolithNormal.anisotropy = maxAnisotropy;

  const regolithRoughness = new THREE.CanvasTexture(roughCanvas);
  regolithRoughness.wrapS = THREE.RepeatWrapping;
  regolithRoughness.wrapT = THREE.RepeatWrapping;
  regolithRoughness.repeat.set(36, 36);

  // 2. Earthrise Procedural High-Res Texture
  const earthCanvas = document.createElement('canvas');
  earthCanvas.width = 1024;
  earthCanvas.height = 512;
  const eCtx = earthCanvas.getContext('2d')!;
  const oceanGrad = eCtx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, '#dbeafe');
  oceanGrad.addColorStop(0.12, '#0c4a6e');
  oceanGrad.addColorStop(0.5, '#0369a1');
  oceanGrad.addColorStop(0.88, '#0c4a6e');
  oceanGrad.addColorStop(1, '#e0f2fe');
  eCtx.fillStyle = oceanGrad;
  eCtx.fillRect(0, 0, 1024, 512);

  // Procedural continents
  const eRand = seededRandom(8881);
  for (let i = 0; i < 42; i++) {
    const cx = eRand() * 1024;
    const cy = 65 + eRand() * 380;
    const rx = 25 + eRand() * 95;
    const ry = 18 + eRand() * 60;
    const g = eCtx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
    const isArid = eRand() > 0.55;
    g.addColorStop(0, isArid ? '#b49a6c' : '#2f6e49');
    g.addColorStop(0.7, isArid ? '#8f7b56' : '#3f7d58');
    g.addColorStop(1, 'rgba(47,110,73,0)');
    eCtx.fillStyle = g;
    eCtx.beginPath();
    eCtx.ellipse(cx, cy, rx, ry, eRand() * Math.PI, 0, Math.PI * 2);
    eCtx.fill();
  }

  const earthAlbedo = new THREE.CanvasTexture(earthCanvas);
  earthAlbedo.colorSpace = THREE.SRGBColorSpace;
  earthAlbedo.anisotropy = maxAnisotropy;

  // Earth Clouds
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cCtx = cloudCanvas.getContext('2d')!;
  cCtx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 160; i++) {
    const cx = eRand() * 1024;
    const cy = 30 + eRand() * 452;
    const rx = 18 + eRand() * 90;
    const ry = 6 + eRand() * 20;
    const cg = cCtx.createRadialGradient(cx, cy, 1, cx, cy, rx);
    cg.addColorStop(0, 'rgba(255,255,255,0.65)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    cCtx.fillStyle = cg;
    cCtx.beginPath();
    cCtx.ellipse(cx, cy, rx, ry, (eRand() - 0.5) * 0.5, 0, Math.PI * 2);
    cCtx.fill();
  }
  const earthClouds = new THREE.CanvasTexture(cloudCanvas);
  earthClouds.colorSpace = THREE.SRGBColorSpace;

  // 3. Solar Panel Grid
  const solarCanvas = document.createElement('canvas');
  solarCanvas.width = 512;
  solarCanvas.height = 512;
  const sCtx = solarCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0f2547';
  sCtx.fillRect(0, 0, 512, 512);
  sCtx.strokeStyle = '#38bdf8';
  sCtx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    sCtx.beginPath();
    sCtx.moveTo(x, 0);
    sCtx.lineTo(x, 512);
    sCtx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(512, y);
    sCtx.stroke();
  }
  const solarPanel = new THREE.CanvasTexture(solarCanvas);
  solarPanel.colorSpace = THREE.SRGBColorSpace;
  solarPanel.anisotropy = maxAnisotropy;

  // 4. Landing Pad Hazard Stripes
  const padCanvas = document.createElement('canvas');
  padCanvas.width = 512;
  padCanvas.height = 512;
  const pCtx = padCanvas.getContext('2d')!;
  pCtx.fillStyle = '#2b313c';
  pCtx.fillRect(0, 0, 512, 512);
  pCtx.strokeStyle = '#f59e0b';
  pCtx.lineWidth = 18;
  pCtx.beginPath();
  pCtx.arc(256, 256, 220, 0, Math.PI * 2);
  pCtx.stroke();
  pCtx.setLineDash([28, 18]);
  pCtx.lineWidth = 10;
  pCtx.beginPath();
  pCtx.arc(256, 256, 155, 0, Math.PI * 2);
  pCtx.stroke();
  pCtx.setLineDash([]);
  pCtx.fillStyle = '#f59e0b';
  pCtx.font = 'bold 120px Oxanium, sans-serif';
  pCtx.textAlign = 'center';
  pCtx.textBaseline = 'middle';
  pCtx.fillText('H', 256, 258);
  const hazardPad = new THREE.CanvasTexture(padCanvas);
  hazardPad.colorSpace = THREE.SRGBColorSpace;
  hazardPad.anisotropy = maxAnisotropy;

  // 5. Habitat Brushed Aerospace Panel
  const habCanvas = document.createElement('canvas');
  habCanvas.width = 512;
  habCanvas.height = 512;
  const hCtx = habCanvas.getContext('2d')!;
  hCtx.fillStyle = '#d8dee9';
  hCtx.fillRect(0, 0, 512, 512);
  hCtx.strokeStyle = '#94a3b8';
  hCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    hCtx.strokeRect(i, 0, 64, 512);
    hCtx.strokeRect(0, i, 512, 64);
  }
  const habPanel = new THREE.CanvasTexture(habCanvas);
  habPanel.colorSpace = THREE.SRGBColorSpace;
  habPanel.wrapS = THREE.RepeatWrapping;
  habPanel.wrapT = THREE.RepeatWrapping;
  habPanel.anisotropy = maxAnisotropy;

  // 6. Soft Dust Particle Sprite
  const partCanvas = document.createElement('canvas');
  partCanvas.width = 64;
  partCanvas.height = 64;
  const ptCtx = partCanvas.getContext('2d')!;
  const ptGrad = ptCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  ptGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  ptGrad.addColorStop(0.5, 'rgba(215,205,190,0.45)');
  ptGrad.addColorStop(1, 'rgba(200,190,175,0)');
  ptCtx.fillStyle = ptGrad;
  ptCtx.fillRect(0, 0, 64, 64);
  const dustParticle = new THREE.CanvasTexture(partCanvas);
  dustParticle.colorSpace = THREE.SRGBColorSpace;

  return {
    regolithAlbedo,
    regolithNormal,
    regolithRoughness,
    earthAlbedo,
    earthClouds,
    solarPanel,
    hazardPad,
    habPanel,
    dustParticle,
    dispose: () => {
      regolithAlbedo.dispose();
      regolithNormal.dispose();
      regolithRoughness.dispose();
      earthAlbedo.dispose();
      earthClouds.dispose();
      solarPanel.dispose();
      hazardPad.dispose();
      habPanel.dispose();
      dustParticle.dispose();
    },
  };
}

/**
 * Dynamic Moon Dust & Track Canvas Map:
 * Red channel = Dust density (0 = clean pale regolith, 255 = thick dark/ochre regolith dust)
 * Green channel = Footprint / Tire track darkness (0 = pristine, 255 = stamped tread)
 */
export class DynamicLunarSurfaceMap {
  public readonly size: number;
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;
  public readonly texture: THREE.CanvasTexture;
  private dirty = false;
  private lastUpload = 0;

  // Grid tracking for crater & total cleaned area measurement
  private readonly gridCols = 96;
  private readonly gridCleaned: Uint8Array;
  public cleanedCellsCount = 0;
  public craterCellsTotal = 0;
  public craterCellsCleaned = 0;
  private readonly craterMask: Uint8Array;

  constructor(quality: 'ultra' | 'high' | 'medium') {
    this.size = quality === 'ultra' ? 2048 : quality === 'high' ? 1024 : 768;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d')!;

    this.gridCleaned = new Uint8Array(this.gridCols * this.gridCols);
    this.craterMask = new Uint8Array(this.gridCols * this.gridCols);

    const missionCrater = CRATERS.find((c) => c.isMainMissionCrater)!;
    for (let gz = 0; gz < this.gridCols; gz++) {
      for (let gx = 0; gx < this.gridCols; gx++) {
        const wx = ((gx + 0.5) / this.gridCols - 0.5) * TERRAIN_SIZE;
        const wz = ((gz + 0.5) / this.gridCols - 0.5) * TERRAIN_SIZE;
        const d = Math.hypot(wx - missionCrater.x, wz - missionCrater.z);
        if (d <= missionCrater.radius * 0.95) {
          this.craterMask[gz * this.gridCols + gx] = 1;
          this.craterCellsTotal++;
        }
      }
    }

    this.seedInitialDust();

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
  }

  private seedInitialDust() {
    const { ctx, size } = this;
    // Start with thick rich lunar dust across the map (R=210, G=0, B=0)
    ctx.fillStyle = 'rgb(205, 0, 0)';
    ctx.fillRect(0, 0, size, size);

    // Paint natural dust density variations & mineral drifts
    const rand = seededRandom(1337);
    for (let i = 0; i < 420; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = (14 + rand() * 48) * (size / 1024);
      const val = Math.round(165 + rand() * 90);
      const g = ctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, `rgba(${val}, 0, 0, 0.75)`);
      g.addColorStop(1, `rgba(${val}, 0, 0, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Keep the immediate NASA Base Landing Pad clean
    const center = this.worldToPixel(0, 0);
    const padPx = (24 / TERRAIN_SIZE) * size;
    const cg = ctx.createRadialGradient(center.x, center.y, padPx * 0.55, center.x, center.y, padPx);
    cg.addColorStop(0, 'rgb(0, 0, 0)');
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(center.x, center.y, padPx, 0, Math.PI * 2);
    ctx.fill();
  }

  public worldToPixel(x: number, z: number): { x: number; y: number } {
    const u = x / TERRAIN_SIZE + 0.5;
    const v = z / TERRAIN_SIZE + 0.5;
    return {
      x: THREE.MathUtils.clamp(u, 0, 1) * this.size,
      y: THREE.MathUtils.clamp(v, 0, 1) * this.size,
    };
  }

  /**
   * Cleans lunar dust in a circular brush at world (x, z) with radius r.
   * Returns newly cleaned area in m^2 (approx).
   */
  public cleanAt(x: number, z: number, radiusMeters: number, strength = 1): number {
    const p = this.worldToPixel(x, z);
    const rPx = Math.max(2, (radiusMeters / TERRAIN_SIZE) * this.size);

    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'darken';
    const grad = ctx.createRadialGradient(p.x, p.y, rPx * 0.2, p.x, p.y, rPx);
    const alpha = THREE.MathUtils.clamp(0.42 * strength, 0.15, 0.95);
    grad.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
    grad.addColorStop(0.7, `rgba(18, 0, 0, ${alpha * 0.8})`);
    grad.addColorStop(1, 'rgba(255, 255, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.dirty = true;

    // Update grid area tracking
    let newlyCleaned = 0;
    const cellSize = TERRAIN_SIZE / this.gridCols;
    const minGx = Math.max(0, Math.floor((x - radiusMeters) / cellSize + this.gridCols * 0.5));
    const maxGx = Math.min(this.gridCols - 1, Math.floor((x + radiusMeters) / cellSize + this.gridCols * 0.5));
    const minGz = Math.max(0, Math.floor((z - radiusMeters) / cellSize + this.gridCols * 0.5));
    const maxGz = Math.min(this.gridCols - 1, Math.floor((z + radiusMeters) / cellSize + this.gridCols * 0.5));

    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const idx = gz * this.gridCols + gx;
        if (this.gridCleaned[idx]) continue;
        const wx = ((gx + 0.5) / this.gridCols - 0.5) * TERRAIN_SIZE;
        const wz = ((gz + 0.5) / this.gridCols - 0.5) * TERRAIN_SIZE;
        if (Math.hypot(wx - x, wz - z) <= radiusMeters) {
          this.gridCleaned[idx] = 1;
          this.cleanedCellsCount++;
          newlyCleaned += cellSize * cellSize;
          if (this.craterMask[idx]) {
            this.craterCellsCleaned++;
          }
        }
      }
    }

    return newlyCleaned;
  }

  /**
   * Stamps realistic bootprints or rover tire treads into the Green channel.
   */
  public stampTrack(x: number, z: number, widthMeters: number, rotY: number, isTire: boolean) {
    const p = this.worldToPixel(x, z);
    const wPx = Math.max(1.5, (widthMeters / TERRAIN_SIZE) * this.size);
    const { ctx } = this;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rotY);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = isTire ? 'rgba(0, 110, 0, 0.55)' : 'rgba(0, 95, 0, 0.65)';
    if (isTire) {
      ctx.fillRect(-wPx * 0.5, -wPx * 0.35, wPx, wPx * 0.7);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, wPx * 0.45, wPx * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    this.dirty = true;
  }

  public getCraterCleanPercent(): number {
    if (this.craterCellsTotal === 0) return 0;
    return Math.min(100, Math.round((this.craterCellsCleaned / this.craterCellsTotal) * 100));
  }

  public flush(nowMs: number) {
    if (this.dirty && nowMs - this.lastUpload > 45) {
      this.texture.needsUpdate = true;
      this.dirty = false;
      this.lastUpload = nowMs;
    }
  }

  public dispose() {
    this.texture.dispose();
  }
}
