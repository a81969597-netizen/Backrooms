import * as THREE from "three";

function makeCanvas(size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { alpha: true });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return { canvas, ctx, texture };
}

function addFilmGrain(ctx, w, h, strength = 18) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * strength;
    d[i] = Math.max(0, Math.min(255, d[i] + n * 0.35));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.28));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.18));
  }
  ctx.putImageData(img, 0, 0);
}

export function createWallpaperTexture() {
  const { ctx, texture, canvas } = makeCanvas(512);
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#c6b86f";
  ctx.fillRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "rgba(255,255,255,0.03)");
  bg.addColorStop(0.5, "rgba(0,0,0,0.02)");
  bg.addColorStop(1, "rgba(255,255,255,0.02)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 12) {
    ctx.fillStyle = `rgba(82, 68, 28, ${0.035 + Math.random() * 0.03})`;
    ctx.fillRect(x, 0, 2, h);

    ctx.fillStyle = `rgba(255,255,255,${0.01 + Math.random() * 0.012})`;
    ctx.fillRect(x + 5, 0, 1, h);

    ctx.fillStyle = `rgba(70, 60, 28, ${0.01 + Math.random() * 0.016})`;
    ctx.fillRect(x + 8, 0, 1, h);
  }

  for (let i = 0; i < 1300; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const alpha = 0.015 + Math.random() * 0.04;
    ctx.fillStyle = `rgba(${110 + Math.random() * 24 | 0}, ${90 + Math.random() * 20 | 0}, ${50 + Math.random() * 12 | 0}, ${alpha})`;
    ctx.fillRect(x, y, 1, 1);
  }

  addFilmGrain(ctx, w, h, 20);

  texture.repeat.set(3.5, 1.75);
  texture.needsUpdate = true;
  return texture;
}

export function createCarpetTexture() {
  const { ctx, texture, canvas } = makeCanvas(512);
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#8a734a";
  ctx.fillRect(0, 0, w, h);

  // Broad discoloration.
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const rx = 20 + Math.random() * 60;
    const ry = 10 + Math.random() * 34;
    ctx.fillStyle = `rgba(${95 + Math.random() * 22 | 0}, ${78 + Math.random() * 18 | 0}, ${45 + Math.random() * 15 | 0}, ${0.02 + Math.random() * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Directional fiber streaks.
  for (let y = 0; y < h; y += 3) {
    const alpha = 0.018 + Math.random() * 0.03;
    ctx.fillStyle = `rgba(40, 30, 15, ${alpha})`;
    ctx.fillRect(0, y, w, 1);

    if (Math.random() < 0.55) {
      ctx.fillStyle = `rgba(255, 235, 190, ${0.012 + Math.random() * 0.012})`;
      ctx.fillRect(0, y + 1, w, 1);
    }
  }

  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const a = 0.02 + Math.random() * 0.06;
    ctx.fillStyle = `rgba(${110 + Math.random() * 34 | 0}, ${88 + Math.random() * 26 | 0}, ${50 + Math.random() * 18 | 0}, ${a})`;
    ctx.fillRect(x, y, 1, 1);
  }

  addFilmGrain(ctx, w, h, 24);

  texture.repeat.set(18, 18);
  texture.needsUpdate = true;
  return texture;
}

export function createCeilingTexture() {
  const { ctx, texture, canvas } = makeCanvas(512);
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#c5bea8";
  ctx.fillRect(0, 0, w, h);

  const tileSize = 128;
  for (let y = 0; y <= h; y += tileSize) {
    for (let x = 0; x <= w; x += tileSize) {
      ctx.strokeStyle = "rgba(68, 66, 56, 0.26)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, tileSize, tileSize);

      ctx.fillStyle = "rgba(255,255,255,0.016)";
      ctx.fillRect(x + 4, y + 4, tileSize - 8, tileSize - 8);

      // Slight sag / discoloration.
      ctx.fillStyle = `rgba(${120 + Math.random() * 16 | 0}, ${116 + Math.random() * 16 | 0}, ${100 + Math.random() * 16 | 0}, ${0.012 + Math.random() * 0.03})`;
      ctx.fillRect(x + 10, y + 10, tileSize - 20, tileSize - 20);
    }
  }

  // Soft reflective blotches.
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const rx = 6 + Math.random() * 22;
    const ry = 3 + Math.random() * 10;
    ctx.fillStyle = `rgba(255,255,255,${0.01 + Math.random() * 0.02})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  addFilmGrain(ctx, w, h, 10);

  texture.repeat.set(5.5, 5.5);
  texture.needsUpdate = true;
  return texture;
}

export function createLampTexture() {
  const { ctx, texture, canvas } = makeCanvas(256);
  const w = canvas.width;
  const h = canvas.height;

  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, "rgba(255,255,230,0.05)");
  gradient.addColorStop(0.2, "rgba(255, 248, 220, 0.55)");
  gradient.addColorStop(0.5, "rgba(255, 248, 214, 1)");
  gradient.addColorStop(0.8, "rgba(255, 248, 220, 0.55)");
  gradient.addColorStop(1, "rgba(255,255,230,0.05)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.strokeStyle = "rgba(80, 70, 50, 0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  for (let i = 0; i < 22; i++) {
    const y = 18 + i * 10;
    ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.04})`;
    ctx.fillRect(18, y, w - 36, 1);
  }

  texture.needsUpdate = true;
  return texture;
}
