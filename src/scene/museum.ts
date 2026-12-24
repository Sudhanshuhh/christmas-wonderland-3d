import * as THREE from 'three';
import { applyTokens } from '../config/defaults';
import type { PhotoItem } from '../types';
import { createHolidayPlaceholderCanvas } from '../utils/image';
import { createGlowTexture, createRedCarpetTexture } from './textures';

export interface MuseumFrameHandle {
  index: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  captionSprite: THREE.Sprite;
  worldPos: THREE.Vector3;
  lookTarget: THREE.Vector3;
}

export interface MuseumHall {
  group: THREE.Group;
  frames: MuseumFrameHandle[];
  dustPoints: THREE.Points;
  updateFrames: (
    photos: PhotoItem[],
    captions: string[],
    theirName: string,
    yourName: string
  ) => void;
  tick: (elapsed: number) => void;
  dispose: () => void;
}

function makeCaptionTexture(index: number, caption: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(20, 24, 48, 0.85)';
  ctx.fillRect(0, 0, 512, 84);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 76);
  ctx.fillStyle = '#fff8eb';
  ctx.font = '600 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = caption.trim() || `Memory ${index + 1}`;
  ctx.fillText(label.length > 32 ? `${label.slice(0, 31)}…` : label, 256, 44, 480);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeImageTexture(dataUrl: string, fallbackCanvas: HTMLCanvasElement): Promise<THREE.CanvasTexture> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const cw = 512;
      const ch = 640;
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, cw, ch);

      const srcAspect = img.width / img.height;
      const dstAspect = cw / ch;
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
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      resolve(tex);
    };
    img.onerror = () => {
      const tex = new THREE.CanvasTexture(fallbackCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      resolve(tex);
    };
    img.src = dataUrl;
  });
}

export function createMuseumHall(): MuseumHall {
  const group = new THREE.Group();
  // Placed cleanly away from the outdoor village
  group.position.set(0, 0, -140);

  const hallW = 14;
  const hallL = 34;
  const hallH = 6.8;

  // Marble / icy floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallL),
    new THREE.MeshStandardMaterial({ color: '#d8e6f8', roughness: 0.2, metalness: 0.15 })
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  // Red velvet carpet runner
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, hallL - 2),
    new THREE.MeshStandardMaterial({ map: createRedCarpetTexture(), roughness: 0.85 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.02;
  group.add(carpet);

  // Icy lavender-blue walls
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#c6d6f5',
    emissive: '#312e81',
    emissiveIntensity: 0.16,
    roughness: 0.35,
  });
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, hallH, hallL), wallMat);
  leftWall.position.set(-hallW / 2, hallH / 2, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = hallW / 2;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, 0.4), wallMat);
  backWall.position.set(0, hallH / 2, -hallL / 2);
  const frontWall = backWall.clone();
  frontWall.position.z = hallL / 2;
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW, hallL),
    new THREE.MeshStandardMaterial({ color: '#1f2952', emissive: '#312e81', emissiveIntensity: 0.3 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = hallH;
  group.add(leftWall, rightWall, backWall, frontWall, ceiling);

  // Crystal columns & overhead warm chandelier orbs
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#818cf8',
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.3,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.7, roughness: 0.25 });

  for (let z = -12; z <= 12; z += 8) {
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, hallH, 10), pillarMat);
      col.position.set(side * (hallW / 2 - 0.5), hallH / 2, z);
      group.add(col);
    }

    // Chandelier glow orb
    const chand = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#fff3b0' })
    );
    chand.position.set(0, hallH - 0.9, z);
    group.add(chand);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('#ffe9a8', 'rgba(255,214,102,0)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.setScalar(3.6);
    glow.position.copy(chand.position);
    group.add(glow);

    const light = new THREE.PointLight(0xffe6a3, 1.4, 16);
    light.position.set(0, hallH - 1.2, z);
    group.add(light);
  }

  // 13 Ornate Gold Photo Frames: 6 left wall, 6 right wall, 1 grand centerpiece on far wall
  const frames: MuseumFrameHandle[] = [];
  const lastCacheKey: string[] = Array(13).fill('');

  const addFrame = (index: number, pos: THREE.Vector3, rotY: number, isGrand = false) => {
    const fw = isGrand ? 3.8 : 2.35;
    const fh = isGrand ? 4.4 : 2.95;

    const frameGroup = new THREE.Group();
    frameGroup.position.copy(pos);
    frameGroup.rotation.y = rotY;

    const border = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.32, fh + 0.32, 0.14), goldMat);
    frameGroup.add(border);

    const phCanvas = createHolidayPlaceholderCanvas(index, `Memory ${index + 1}`);
    const phTex = new THREE.CanvasTexture(phCanvas);
    phTex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: phTex });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), mat);
    mesh.position.z = 0.085;
    mesh.userData = { frameIndex: index };
    frameGroup.add(mesh);

    const capTex = makeCaptionTexture(index, `Memory ${index + 1}`);
    const capMat = new THREE.SpriteMaterial({ map: capTex, transparent: true });
    const captionSprite = new THREE.Sprite(capMat);
    captionSprite.scale.set(isGrand ? 3.4 : 2.35, isGrand ? 0.56 : 0.39, 1);
    captionSprite.position.set(0, -(fh / 2) - 0.45, 0.15);
    frameGroup.add(captionSprite);

    group.add(frameGroup);

    // Compute world coordinates for camera zoom/view
    const worldPos = pos.clone().add(group.position);
    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const lookTarget = worldPos.clone();
    const camPos = worldPos.clone().add(forward.multiplyScalar(isGrand ? 6.2 : 4.6));
    frames.push({ index, mesh, mat, captionSprite, worldPos: camPos, lookTarget });
  };

  for (let i = 0; i < 6; i++) {
    const z = 11.5 - i * 4.6;
    addFrame(i, new THREE.Vector3(-hallW / 2 + 0.28, 3.05, z), Math.PI / 2);
  }
  for (let i = 0; i < 6; i++) {
    const z = 11.5 - i * 4.6;
    addFrame(6 + i, new THREE.Vector3(hallW / 2 - 0.28, 3.05, z), -Math.PI / 2);
  }
  addFrame(12, new THREE.Vector3(0, 3.25, -hallL / 2 + 0.28), 0, true);

  // Subtle ambient fill inside museum
  const fill = new THREE.HemisphereLight(0xf0f4ff, 0x4b5563, 0.95);
  fill.position.set(0, hallH, 0);
  group.add(fill);

  // Floating golden dust motes drifting through chandelier light
  const dustCount = 160;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * (hallW - 1.5);
    dustPos[i * 3 + 1] = 0.6 + Math.random() * (hallH - 1.2);
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * (hallL - 2);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      map: createGlowTexture('#ffe8a3', 'rgba(255,214,102,0)'),
      color: 0xffe8a3,
      size: 0.22,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(dustPoints);

  return {
    group,
    frames,
    dustPoints,
    tick: (elapsed: number) => {
      const attr = dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const y = attr.getY(i) + Math.sin(elapsed * 0.8 + i) * 0.004;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    },
    updateFrames: (photos, captions, theirName, yourName) => {
      frames.forEach((f) => {
        const photo = photos[f.index];
        const rawCap = captions[f.index] || `Memory ${f.index + 1}`;
        const cap = applyTokens(rawCap, theirName, yourName);
        const key = `${photo?.dataUrl?.slice(0, 64) || 'none'}|${photo?.dataUrl?.length || 0}|${cap}`;
        if (lastCacheKey[f.index] === key) return;
        lastCacheKey[f.index] = key;

        // Update caption plaque
        const sprMat = f.captionSprite.material as THREE.SpriteMaterial;
        sprMat.map?.dispose();
        sprMat.map = makeCaptionTexture(f.index, cap);
        sprMat.needsUpdate = true;

        // Update artwork / real photo
        const fallback = createHolidayPlaceholderCanvas(f.index, cap);
        if (photo?.dataUrl) {
          makeImageTexture(photo.dataUrl, fallback).then((tex) => {
            f.mat.map?.dispose();
            f.mat.map = tex;
            f.mat.needsUpdate = true;
          });
        } else {
          const tex = new THREE.CanvasTexture(fallback);
          tex.colorSpace = THREE.SRGBColorSpace;
          f.mat.map?.dispose();
          f.mat.map = tex;
          f.mat.needsUpdate = true;
        }
      });
    },
    dispose: () => {
      frames.forEach((f) => {
        f.mat.map?.dispose();
        (f.captionSprite.material as THREE.SpriteMaterial).map?.dispose();
      });
    },
  };
}
