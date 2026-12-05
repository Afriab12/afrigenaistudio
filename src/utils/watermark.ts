export function buildWatermarkText(
  clientEmail: string,
  accessDate: Date = new Date(),
): string {
  const email = clientEmail.trim().toLowerCase();
  const datePart = accessDate.toISOString().slice(0, 10);
  return `AfriGen AI Studio • ${email} • ${datePart}`;
}

export function drawCanvasWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermarkText: string,
): void {
  if (!watermarkText || width <= 0 || height <= 0) return;

  ctx.save();
  const fontSize = Math.max(12, Math.min(20, Math.round(width / 46)));
  ctx.font = `600 ${fontSize}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const angle = -Math.PI / 6;
  const stepX = Math.max(280, Math.round(width * 0.48));
  const stepY = Math.max(180, Math.round(height * 0.28));

  for (let y = -height * 0.25; y < height * 1.25; y += stepY) {
    for (let x = -width * 0.25; x < width * 1.25; x += stepX) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(9, 19, 33, 0.13)';
      ctx.fillText(watermarkText, 0, 0);
      ctx.restore();
    }
  }

  ctx.restore();
}
