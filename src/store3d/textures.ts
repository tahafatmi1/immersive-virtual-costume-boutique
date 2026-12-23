import * as THREE from 'three';

/** Every surface that is not a photograph is painted here at start-up. */

const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export function paint(w: number, h: number, draw: Draw, repeat = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function grain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, r: () => number, lines = 90) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < lines; i++) {
    ctx.strokeStyle = r() > 0.42 ? `rgba(12,5,2,${0.05 + r() * 0.16})` : `rgba(226,164,104,${0.02 + r() * 0.07})`;
    ctx.lineWidth = 0.6 + r() * 2.6;
    ctx.beginPath();
    let px = x + r() * w;
    ctx.moveTo(px, y);
    for (let s = 1; s <= 8; s++) {
      px += (r() - 0.5) * 7;
      ctx.lineTo(px, y + (h * s) / 8);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Raised walnut panelling, one bay per tile. */
export const wainscot = (tone = '#4a2f1f') =>
  paint(
    512,
    512,
    (ctx, w, h) => {
      const r = rng(11);
      grain(ctx, 0, 0, w, h, tone, r, 150);
      const m = 58;
      const bevel = (inset: number, light: string, dark: string, lw: number) => {
        ctx.lineWidth = lw;
        ctx.strokeStyle = dark;
        ctx.beginPath();
        ctx.moveTo(inset, h - inset);
        ctx.lineTo(inset, inset);
        ctx.lineTo(w - inset, inset);
        ctx.stroke();
        ctx.strokeStyle = light;
        ctx.beginPath();
        ctx.moveTo(w - inset, inset);
        ctx.lineTo(w - inset, h - inset);
        ctx.lineTo(inset, h - inset);
        ctx.stroke();
      };
      bevel(m, 'rgba(222,164,102,.55)', 'rgba(8,3,1,.85)', 9);
      bevel(m + 13, 'rgba(8,3,1,.55)', 'rgba(222,164,102,.32)', 5);
      grain(ctx, m + 40, m + 40, w - 2 * m - 80, h - 2 * m - 80, '#553723', r, 80);
      bevel(m + 40, 'rgba(8,3,1,.7)', 'rgba(232,178,116,.5)', 7);
      ctx.fillStyle = 'rgba(6,2,1,.8)';
      ctx.fillRect(0, 0, 3, h);
      ctx.fillStyle = 'rgba(230,170,110,.25)';
      ctx.fillRect(3, 0, 2, h);
    },
    true,
  );

export const wood = (tone = '#3d2618') => paint(256, 512, (ctx, w, h) => grain(ctx, 0, 0, w, h, tone, rng(5), 160), true);

/** Damask wallpaper drawn as a half-drop repeat. */
export const damask = (base: string, ink: string, strength = 0.8) =>
  paint(
    512,
    768,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const r = rng(23);
      for (let i = 0; i < 500; i++) {
        ctx.fillStyle = `rgba(${r() > 0.5 ? '255,220,170' : '0,0,0'},${r() * 0.02})`;
        ctx.fillRect(r() * w, 0, 1, h);
      }
      const leaf = (len: number, wid: number, ang: number, x = 0, y = 0) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(wid, -len * 0.28, wid * 0.8, -len * 0.75, 0, -len);
        ctx.bezierCurveTo(-wid * 0.8, -len * 0.75, -wid, -len * 0.28, 0, 0);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -len * 0.1);
        ctx.lineTo(0, -len * 0.82);
        ctx.stroke();
        ctx.restore();
      };
      const layer = document.createElement('canvas');
      layer.width = w;
      layer.height = h;
      const main = ctx;
      ctx = layer.getContext('2d')!;
      const motif = (cx: number, cy: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = ink;
        ctx.strokeStyle = ink;
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.scale(s, 1);
          leaf(118, 34, 0.42, 6, 34);
          leaf(104, 30, 0.95, 10, 40);
          leaf(86, 26, 1.5, 12, 46);
          leaf(74, 20, 2.15, 10, 60);
          leaf(70, 18, 0.62, 78, -62);
          leaf(54, 15, 1.35, 92, -40);
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(4, 112);
          ctx.bezierCurveTo(70, 104, 118, 66, 104, 26);
          ctx.bezierCurveTo(94, 0, 62, 6, 68, 28);
          ctx.stroke();
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(8, -104);
          ctx.bezierCurveTo(52, -128, 74, -168, 46, -184);
          ctx.bezierCurveTo(28, -192, 20, -170, 34, -164);
          ctx.stroke();
          ctx.restore();
        }
        leaf(150, 40, 0, 0, 30);
        leaf(62, 22, Math.PI, 0, 66);
        leaf(70, 15, 0, 0, -122);
        ctx.beginPath();
        ctx.arc(0, 48, 15, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(0, 132 + i * 12, 5.5 - i * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };
      const pts: [number, number][] = [
        [w / 2, h / 4],
        [0, (h * 3) / 4],
        [w, (h * 3) / 4],
        [w / 2, h / 4 + h],
        [w / 2, h / 4 - h],
        [0, (h * 3) / 4 - h],
        [w, (h * 3) / 4 - h],
      ];
      pts.forEach(([x, y]) => motif(x, y));
      main.globalAlpha = strength;
      main.drawImage(layer, 0, 0);
      main.globalAlpha = 1;
    },
    true,
  );

/** Aged plaster for the medieval room. */
export const plaster = () =>
  paint(
    512,
    512,
    (ctx, w, h) => {
      const r = rng(77);
      ctx.fillStyle = '#7d6643';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = r() * w;
        const y = r() * h;
        const s = 12 + r() * 80;
        const g = ctx.createRadialGradient(x, y, 0, x, y, s);
        const dark = r() > 0.5;
        g.addColorStop(0, dark ? 'rgba(48,32,16,.13)' : 'rgba(210,176,122,.12)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
          ctx.setTransform(1, 0, 0, 1, ox, oy);
          ctx.fillRect(x - s, y - s, s * 2, s * 2);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    },
    true,
  );

export const coffer = () =>
  paint(
    512,
    512,
    (ctx, w, h) => {
      const r = rng(3);
      grain(ctx, 0, 0, w, h, '#2c1a11', r, 110);
      ctx.fillStyle = '#35121d';
      ctx.fillRect(84, 84, w - 168, h - 168);
      ctx.strokeStyle = '#a98448';
      ctx.lineWidth = 7;
      ctx.strokeRect(80, 80, w - 160, h - 160);
      ctx.strokeStyle = 'rgba(0,0,0,.75)';
      ctx.lineWidth = 12;
      ctx.strokeRect(94, 94, w - 188, h - 188);
      ctx.strokeStyle = 'rgba(197,164,109,.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, 150);
      ctx.lineTo(w - 150, h / 2);
      ctx.lineTo(w / 2, h - 150);
      ctx.lineTo(150, h / 2);
      ctx.closePath();
      ctx.stroke();
    },
    true,
  );

/** Stair-runner carpet down the middle of the hall. */
export const carpet = () =>
  paint(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#4b1426';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(197,164,109,.5)';
      const d = 64;
      for (let y = 0; y <= h; y += d) {
        for (let x = 104; x <= w - 104; x += 50.7) {
          const ox = (Math.round(y / d) % 2) * 25.3;
          const px = x + ox;
          if (px > w - 100) continue;
          ctx.beginPath();
          ctx.moveTo(px, y - 15);
          ctx.quadraticCurveTo(px + 3, y - 3, px + 11, y);
          ctx.quadraticCurveTo(px + 3, y + 3, px, y + 15);
          ctx.quadraticCurveTo(px - 3, y + 3, px - 11, y);
          ctx.quadraticCurveTo(px - 3, y - 3, px, y - 15);
          ctx.fill();
        }
      }
      for (const s of [0, 1]) {
        ctx.save();
        if (s) {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.fillStyle = '#270a14';
        ctx.fillRect(0, 0, 78, h);
        ctx.fillStyle = '#b8945a';
        ctx.fillRect(14, 0, 7, h);
        ctx.fillRect(66, 0, 7, h);
        ctx.strokeStyle = 'rgba(205,172,116,.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let y = 0; y <= h; y += 4) {
          const x = 43 + Math.sin((y / h) * Math.PI * 8) * 12;
          if (y) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      const r = rng(9);
      for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = `rgba(${r() > 0.5 ? '255,210,170' : '0,0,0'},${r() * 0.07})`;
        ctx.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    true,
  );

export const glow = () =>
  paint(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,244,214,1)');
    g.addColorStop(0.08, 'rgba(255,214,140,.85)');
    g.addColorStop(0.28, 'rgba(255,164,74,.24)');
    g.addColorStop(0.6, 'rgba(255,130,50,.06)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

export const softShadow = () =>
  paint(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(8,3,2,.9)');
    g.addColorStop(0.45, 'rgba(8,3,2,.5)');
    g.addColorStop(1, 'rgba(8,3,2,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

/** Pool of warm light on the floor. */
export const lightPool = () =>
  paint(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,196,120,.6)');
    g.addColorStop(0.5, 'rgba(255,164,84,.2)');
    g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });

export const beam = () =>
  paint(128, 256, (ctx, w, h) => {
    // Worked out per pixel so the cone has no visible edges or steps
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1);
      const spread = 6 + t * (w / 2 - 12) * 0.8;
      const fade = Math.pow(1 - t, 1.25) * Math.min(1, y / 6);
      for (let x = 0; x < w; x++) {
        const d = (x + 0.5 - w / 2) / spread;
        const i = (y * w + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = 204;
        img.data[i + 2] = 142;
        img.data[i + 3] = 255 * 0.46 * fade * Math.exp(-d * d * 2.4);
      }
    }
    ctx.putImageData(img, 0, 0);
  });

export const fringe = () =>
  paint(
    256,
    128,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const r = rng(31);
      for (let x = 0; x < w; x += 3) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        const l = 40 + r() * 26;
        g.addColorStop(0, `hsl(40 52% ${l + 12}%)`);
        g.addColorStop(1, `hsl(36 50% ${l - 14}%)`);
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 2.3, h * (0.86 + r() * 0.12));
      }
      ctx.fillStyle = '#d9b877';
      ctx.fillRect(0, 0, w, 18);
      ctx.fillStyle = 'rgba(70,44,14,.6)';
      for (let x = 0; x < w; x += 9) ctx.fillRect(x, 4, 4, 11);
    },
    true,
  );

/** Department sign: gold lettering on enamel. */
export function signboard(title: string) {
  return paint(1536, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2a0d17');
    g.addColorStop(0.5, '#3d1522');
    g.addColorStop(1, '#220a12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c9a565';
    ctx.lineWidth = 9;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    let size = 128;
    const font = () => `500 ${size}px "Bodoni Moda Variable", Didot, Georgia, serif`;
    ctx.font = font();
    while (ctx.measureText(title).width > w - 180 && size > 60) {
      size -= 4;
      ctx.font = font();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const gold = ctx.createLinearGradient(0, h / 2 - size / 2, 0, h / 2 + size / 2);
    gold.addColorStop(0, '#fbe9bd');
    gold.addColorStop(0.48, '#d8b270');
    gold.addColorStop(0.52, '#b78b45');
    gold.addColorStop(1, '#efd59a');
    ctx.shadowColor = 'rgba(0,0,0,.8)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = gold;
    ctx.fillText(title, w / 2, h / 2 + size * 0.04);
  });
}

/** Loads a cut-out, scales it for the GPU and keeps its soft edges clean. */
export async function loadCutout(url: string, maxHeight: number): Promise<THREE.CanvasTexture> {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const k = Math.min(1, maxHeight / img.naturalHeight);
  const pad = 0.04;
  const w = Math.round(img.naturalWidth * k);
  const h = Math.round(img.naturalHeight * k);
  const px = Math.round(w * pad) + 6;
  const py = Math.round(h * pad * 0.5) + 6;
  const canvas = document.createElement('canvas');
  canvas.width = w + px * 2;
  canvas.height = h + py * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, px, py, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.premultiplyAlpha = true;
  tex.anisotropy = 4;
  tex.userData = { sx: canvas.width / w, sy: canvas.height / h };
  return tex;
}
