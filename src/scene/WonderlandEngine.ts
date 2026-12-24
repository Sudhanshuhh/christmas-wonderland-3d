import * as THREE from 'three';
import { LANDMARKS, THEME_PRESETS, applyTokens } from '../config/defaults';
import type {
  GiftConfig,
  LandmarkId,
  ScenePhase,
  SceneSnapshot,
} from '../types';
import { wonderlandAudio } from '../utils/audio';
import {
  createCandyCaneArch,
  createCandyCanePole,
  createCarousel,
  createCharacter,
  createChristmasTrain,
  createChristmasTree,
  createCottage,
  createFerrisWheel,
  createFriendlyReindeer,
  createFrozenIcicleDrape,
  createGiftBox,
  createIcePalace,
  createKissingArch,
  createLamppost,
  createMountainRange,
  createPenguin,
  createSantaFigure,
  createSantaHelicopter,
  createSantaSleigh,
  createSignboard,
  createSnowman,
  createWaypointCircle,
  type CoupleRig,
  type TwinkleHandle,
} from './builders';
import { createMuseumHall, type MuseumHall } from './museum';
import {
  createAuroraSkyMaterial,
  createFootprintTexture,
  createGlowTexture,
  createSmokeTexture,
  createSnowGroundTextures,
  createStarFlareTexture,
} from './textures';

interface FireworkParticle {
  mesh: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SmokeParticle {
  mesh: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface DustParticle {
  mesh: THREE.Sprite;
  life: number;
  maxLife: number;
}

interface FootprintItem {
  mesh: THREE.Mesh;
  life: number;
}

interface LanternItem {
  mesh: THREE.Group;
  speed: number;
  driftPhase: number;
  life: number;
}

export interface EngineCallbacks {
  onSnapshot: (snap: SceneSnapshot) => void;
  onOpenLetter: () => void;
  onPhotoCaptured: (sceneDataUrl: string) => void;
  onHugBurst: () => void;
  onKissStart: () => void;
  onKissComplete: () => void;
  onFlash: () => void;
}

export class WonderlandEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: EngineCallbacks;
  private config: GiftConfig;

  private skyMat: THREE.ShaderMaterial;
  private snowPoints: THREE.Points;
  private snowBasePositions: Float32Array;
  private snowCount = 1900;

  private coupleGroup = new THREE.Group();
  private charHer: CoupleRig;
  private charHim: CoupleRig;
  private coverGroup = new THREE.Group();
  private villageGroup = new THREE.Group();
  private museum: MuseumHall;

  private helicopter: {
    group: THREE.Group;
    rotor: THREE.Group;
    tailRotor: THREE.Group;
    navLight: THREE.MeshBasicMaterial;
  };
  private ferrisWheel: THREE.Group;
  private ferrisGondolas: THREE.Group[] = [];
  private carouselSpinner: THREE.Group;
  private carouselHorses: THREE.Object3D[] = [];
  private trainGroup: THREE.Group;
  private trainWheels: THREE.Mesh[] = [];
  private trainFunnelOffset = new THREE.Vector3(0, 1.62, 0.72);
  private santaSleigh: THREE.Group;
  private deerLegs: THREE.Mesh[] = [];
  private snowmanRightArm: THREE.Mesh | null = null;
  private reindeerHead: THREE.Group | null = null;
  private kissHeartCrown: THREE.Group | null = null;
  private kissMistletoe: THREE.Group | null = null;
  private kissActive = false;
  private kissTimer = 0;
  private kissPopupFired = false;
  private kissSavedHerPos = new THREE.Vector3(-0.62, 0, 0);
  private kissSavedHimPos = new THREE.Vector3(0.62, 0, 0);
  private kissSpawnClock = 0;
  private penguins: Array<{
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
  }> = [];
  private spinningStars: THREE.Object3D[] = [];
  private twinkles: TwinkleHandle[] = [];
  private chimneyWorldPositions: THREE.Vector3[] = [];
  private cottageLights: THREE.PointLight[] = [];

  private waypointMeshes = new Map<
    LandmarkId,
    { group: THREE.Group; ring: THREE.Mesh; disc: THREE.Mesh; beacon: THREE.Mesh }
  >();
  private fireworks: FireworkParticle[] = [];
  private smokes: SmokeParticle[] = [];
  private stardust: DustParticle[] = [];
  private footprints: FootprintItem[] = [];
  private lanterns: LanternItem[] = [];

  private glowTex: THREE.CanvasTexture;
  private smokeTex: THREE.CanvasTexture;
  private starTex: THREE.CanvasTexture;
  private footprintTex: THREE.CanvasTexture;

  private phase: ScenePhase = 'cover';
  private subtitle = '';
  private visited = new Set<LandmarkId>();
  private isJogging = false;
  private hugSent = false;
  private activeFrameIndex: number | null = null;
  private zoomOffset = 0;
  private cameraAngleOffset = 0;

  // Couple state
  private couplePos = new THREE.Vector3(0, 0, 2);
  private coupleYaw = Math.PI;
  private walkTarget: THREE.Vector3 | null = null;
  private walkCycle = 0;
  private waveTimer = 0;
  private lastFootprintDist = 0;
  private lastFootprintPos = new THREE.Vector3(0, 0, 2);
  private footprintSide = 1;
  private blinkTimer = 0;

  // FX spawn timers
  private introTime = 0;
  private introStage = 0;
  private lastFireworkTime = 0;
  private lastSmokeSpawn = 0;
  private lastDustSpawn = 0;
  private santaFlyProgress = 0;
  private santaActive = false;
  private frameElapsed = 0;

  // Input state
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private isDragging = false;
  private lastPointerX = 0;

  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private lastSnapTime = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private groundMesh: THREE.Mesh;

  constructor(
    container: HTMLElement,
    initialConfig: GiftConfig,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.config = initialConfig;
    this.callbacks = callbacks;

    const palette = THEME_PRESETS[initialConfig.themePreset];
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(palette.fogColor, 0.0135);

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 260);
    this.camera.position.set(0, 4.2, 13.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.glowTex = createGlowTexture('#ffffff', 'rgba(255,255,255,0)');
    this.smokeTex = createSmokeTexture();
    this.starTex = createStarFlareTexture('#ffe9a3');
    this.footprintTex = createFootprintTexture();

    // Rich cinematic twilight lighting
    const hemi = new THREE.HemisphereLight(0xbde0fe, 0x2a3b5c, 1.05);
    this.scene.add(hemi);
    const moon = new THREE.DirectionalLight(0xfff1cc, 1.05);
    moon.position.set(16, 30, 12);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    this.scene.add(moon);
    const warmFill = new THREE.PointLight(0xffcb6b, 1.65, 38);
    warmFill.position.set(0, 5.5, 2.5);
    this.scene.add(warmFill);

    // Sky Dome with layered aurora curtains
    this.skyMat = createAuroraSkyMaterial(palette);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(135, 36, 22), this.skyMat);
    this.scene.add(sky);

    // Sparkling bumped snow ground
    const { map: groundTex, bumpMap: groundBump } = createSnowGroundTextures();
    this.groundMesh = new THREE.Mesh(
      new THREE.CircleGeometry(72, 60),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        bumpMap: groundBump,
        bumpScale: 0.08,
        color: palette.snowTint,
        roughness: 0.72,
      })
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.receiveShadow = true;
    this.villageGroup.add(this.groundMesh);

    // Soft glowing village avenue path
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 34),
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.48,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.1,
      })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.025, -10);
    this.villageGroup.add(path);

    // Distant snow-capped alpine mountains wrapping the valley
    this.villageGroup.add(createMountainRange());

    // Moon glowing disc + crisp starburst aura
    const moonDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('#fff9e2', 'rgba(255,244,200,0)'),
        transparent: true,
        depthWrite: false,
      })
    );
    moonDisc.scale.setScalar(15);
    moonDisc.position.set(-16, 25, -70);
    this.villageGroup.add(moonDisc);

    // Cover vignette
    this.buildCoverVignette();
    this.scene.add(this.coverGroup);

    // Main Village Wonderland
    const built = this.buildVillage();
    this.ferrisWheel = built.ferrisWheel;
    this.ferrisGondolas = built.ferrisGondolas;
    this.carouselSpinner = built.carouselSpinner;
    this.carouselHorses = built.carouselHorses;
    this.trainGroup = built.trainGroup;
    this.trainWheels = built.trainWheels;
    this.trainFunnelOffset = built.trainFunnelOffset;
    this.santaSleigh = built.santaSleigh;
    this.deerLegs = built.deerLegs;
    this.scene.add(this.villageGroup);

    // Couple avatars (previous cozy winter couple style)
    this.charHer = createCharacter({
      name: initialConfig.theirName,
      outfitColor: initialConfig.theirOutfitColor,
      hairColor: '#5c3a21',
      scarfColor: '#f472b6',
      isLongHair: true,
      tagAccent: '#f8a5c2',
    });
    this.charHer.group.position.set(-0.62, 0, 0);

    this.charHim = createCharacter({
      name: initialConfig.yourName,
      outfitColor: initialConfig.yourOutfitColor,
      hairColor: '#1e1b24',
      scarfColor: '#ef4444',
      isLongHair: false,
      tagAccent: '#ffd166',
    });
    this.charHim.group.position.set(0.62, 0, 0);

    this.coupleGroup.add(this.charHer.group, this.charHim.group);
    this.coupleGroup.position.copy(this.couplePos);
    this.coupleGroup.visible = false;
    this.scene.add(this.coupleGroup);

    // Santa Helicopter
    this.helicopter = createSantaHelicopter();
    this.helicopter.group.visible = false;
    this.scene.add(this.helicopter.group);

    // Museum of Us
    this.museum = createMuseumHall();
    this.museum.updateFrames(
      initialConfig.photos,
      initialConfig.frameCaptions,
      initialConfig.theirName,
      initialConfig.yourName
    );
    this.scene.add(this.museum.group);

    // Multi-depth falling snow
    this.snowBasePositions = new Float32Array(this.snowCount * 3);
    for (let i = 0; i < this.snowCount; i++) {
      this.snowBasePositions[i * 3] = (Math.random() - 0.5) * 74;
      this.snowBasePositions[i * 3 + 1] = Math.random() * 28;
      this.snowBasePositions[i * 3 + 2] = (Math.random() - 0.5) * 74 - 8;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.snowBasePositions.slice(), 3)
    );
    const snowMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: 0xffffff,
      size: 0.3,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.snowPoints);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.emitSnapshot(true);
    this.animate();
  }

  private buildCoverVignette() {
    const coverArch = createCandyCaneArch(3.4, 0.24, true, this.twinkles);
    coverArch.position.set(0, 0, 5.2);
    this.coverGroup.add(coverArch);

    const santa = createSantaFigure(1.18);
    santa.position.set(-0.55, 0, 4.9);
    santa.rotation.y = 0.25;
    this.coverGroup.add(santa);

    const bigGift = createGiftBox(1.55, '#d92638', '#ffd166');
    bigGift.position.set(1.25, 0, 5.1);
    bigGift.rotation.y = -0.35;
    this.coverGroup.add(bigGift);

    const smGift = createGiftBox(0.85, '#9b5de5', '#ffe066');
    smGift.position.set(-2.1, 0, 5.3);
    smGift.rotation.y = 0.45;
    this.coverGroup.add(smGift);

    const spots: Array<[number, number, number]> = [
      [-6.5, 2.2, 5.6],
      [-4.2, 3.8, 4.6],
      [4.2, 3.8, 4.6],
      [6.5, 2.2, 5.4],
      [-8.5, 5.2, 5.8],
      [8.5, 5.2, 5.5],
    ];
    spots.forEach(([x, z, h]) => {
      const { group, topStar } = createChristmasTree(h, false, this.twinkles);
      group.position.set(x, 0, z);
      this.coverGroup.add(group);
      this.spinningStars.push(topStar);
    });

    for (const x of [-3.4, 3.4]) {
      const lamp = createLamppost(3.8);
      lamp.position.set(x, 0, 6.2);
      this.coverGroup.add(lamp);
      const cane = createCandyCanePole(2.4);
      cane.position.set(x * 0.72, 0, 5.9);
      cane.rotation.y = x < 0 ? 0 : Math.PI;
      this.coverGroup.add(cane);
    }
  }

  private buildVillage() {
    const heroTree = createChristmasTree(11.8, true, this.twinkles);
    heroTree.group.position.set(6.5, 0, -10.5);
    this.villageGroup.add(heroTree.group);
    this.spinningStars.push(heroTree.topStar);

    const giftColors = ['#e63946', '#4cc9f0', '#9b5de5', '#ff9f1c', '#06d6a0'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const g = createGiftBox(
        0.75 + (i % 3) * 0.28,
        giftColors[i % giftColors.length],
        '#ffd166'
      );
      g.position.set(6.5 + Math.cos(a) * 2.6, 0, -10.5 + Math.sin(a) * 2.6);
      g.rotation.y = a;
      this.villageGroup.add(g);
    }

    for (const z of [-1.5, -8.5, -16.5]) {
      const arch = createCandyCaneArch(3.15, 0.2, true, this.twinkles);
      arch.position.set(0, 0, z);
      this.villageGroup.add(arch);
    }

    for (let z = 2; z >= -20; z -= 5.5) {
      for (const side of [-1, 1]) {
        const lamp = createLamppost(3.4);
        lamp.position.set(side * 3.85, 0, z);
        this.villageGroup.add(lamp);
      }
    }

    const cottageCoords: Array<[number, number, number, string]> = [
      [-10.5, -3.5, 0.45, '#2b4570'],
      [-13.5, -16.5, 0.65, '#6b2737'],
      [11.5, -4.5, -0.5, '#1e5245'],
      [15, -18.5, -0.7, '#3f3063'],
      [-17, -9, 1.1, '#264653'],
    ];
    cottageCoords.forEach(([x, z, rot, roof]) => {
      const { group, chimneyTop, windowLight } = createCottage(roof, this.twinkles);
      group.position.set(x, 0, z);
      group.rotation.y = rot;
      this.villageGroup.add(group);
      this.cottageLights.push(windowLight);
      const worldChim = chimneyTop.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(new THREE.Vector3(x, 0, z));
      this.chimneyWorldPositions.push(worldChim);
    });

    const ringTrees: Array<[number, number, number]> = [
      [-15, 2, 5.2],
      [-12, 5, 4.4],
      [11, 3, 5.0],
      [14.5, -1, 6.2],
      [-19, -20, 6.5],
      [19, -22, 6.4],
      [-10, -25, 5.8],
      [10, -25, 5.6],
      [-22, -6, 6.0],
      [22, -10, 6.0],
      [-7, -14, 4.5],
      [16, -8, 4.8],
      [0, -35, 7.2],
      [-13, -31, 6.8],
      [13, -31, 6.8],
    ];
    ringTrees.forEach(([x, z, h]) => {
      const { group, topStar } = createChristmasTree(h, false, this.twinkles);
      group.position.set(x, 0, z);
      this.villageGroup.add(group);
      this.spinningStars.push(topStar);
    });

    const fw = createFerrisWheel(this.twinkles);
    fw.group.position.set(-14, 0, -27);
    fw.group.rotation.y = 0.35;
    this.villageGroup.add(fw.group);

    const car = createCarousel(this.twinkles);
    car.group.position.set(13.5, 0, -13);
    this.villageGroup.add(car.group);

    const track = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.09, 6, 56),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.72, roughness: 0.38 })
    );
    track.rotation.x = Math.PI / 2;
    track.position.set(6.5, 0.06, -10.5);
    this.villageGroup.add(track);
    const train = createChristmasTrain();
    this.villageGroup.add(train.group);

    const palace = createIcePalace();
    palace.group.position.set(0, 0, -29.5);
    this.villageGroup.add(palace.group);
    this.spinningStars.push(palace.crownStar);

    const snowman = createSnowman();
    snowman.group.position.set(-4.5, 0, 1.5);
    snowman.group.rotation.y = 0.5;
    this.snowmanRightArm = snowman.rightArm;
    this.villageGroup.add(snowman.group);

    // Friendly Sven-inspired Reindeer companion next to the snowman
    const deer = createFriendlyReindeer();
    deer.group.position.set(-6.4, 0, 0.8);
    deer.group.rotation.y = 0.95;
    this.reindeerHead = deer.headGroup;
    this.villageGroup.add(deer.group);

    // Shimmering Frozen Icicle willow drapes framing the Kissing Spot & avenue!
    const icicle1 = createFrozenIcicleDrape(7.6, 5.2);
    icicle1.position.set(-5.8, 0, -9.8);
    icicle1.rotation.y = 0.45;
    const icicle2 = createFrozenIcicleDrape(8.5, 5.6);
    icicle2.position.set(0, 0, -21.8);
    this.villageGroup.add(icicle1, icicle2);

    for (const [px, pz] of [
      [-6.5, -13.5],
      [-5.2, -14.2],
      [-7.4, -14.6],
    ]) {
      const peng = createPenguin();
      peng.group.position.set(px, 0, pz);
      peng.group.rotation.y = 0.5;
      this.penguins.push(peng);
      this.villageGroup.add(peng.group);
    }

    const sign1 = createSignboard("Santa's Landing", 'Step into the red circle!');
    sign1.position.set(-4.3, 0, -6.5);
    sign1.rotation.y = 0.38;
    const sign2 = createSignboard('Photo Booth', 'Wave & say cheese!');
    sign2.position.set(4.4, 0, -4.4);
    sign2.rotation.y = -0.35;
    const sign3 = createSignboard('Fireworks', 'Light up the aurora sky!');
    sign3.position.set(-3.2, 0, -14.6);
    sign3.rotation.y = 0.25;
    this.villageGroup.add(sign1, sign2, sign3);

    // Romantic Mistletoe Kissing Spot Arch
    const kissArch = createKissingArch(this.twinkles);
    kissArch.group.position.set(-5.8, 0, -9.8);
    kissArch.group.rotation.y = 0.45;
    this.kissHeartCrown = kissArch.heartCrown;
    this.kissMistletoe = kissArch.mistletoe;
    this.villageGroup.add(kissArch.group);

    const sleigh = createSantaSleigh();
    sleigh.group.position.set(-18, 13, -16);
    this.villageGroup.add(sleigh.group);

    LANDMARKS.forEach((lm) => {
      const wp = createWaypointCircle(lm.color);
      wp.group.position.set(lm.x, 0, lm.z);
      this.waypointMeshes.set(lm.id, wp);
      this.villageGroup.add(wp.group);
    });

    return {
      ferrisWheel: fw.wheel,
      ferrisGondolas: fw.gondolas,
      carouselSpinner: car.spinner,
      carouselHorses: car.horses,
      trainGroup: train.group,
      trainWheels: train.wheels,
      trainFunnelOffset: train.funnelOffset,
      santaSleigh: sleigh.group,
      deerLegs: sleigh.deerLegs,
    };
  }

  private spawnSmokePuff(pos: THREE.Vector3, baseScale = 0.65, speed = 1.15) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.smokeTex,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      })
    );
    sp.position.copy(pos);
    sp.scale.setScalar(baseScale);
    this.villageGroup.add(sp);
    this.smokes.push({
      mesh: sp,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.35 + 0.18, speed, (Math.random() - 0.5) * 0.28),
      life: 0,
      maxLife: 2.6 + Math.random() * 1.1,
      baseScale,
    });
  }

  private spawnStardust(pos: THREE.Vector3) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.starTex,
        color: Math.random() > 0.35 ? 0xffe89c : 0xffa6c9,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.copy(pos).add(
      new THREE.Vector3(
        (Math.random() - 0.5) * 1.2,
        (Math.random() - 0.5) * 0.6,
        (Math.random() - 0.5) * 1.2
      )
    );
    sp.scale.setScalar(0.65 + Math.random() * 0.65);
    this.villageGroup.add(sp);
    this.stardust.push({ mesh: sp, life: 0, maxLife: 1.45 });
  }

  private spawnFootprint(worldPos: THREE.Vector3, yaw: number) {
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.42),
      new THREE.MeshBasicMaterial({
        map: this.footprintTex,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -yaw;
    mesh.position
      .copy(worldPos)
      .addScaledVector(right, this.footprintSide * 0.62);
    mesh.position.y = 0.035;
    this.footprintSide *= -1;
    this.villageGroup.add(mesh);
    this.footprints.push({ mesh, life: 0 });
    if (this.footprints.length > 48) {
      const oldest = this.footprints.shift();
      if (oldest) {
        this.villageGroup.remove(oldest.mesh);
        (oldest.mesh.material as THREE.MeshBasicMaterial).dispose();
      }
    }
  }

  public updateConfig(next: GiftConfig) {
    const prev = this.config;
    this.config = next;

    if (prev.theirName !== next.theirName) this.charHer.updateName(next.theirName);
    if (prev.yourName !== next.yourName) this.charHim.updateName(next.yourName);
    if (prev.theirOutfitColor !== next.theirOutfitColor) {
      this.charHer.updateOutfitColor(next.theirOutfitColor);
    }
    if (prev.yourOutfitColor !== next.yourOutfitColor) {
      this.charHim.updateOutfitColor(next.yourOutfitColor);
    }

    if (prev.themePreset !== next.themePreset) {
      const palette = THEME_PRESETS[next.themePreset];
      this.scene.fog = new THREE.FogExp2(palette.fogColor, 0.0135);
      this.skyMat.uniforms.uTop.value.setHex(palette.skyTop);
      this.skyMat.uniforms.uMid.value.setHex(palette.skyMid);
      this.skyMat.uniforms.uBottom.value.setHex(palette.skyBottom);
      this.skyMat.uniforms.uAuroraA.value.set(palette.auroraA);
      this.skyMat.uniforms.uAuroraB.value.set(palette.auroraB);
      this.skyMat.uniforms.uAuroraC.value.set(palette.auroraC);
      (this.groundMesh.material as THREE.MeshStandardMaterial).color.setHex(
        palette.snowTint
      );
    }

    this.museum.updateFrames(
      next.photos,
      next.frameCaptions,
      next.theirName,
      next.yourName
    );
    wonderlandAudio.setEnabled(next.musicEnabled, next.sfxEnabled);
    wonderlandAudio.setCustomMusic(next.customMusicDataUrl);
  }

  public startGiftExperience() {
    wonderlandAudio.startMusic();
    wonderlandAudio.playSantaGreeting(true);
    this.coverGroup.visible = false;
    this.coupleGroup.visible = true;
    this.couplePos.set(0, 0, 3.6);
    this.lastFootprintPos.copy(this.couplePos);
    this.coupleYaw = Math.PI;
    this.walkTarget = null;
    this.visited.clear();
    this.hugSent = false;
    this.phase = 'intro';
    this.introTime = 0;
    this.introStage = 0;
    this.helicopter.group.visible = true;
    this.helicopter.group.position.set(-14, 10.5, 10);
    this.subtitle = 'Here comes a very special Christmas ride...';
    this.emitSnapshot(true);
  }

  public jumpToSection(section: 'cover' | 'walk' | 'museum' | 'letter') {
    if (section === 'cover') {
      this.replay();
      return;
    }
    this.coverGroup.visible = false;
    this.coupleGroup.visible = true;
    this.helicopter.group.visible = false;
    this.activeFrameIndex = null;

    if (section === 'walk') {
      this.phase = 'explore';
      this.couplePos.set(0, 0, 1.5);
      this.lastFootprintPos.copy(this.couplePos);
      this.coupleYaw = Math.PI;
      this.subtitle = applyTokens(
        this.config.walkLines.opening,
        this.config.theirName,
        this.config.yourName
      );
      this.emitSnapshot(true);
    } else if (section === 'museum') {
      this.enterMuseum();
    } else if (section === 'letter') {
      this.phase = 'explore';
      this.visited.add('letter');
      this.callbacks.onOpenLetter();
      this.emitSnapshot(true);
    }
  }

  public replay() {
    this.phase = 'cover';
    this.coverGroup.visible = true;
    this.coupleGroup.visible = false;
    this.helicopter.group.visible = false;
    this.visited.clear();
    this.hugSent = false;
    this.activeFrameIndex = null;
    this.walkTarget = null;
    this.subtitle = '';
    this.zoomOffset = 0;
    this.cameraAngleOffset = 0;
    this.emitSnapshot(true);
  }

  public enterMuseum() {
    this.visited.add('museum');
    this.phase = 'museum';
    this.activeFrameIndex = null;
    this.coupleGroup.visible = true;
    this.couplePos.set(0, 0, -126);
    this.coupleYaw = Math.PI;
    this.coupleGroup.position.copy(this.couplePos);
    this.coupleGroup.rotation.y = this.coupleYaw;
    this.subtitle = applyTokens(
      this.config.walkLines.atPalace,
      this.config.theirName,
      this.config.yourName
    );
    wonderlandAudio.playDiscover();
    this.emitSnapshot(true);
  }

  public exitMuseum() {
    this.phase = 'explore';
    this.activeFrameIndex = null;
    this.couplePos.set(0, 0, -22.5);
    this.lastFootprintPos.copy(this.couplePos);
    this.coupleYaw = 0;
    this.walkTarget = null;
    this.subtitle = applyTokens(
      this.config.walkLines.beforePalace,
      this.config.theirName,
      this.config.yourName
    );
    this.emitSnapshot(true);
  }

  public cycleMuseumFrame(delta: number) {
    if (this.phase !== 'museum') return;
    const total = this.museum.frames.length;
    if (this.activeFrameIndex === null) {
      this.activeFrameIndex = delta >= 0 ? 0 : total - 1;
    } else {
      this.activeFrameIndex = (this.activeFrameIndex + delta + total) % total;
    }
    this.emitSnapshot(true);
  }

  public triggerPhotoBooth() {
    if (this.phase === 'cover') {
      this.coverGroup.visible = false;
      this.coupleGroup.visible = true;
      this.phase = 'explore';
    }
    this.visited.add('photo');
    this.waveTimer = 2.6;
    this.subtitle = 'Say cheese!';
    this.coupleYaw = 0;
    this.coupleGroup.rotation.y = 0;
    wonderlandAudio.playShutter();
    this.callbacks.onFlash();

    const prevPos = this.camera.position.clone();
    const prevQuat = this.camera.quaternion.clone();
    this.camera.position.set(this.couplePos.x, this.couplePos.y + 1.85, this.couplePos.z + 5.2);
    this.camera.lookAt(this.couplePos.x, this.couplePos.y + 1.25, this.couplePos.z);
    this.charHer.leftArm.rotation.z = -2.4;
    this.charHim.rightArm.rotation.z = 2.4;
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    this.camera.position.copy(prevPos);
    this.camera.quaternion.copy(prevQuat);

    this.callbacks.onPhotoCaptured(dataUrl);
    this.emitSnapshot(true);
  }

  public launchFireworksBurst(count = 3) {
    this.visited.add('fireworks');
    this.subtitle = `Boom! Fireworks for ${this.config.theirName || 'you'}!`;
    wonderlandAudio.playFirework();
    const colors = [0xff4d6d, 0xffd166, 0x4cc9f0, 0xf72585, 0x72efdd, 0xffffff];
    for (let b = 0; b < count; b++) {
      const origin = new THREE.Vector3(
        (b - (count - 1) / 2) * 7.8 + (Math.random() - 0.5) * 3,
        12 + Math.random() * 5,
        -22 - Math.random() * 10
      );
      const col = colors[(b + Math.floor(Math.random() * colors.length)) % colors.length];
      const isHeart = b === 0;
      const numPts = isHeart ? 40 : 34;

      // Bright flash halo at burst center
      const flash = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.starTex,
          color: col,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flash.position.copy(origin);
      flash.scale.setScalar(4.8);
      this.scene.add(flash);
      this.fireworks.push({ mesh: flash, vel: new THREE.Vector3(), life: 0, maxLife: 0.45 });

      for (let i = 0; i < numPts; i++) {
        const mat = new THREE.SpriteMaterial({
          map: this.glowTex,
          color: col,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.scale.setScalar(isHeart ? 0.92 : 0.78);
        sp.position.copy(origin);
        let vx = 0;
        let vy = 0;
        let vz = (Math.random() - 0.5) * 1.5;
        if (isHeart) {
          const t = (i / numPts) * Math.PI * 2;
          vx = 16 * Math.pow(Math.sin(t), 3) * 0.36;
          vy =
            (13 * Math.cos(t) -
              5 * Math.cos(2 * t) -
              2 * Math.cos(3 * t) -
              Math.cos(4 * t)) *
            0.36;
        } else {
          const a = (i / numPts) * Math.PI * 2;
          const spd = 3.2 + Math.random() * 3.2;
          vx = Math.cos(a) * spd;
          vy = Math.sin(a) * spd;
        }
        this.scene.add(sp);
        this.fireworks.push({
          mesh: sp,
          vel: new THREE.Vector3(vx, vy, vz),
          life: 0,
          maxLife: 1.7 + Math.random() * 0.75,
        });
      }
    }
    this.emitSnapshot(true);
  }

  public releaseWishLanterns() {
    this.visited.add('lanterns');
    this.subtitle = 'Make a wish under the falling snow...';
    wonderlandAudio.playDiscover();
    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.2, 0.52, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffd166' : '#ff9f43' })
      );
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          color: 0xffd166,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.setScalar(2.0);
      g.add(body, glow);
      g.position.set(
        this.couplePos.x + (Math.random() - 0.5) * 14,
        1.2 + Math.random() * 2.5,
        this.couplePos.z - 4 + (Math.random() - 0.5) * 10
      );
      this.scene.add(g);
      this.lanterns.push({
        mesh: g,
        speed: 0.85 + Math.random() * 0.75,
        driftPhase: Math.random() * Math.PI * 2,
        life: 0,
      });
    }
    this.emitSnapshot(true);
  }

  public triggerHugBurst() {
    this.hugSent = true;
    wonderlandAudio.playHugChime();
    this.waveTimer = 2.0;
    this.callbacks.onHugBurst();
    this.emitSnapshot(true);
  }

  /** Moves the couple under the glowing Mistletoe arch and plays a sweet animated kiss! */
  public triggerKissSequence() {
    if (this.phase === 'cover') {
      this.coverGroup.visible = false;
      this.coupleGroup.visible = true;
    }
    this.phase = 'explore';
    this.visited.add('kiss');
    this.walkTarget = null;
    this.couplePos.set(-5.8, 0, -9.8);
    this.coupleYaw = 0.45;
    this.coupleGroup.position.copy(this.couplePos);
    this.coupleGroup.rotation.y = this.coupleYaw;
    this.kissActive = true;
    this.kissTimer = 0;
    this.kissPopupFired = false;
    this.kissSavedHerPos.copy(this.charHer.group.position);
    this.kissSavedHimPos.copy(this.charHim.group.position);
    this.subtitle = 'Under the mistletoe...';
    wonderlandAudio.playKissChime();
    this.callbacks.onKissStart();
    this.emitSnapshot(true);
  }

  public toggleJog() {
    this.isJogging = !this.isJogging;
    this.emitSnapshot(true);
  }

  public adjustZoom(delta: number) {
    this.zoomOffset = Math.max(-3.5, Math.min(6, this.zoomOffset + delta));
  }

  public setJoystick(x: number, y: number) {
    this.joyVec = { x, y };
  }

  public goToLandmark(id: LandmarkId) {
    if (id === 'museum') {
      this.enterMuseum();
      return;
    }
    if (id === 'letter') {
      this.visited.add('letter');
      this.callbacks.onOpenLetter();
      this.emitSnapshot(true);
      return;
    }
    if (this.phase === 'museum') this.exitMuseum();
    const lm = LANDMARKS.find((l) => l.id === id);
    if (!lm) return;
    this.walkTarget = new THREE.Vector3(lm.x, 0, lm.z);
  }

  private activateLandmark(id: LandmarkId) {
    if (this.visited.has(id) && id !== 'fireworks' && id !== 'photo') return;
    this.visited.add(id);
    switch (id) {
      case 'santa':
        this.santaActive = true;
        this.santaFlyProgress = 0;
        wonderlandAudio.playSantaGreeting(false);
        this.subtitle = `Ho Ho Ho! Merry Christmas to ${this.config.theirName} & ${this.config.yourName}!`;
        break;
      case 'photo':
        this.triggerPhotoBooth();
        break;
      case 'fireworks':
        this.launchFireworksBurst(3);
        break;
      case 'kiss':
        this.triggerKissSequence();
        break;
      case 'lanterns':
        this.releaseWishLanterns();
        break;
      case 'museum':
        this.enterMuseum();
        break;
      case 'carousel':
        wonderlandAudio.playDiscover();
        this.subtitle = applyTokens(
          this.config.walkLines.atCarousel,
          this.config.theirName,
          this.config.yourName
        );
        break;
      case 'letter':
        wonderlandAudio.playDiscover();
        this.callbacks.onOpenLetter();
        break;
    }
    this.emitSnapshot(true);
  }

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('click', this.handleClick);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    this.keys.add(e.key.toLowerCase());
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.lastPointerX = e.clientX;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;
    this.cameraAngleOffset -= dx * 0.006;
  };

  private handlePointerUp = () => {
    this.isDragging = false;
  };

  private handleClick = (e: MouseEvent) => {
    if (this.phase === 'cover' || this.phase === 'intro') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.phase === 'museum') {
      const hits = this.raycaster.intersectObjects(
        this.museum.frames.map((f) => f.mesh)
      );
      if (hits.length > 0) {
        const idx = hits[0].object.userData.frameIndex as number;
        this.activeFrameIndex = this.activeFrameIndex === idx ? null : idx;
        wonderlandAudio.playDiscover();
        this.emitSnapshot(true);
      }
      return;
    }

    const groundHits = this.raycaster.intersectObject(this.groundMesh);
    if (groundHits.length > 0) {
      const pt = groundHits[0].point;
      if (Math.hypot(pt.x, pt.z + 10) < 28) {
        this.walkTarget = new THREE.Vector3(pt.x, 0, pt.z);
      }
    }
  };

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 220);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private getNextLandmark(): { id: LandmarkId | null; label: string; dist: number } {
    for (const lm of LANDMARKS) {
      if (!this.visited.has(lm.id)) {
        const d = Math.hypot(lm.x - this.couplePos.x, lm.z - this.couplePos.z);
        return { id: lm.id, label: lm.label, dist: Math.round(d * 2.5) };
      }
    }
    return { id: null, label: 'All memories unlocked!', dist: 0 };
  }

  private emitSnapshot(force = false) {
    const now = performance.now();
    if (!force && now - this.lastSnapTime < 180) return;
    this.lastSnapTime = now;
    const next = this.getNextLandmark();
    this.callbacks.onSnapshot({
      phase: this.phase,
      subtitle: this.subtitle,
      visitedLandmarks: Array.from(this.visited),
      nextLandmark: next.id,
      nextLandmarkLabel: next.label,
      distanceMeters: next.dist,
      isJogging: this.isJogging,
      activeFrameIndex: this.activeFrameIndex,
      museumOpen: this.phase === 'museum',
      hugSent: this.hugSent,
    });
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.frameElapsed += dt;
    const t = this.frameElapsed;

    this.skyMat.uniforms.uTime.value = t;

    // Twinkle bulbs & garlands smoothly
    for (let i = 0; i < this.twinkles.length; i++) {
      const tw = this.twinkles[i];
      if (tw.mat instanceof THREE.MeshStandardMaterial) {
        tw.mat.emissiveIntensity =
          tw.baseIntensity * (0.55 + 0.45 * Math.sin(t * 3.1 + tw.phase));
      }
    }

    // Subtle warm cottage fireplace flicker
    this.cottageLights.forEach((l, i) => {
      l.intensity = 1.15 + Math.sin(t * 4.5 + i * 2.1) * 0.16 + Math.sin(t * 9.2 + i) * 0.08;
    });

    // Spin tree & Ice Palace star crowns
    this.spinningStars.forEach((s, i) => {
      s.rotation.y = t * (i % 2 === 0 ? 0.9 : -0.7);
    });

    // Ferris wheel + self-leveling gondolas!
    this.ferrisWheel.rotation.z = t * 0.18;
    this.ferrisGondolas.forEach((g) => {
      g.rotation.z = -this.ferrisWheel.rotation.z;
    });

    // Carousel + bobbing horses!
    this.carouselSpinner.rotation.y = t * 0.7;
    this.carouselHorses.forEach((h, i) => {
      h.position.y = 1.48 + Math.sin(t * 3.2 + i * 1.05) * 0.32;
    });

    // Christmas train + spinning wheels + steam puffs
    const trainAngle = t * 0.46;
    this.trainGroup.position.set(
      6.5 + Math.cos(trainAngle) * 4.2,
      0,
      -10.5 + Math.sin(trainAngle) * 4.2
    );
    this.trainGroup.rotation.y = -trainAngle;
    this.trainWheels.forEach((w) => {
      w.rotation.x += dt * 7.5;
    });

    // Smoke puffs from chimneys & train funnel
    if (t - this.lastSmokeSpawn > 0.36) {
      this.lastSmokeSpawn = t;
      const chim = this.chimneyWorldPositions[Math.floor(Math.random() * this.chimneyWorldPositions.length)];
      if (chim) this.spawnSmokePuff(chim, 0.7, 0.95);
      const funnelWorld = this.trainFunnelOffset
        .clone()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.trainGroup.rotation.y)
        .add(this.trainGroup.position);
      this.spawnSmokePuff(funnelWorld, 0.42, 1.35);
    }

    // Waving snowman arm & playful reindeer head bob
    if (this.snowmanRightArm) {
      this.snowmanRightArm.rotation.z = -0.95 + Math.sin(t * 2.8) * 0.25;
    }
    if (this.reindeerHead) {
      this.reindeerHead.rotation.x = Math.sin(t * 1.4) * 0.1;
      this.reindeerHead.rotation.y = Math.sin(t * 0.9) * 0.18;
    }

    // Gentle sway on Mistletoe & glowing spinning heart crown
    if (this.kissMistletoe) {
      this.kissMistletoe.rotation.z = Math.sin(t * 1.8) * 0.08;
    }
    if (this.kissHeartCrown) {
      this.kissHeartCrown.rotation.y = Math.sin(t * 1.1) * 0.35;
      this.kissHeartCrown.scale.setScalar(1 + Math.sin(t * 3.4) * 0.08);
    }

    // Dancing flapping penguins
    this.penguins.forEach((p, idx) => {
      p.group.rotation.z = Math.sin(t * 4.6 + idx * 1.1) * 0.2;
      p.group.position.y = Math.abs(Math.sin(t * 4.6 + idx)) * 0.14;
      p.leftWing.rotation.z = 0.25 + Math.sin(t * 9.0 + idx) * 0.35;
      p.rightWing.rotation.z = -0.25 - Math.sin(t * 9.0 + idx) * 0.35;
    });

    // Santa sleigh glide + galloping reindeer + golden stardust trail
    if (this.santaActive) {
      this.santaFlyProgress += dt * 0.24;
      const a = this.santaFlyProgress * Math.PI * 2;
      this.santaSleigh.position.set(
        Math.cos(a) * 12,
        10.5 + Math.sin(a * 2) * 1.6,
        -14 + Math.sin(a) * 6
      );
      this.santaSleigh.rotation.y = -a + Math.PI / 2;
    } else {
      const a = t * 0.14;
      this.santaSleigh.position.set(
        Math.sin(a) * 18,
        13.5 + Math.sin(t * 0.95) * 0.95,
        -22 + Math.cos(a) * 5
      );
      this.santaSleigh.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
    }
    this.deerLegs.forEach((leg, i) => {
      leg.rotation.z = Math.sin(t * 9.5 + i * 0.9) * 0.45;
    });
    if (t - this.lastDustSpawn > 0.12) {
      this.lastDustSpawn = t;
      this.spawnStardust(this.santaSleigh.position);
    }

    // Update smoke & stardust pools
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.villageGroup.remove(s.mesh);
        s.mesh.material.dispose();
        this.smokes.splice(i, 1);
        continue;
      }
      const p = s.life / s.maxLife;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.scale.setScalar(s.baseScale * (1 + p * 2.1));
      s.mesh.material.opacity = 0.52 * (1 - p);
    }
    for (let i = this.stardust.length - 1; i >= 0; i--) {
      const d = this.stardust[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.villageGroup.remove(d.mesh);
        d.mesh.material.dispose();
        this.stardust.splice(i, 1);
        continue;
      }
      const p = d.life / d.maxLife;
      d.mesh.position.y -= dt * 0.55;
      d.mesh.material.opacity = 0.9 * (1 - p);
      d.mesh.scale.multiplyScalar(0.985);
    }

    // Fade footprints in snow
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const f = this.footprints[i];
      f.life += dt;
      if (f.life > 12) {
        this.villageGroup.remove(f.mesh);
        (f.mesh.material as THREE.MeshBasicMaterial).dispose();
        this.footprints.splice(i, 1);
      } else {
        (f.mesh.material as THREE.MeshBasicMaterial).opacity = 0.65 * (1 - f.life / 12);
      }
    }

    // Waypoint rings + shimmering beacons
    this.waypointMeshes.forEach((wp, id) => {
      const done = this.visited.has(id);
      const pulse = 1 + Math.sin(t * 3.6) * 0.095;
      wp.ring.scale.setScalar(done ? 0.88 : pulse);
      (wp.ring.material as THREE.MeshBasicMaterial).opacity = done ? 0.32 : 0.95;
      (wp.disc.material as THREE.MeshBasicMaterial).opacity = done ? 0.08 : 0.28;
      wp.beacon.visible = !done;
      (wp.beacon.material as THREE.MeshBasicMaterial).opacity = 0.08 + Math.sin(t * 2.8) * 0.04;
    });

    // Multi-depth snowfall with wind curl
    const posAttr = this.snowPoints.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const speedScale = 0.85 + this.config.snowIntensity * 0.65;
    for (let i = 0; i < this.snowCount; i++) {
      let y = posAttr.getY(i) - dt * (1.5 + (i % 3) * 0.35) * speedScale;
      let x = posAttr.getX(i) + Math.sin(t * 0.75 + i * 0.13) * dt * 0.35;
      if (y < 0) {
        y = 26;
        x = this.snowBasePositions[i * 3];
      }
      posAttr.setXYZ(i, x, y, posAttr.getZ(i));
    }
    posAttr.needsUpdate = true;
    (this.snowPoints.material as THREE.PointsMaterial).opacity = Math.min(
      0.98,
      0.35 + this.config.snowIntensity * 0.48
    );

    // Update fireworks
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const p = this.fireworks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.fireworks.splice(i, 1);
        continue;
      }
      p.vel.y -= dt * 2.0;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.material.opacity = 1 - p.life / p.maxLife;
    }

    // Update wish lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.life += dt;
      l.mesh.position.y += dt * l.speed;
      l.mesh.position.x += Math.sin(t + l.driftPhase) * dt * 0.35;
      if (l.life > 18 || l.mesh.position.y > 32) {
        this.scene.remove(l.mesh);
        this.lanterns.splice(i, 1);
      }
    }

    // Dynamic FOV when jogging
    const targetFov = this.phase === 'explore' && this.isJogging ? 53 : 48;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 4);
      this.camera.updateProjectionMatrix();
    }

    // Phase-specific camera & animations
    if (this.phase === 'cover') {
      const sway = Math.sin(t * 0.3) * 1.65;
      const bob = Math.sin(t * 0.55) * 0.14;
      this.camera.position.set(sway, 3.25 + bob, 11.4 + this.zoomOffset * 0.5);
      this.camera.lookAt(0, 2.2, 4.6);
    } else if (this.kissActive) {
      this.updateKissAnimation(dt);
    } else if (this.phase === 'intro') {
      this.updateIntro(dt);
    } else if (this.phase === 'explore') {
      this.updateExplore(dt);
    } else if (this.phase === 'museum') {
      this.museum.tick(t);
      this.updateMuseumCamera(dt);
    }

    // Periodic blinking eyes (keep eyes gently closed during kiss!)
    this.blinkTimer += dt;
    const blinking = this.kissActive || (this.blinkTimer % 4.2) > 4.06;
    const lidScale = blinking ? 1.05 : 0.01;
    this.charHer.eyelids.forEach((l) => (l.scale.y = lidScale));
    this.charHim.eyelids.forEach((l) => (l.scale.y = lidScale));

    this.renderer.render(this.scene, this.camera);
    this.emitSnapshot(false);
  };

  private updateKissAnimation(dt: number) {
    this.kissTimer += dt;
    const kt = this.kissTimer;

    // 0–0.9s: turn face-to-face and step sweetly close together
    const approach = Math.min(1, kt / 0.9);
    const ease = 1 - Math.pow(1 - approach, 3);
    const xDist = THREE.MathUtils.lerp(0.62, 0.32, ease);

    // Hold close 0.9–2.6s, gently tilt heads toward each other
    const lean = kt < 2.9 ? Math.sin(Math.min(1, Math.max(0, (kt - 0.5) / 0.6)) * Math.PI * 0.5) : Math.max(0, 1 - (kt - 2.9) / 0.6);

    this.charHer.group.position.set(-xDist, 0, 0);
    this.charHim.group.position.set(xDist, 0, 0);
    this.charHer.group.rotation.y = THREE.MathUtils.lerp(0, Math.PI / 2, ease);
    this.charHim.group.rotation.y = THREE.MathUtils.lerp(0, -Math.PI / 2, ease);

    // Sweet lean-in & head tilt
    this.charHer.bodyGroup.rotation.x = lean * 0.14;
    this.charHim.bodyGroup.rotation.x = lean * 0.14;
    this.charHer.headGroup.rotation.z = lean * 0.12;
    this.charHim.headGroup.rotation.z = -lean * 0.12;

    // Arms wrapping softly toward each other
    this.charHer.leftArm.rotation.x = -lean * 0.9;
    this.charHer.rightArm.rotation.x = -lean * 0.9;
    this.charHim.leftArm.rotation.x = -lean * 0.9;
    this.charHim.rightArm.rotation.x = -lean * 0.9;

    // Swirl pink & gold stardust sparkles upward around the couple
    this.kissSpawnClock += dt;
    if (this.kissSpawnClock > 0.08 && kt > 0.6 && kt < 3.2) {
      this.kissSpawnClock = 0;
      const sparkPos = this.couplePos.clone().add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 1.1,
          1.4 + Math.random() * 0.9,
          (Math.random() - 0.5) * 1.1
        )
      );
      this.spawnStardust(sparkPos);
    }

    // Romantic close-up orbiting camera
    const orbit = Math.sin(kt * 0.55) * 0.45;
    const camPos = this.couplePos.clone().add(
      new THREE.Vector3(
        Math.sin(this.coupleYaw + orbit) * 4.5,
        2.05,
        Math.cos(this.coupleYaw + orbit) * 4.5
      )
    );
    this.camera.position.lerp(camPos, dt * 4.2);
    this.camera.lookAt(this.couplePos.x, 1.35, this.couplePos.z);

    // Pop the full-screen hearts + message popup right after the kiss!
    if (kt > 2.25 && !this.kissPopupFired) {
      this.kissPopupFired = true;
      this.subtitle = this.config.kissMessage || 'At least we did it virtually';
      this.callbacks.onKissComplete();
      this.emitSnapshot(true);
    }

    // Reset back to normal walking posture smoothly
    if (kt > 3.7) {
      this.kissActive = false;
      this.charHer.group.position.copy(this.kissSavedHerPos);
      this.charHim.group.position.copy(this.kissSavedHimPos);
      this.charHer.group.rotation.y = 0;
      this.charHim.group.rotation.y = 0;
      this.charHer.bodyGroup.rotation.x = 0;
      this.charHim.bodyGroup.rotation.x = 0;
      this.charHer.headGroup.rotation.z = 0;
      this.charHim.headGroup.rotation.z = 0;
      this.charHer.leftArm.rotation.x = 0;
      this.charHer.rightArm.rotation.x = 0;
      this.charHim.leftArm.rotation.x = 0;
      this.charHim.rightArm.rotation.x = 0;
    }
  }

  private updateIntro(dt: number) {
    this.introTime += dt;
    this.helicopter.rotor.rotation.y += dt * 30;
    this.helicopter.tailRotor.rotation.z += dt * 34;
    this.helicopter.navLight.color.setHex(
      Math.floor(this.introTime * 6) % 2 === 0 ? 0xff2a55 : 0x440011
    );

    if (this.introTime < 3.6) {
      const p = this.introTime / 3.6;
      const ease = 1 - Math.pow(1 - p, 3);
      this.helicopter.group.position.set(
        THREE.MathUtils.lerp(-14, 0, ease),
        THREE.MathUtils.lerp(11, 2.2, ease),
        THREE.MathUtils.lerp(10, 4.2, ease)
      );
      this.helicopter.group.rotation.y = Math.sin(p * Math.PI) * 0.4;
      this.helicopter.group.rotation.z = (1 - ease) * -0.18;
      this.camera.position.set(
        THREE.MathUtils.lerp(-2, 0.5, ease),
        THREE.MathUtils.lerp(5.8, 3.6, ease),
        12.5
      );
      this.camera.lookAt(this.helicopter.group.position);
      this.coupleGroup.visible = false;
    } else if (this.introTime < 6.4) {
      if (this.introStage === 0) {
        this.introStage = 1;
        this.coupleGroup.visible = true;
        this.couplePos.set(0, 0, 3.4);
        this.subtitle = `Here they are... ${this.config.theirName} & ${this.config.yourName}!`;
        this.waveTimer = 2.0;
        this.emitSnapshot(true);
      }
      this.helicopter.group.position.y += dt * 4.5;
      this.helicopter.group.position.x += dt * 6;
      this.coupleGroup.position.copy(this.couplePos);
      this.animateCouplePose(dt, false);
      this.camera.position.lerp(new THREE.Vector3(0, 3.4, 9.6), dt * 2.5);
      this.camera.lookAt(0, 1.4, 3.2);
    } else {
      this.helicopter.group.visible = false;
      this.phase = 'explore';
      this.subtitle = applyTokens(
        this.config.walkLines.opening,
        this.config.theirName,
        this.config.yourName
      );
      if (this.frameElapsed - this.lastFireworkTime > 2) {
        this.lastFireworkTime = this.frameElapsed;
        this.launchFireworksBurst(2);
      }
      this.emitSnapshot(true);
    }
  }

  private updateExplore(dt: number) {
    let mx = this.joyVec.x;
    let mz = this.joyVec.y;
    if (this.keys.has('w') || this.keys.has('arrowup')) mz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) mz += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;

    const speed = this.isJogging ? 8.6 : 4.6;
    let moving = false;

    if (Math.hypot(mx, mz) > 0.08) {
      this.walkTarget = null;
      const len = Math.max(1, Math.hypot(mx, mz));
      mx /= len;
      mz /= len;
      this.couplePos.x += mx * speed * dt;
      this.couplePos.z += mz * speed * dt;
      this.coupleYaw = Math.atan2(mx, mz);
      moving = true;
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.couplePos.x;
      const dz = this.walkTarget.z - this.couplePos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.45) {
        this.couplePos.x += (dx / dist) * speed * dt;
        this.couplePos.z += (dz / dist) * speed * dt;
        this.coupleYaw = Math.atan2(dx, dz);
        moving = true;
      } else {
        this.walkTarget = null;
      }
    }

    this.couplePos.x = THREE.MathUtils.clamp(this.couplePos.x, -21, 21);
    this.couplePos.z = THREE.MathUtils.clamp(this.couplePos.z, -27, 10);
    this.coupleGroup.position.copy(this.couplePos);
    this.coupleGroup.rotation.y = this.coupleYaw;

    if (moving) {
      this.lastFootprintDist += this.couplePos.distanceTo(this.lastFootprintPos);
      this.lastFootprintPos.copy(this.couplePos);
      if (this.lastFootprintDist > 0.95) {
        this.lastFootprintDist = 0;
        this.spawnFootprint(this.couplePos, this.coupleYaw);
      }
    }

    this.animateCouplePose(dt, moving);

    if (moving) {
      if (this.couplePos.z > -3) {
        this.subtitle = applyTokens(this.config.walkLines.handInHand, this.config.theirName, this.config.yourName);
      } else if (this.couplePos.z > -10) {
        this.subtitle = applyTokens(this.config.walkLines.throughTown, this.config.theirName, this.config.yourName);
      } else if (this.couplePos.z > -18) {
        this.subtitle = applyTokens(this.config.walkLines.inSnow, this.config.theirName, this.config.yourName);
      } else {
        this.subtitle = applyTokens(this.config.walkLines.beforePalace, this.config.theirName, this.config.yourName);
      }
    }

    for (const lm of LANDMARKS) {
      const dist = Math.hypot(lm.x - this.couplePos.x, lm.z - this.couplePos.z);
      if (dist < 1.9 && !this.visited.has(lm.id)) {
        this.activateLandmark(lm.id);
      }
    }

    const distBack = 9.2 + this.zoomOffset;
    const camTarget = new THREE.Vector3(
      this.couplePos.x + Math.sin(this.cameraAngleOffset) * distBack,
      4.1 + this.zoomOffset * 0.35,
      this.couplePos.z + Math.cos(this.cameraAngleOffset) * distBack
    );
    this.camera.position.lerp(camTarget, dt * 4.5);
    this.camera.lookAt(this.couplePos.x, this.couplePos.y + 1.55, this.couplePos.z - 1.5);
  }

  private updateMuseumCamera(dt: number) {
    if (this.activeFrameIndex !== null) {
      const f = this.museum.frames[this.activeFrameIndex];
      this.camera.position.lerp(f.worldPos, dt * 4.8);
      this.camera.lookAt(f.lookTarget);
      return;
    }

    let mz = this.joyVec.y;
    let mx = this.joyVec.x;
    if (this.keys.has('w') || this.keys.has('arrowup')) mz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) mz += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;

    const moving = Math.hypot(mx, mz) > 0.08;
    if (moving) {
      this.couplePos.x = THREE.MathUtils.clamp(this.couplePos.x + mx * 4.5 * dt, -4.2, 4.2);
      this.couplePos.z = THREE.MathUtils.clamp(this.couplePos.z + mz * 4.5 * dt, -153, -125);
      this.coupleYaw = Math.atan2(mx, mz);
    }
    this.coupleGroup.position.copy(this.couplePos);
    this.coupleGroup.rotation.y = this.coupleYaw;
    this.animateCouplePose(dt, moving);

    const desired = new THREE.Vector3(
      this.couplePos.x * 0.45,
      3.4,
      this.couplePos.z + 6.4 + this.zoomOffset * 0.4
    );
    this.camera.position.lerp(desired, dt * 4.5);
    this.camera.lookAt(this.couplePos.x * 0.3, 2.7, this.couplePos.z - 5);
  }

  private animateCouplePose(dt: number, moving: boolean) {
    const t = this.frameElapsed;
    // Swinging scarves in the winter breeze
    this.charHer.scarfTail.rotation.x = 0.25 + Math.sin(t * 4.8) * (moving ? 0.35 : 0.14);
    this.charHim.scarfTail.rotation.x = 0.25 + Math.sin(t * 4.4 + 1.2) * (moving ? 0.35 : 0.14);

    // Subtle breathing bob & head turn
    this.charHer.bodyGroup.position.y = moving ? Math.abs(Math.sin(this.walkCycle)) * 0.075 : Math.sin(t * 2.2) * 0.025;
    this.charHim.bodyGroup.position.y = moving ? Math.abs(Math.sin(this.walkCycle + 0.4)) * 0.075 : Math.sin(t * 2.2 + 0.8) * 0.025;
    this.charHer.headGroup.rotation.y = Math.sin(t * 1.1) * 0.1;
    this.charHim.headGroup.rotation.y = Math.sin(t * 1.0 + 1.5) * 0.1;

    if (this.waveTimer > 0) {
      this.waveTimer -= dt;
      const wave = Math.sin(t * 12) * 0.35;
      this.charHer.leftArm.rotation.z = -2.4 + wave;
      this.charHim.rightArm.rotation.z = 2.4 - wave;
      this.charHer.leftLeg.rotation.x = 0;
      this.charHer.rightLeg.rotation.x = 0;
      this.charHim.leftLeg.rotation.x = 0;
      this.charHim.rightLeg.rotation.x = 0;
      return;
    }

    if (moving) {
      this.walkCycle += dt * (this.isJogging ? 13 : 8.2);
      const s = Math.sin(this.walkCycle) * 0.56;
      this.charHer.leftLeg.rotation.x = s;
      this.charHer.rightLeg.rotation.x = -s;
      this.charHim.leftLeg.rotation.x = -s;
      this.charHim.rightLeg.rotation.x = s;
      this.charHer.leftArm.rotation.x = -s * 0.55;
      this.charHer.rightArm.rotation.x = s * 0.35;
      this.charHim.leftArm.rotation.x = s * 0.35;
      this.charHim.rightArm.rotation.x = -s * 0.55;
      this.charHer.leftArm.rotation.z = 0;
      this.charHim.rightArm.rotation.z = 0;
    } else {
      const idle = Math.sin(t * 2.2) * 0.05;
      this.charHer.leftLeg.rotation.x *= 0.85;
      this.charHer.rightLeg.rotation.x *= 0.85;
      this.charHim.leftLeg.rotation.x *= 0.85;
      this.charHim.rightLeg.rotation.x *= 0.85;
      this.charHer.leftArm.rotation.z = -0.1 + idle;
      this.charHim.rightArm.rotation.z = 0.1 - idle;
      this.charHer.leftArm.rotation.x *= 0.85;
      this.charHim.rightArm.rotation.x *= 0.85;
    }
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.museum.dispose();
    this.glowTex.dispose();
    this.smokeTex.dispose();
    this.starTex.dispose();
    this.footprintTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
