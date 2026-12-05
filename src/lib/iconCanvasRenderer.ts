/**
 * Programmatically renders the Hold 'Em Lens icon onto an HTML5 <canvas>
 * at 180x180 and 512x512, exports PNG data URLs, and injects them into
 * <link rel="apple-touch-icon"> and manifest.json.
 */

function drawSpade(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.bezierCurveTo(-0.42, -0.4, -1.0, 0.0, -1.0, 0.45);
  ctx.bezierCurveTo(-1.0, 0.8, -0.72, 1.0, -0.45, 1.0);
  ctx.bezierCurveTo(-0.24, 1.0, -0.1, 0.9, -0.05, 0.78);
  ctx.bezierCurveTo(-0.08, 1.02, -0.16, 1.18, -0.32, 1.32);
  ctx.lineTo(0.32, 1.32);
  ctx.bezierCurveTo(0.16, 1.18, 0.08, 1.02, 0.05, 0.78);
  ctx.bezierCurveTo(0.1, 0.9, 0.24, 1.0, 0.45, 1.0);
  ctx.bezierCurveTo(0.72, 1.0, 1.0, 0.8, 1.0, 0.45);
  ctx.bezierCurveTo(1.0, 0.0, 0.42, -0.4, 0, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, 1.05);
  ctx.bezierCurveTo(-0.25, 0.85, -1.0, 0.35, -1.0, -0.3);
  ctx.bezierCurveTo(-1.0, -0.75, -0.68, -1.02, -0.35, -1.02);
  ctx.bezierCurveTo(-0.15, -1.02, -0.04, -0.9, 0, -0.72);
  ctx.bezierCurveTo(0.04, -0.9, 0.15, -1.02, 0.35, -1.02);
  ctx.bezierCurveTo(0.68, -1.02, 1.0, -0.75, 1.0, -0.3);
  ctx.bezierCurveTo(1.0, 0.35, 0.25, 0.85, 0, 1.05);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRoundedCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderIconToPngDataUrl(size: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Draw in a normalized 512x512 coordinate space
  ctx.save();
  ctx.scale(size / 512, size / 512);

  // 1. Full-bleed dark obsidian backdrop
  const bgGrad = ctx.createRadialGradient(256, 236, 20, 256, 256, 330);
  bgGrad.addColorStop(0, '#13222A');
  bgGrad.addColorStop(0.55, '#0B1017');
  bgGrad.addColorStop(1, '#07090D');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 512);

  // 2. Ambient glowing emerald aura
  const aura = ctx.createRadialGradient(256, 256, 40, 256, 256, 236);
  aura.addColorStop(0, 'rgba(16, 185, 129, 0.42)');
  aura.addColorStop(0.55, 'rgba(16, 185, 129, 0.14)');
  aura.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.fill();

  // 3. Dark obsidian poker chip outer rim
  const rimGrad = ctx.createLinearGradient(0, 0, 512, 512);
  rimGrad.addColorStop(0, '#283548');
  rimGrad.addColorStop(0.5, '#141B26');
  rimGrad.addColorStop(1, '#0C1118');
  ctx.fillStyle = '#0E141D';
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 218, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4. 8 Poker chip edge spots (emerald cardinal + steel diagonal)
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const isEmerald = i % 2 === 0;
    const span = isEmerald ? 0.105 : 0.095;
    ctx.beginPath();
    ctx.arc(256, 256, 217, angle - span, angle + span);
    ctx.strokeStyle = isEmerald ? '#10B981' : '#475569';
    ctx.lineWidth = isEmerald ? 16 : 14;
    ctx.stroke();
  }

  // 5. Inner dotted chip ring
  ctx.save();
  ctx.setLineDash([5, 11]);
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.85)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(256, 256, 186, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 6. Camera aperture outer ring + clipped blades
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, 158, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#091318';
  ctx.fillRect(96, 96, 320, 320);

  // 6 symmetric iris blades tangent to hexagonal aperture
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate((i * Math.PI) / 3);
    ctx.translate(-256, -256);

    const bladeGrad = ctx.createLinearGradient(88, 47, 420, 200);
    bladeGrad.addColorStop(0, 'rgba(11, 59, 46, 0.92)');
    bladeGrad.addColorStop(1, 'rgba(6, 35, 28, 0.96)');
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(353, 200);
    ctx.lineTo(256, 144);
    ctx.lineTo(88, 47);
    ctx.lineTo(420, 60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Glowing inner hexagonal iris border
  ctx.fillStyle = '#0A151B';
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const hexPts: Array<[number, number]> = [
    [256, 144],
    [353, 200],
    [353, 312],
    [256, 368],
    [159, 312],
    [159, 200],
  ];
  hexPts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Outer glowing emerald lens ring
  const lensStroke = ctx.createLinearGradient(90, 90, 422, 422);
  lensStroke.addColorStop(0, '#6EE7B7');
  lensStroke.addColorStop(0.5, '#10B981');
  lensStroke.addColorStop(1, '#059669');
  ctx.strokeStyle = lensStroke;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(256, 256, 166, 0, Math.PI * 2);
  ctx.stroke();

  // 7. Ace of Spades (left card, -10 deg)
  ctx.save();
  ctx.translate(226, 262);
  ctx.rotate((-10 * Math.PI) / 180);
  const cardGrad1 = ctx.createLinearGradient(0, -72, 0, 72);
  cardGrad1.addColorStop(0, '#FFFFFF');
  cardGrad1.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = cardGrad1;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  drawRoundedCard(ctx, -50, -72, 100, 144, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 30px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('A', -23, -61);
  drawSpade(ctx, -23, -19, 8.5);
  drawSpade(ctx, 0, 9, 22);
  ctx.restore();

  // 8. King of Hearts (right card, +10 deg)
  ctx.save();
  ctx.translate(286, 254);
  ctx.rotate((10 * Math.PI) / 180);
  const cardGrad2 = ctx.createLinearGradient(0, -72, 0, 72);
  cardGrad2.addColorStop(0, '#FFFFFF');
  cardGrad2.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = cardGrad2;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  drawRoundedCard(ctx, -50, -72, 100, 144, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.font = '800 30px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('K', -23, -61);
  drawHeart(ctx, -23, -19, 8.5);
  drawHeart(ctx, 0, 10, 23);
  ctx.restore();

  // 9. Lens glass reflection arc
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.35)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(256, 256, 158, -Math.PI * 0.78, -Math.PI * 0.25);
  ctx.stroke();

  ctx.restore();
  return canvas.toDataURL('image/png');
}

export function injectCanvasAppIcons(): void {
  if (typeof document === 'undefined') return;

  try {
    const png180 = renderIconToPngDataUrl(180);
    const png512 = renderIconToPngDataUrl(512);

    if (png180) {
      let appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        appleLink.sizes = '180x180';
        document.head.appendChild(appleLink);
      }
      appleLink.href = png180;
    }

    if (png180 && png512) {
      const manifestData = {
        id: '/',
        name: "Hold 'Em Lens: Know When to Fold 'Em",
        short_name: "Hold 'Em Lens",
        description:
          "AI-powered Texas Hold'em screenshot scanner, 25,000-iteration Monte Carlo equity simulator, hand strength & outs counter, and +EV/-EV pot odds decision calculator.",
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0A0D12',
        background_color: '#0A0D12',
        icons: [
          {
            src: png180,
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: png512,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      };

      const blob = new Blob([JSON.stringify(manifestData)], { type: 'application/manifest+json' });
      const manifestUrl = URL.createObjectURL(blob);

      let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (!manifestLink) {
        manifestLink = document.createElement('link');
        manifestLink.rel = 'manifest';
        document.head.appendChild(manifestLink);
      }
      manifestLink.href = manifestUrl;
    }
  } catch (err) {
    console.warn('Canvas icon injection fallback to static assets:', err);
  }
}
