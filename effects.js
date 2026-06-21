export function initNoiseCanvas(canvas) {
  const resize = () => {
    const w = Math.max(240, Math.floor(window.innerWidth * 0.5));
    const h = Math.max(160, Math.floor(window.innerHeight * 0.5));
    canvas.width = w;
    canvas.height = h;
  };

  resize();
  window.addEventListener("resize", resize, { passive: true });
}

export function drawNoise(ctx, w, h, frame) {
  ctx.clearRect(0, 0, w, h);

  // Subtle moving interference.
  const bandCount = Math.max(18, Math.floor(h * 0.22));
  for (let i = 0; i < bandCount; i++) {
    const y = (Math.random() * h) | 0;
    const alpha = 0.018 + Math.random() * 0.045;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Grain.
  const dots = Math.floor((w * h) / 480);
  for (let i = 0; i < dots; i++) {
    const x = (Math.random() * w) | 0;
    const y = (Math.random() * h) | 0;
    const alpha = 0.02 + Math.random() * 0.06;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, y, 1, 1);
  }

  // A drifting brighter line.
  const bandY = ((Math.sin(frame * 0.009) * 0.5) + 0.5) * h;
  const grad = ctx.createLinearGradient(0, bandY - 8, 0, bandY + 8);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.055)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, bandY - 8, w, 16);
}
