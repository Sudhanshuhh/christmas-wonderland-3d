import * as THREE from 'three';
import type { ThemePalette } from '../types';

export function createCandyCaneTexture(repeatY = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff9f5';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle glossy sheen variation
  ctx.fillStyle = '#d92638';
  for (let i = -128; i < 256; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 22, 0);
    ctx.lineTo(i + 150, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Thin peppermint pinstripe
  ctx.fillStyle = '#ff6b81';
  for (let i = -128; i < 256; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i + 26, 0);
    ctx.lineTo(i + 30, 0);
    ctx.lineTo(i + 158, 128);
    ctx.lineTo(i + 154, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowTexture(
  innerColor = '#ffffff',
  outerColor = 'rgba(255,255,255,0)'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, innerColor);
  grad.addColorStop(0.6, outerColor === 'rgba(255,255,255,0)' ? 'rgba(255,255,255,0.18)' : outerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp 4-point starburst flare sprite for stars, ornaments, and magic dust */
export function createStarFlareTexture(color = '#fff4c2'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 52);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();

  // Sharp cross spikes
  ctx.save();
  ctx.translate(64, 64);
  for (let r = 0; r < 2; r++) {
    ctx.rotate((r * Math.PI) / 2);
    const sg = ctx.createLinearGradient(-62, 0, 62, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.92)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 60, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft billowing puff sprite for chimney smoke and train steam */
export function createSmokeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  const blobs = [
    [64, 64, 42],
    [46, 70, 28],
    [82, 68, 30],
    [60, 48, 28],
  ];
  blobs.forEach(([x, y, r]) => {
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(244,248,255,0.65)');
    grad.addColorStop(0.6, 'rgba(220,232,248,0.28)');
    grad.addColorStop(1, 'rgba(220,232,248,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ground contact shadow decal so characters & props sit naturally on the snow */
export function createShadowBlobTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 32, 62, 0.42)');
  grad.addColorStop(0.6, 'rgba(18, 32, 62, 0.16)');
  grad.addColorStop(1, 'rgba(18, 32, 62, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** Soft boot footprint impression texture for snow trails */
export function createFootprintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(125, 152, 195, 0.52)';
  ctx.beginPath();
  ctx.ellipse(32, 24, 13, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(32, 48, 10, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

/** Snow color + bump maps for sparkling crystalline snowdrifts */
export function createSnowGroundTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const cMap = document.createElement('canvas');
  cMap.width = 256;
  cMap.height = 256;
  const ctx = cMap.getContext('2d')!;
  ctx.fillStyle = '#e7f0fb';
  ctx.fillRect(0, 0, 256, 256);

  const cBump = document.createElement('canvas');
  cBump.width = 256;
  cBump.height = 256;
  const btx = cBump.getContext('2d')!;
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, 256, 256);

  // Soft snowdrift waves
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 16 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(182,208,242,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = btx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, 'rgba(215,215,215,0.35)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    btx.fillStyle = bg;
    btx.beginPath();
    btx.arc(x, y, r, 0, Math.PI * 2);
    btx.fill();
  }

  // Fine ice sparkles
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = Math.random() * 1.9 + 0.5;
    ctx.fillStyle =
      Math.random() > 0.3
        ? `rgba(255,255,255,${0.3 + Math.random() * 0.5})`
        : `rgba(170,200,238,${0.2 + Math.random() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 16);
  return { map, bumpMap };
}

/** Stacked timber log wall texture for realistic cozy Christmas cottages */
export function createLogCabinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c3824';
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 32;
  for (let y = 0; y < 256; y += plankH) {
    const grad = ctx.createLinearGradient(0, y, 0, y + plankH);
    grad.addColorStop(0, '#8d5b3e');
    grad.addColorStop(0.5, '#73442b');
    grad.addColorStop(1, '#3d2113');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 256, plankH - 1);

    // Subtle wood grain streaks
    ctx.strokeStyle = 'rgba(42, 22, 12, 0.25)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      const gy = y + 5 + k * 5;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + (k % 2 ? 2 : -2), 170, gy - 1, 256, gy + 1);
      ctx.stroke();
    }
    // Frost dusting inside seam
    ctx.fillStyle = 'rgba(235, 244, 255, 0.16)';
    ctx.fillRect(0, y, 256, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Rich pine needle texture for evergreen Christmas trees */
export function createPineFoliageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f472c';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 6 + Math.random() * 14;
    const ang = Math.PI * 0.25 + Math.random() * Math.PI * 0.5;
    const bright = Math.random();
    ctx.strokeStyle =
      bright > 0.88
        ? 'rgba(225, 242, 255, 0.55)'
        : bright > 0.45
        ? '#1a6b44'
        : '#0a331e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignboardTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#784728');
  grad.addColorStop(0.5, '#59321b');
  grad.addColorStop(1, '#3d2010');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(20, 10, 4, 0.38)';
  ctx.lineWidth = 3;
  for (const y of [64, 128, 192]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#f0c05a';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 480, 224);

  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 92, 440);

  ctx.fillStyle = '#f8f0df';
  ctx.font = '600 24px system-ui, sans-serif';
  const words = subtitle.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > 420 && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 256, 152 + i * 32, 440);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameTagTexture(name: string, accent = '#f6c25b'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 96);

  const w = Math.min(290, Math.max(120, name.length * 26 + 64));
  const x = (320 - w) / 2;
  const y = 16;
  const h = 64;
  const r = 32;

  ctx.fillStyle = 'rgba(14, 18, 34, 0.88)';
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name || 'You', 160, 49, w - 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 68, 6, 64, 64, 72);
  grad.addColorStop(0, '#fffce0');
  grad.addColorStop(0.55, '#ffd06b');
  grad.addColorStop(1, '#d97724');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  // Subtle frost corners
  ctx.fillStyle = 'rgba(225, 240, 255, 0.35)';
  ctx.fillRect(0, 96, 128, 32);
  ctx.strokeStyle = '#4e2916';
  ctx.lineWidth = 10;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAuroraSkyMaterial(palette: ThemePalette): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new THREE.Color(palette.skyTop) },
      uMid: { value: new THREE.Color(palette.skyMid) },
      uBottom: { value: new THREE.Color(palette.skyBottom) },
      uAuroraA: { value: new THREE.Color(palette.auroraA) },
      uAuroraB: { value: new THREE.Color(palette.auroraB) },
      uAuroraC: { value: new THREE.Color(palette.auroraC) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBottom;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform vec3 uAuroraC;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float h = clamp(vWorldPos.y, 0.0, 1.0);
        vec3 col = mix(uBottom, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uTop, smoothstep(0.28, 0.85, h));

        // Flowing shimmering aurora curtains with layered fBM noise
        float az = atan(vWorldPos.z, vWorldPos.x);
        float n1 = noise(vec2(az * 3.0 + uTime * 0.08, h * 4.0));
        float n2 = noise(vec2(az * 6.0 - uTime * 0.11, h * 6.0 + n1 * 1.6));
        float wave1 = sin(vWorldPos.x * 4.8 + uTime * 0.28 + n1 * 2.2);
        float wave2 = sin(vWorldPos.x * 7.6 - uTime * 0.22 + n2 * 1.9);

        float band1 = exp(-pow((h - 0.27 - wave1 * 0.075) * 9.5, 2.0));
        float band2 = exp(-pow((h - 0.37 - wave2 * 0.065) * 11.0, 2.0));
        float mask = smoothstep(-0.35, 0.35, -vWorldPos.z) * smoothstep(0.03, 0.16, h) * (1.0 - smoothstep(0.58, 0.9, h));
        float curtain = 0.45 + 0.55 * sin(az * 24.0 + uTime * 0.48 + n2 * 4.0);

        col += uAuroraA * band1 * mask * 0.52 * curtain;
        col += uAuroraB * band2 * mask * 0.44 * (0.6 + 0.4 * n2);
        col += uAuroraC * band1 * band2 * mask * 0.65;

        // Soft glowing horizon mist
        float horizonGlow = exp(-pow(h * 6.5, 2.0)) * 0.24;
        col += mix(uAuroraB, uAuroraA, 0.4) * horizonGlow;

        // Dense twinkling starry sky + occasional bright star glint
        if (h > 0.06) {
          vec2 starUV = floor(vec2(az * 54.0, h * 110.0));
          float n = hash(starUV);
          if (n > 0.982) {
            float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + fract(n * 97.0) * 4.2) + n * 70.0);
            float warm = fract(n * 19.3);
            vec3 starCol = mix(vec3(0.82, 0.92, 1.0), vec3(1.0, 0.94, 0.78), warm);
            float intensity = n > 0.996 ? 1.45 : 0.85;
            col += starCol * twinkle * intensity * smoothstep(0.06, 0.22, h);
          }
        }

        // Subtle Milky Way dust shimmer
        float mw = exp(-pow((h - 0.55 + vWorldPos.x * 0.35) * 4.8, 2.0)) * noise(vec2(az * 9.0, h * 9.0));
        col += vec3(0.24, 0.32, 0.55) * mw * 0.22;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createRedCarpetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b1e32';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#a8283e';
  for (let i = 0; i < 256; i += 32) {
    ctx.fillRect(0, i, 256, 12);
  }
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(14, 0, 10, 256);
  ctx.fillRect(232, 0, 10, 256);
  // Subtle ornate diamonds
  ctx.strokeStyle = 'rgba(242, 193, 78, 0.28)';
  ctx.lineWidth = 3;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(128, y - 16);
    ctx.lineTo(154, y);
    ctx.lineTo(128, y + 16);
    ctx.lineTo(102, y);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
