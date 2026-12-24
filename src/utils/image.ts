/**
 * Compress an uploaded image File into a crisp JPEG data URL suitable for localStorage & WebGL textures.
 */
export function compressImageFile(file: File, maxDim = 900, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Generates charming painted Christmas placeholder artwork for empty Museum of Us frames.
 */
export function createHolidayPlaceholderCanvas(index: number, caption: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const palettes = [
    ['#102542', '#26547c', '#ffd166', '#ef476f'],
    ['#1b1f3b', '#453f78', '#f8a5c2', '#ffeaa7'],
    ['#0b2e26', '#1e6f5c', '#f6bd60', '#f7ede2'],
    ['#2c142c', '#510a32', '#ee4540', '#ffd166'],
    ['#12263a', '#06bcc1', '#f4d1ae', '#ffffff'],
    ['#211a3e', '#53354a', '#e84545', '#f9ed69'],
  ];
  const p = palettes[index % palettes.length];

  // Background night sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, p[0]);
  grad.addColorStop(0.65, p[1]);
  grad.addColorStop(1, '#dce8f5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  // Soft aurora ribbon
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = p[2];
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.bezierCurveTo(150, 90, 320, 260, 512, 140);
  ctx.lineTo(512, 240);
  ctx.bezierCurveTo(340, 320, 150, 180, 0, 250);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Twinkling stars
  ctx.fillStyle = '#fff9e6';
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 97 + index * 37) % 480) + 16;
    const sy = ((i * 53 + index * 29) % 280) + 18;
    const sr = (i % 3) + 1.1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moon
  ctx.fillStyle = '#fff5d6';
  ctx.beginPath();
  ctx.arc(385 - (index % 3) * 90, 118, 34, 0, Math.PI * 2);
  ctx.fill();

  // Snow hills
  ctx.fillStyle = '#eaf2fb';
  ctx.beginPath();
  ctx.moveTo(0, 465);
  ctx.quadraticCurveTo(150, 405, 320, 455);
  ctx.quadraticCurveTo(430, 485, 512, 435);
  ctx.lineTo(512, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 505);
  ctx.quadraticCurveTo(220, 455, 512, 510);
  ctx.lineTo(512, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  // Motif variety
  const motif = index % 4;
  if (motif === 0) {
    // Festive Christmas tree
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(240, 468, 32, 45);
    const levels = [
      { y: 468, w: 190, h: 120 },
      { y: 392, w: 145, h: 110 },
      { y: 325, w: 98, h: 95 },
    ];
    levels.forEach((l) => {
      ctx.fillStyle = '#1f6a46';
      ctx.beginPath();
      ctx.moveTo(256, l.y - l.h);
      ctx.lineTo(256 - l.w / 2, l.y);
      ctx.lineTo(256 + l.w / 2, l.y);
      ctx.closePath();
      ctx.fill();
    });
    // Star
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(256, 224, 18, 0, Math.PI * 2);
    ctx.fill();
    // Ornaments
    for (let i = 0; i < 12; i++) {
      const ox = 256 + Math.sin(i * 2.1) * (24 + (i % 3) * 24);
      const oy = 265 + i * 16;
      ctx.fillStyle = i % 2 === 0 ? p[3] : p[2];
      ctx.beginPath();
      ctx.arc(ox, oy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 1) {
    // Cozy cabin
    ctx.fillStyle = '#73422a';
    ctx.fillRect(156, 360, 200, 125);
    ctx.fillStyle = '#b9314f';
    ctx.beginPath();
    ctx.moveTo(130, 365);
    ctx.lineTo(256, 265);
    ctx.lineTo(382, 365);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(130, 365);
    ctx.lineTo(256, 265);
    ctx.lineTo(382, 365);
    ctx.lineTo(366, 376);
    ctx.lineTo(256, 288);
    ctx.lineTo(146, 376);
    ctx.closePath();
    ctx.fill();
    // Glowing windows
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(184, 392, 46, 44);
    ctx.fillRect(284, 392, 46, 44);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(238, 412, 36, 73);
  } else if (motif === 2) {
    // Snowman
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(256, 455, 58, 0, Math.PI * 2);
    ctx.arc(256, 370, 42, 0, Math.PI * 2);
    ctx.arc(256, 305, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p[3];
    ctx.fillRect(220, 330, 72, 16);
    ctx.fillRect(268, 342, 18, 42);
    ctx.fillStyle = '#1b1b2f';
    ctx.fillRect(224, 272, 64, 10);
    ctx.fillRect(236, 232, 40, 42);
    ctx.beginPath();
    ctx.arc(246, 298, 4, 0, Math.PI * 2);
    ctx.arc(266, 298, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7b00';
    ctx.beginPath();
    ctx.moveTo(256, 304);
    ctx.lineTo(286, 310);
    ctx.lineTo(256, 315);
    ctx.closePath();
    ctx.fill();
  } else {
    // Glowing gift box
    ctx.fillStyle = p[3];
    ctx.fillRect(180, 365, 152, 128);
    ctx.fillStyle = p[2];
    ctx.fillRect(240, 365, 32, 128);
    ctx.fillRect(180, 414, 152, 28);
    ctx.fillStyle = p[2];
    ctx.beginPath();
    ctx.ellipse(230, 350, 34, 22, -0.35, 0, Math.PI * 2);
    ctx.ellipse(282, 350, 34, 22, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft snow specks
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    ctx.arc((i * 71 + index * 19) % 512, (i * 43 + index * 61) % 520, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle cream mat caption strip at bottom
  ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
  ctx.fillRect(0, 540, 512, 100);
  ctx.fillStyle = '#3a2a24';
  ctx.font = '600 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const trimmed = caption.length > 26 ? `${caption.slice(0, 25)}…` : caption;
  ctx.fillText(trimmed, 256, 582);
  ctx.fillStyle = '#9a7e6e';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`Frame ${index + 1} · Upload photo in editor`, 256, 616);

  return canvas;
}

/**
 * Generates a downloadable Polaroid PNG combining a captured 3D canvas frame + festive borders + caption.
 */
export function buildPolaroidPng(
  sceneDataUrl: string,
  theirName: string,
  yourName: string,
  caption: string
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const cw = 720;
      const ch = 880;
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d')!;

      // Cream polaroid card
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(0, 0, cw, ch);

      // Subtle inner border
      ctx.strokeStyle = '#efe5d6';
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, cw - 40, ch - 40);

      // Draw photo centered/cropped into 640x640 window
      const px = 40;
      const py = 44;
      const pw = cw - 80;
      const ph = 640;
      const srcAspect = img.width / img.height;
      const dstAspect = pw / ph;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (srcAspect > dstAspect) {
        sw = img.height * dstAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / dstAspect;
        sy = (img.height - sh) / 2;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
      ctx.restore();

      // Festive gold frame line around photo
      ctx.strokeStyle = 'rgba(212, 165, 65, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);

      // Caption text
      ctx.fillStyle = '#3b2421';
      ctx.font = 'italic 600 40px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(caption, cw / 2, 754);

      ctx.fillStyle = '#9c524f';
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText(`${theirName} & ${yourName}  ·  Merry Christmas`, cw / 2, 812);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(sceneDataUrl);
    img.src = sceneDataUrl;
  });
}
