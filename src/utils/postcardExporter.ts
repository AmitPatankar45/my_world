import { resolveMediaUrl } from '../services/storageService';
import { TripMemory } from '../types/memory';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = text.trim().split(/\s+/);
  let line = '';
  let lineCount = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }

  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

export async function downloadTripPostcard(trip: TripMemory): Promise<void> {
  const width = 1200;
  const height = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');

  // Obsidian backdrop
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, width, height);

  // Subtle midnight top glow
  const glow = ctx.createRadialGradient(width * 0.5, 180, 40, width * 0.5, 180, 700);
  glow.addColorStop(0, 'rgba(214, 174, 104, 0.14)');
  glow.addColorStop(1, 'rgba(5, 7, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Load cover image safely
  const rawUrl =
    trip.coverImage || trip.media.find((m) => m.type === 'photo')?.url || '';
  const resolved = await resolveMediaUrl(rawUrl);

  const imgX = 76;
  const imgY = 76;
  const imgW = width - 152;
  const imgH = 920;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(imgX, imgY, imgW, imgH, 28);
  ctx.clip();

  if (resolved) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image failed'));
        el.src = resolved;
      });
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = imgW / imgH;
      let drawW = imgW;
      let drawH = imgH;
      if (imgAspect > boxAspect) {
        drawW = imgH * imgAspect;
      } else {
        drawH = imgW / imgAspect;
      }
      ctx.drawImage(
        img,
        imgX + (imgW - drawW) * 0.5,
        imgY + (imgH - drawH) * 0.5,
        drawW,
        drawH
      );
    } catch {
      const fallback = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
      fallback.addColorStop(0, '#101A2E');
      fallback.addColorStop(1, '#090D16');
      ctx.fillStyle = fallback;
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
  }

  // Vignette fade inside photograph
  const vig = ctx.createLinearGradient(0, imgY + imgH * 0.5, 0, imgY + imgH);
  vig.addColorStop(0, 'rgba(5, 7, 11, 0)');
  vig.addColorStop(1, 'rgba(5, 7, 11, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(imgX, imgY, imgW, imgH);
  ctx.restore();

  // Golden hairline frame around photo
  ctx.strokeStyle = 'rgba(214, 174, 104, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(imgX, imgY, imgW, imgH, 28);
  ctx.stroke();

  // Editorial typography footer
  const textStartY = imgY + imgH + 74;
  ctx.fillStyle = '#D6AE68';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${trip.locationName.toUpperCase()}   ·   ${trip.dateDisplay.toUpperCase()}`,
    imgX,
    textStartY
  );

  ctx.fillStyle = '#EDE5D8';
  ctx.font = '300 68px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(trip.destinationName, imgX, textStartY + 82, imgW);

  ctx.fillStyle = 'rgba(237, 229, 216, 0.78)';
  ctx.font = 'italic 300 32px "Cormorant Garamond", Georgia, serif';
  wrapText(ctx, `“${trip.shortMemory}”`, imgX, textStartY + 150, imgW, 44, 3);

  // Subtle signature
  ctx.strokeStyle = 'rgba(237, 229, 216, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(imgX, height - 108);
  ctx.lineTo(width - imgX, height - 108);
  ctx.stroke();

  ctx.fillStyle = 'rgba(214, 174, 104, 0.85)';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MY WORLD  ·  PERSONAL TRAVEL JOURNAL', imgX, height - 66);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Unable to generate postcard image.');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = trip.destinationName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `${slug || 'memory'}-postcard.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
