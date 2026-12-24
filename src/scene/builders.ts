import * as THREE from 'three';
import {
  createCandyCaneTexture,
  createGlowTexture,
  createLogCabinTexture,
  createNameTagTexture,
  createPineFoliageTexture,
  createShadowBlobTexture,
  createSignboardTexture,
  createStarFlareTexture,
  createWindowTexture,
} from './textures';

export interface CoupleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  scarfTail: THREE.Mesh;
  eyelids: THREE.Mesh[];
  jacketMat: THREE.MeshStandardMaterial;
  tagSprite: THREE.Sprite;
  updateName: (name: string) => void;
  updateOutfitColor: (hex: string) => void;
}

export interface TwinkleHandle {
  mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
  phase: number;
  baseIntensity: number;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
let sharedPineTex: THREE.CanvasTexture | null = null;
let sharedLogTex: THREE.CanvasTexture | null = null;
let sharedStarTex: THREE.CanvasTexture | null = null;

function getShadowTex() {
  if (!sharedShadowTex) sharedShadowTex = createShadowBlobTexture();
  return sharedShadowTex;
}
function getPineTex() {
  if (!sharedPineTex) sharedPineTex = createPineFoliageTexture();
  return sharedPineTex;
}
function getLogTex() {
  if (!sharedLogTex) sharedLogTex = createLogCabinTexture();
  return sharedLogTex;
}
function getStarTex() {
  if (!sharedStarTex) sharedStarTex = createStarFlareTexture('#fff0a8');
  return sharedStarTex;
}

function addContactShadow(parent: THREE.Group, radius = 0.65) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getShadowTex(),
      transparent: true,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  parent.add(shadow);
}

export function createCharacter(options: {
  name: string;
  outfitColor: string;
  hairColor: string;
  scarfColor: string;
  skinColor?: string;
  isLongHair?: boolean;
  tagAccent?: string;
}): CoupleRig {
  const {
    name,
    outfitColor,
    hairColor,
    scarfColor,
    skinColor = '#f4c8a6',
    isLongHair = false,
    tagAccent = '#ffd166',
  } = options;

  const group = new THREE.Group();
  addContactShadow(group, 0.56);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.58 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.48 });
  const furMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#293548', roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#54301b', roughness: 0.55 });

  // Legs with fur-trimmed boots
  const makeLeg = (x: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, 0.54, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.28, 6, 10), pantsMat);
    leg.position.y = -0.22;
    legPivot.add(leg);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.09, 10), furMat);
    cuff.position.y = -0.35;
    legPivot.add(cuff);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.15, 0.31), bootMat);
    boot.position.set(0, -0.46, 0.055);
    legPivot.add(boot);
    return legPivot;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  bodyGroup.add(leftLeg, rightLeg);

  // Cozy winter coat torso + fluffy white hem trim
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.64, 14), jacketMat);
  torso.position.y = 0.86;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 8, 16), furMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = 0.56;
  bodyGroup.add(hemTrim);

  // Coat buttons
  for (const by of [0.74, 0.88, 1.02]) {
    const btn = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.5, roughness: 0.3 })
    );
    btn.position.set(0, by, 0.265);
    bodyGroup.add(btn);
  }

  // Scarf ring & animated swinging tail
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.068, 8, 16), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.16;
  bodyGroup.add(scarfRing);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.055), scarfMat);
  scarfTail.position.set(0.13, 0.99, 0.25);
  scarfTail.rotation.z = -0.15;
  bodyGroup.add(scarfTail);

  // Articulated arms with white cuffs & mittens
  const makeArm = (x: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(x, 1.09, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.3, 6, 8), jacketMat);
    arm.position.y = -0.22;
    armPivot.add(arm);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.032, 6, 10), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.37;
    armPivot.add(cuff);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), scarfMat);
    mitten.position.y = -0.45;
    armPivot.add(mitten);
    return armPivot;
  };
  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);
  bodyGroup.add(leftArm, rightArm);

  // Head group (allows turning, nodding, and gentle breathing bob)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 18), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Eyes + sparkle highlight + blinking eyelids
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1d28' });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#ff8da1', transparent: true, opacity: 0.7 });
  const eyelids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
    eye.position.set(s * 0.1, 0.03, 0.25);
    headGroup.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), glintMat);
    glint.position.set(s * 0.1 + 0.012, 0.044, 0.28);
    headGroup.add(glint);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), skinMat);
    lid.position.set(s * 0.1, 0.03, 0.268);
    lid.scale.y = 0.01;
    headGroup.add(lid);
    eyelids.push(lid);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), cheekMat);
    cheek.scale.set(1.25, 0.65, 0.35);
    cheek.position.set(s * 0.165, -0.05, 0.23);
    headGroup.add(cheek);
  }

  // Warm little smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#7a3b3f' })
  );
  smile.position.set(0, -0.04, 0.265);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  // Hair
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairTop.position.set(0, 0.02, -0.02);
  headGroup.add(hairTop);

  if (isLongHair) {
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.62, 12), hairMat);
    hairBack.position.set(0, -0.2, -0.14);
    headGroup.add(hairBack);
  }

  // Cozy knitted beanie with fluffy trim & pom-pom
  const hatColor = isLongHair ? '#d62849' : '#1e3a5f';
  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.06, 8, 18), furMat);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 0.2;
  headGroup.add(hatTrim);
  const beanie = new THREE.Mesh(
    new THREE.ConeGeometry(0.255, 0.36, 14),
    new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.68 })
  );
  beanie.position.set(0, 0.36, -0.05);
  beanie.rotation.x = -0.25;
  headGroup.add(beanie);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), furMat);
  pom.position.set(0, 0.52, -0.12);
  headGroup.add(pom);

  // Floating Name Tag sprite
  const tagTex = createNameTagTexture(name, tagAccent);
  const tagMat = new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false });
  const tagSprite = new THREE.Sprite(tagMat);
  tagSprite.scale.set(1.75, 0.52, 1);
  tagSprite.position.set(0, 2.42, 0);
  tagSprite.renderOrder = 20;
  group.add(tagSprite);

  return {
    group,
    bodyGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    scarfTail,
    eyelids,
    jacketMat,
    tagSprite,
    updateName: (newName: string) => {
      tagMat.map?.dispose();
      tagMat.map = createNameTagTexture(newName, tagAccent);
      tagMat.needsUpdate = true;
    },
    updateOutfitColor: (hex: string) => {
      jacketMat.color.set(hex);
    },
  };
}

export function createChristmasTree(
  height = 5,
  isHero = false,
  twinkles?: TwinkleHandle[]
): { group: THREE.Group; topStar: THREE.Object3D } {
  const group = new THREE.Group();
  addContactShadow(group, height * 0.36);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d2c19', roughness: 0.9 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.055, height * 0.08, height * 0.24, 10),
    trunkMat
  );
  trunk.position.y = height * 0.12;
  group.add(trunk);

  const layers = isHero ? 7 : 5;
  const greenMat = new THREE.MeshStandardMaterial({
    map: getPineTex(),
    color: isHero ? '#1c7c4e' : '#1b6240',
    roughness: 0.82,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.62 });

  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const radius = height * (0.37 - t * 0.24);
    const coneH = height * (0.32 - t * 0.08);
    const y = height * 0.23 + i * height * (0.65 / layers);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, coneH, 12), greenMat);
    cone.position.y = y + coneH * 0.36;
    cone.rotation.y = i * 0.52;
    cone.castShadow = true;
    group.add(cone);

    const snowRim = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.78, radius * 0.085, 6, 14),
      snowMat
    );
    snowRim.rotation.x = Math.PI / 2;
    snowRim.position.y = y + coneH * 0.02;
    group.add(snowRim);
  }

  // Spiraling warm golden fairy light garland on Hero tree
  if (isHero) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 90; i++) {
      const f = i / 90;
      const angle = f * Math.PI * 10;
      const r = height * 0.34 * (1 - f * 0.86);
      pts.push(new THREE.Vector3(Math.cos(angle) * r, height * (0.2 + f * 0.72), Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const garland = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 120, 0.04, 6, false),
      new THREE.MeshBasicMaterial({ color: '#ffd97d' })
    );
    group.add(garland);
  }

  // Twinkling ornaments & fairy bulbs
  const ornamentColors = [0xff4d6d, 0xffd166, 0x4cc9f0, 0xf72585, 0xffffff, 0xff9f1c];
  const count = isHero ? 68 : 18;
  for (let i = 0; i < count; i++) {
    const hFrac = 0.2 + Math.random() * 0.68;
    const angle = i * 2.39996;
    const radius = height * 0.34 * (1 - (hFrac - 0.16) * 0.92);
    const col = ornamentColors[i % ornamentColors.length];
    const baseInt = isHero ? 1.65 : 1.05;
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: baseInt,
      roughness: 0.18,
      metalness: 0.45,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(isHero ? 0.16 : 0.09, 8, 8), mat);
    bulb.position.set(Math.cos(angle) * radius, hFrac * height, Math.sin(angle) * radius);
    group.add(bulb);
    if (twinkles && (isHero || i % 3 === 0)) {
      twinkles.push({ mat, phase: Math.random() * Math.PI * 2, baseIntensity: baseInt });
    }
  }

  // Glowing rotating top star + crisp starburst flare
  const topStar = new THREE.Group();
  topStar.position.y = height + (isHero ? 0.4 : 0.2);
  const starGeo = new THREE.OctahedronGeometry(isHero ? 0.68 : 0.34, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: '#fff1a6' });
  const star1 = new THREE.Mesh(starGeo, starMat);
  const star2 = new THREE.Mesh(starGeo, starMat);
  star2.rotation.y = Math.PI / 4;
  star2.rotation.z = Math.PI / 4;
  topStar.add(star1, star2);
  group.add(topStar);

  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getStarTex(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flare.scale.setScalar(isHero ? 4.8 : 2.1);
  flare.position.copy(topStar.position);
  group.add(flare);

  return { group, topStar };
}

export function createGiftBox(size = 0.9, boxColor = '#e63946', ribbonColor = '#ffd166'): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, size * 0.72);
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(size, size * 0.85, size),
    new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.38, metalness: 0.1 })
  );
  body.position.y = size * 0.425;
  body.castShadow = true;
  g.add(body);

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.07, size * 0.18, size * 1.07),
    new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.35 })
  );
  lid.position.y = size * 0.82;
  g.add(lid);

  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    emissive: ribbonColor,
    emissiveIntensity: 0.22,
    metalness: 0.55,
    roughness: 0.25,
  });
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.09, size * 0.92, size * 0.16), ribMat);
  rib1.position.y = size * 0.46;
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.16, size * 0.92, size * 1.09), ribMat);
  rib2.position.y = size * 0.46;
  g.add(rib1, rib2);

  const bowL = new THREE.Mesh(new THREE.TorusGeometry(size * 0.19, size * 0.052, 8, 16), ribMat);
  bowL.position.set(-size * 0.16, size * 0.98, 0);
  bowL.rotation.set(0.3, 0.2, 0.6);
  const bowR = bowL.clone();
  bowR.position.x = size * 0.16;
  bowR.rotation.z = -0.6;
  g.add(bowL, bowR);
  return g;
}

export function createCandyCaneArch(
  radius = 3.2,
  tube = 0.26,
  withFairyLights = true,
  twinkles?: TwinkleHandle[]
): THREE.Group {
  const g = new THREE.Group();
  const tex = createCandyCaneTexture(10);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.08 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-radius, 0, 0),
    new THREE.Vector3(-radius, radius * 0.78, 0),
    new THREE.Vector3(-radius * 0.65, radius * 1.25, 0),
    new THREE.Vector3(0, radius * 1.42, 0),
    new THREE.Vector3(radius * 0.65, radius * 1.25, 0),
    new THREE.Vector3(radius, radius * 0.78, 0),
    new THREE.Vector3(radius, 0, 0),
  ]);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, tube, 14, false), mat);
  g.add(mesh);

  if (withFairyLights) {
    const bulbGeo = new THREE.SphereGeometry(0.115, 8, 8);
    const bulbColors = [0xffe066, 0xffffff, 0xff9f43, 0xff6b81];
    const pts = curve.getPoints(20);
    pts.forEach((p, idx) => {
      if (idx === 0 || idx === pts.length - 1) return;
      const col = bulbColors[idx % bulbColors.length];
      const bMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.8,
      });
      const b = new THREE.Mesh(bulbGeo, bMat);
      b.position.copy(p).add(new THREE.Vector3(0, 0, tube + 0.06));
      g.add(b);
      if (twinkles) {
        twinkles.push({ mat: bMat, phase: idx * 0.65, baseIntensity: 1.8 });
      }
    });
  }
  return g;
}

export function createCandyCanePole(height = 2.6): THREE.Group {
  const g = new THREE.Group();
  const tex = createCandyCaneTexture(6);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, height * 0.75, 0),
    new THREE.Vector3(0.18, height, 0),
    new THREE.Vector3(0.55, height * 1.03, 0),
    new THREE.Vector3(0.7, height * 0.78, 0),
  ]);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.14, 12, false), mat);
  g.add(mesh);
  return g;
}

export function createLamppost(height = 3.5): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, 0.55);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.7, roughness: 0.32 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, height, 10), poleMat);
  pole.position.y = height / 2;
  g.add(pole);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#fff3b0' })
  );
  lamp.position.y = height + 0.18;
  g.add(lamp);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('#ffe8a3', 'rgba(255,214,102,0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.setScalar(2.8);
  glow.position.copy(lamp.position);
  g.add(glow);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 8), poleMat);
  cap.position.y = height + 0.44;
  g.add(cap);
  return g;
}

export function createCottage(
  roofColor = '#28446b',
  twinkles?: TwinkleHandle[]
): { group: THREE.Group; chimneyTop: THREE.Vector3; windowLight: THREE.PointLight } {
  const g = new THREE.Group();
  addContactShadow(g, 2.75);

  const wallMat = new THREE.MeshStandardMaterial({
    map: getLogTex(),
    roughness: 0.85,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 3.2), wallMat);
  body.position.y = 1.2;
  body.castShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.15, 2.25, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 })
  );
  roof.position.y = 3.38;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.16, 1, 0.99);
  g.add(roof);

  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(3.25, 1.38, 4),
    new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.62 })
  );
  snowCap.position.y = 3.85;
  snowCap.rotation.y = Math.PI / 4;
  snowCap.scale.set(1.13, 0.6, 0.97);
  g.add(snowCap);

  // Roofline twinkling icicle string lights
  const roofLightCols = [0xffe066, 0xff6b81, 0xffffff, 0x72efdd];
  for (let i = -3; i <= 3; i++) {
    const col = roofLightCols[Math.abs(i) % roofLightCols.length];
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.9,
    });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), mat);
    b.position.set(i * 0.56, 2.42, 1.85);
    g.add(b);
    if (twinkles) twinkles.push({ mat, phase: i * 0.9 + Math.random(), baseIntensity: 1.9 });
  }

  // Chimney
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 1.35, 0.58),
    new THREE.MeshStandardMaterial({ color: '#6b3a3a', roughness: 0.88 })
  );
  chimney.position.set(1.1, 3.65, -0.5);
  g.add(chimney);
  const chimneyTop = new THREE.Vector3(1.1, 4.45, -0.5);

  // Warm glowing windows + cozy amber spill light onto snow
  const winTex = createWindowTexture();
  const winMat = new THREE.MeshBasicMaterial({ map: winTex });
  for (const x of [-1.05, 1.05]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), winMat);
    win.position.set(x, 1.35, 1.62);
    g.add(win);
  }
  const windowLight = new THREE.PointLight(0xffb85c, 1.15, 10);
  windowLight.position.set(0, 1.5, 2.55);
  g.add(windowLight);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 1.32, 0.12),
    new THREE.MeshStandardMaterial({ color: '#522818', roughness: 0.78 })
  );
  door.position.set(0, 0.66, 1.61);
  g.add(door);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.055, 6, 12),
    new THREE.MeshStandardMaterial({ color: '#1b6b3f', roughness: 0.7 })
  );
  wreath.position.set(0, 1.04, 1.69);
  g.add(wreath);

  return { group: g, chimneyTop, windowLight };
}

export function createFerrisWheel(twinkles?: TwinkleHandle[]): {
  group: THREE.Group;
  wheel: THREE.Group;
  gondolas: THREE.Group[];
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#dbeafe', metalness: 0.5, roughness: 0.35 });
  for (const z of [-1.1, 1.1]) {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 11.4, 8), frameMat);
    legL.position.set(-2.6, 5.2, z);
    legL.rotation.z = -0.25;
    const legR = legL.clone();
    legR.position.x = 2.6;
    legR.rotation.z = 0.25;
    group.add(legL, legR);
  }

  const wheel = new THREE.Group();
  wheel.position.set(0, 10.2, 0);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.18, 10, 40),
    new THREE.MeshBasicMaterial({ color: '#b8e0ff' })
  );
  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(5.1, 0.11, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#ffd166' })
  );
  wheel.add(rim, innerRim);

  const gondolas: THREE.Group[] = [];
  const gondolaColors = [0xff4d6d, 0xffd166, 0x4cc9f0, 0x9b5de5, 0x06d6a0, 0xff9f1c];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 13.6, 6),
      new THREE.MeshBasicMaterial({ color: '#cbd5e1' })
    );
    spoke.rotation.z = a;
    wheel.add(spoke);

    const col = gondolaColors[i % gondolaColors.length];
    const bMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.9,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bMat);
    bulb.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0.24);
    wheel.add(bulb);
    if (twinkles) twinkles.push({ mat: bMat, phase: i * 0.52, baseIntensity: 1.9 });

    // Self-leveling gondola pivot
    const podPivot = new THREE.Group();
    podPivot.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0);
    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.7, 0.75),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.5,
      })
    );
    pod.position.y = -0.32;
    podPivot.add(pod);
    wheel.add(podPivot);
    gondolas.push(podPivot);
  }
  group.add(wheel);
  return { group, wheel, gondolas };
}

export function createCarousel(twinkles?: TwinkleHandle[]): {
  group: THREE.Group;
  spinner: THREE.Group;
  horses: THREE.Object3D[];
} {
  const group = new THREE.Group();
  addContactShadow(group, 4.1);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.5, 3.85, 0.48, 28),
    new THREE.MeshStandardMaterial({ color: '#f3d58d', roughness: 0.38, metalness: 0.25 })
  );
  base.position.y = 0.24;
  group.add(base);

  const spinner = new THREE.Group();
  const centerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 3.65, 12),
    new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.65, roughness: 0.22 })
  );
  centerPole.position.y = 2.02;
  spinner.add(centerPole);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.85, 1.9, 18),
    new THREE.MeshStandardMaterial({ map: createCandyCaneTexture(3), roughness: 0.4 })
  );
  roof.position.y = 4.6;
  spinner.add(roof);

  const finial = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshBasicMaterial({ color: '#fff3a3' })
  );
  finial.position.y = 5.7;
  spinner.add(finial);

  const horses: THREE.Object3D[] = [];
  const horseColors = ['#fff8f0', '#f472b6', '#60a5fa', '#ffd166', '#c084fc', '#4ade80'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 2.45;
    const z = Math.sin(a) * 2.45;
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 3.45, 6),
      new THREE.MeshStandardMaterial({ color: '#ffe599', metalness: 0.6, roughness: 0.2 })
    );
    rod.position.set(x, 2.0, z);
    spinner.add(rod);

    const horse = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.54, 6, 8),
      new THREE.MeshStandardMaterial({ color: horseColors[i], roughness: 0.35 })
    );
    horse.rotation.z = Math.PI / 2;
    horse.position.set(x, 1.5, z);
    horse.rotation.y = -a;
    spinner.add(horse);
    horses.push(horse);

    const bCol = i % 2 === 0 ? 0xffe680 : 0xff8fab;
    const bMat = new THREE.MeshStandardMaterial({
      color: bCol,
      emissive: bCol,
      emissiveIntensity: 2.0,
    });
    const rimBulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bMat);
    rimBulb.position.set(Math.cos(a) * 3.7, 3.68, Math.sin(a) * 3.7);
    spinner.add(rimBulb);
    if (twinkles) twinkles.push({ mat: bMat, phase: i * 1.04, baseIntensity: 2.0 });
  }
  group.add(spinner);
  return { group, spinner, horses };
}

export function createSantaHelicopter(): {
  group: THREE.Group;
  rotor: THREE.Group;
  tailRotor: THREE.Group;
  navLight: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.25, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.28, metalness: 0.68 });
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 16), redMat);
  cabin.scale.set(1.38, 0.92, 1.02);
  group.add(cabin);

  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 16, 14),
    new THREE.MeshStandardMaterial({
      color: '#ffe8a3',
      emissive: '#ffb703',
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.85,
    })
  );
  glass.position.set(0.55, 0.15, 0);
  glass.scale.set(0.95, 0.72, 0.92);
  group.add(glass);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.25, 10), redMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-1.92, 0.15, 0);
  group.add(tail);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.8, 0.12), goldMat);
  tailFin.position.set(-2.98, 0.45, 0);
  group.add(tailFin);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(-3.0, 0.52, 0.18);
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.04), goldMat));
  tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.04), goldMat));
  group.add(tailRotor);

  // Blinking navigation beacon
  const navLight = new THREE.MeshBasicMaterial({ color: '#ff3b5c' });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), navLight);
  beacon.position.set(-2.98, 0.92, 0);
  group.add(beacon);

  // Warm downward spotlight cone
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 7.2, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  cone.position.set(1.1, -3.9, 0);
  cone.rotation.z = 0.2;
  group.add(cone);

  for (const z of [-0.65, 0.65]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.25, 8), goldMat);
    skid.rotation.z = Math.PI / 2;
    skid.position.set(0, -1.0, z);
    group.add(skid);
  }

  const rotor = new THREE.Group();
  rotor.position.set(0, 1.16, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 8), goldMat);
  mast.position.y = -0.15;
  rotor.add(mast);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.05, 0.24), goldMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 4.6), goldMat);
  rotor.add(blade1, blade2);
  group.add(rotor);

  return { group, rotor, tailRotor, navLight };
}

export function createSantaFigure(scale = 1): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, 0.68 * scale);
  const red = new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.55 });
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: '#f6c9a5', roughness: 0.65 });
  const belt = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.55 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.6, roughness: 0.25 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.1, 16), red);
  body.position.y = 0.78;
  g.add(body);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 18), white);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.28;
  g.add(trim);
  const beltMesh = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.08, 8, 18), belt);
  beltMesh.rotation.x = Math.PI / 2;
  beltMesh.position.y = 0.7;
  g.add(beltMesh);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.1), gold);
  buckle.position.set(0, 0.7, 0.52);
  g.add(buckle);

  // Arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 6, 8), red);
    arm.position.set(s * 0.56, 0.96, 0.08);
    arm.rotation.z = s * 0.5;
    arm.rotation.x = -0.35;
    g.add(arm);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), white);
    glove.position.set(s * 0.72, 1.15, 0.22);
    g.add(glove);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), skin);
  head.position.y = 1.56;
  g.add(head);

  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), white);
  beard.scale.set(1.08, 1.12, 0.82);
  beard.position.set(0, 1.38, 0.18);
  g.add(beard);

  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.085, 8, 16), white);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 1.78;
  g.add(hatTrim);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 14), red);
  hat.position.set(0, 2.1, -0.05);
  hat.rotation.x = -0.25;
  g.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), white);
  pom.position.set(0, 2.38, -0.2);
  g.add(pom);

  for (const x of [-0.22, 0.22]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.36), belt);
    boot.position.set(x, 0.125, 0.06);
    g.add(boot);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createSantaSleigh(): { group: THREE.Group; deerLegs: THREE.Mesh[] } {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.3, metalness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.26, metalness: 0.72 });

  const tub = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.45), red);
  tub.position.y = 0.72;
  g.add(tub);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.46, 12, 1, false, 0, Math.PI), red);
  back.rotation.z = Math.PI / 2;
  back.position.set(-1.3, 1.0, 0);
  g.add(back);

  for (const z of [-0.62, 0.62]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.12), gold);
    r.position.set(0.1, 0.1, z);
    g.add(r);
  }

  const santa = createSantaFigure(0.82);
  santa.position.set(-0.2, 0.55, 0);
  santa.rotation.y = Math.PI / 2;
  g.add(santa);

  const bag = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.8 })
  );
  bag.position.set(-0.9, 1.35, 0);
  g.add(bag);

  const deerLegs: THREE.Mesh[] = [];
  const fur = new THREE.MeshStandardMaterial({ color: '#8d5b3c', roughness: 0.78 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.65 });
  for (const [rx, rz] of [
    [2.8, -0.52],
    [2.8, 0.52],
    [4.7, 0],
  ]) {
    const deer = new THREE.Group();
    deer.position.set(rx, 0, rz);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.78, 6, 8), fur);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.85;
    deer.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.65, 8), fur);
    neck.position.set(0.45, 1.25, 0);
    neck.rotation.z = -0.35;
    deer.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), fur);
    head.scale.set(1.25, 0.9, 0.85);
    head.position.set(0.68, 1.54, 0);
    deer.add(head);
    if (rx > 4) {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff2a55' }));
      nose.position.set(0.95, 1.52, 0);
      deer.add(nose);
      const flare = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowTexture('#ff3366', 'rgba(255,40,80,0)'),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flare.scale.setScalar(1.1);
      flare.position.copy(nose.position);
      deer.add(flare);
    }
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), antlerMat);
      ant.position.set(0.62, 1.88, s * 0.14);
      ant.rotation.x = s * 0.45;
      deer.add(ant);
    }
    for (const [lx, lz] of [
      [-0.32, -0.16],
      [-0.32, 0.16],
      [0.32, -0.16],
      [0.32, 0.16],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.72, 6), fur);
      leg.position.set(lx, 0.36, lz);
      deer.add(leg);
      deerLegs.push(leg);
    }
    const rein = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 2.25, 4),
      new THREE.MeshBasicMaterial({ color: '#ffd166' })
    );
    rein.rotation.z = Math.PI / 2;
    rein.position.set(-1.1, 1.0, 0);
    deer.add(rein);
    g.add(deer);
  }
  return { group: g, deerLegs };
}

export function createChristmasTrain(): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  funnelOffset: THREE.Vector3;
} {
  const train = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.34, metalness: 0.25 });
  const green = new THREE.MeshStandardMaterial({ color: '#1b6b46', roughness: 0.38, metalness: 0.2 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd166', metalness: 0.65, roughness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });

  const wheels: THREE.Mesh[] = [];
  const addWheels = (parent: THREE.Group, zOffsets: number[]) => {
    zOffsets.forEach((z) => {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), gold);
        w.rotation.z = Math.PI / 2;
        w.position.set(side * 0.48, 0.24, z);
        parent.add(w);
        wheels.push(w);
      }
    });
  };

  const loco = new THREE.Group();
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 14), red);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 0.65, 0.25);
  loco.add(boiler);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.16, 0.9), green);
  cab.position.set(0, 0.85, -0.75);
  loco.add(cab);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.58, 10), dark);
  funnel.position.set(0, 1.28, 0.72);
  loco.add(funnel);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: '#fff3a3' }));
  lamp.position.set(0, 0.78, 1.02);
  loco.add(lamp);
  // Headlight glow cone
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 3.6, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0, 0.72, 2.8);
  loco.add(beam);

  const cow = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.38, 4), gold);
  cow.rotation.x = Math.PI / 2;
  cow.position.set(0, 0.3, 1.06);
  loco.add(cow);
  addWheels(loco, [-0.75, 0.15, 0.7]);
  train.add(loco);

  const carColors = [green, red];
  for (let i = 0; i < 2; i++) {
    const car = new THREE.Group();
    car.position.z = -2.2 - i * 1.85;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.74, 1.42), carColors[i]);
    body.position.y = 0.62;
    car.add(body);
    const gift = createGiftBox(0.56, i === 0 ? '#ffd166' : '#a78bfa', '#ffffff');
    gift.position.y = 0.96;
    car.add(gift);
    addWheels(car, [-0.45, 0.45]);
    train.add(car);
  }
  return { group: train, wheels, funnelOffset: new THREE.Vector3(0, 1.62, 0.72) };
}

/** Cheerful Olaf-inspired snowman companion matching Reference 1 */
export function createSnowman(): { group: THREE.Group; rightArm: THREE.Mesh } {
  const g = new THREE.Group();
  addContactShadow(g, 0.72);
  const snow = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.62 });
  const coal = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.7 });
  const stickMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.88 });

  // Stubby cute snow feet
  for (const fx of [-0.18, 0.18]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), snow);
    foot.scale.set(1.0, 0.65, 1.35);
    foot.position.set(fx, 0.1, 0.08);
    g.add(foot);
  }

  // Stacked pear-shaped snow body
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 16), snow);
  b1.scale.set(1.08, 0.88, 1.0);
  b1.position.y = 0.56;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), snow);
  b2.position.y = 1.18;
  // Slightly tilted oblong playful head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 16, 16), snow);
  head.scale.set(0.86, 1.28, 0.92);
  head.position.y = 1.76;
  g.add(b1, b2, head);

  // 3 Coal buttons
  for (const [by, bz] of [
    [1.22, 0.36],
    [0.72, 0.52],
    [0.45, 0.52],
  ]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), coal);
    btn.scale.set(1.0, 1.0, 0.45);
    btn.position.set(0, by, bz);
    g.add(btn);
  }

  // Big cheerful cartoon eyes
  for (const s of [-1, 1]) {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 12), snow);
    white.position.set(s * 0.1, 1.88, 0.27);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), coal);
    pupil.position.set(s * 0.09, 1.88, 0.34);
    g.add(white, pupil);
  }

  // Iconic bright orange carrot nose
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.088, 0.52, 10),
    new THREE.MeshStandardMaterial({ color: '#ff6f00', roughness: 0.55 })
  );
  nose.rotation.x = Math.PI / 2 - 0.12;
  nose.position.set(0, 1.78, 0.48);
  g.add(nose);

  // Happy wide smile with cute buck tooth
  const mouth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.12, 12, 1, false, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#3b4a61' })
  );
  mouth.rotation.x = Math.PI / 2;
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 1.62, 0.28);
  g.add(mouth);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.04), snow);
  tooth.position.set(0, 1.65, 0.35);
  g.add(tooth);

  // Twig hair sprouts
  for (const [tx, rz] of [
    [-0.08, 0.32],
    [0, 0.04],
    [0.09, -0.35],
  ]) {
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.44, 6), stickMat);
    twig.position.set(tx, 2.28, -0.02);
    twig.rotation.z = rz;
    g.add(twig);
  }

  // Waving twig arms
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.85, 6), stickMat);
  leftArm.position.set(-0.58, 1.32, 0.06);
  leftArm.rotation.z = 1.05;
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.85, 6), stickMat);
  rightArm.position.set(0.58, 1.35, 0.06);
  rightArm.rotation.z = -1.05;
  g.add(leftArm, rightArm);
  return { group: g, rightArm };
}

/** Friendly Sven-inspired standing reindeer companion peeking near the snowman */
export function createFriendlyReindeer(): { group: THREE.Group; headGroup: THREE.Group } {
  const g = new THREE.Group();
  addContactShadow(g, 0.85);
  const fur = new THREE.MeshStandardMaterial({ color: '#7d6352', roughness: 0.82 });
  const chest = new THREE.MeshStandardMaterial({ color: '#cbbdb0', roughness: 0.88 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#b59d84', roughness: 0.72 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.92, 8, 12), fur);
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.05;
  g.add(body);
  const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 12), chest);
  ruff.scale.set(0.95, 1.15, 0.85);
  ruff.position.set(0, 1.15, 0.56);
  g.add(ruff);

  for (const [lx, lz] of [
    [-0.24, 0.45],
    [0.24, 0.45],
    [-0.24, -0.45],
    [0.24, -0.45],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.95, 8), fur);
    leg.position.set(lx, 0.48, lz);
    g.add(leg);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0.75);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.65, 10), fur);
  neck.position.set(0, -0.22, -0.15);
  neck.rotation.x = 0.35;
  headGroup.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), fur);
  head.scale.set(0.85, 0.95, 1.25);
  headGroup.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), muzzleMat);
  muzzle.scale.set(0.95, 0.78, 1.05);
  muzzle.position.set(0, -0.08, 0.36);
  headGroup.add(muzzle);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), new THREE.MeshBasicMaterial({ color: '#1b1d24' }));
    eye.position.set(s * 0.2, 0.08, 0.18);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(s * 0.2 + 0.015, 0.1, 0.23);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.92, 6), antlerMat);
    ant.position.set(s * 0.24, 0.56, -0.06);
    ant.rotation.z = -s * 0.42;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.48, 6), antlerMat);
    branch.position.set(s * 0.4, 0.65, 0.05);
    branch.rotation.z = -s * 0.95;
    headGroup.add(eye, glint, ant, branch);
  }
  g.add(headGroup);
  return { group: g, headGroup };
}

/** Shimmering Frozen Icicle Curtain / Drapes inspired by Reference 1 */
export function createFrozenIcicleDrape(width = 7, height = 5.4): THREE.Group {
  const g = new THREE.Group();
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#d8e9ff',
    emissive: '#818cf8',
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.82,
    roughness: 0.12,
    metalness: 0.25,
  });
  const count = 20;
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + (i / (count - 1)) * width;
    const archH = height + Math.sin((i / (count - 1)) * Math.PI) * 1.1;
    const len = 1.0 + (Math.sin(i * 2.4) * 0.5 + 0.5) * 1.9;
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.075 + (i % 2) * 0.025, len, 6), iceMat);
    icicle.rotation.x = Math.PI;
    icicle.position.set(x, archH - len / 2, (Math.sin(i * 1.7) * 0.35));
    g.add(icicle);

    if (i % 3 === 0) {
      const spark = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getStarTex(),
          color: 0xdbeafe,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      spark.scale.setScalar(0.85);
      spark.position.set(x, archH - len + 0.05, 0.2);
      g.add(spark);
    }
  }
  return g;
}

export function createPenguin(): {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
} {
  const g = new THREE.Group();
  addContactShadow(g, 0.42);
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.42, 8, 12), darkMat);
  body.position.y = 0.48;
  g.add(body);
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 })
  );
  belly.scale.set(0.95, 1.3, 0.6);
  belly.position.set(0, 0.42, 0.17);
  g.add(belly);

  const wingGeo = new THREE.CapsuleGeometry(0.065, 0.26, 4, 6);
  const leftWing = new THREE.Mesh(wingGeo, darkMat);
  leftWing.position.set(-0.28, 0.52, 0);
  const rightWing = new THREE.Mesh(wingGeo, darkMat);
  rightWing.position.set(0.28, 0.52, 0);
  g.add(leftWing, rightWing);

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.18, 6),
    new THREE.MeshStandardMaterial({ color: '#ff9f1c' })
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.72, 0.28);
  g.add(beak);
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: '#e63946' })
  );
  hat.position.set(0, 0.98, 0);
  g.add(hat);
  return { group: g, leftWing, rightWing };
}

export function createIcePalace(): { group: THREE.Group; crownStar: THREE.Object3D } {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#c7d2fe',
    emissive: '#4f46e5',
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.35,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#e0e7ff',
    emissive: '#ec4899',
    emissiveIntensity: 0.32,
    roughness: 0.2,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#ffd166',
    emissive: '#ff9f1c',
    emissiveIntensity: 0.45,
    metalness: 0.65,
    roughness: 0.22,
  });

  const main = new THREE.Mesh(new THREE.BoxGeometry(8.5, 5.2, 5.2), wallMat);
  main.position.y = 2.6;
  g.add(main);

  // Glowing gothic arched windows
  const winMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  for (const wx of [-2.8, 2.8]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.8), winMat);
    win.position.set(wx, 2.8, 2.65);
    g.add(win);
  }

  const towers: Array<[number, number, number, number]> = [
    [-4.2, 0, 1.35, 7.6],
    [4.2, 0, 1.35, 7.6],
    [-2.4, -1.6, 1.0, 9.2],
    [2.4, -1.6, 1.0, 9.2],
    [0, -1.2, 1.5, 11.4],
  ];
  towers.forEach(([x, z, r, h]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h, 12), wallMat);
    t.position.set(x, h / 2, z);
    g.add(t);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, h * 0.42, 12), roofMat);
    spire.position.set(x, h + h * 0.21, z);
    g.add(spire);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), goldMat);
    finial.position.set(x, h + h * 0.44, z);
    g.add(finial);
  });

  // Rotating crystal star crown above central spire
  const crownStar = new THREE.Group();
  crownStar.position.set(0, 17.6, -1.2);
  const starMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 0),
    new THREE.MeshBasicMaterial({ color: '#fff3b0' })
  );
  crownStar.add(starMesh);
  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getStarTex(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flare.scale.setScalar(5.5);
  crownStar.add(flare);
  g.add(crownStar);

  // Soft vertical aurora light beam behind palace
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 3.6, 26, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beam.position.set(0, 13, -1.8);
  g.add(beam);

  const portal = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.2, 0.4),
    new THREE.MeshBasicMaterial({ color: '#fde68a' })
  );
  portal.position.set(0, 1.6, 2.55);
  g.add(portal);

  const portalArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.2, 8, 22, Math.PI),
    goldMat
  );
  portalArch.position.set(0, 2.8, 2.75);
  g.add(portalArch);

  const sign = createSignboard('Museum of Us', 'Step inside the Ice Palace');
  sign.position.set(0, 4.9, 3.0);
  sign.scale.setScalar(1.25);
  g.add(sign);

  return { group: g, crownStar };
}

/** Ring of majestic snow-capped alpine mountains around the horizon */
export function createMountainRange(): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: '#1b2c4a', roughness: 0.92 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#dce8f8', roughness: 0.72 });
  const count = 20;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const dist = 54 + (i % 3) * 8;
    const h = 15 + (i % 4) * 7.5;
    const r = 10 + (i % 3) * 3.8;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    peak.position.set(Math.cos(a) * dist, h / 2 - 1.5, Math.sin(a) * dist - 10);
    peak.rotation.y = i * 1.1;
    g.add(peak);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.45, h * 0.42, 7), snowMat);
    cap.position.set(peak.position.x, h * 0.78 - 1.2, peak.position.z);
    cap.rotation.y = peak.rotation.y;
    g.add(cap);
  }
  return g;
}

export function createSignboard(title: string, subtitle: string): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, 1.15);
  const postMat = new THREE.MeshStandardMaterial({ color: '#4d2c19', roughness: 0.9 });
  for (const x of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.85, 8), postMat);
    post.position.set(x, 0.92, 0);
    g.add(post);
  }
  const boardTex = createSignboardTexture(title, subtitle);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.2, 0.14),
    [
      postMat,
      postMat,
      postMat,
      postMat,
      new THREE.MeshBasicMaterial({ map: boardTex }),
      new THREE.MeshBasicMaterial({ map: boardTex }),
    ]
  );
  board.position.y = 1.62;
  g.add(board);

  const snow = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 0.12, 0.2),
    new THREE.MeshStandardMaterial({ color: '#f3f7ff', roughness: 0.65 })
  );
  snow.position.y = 2.26;
  g.add(snow);
  return g;
}

export function createWaypointCircle(color: number): {
  group: THREE.Group;
  ring: THREE.Mesh;
  disc: THREE.Mesh;
  beacon: THREE.Mesh;
} {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.09, 10, 36),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.38, 36),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  group.add(disc);

  // Subtle vertical rising shimmer column
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.38, 3.2, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  beacon.position.y = 1.6;
  group.add(beacon);

  return { group, ring, disc, beacon };
}

/** Romantic glowing Mistletoe & Heart Kissing Arch landmark */
export function createKissingArch(twinkles?: TwinkleHandle[]): {
  group: THREE.Group;
  heartCrown: THREE.Group;
  mistletoe: THREE.Group;
} {
  const group = new THREE.Group();
  addContactShadow(group, 2.7);

  const archMat = new THREE.MeshStandardMaterial({
    color: '#ffe4ec',
    emissive: '#e11d64',
    emissiveIntensity: 0.25,
    metalness: 0.35,
    roughness: 0.25,
  });

  // Rose-gold & white fairy-lit arch
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.3, 0, 0),
    new THREE.Vector3(-2.3, 2.2, 0),
    new THREE.Vector3(-1.45, 3.65, 0),
    new THREE.Vector3(0, 4.1, 0),
    new THREE.Vector3(1.45, 3.65, 0),
    new THREE.Vector3(2.3, 2.2, 0),
    new THREE.Vector3(2.3, 0, 0),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.16, 12, false), archMat));

  // Twinkling pink/gold fairy bulbs along arch
  const bulbCols = [0xff4d94, 0xffe599, 0xffffff, 0xff85b3];
  const pts = curve.getPoints(22);
  pts.forEach((p, idx) => {
    if (idx === 0 || idx === pts.length - 1) return;
    const col = bulbCols[idx % bulbCols.length];
    const bMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 2.0,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), bMat);
    bulb.position.copy(p).add(new THREE.Vector3(0, 0, 0.2));
    group.add(bulb);
    if (twinkles) twinkles.push({ mat: bMat, phase: idx * 0.5, baseIntensity: 2.0 });
  });

  // Cozy warm pink spotlight pool
  const pool = new THREE.PointLight(0xff6b9d, 1.8, 11);
  pool.position.set(0, 3.4, 0.5);
  group.add(pool);

  // Hanging Mistletoe sprig under the apex
  const mistletoe = new THREE.Group();
  mistletoe.position.set(0, 3.85, 0);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.52, 6),
    new THREE.MeshStandardMaterial({ color: '#1b6b46' })
  );
  stem.position.y = -0.26;
  mistletoe.add(stem);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#228b54', roughness: 0.55 });
  for (const s of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), leafMat);
    leaf.scale.set(0.65, 1.35, 0.28);
    leaf.position.set(s * 0.2, -0.58, 0);
    leaf.rotation.z = s * 0.55;
    mistletoe.add(leaf);
  }
  const berryMat = new THREE.MeshStandardMaterial({
    color: '#ff2a55',
    emissive: '#ff2a55',
    emissiveIntensity: 0.65,
  });
  for (const [bx, by, bz] of [
    [0, -0.68, 0.1],
    [-0.1, -0.76, -0.05],
    [0.1, -0.75, 0.06],
  ]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), berryMat);
    berry.position.set(bx, by, bz);
    mistletoe.add(berry);
  }
  group.add(mistletoe);

  // Glowing 3D Heart Crown perched atop the arch
  const heartCrown = new THREE.Group();
  heartCrown.position.set(0, 4.75, 0);
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.35);
  heartShape.bezierCurveTo(0.55, 0.05, 0.68, 0.65, 0, 0.42);
  heartShape.bezierCurveTo(-0.68, 0.65, -0.55, 0.05, 0, -0.35);
  const heartMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(heartShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 }),
    new THREE.MeshStandardMaterial({
      color: '#ff4d94',
      emissive: '#ff1f75',
      emissiveIntensity: 1.35,
      roughness: 0.2,
    })
  );
  heartMesh.position.z = -0.07;
  heartCrown.add(heartMesh);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture('#ff85b3', 'rgba(255,77,148,0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.setScalar(2.6);
  heartCrown.add(glow);
  group.add(heartCrown);

  // Signboard beside kissing spot
  const sign = createSignboard('Kissing Spot', 'Step under the mistletoe!');
  sign.position.set(-2.9, 0, 1.35);
  sign.rotation.y = 0.52;
  group.add(sign);

  return { group, heartCrown, mistletoe };
}
