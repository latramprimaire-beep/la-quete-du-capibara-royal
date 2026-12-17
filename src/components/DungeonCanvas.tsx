import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from '../game/audio';
import { gridToWorld, TILE_SIZE, WALL_HEIGHT, worldToGrid } from '../game/dungeon';
import {
  buildCapybaraRoyalModel,
  buildEnemyModel,
  buildFirstPersonArms,
  buildGateModel,
  buildHeroModel,
  buildKeyModel,
  buildMerchantModel,
  buildTrapModel,
  EnemyRig,
  FirstPersonRig,
  HeroRig,
  MerchantRig,
  TrapRig,
} from '../game/models';
import {
  createContactShadowTexture,
  createPromptBillboardTexture,
  createThemeTextures,
} from '../game/textures';
import { DungeonFloor, EncounterState, GameScreen, HeroGender } from '../game/types';

export interface CanvasCallbacks {
  onPlayerMoveGrid: (gx: number, gz: number) => void;
  onPlayerYawChange: (yaw: number) => void;
  onStartEnemyEncounter: (enemyId: string) => void;
  onStartTrapEncounter: (trapId: string) => void;
  onOpenMerchant: (merchantId: string) => void;
  onCollectKey: () => void;
  onOpenGate: () => void;
  onReachExit: () => void;
  onNearPromptChange: (
    prompt: string | null,
    interactableTrapId: string | null,
    interactableMerchantId: string | null,
  ) => void;
  onRuneClicked: (choiceValue: number) => void;
}

interface DungeonCanvasProps {
  screen: GameScreen;
  heroGender: HeroGender;
  floor: DungeonFloor;
  floorRevision: number;
  encounter: EncounterState | null;
  activeMerchantId: string | null;
  stepTriggerRef: React.MutableRefObject<'forward' | 'backward' | null>;
  turnTriggerRef: React.MutableRefObject<'left' | 'right' | null>;
  interactTriggerRef: React.MutableRefObject<boolean>;
  combatPulseRef: React.MutableRefObject<'none' | 'hit' | 'bounce'>;
  callbacks: CanvasCallbacks;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _pointer = new THREE.Vector2();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export const DungeonCanvas: React.FC<DungeonCanvasProps> = ({
  screen,
  heroGender,
  floor,
  floorRevision,
  encounter,
  activeMerchantId,
  stepTriggerRef,
  turnTriggerRef,
  interactTriggerRef,
  combatPulseRef,
  callbacks,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const screenRef = useRef(screen);
  const heroGenderRef = useRef(heroGender);
  const floorRef = useRef(floor);
  const encounterRef = useRef(encounter);
  const activeMerchantIdRef = useRef(activeMerchantId);
  const callbacksRef = useRef(callbacks);

  screenRef.current = screen;
  heroGenderRef.current = heroGender;
  floorRef.current = floor;
  encounterRef.current = encounter;
  activeMerchantIdRef.current = activeMerchantId;
  callbacksRef.current = callbacks;

  const rebuildFloorFnRef = useRef<(() => void) | null>(null);
  const rebuildHeroFnRef = useRef<(() => void) | null>(null);
  const syncEncounterVisualsRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    rebuildFloorFnRef.current?.();
  }, [floor.index, floorRevision]);

  useEffect(() => {
    rebuildHeroFnRef.current?.();
  }, [heroGender]);

  useEffect(() => {
    syncEncounterVisualsRef.current?.();
  }, [encounter]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      66,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.08,
      120,
    );
    scene.add(camera);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x2b2118, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.4);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 70;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    scene.add(keyLight.target);

    // Warm torch carried by the hero in first-person
    const heroTorchLight = new THREE.PointLight(0xffb347, 2.5, 14, 1.5);
    heroTorchLight.position.set(0, 1.85, 0);
    scene.add(heroTorchLight);

    const worldGroup = new THREE.Group();
    const titleDioramaGroup = new THREE.Group();
    const encounterGroup = new THREE.Group();
    scene.add(worldGroup, titleDioramaGroup, encounterGroup);

    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const makeContactShadow = (radius: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), shadowMat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.02;
      return m;
    };

    // First-person tile-by-tile state
    const EYE_HEIGHT = 1.62;
    const heroPos = new THREE.Vector3();
    let playerGridX = 1;
    let playerGridZ = 1;
    let targetPosX = 0;
    let targetPosZ = 0;
    let cameraYaw = -Math.PI / 2;
    let targetYaw = -Math.PI / 2;
    let cameraPitch = -0.04;
    let lastReportedYaw = cameraYaw;
    let stepAnimTimer = 0;
    const STEP_DURATION = 0.2;
    let holdRepeatTimer = 0;
    let bumpTimer = 0;
    let bumpDirX = 0;
    let bumpDirZ = 0;
    let slashTimer = 0;
    let bounceTimer = 0;
    let pendingExitFloor = -1;

    // First-person weapon/shield rig attached to camera + Title diorama hero
    let fpRig: FirstPersonRig | null = null;
    let titleHeroRig: HeroRig | null = null;

    // Encounter focus target
    let encounterTargetPos: THREE.Vector3 | null = null;

    const enemyVisuals = new Map<string, { rig: EnemyRig; baseX: number; baseZ: number }>();
    const trapVisuals = new Map<string, { rig: TrapRig }>();
    const merchantVisuals = new Map<string, { rig: MerchantRig }>();
    const torchFlames: THREE.Mesh[] = [];
    const wallGears: THREE.Mesh[] = [];
    let keyMesh: THREE.Group | null = null;
    let gateModel: { group: THREE.Group; bars: THREE.Group } | null = null;
    let capybaraGroup: THREE.Group | null = null;
    let stairsOrb: THREE.Mesh | null = null;

    const runeClickTargets: THREE.Mesh[] = [];
    const raycaster = new THREE.Raycaster();

    const particles: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }> = [];
    const particleGeo = new THREE.OctahedronGeometry(0.1, 0);
    const particleGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
    });
    const spawnBurst = (origin: THREE.Vector3, count = 14) => {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(particleGeo, particleGoldMat);
        m.position.copy(origin);
        m.position.y += 1.0;
        scene.add(m);
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 2.2;
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            Math.cos(angle) * speed,
            1.8 + Math.random() * 2.0,
            Math.sin(angle) * speed,
          ),
          life: 0.7,
        });
      }
    };

    const buildTitleDiorama = () => {
      while (titleDioramaGroup.children.length > 0) {
        titleDioramaGroup.remove(titleDioramaGroup.children[0]);
      }
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.8, 0.45, 24),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }),
      );
      plinth.position.y = -0.22;
      plinth.receiveShadow = true;
      titleDioramaGroup.add(plinth);

      titleHeroRig = buildHeroModel(heroGenderRef.current);
      titleHeroRig.group.position.set(-1.15, 0, 0.4);
      titleHeroRig.group.rotation.y = 0.45;
      titleHeroRig.group.add(makeContactShadow(0.65));
      titleDioramaGroup.add(titleHeroRig.group);

      const capy = buildCapybaraRoyalModel();
      capy.position.set(1.05, 0, -0.2);
      capy.rotation.y = -0.45;
      titleDioramaGroup.add(capy);
    };

    const buildHero = () => {
      if (fpRig) camera.remove(fpRig.group);
      fpRig = buildFirstPersonArms(heroGenderRef.current);
      camera.add(fpRig.group);
      buildTitleDiorama();
    };

    const clearGroup = (g: THREE.Group) => {
      g.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      while (g.children.length > 0) g.remove(g.children[0]);
    };

    const buildFloorScene = () => {
      const fl = floorRef.current;
      clearGroup(worldGroup);
      enemyVisuals.clear();
      trapVisuals.clear();
      merchantVisuals.clear();
      torchFlames.length = 0;
      wallGears.length = 0;
      keyMesh = null;
      gateModel = null;
      capybaraGroup = null;
      stairsOrb = null;

      scene.background = new THREE.Color(fl.fogHex);
      scene.fog = new THREE.FogExp2(fl.fogHex, 0.032);
      hemiLight.groundColor.setHex(fl.ambientHex);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const { floorMap, wallMap } = createThemeTextures(fl.theme, maxAniso);

      const floorMat = new THREE.MeshStandardMaterial({
        map: floorMap,
        roughness: 0.85,
        metalness: 0.08,
      });
      const wallMat = new THREE.MeshStandardMaterial({
        map: wallMap,
        roughness: 0.78,
        metalness: 0.12,
      });
      const ceilingMat = new THREE.MeshStandardMaterial({
        color: fl.ambientHex,
        roughness: 0.94,
        metalness: 0.05,
      });
      const bannerMat = new THREE.MeshStandardMaterial({
        color: fl.bannerColor,
        roughness: 0.8,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      const torchWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      const flameMat = new THREE.MeshStandardMaterial({
        color: fl.torchColor,
        emissive: fl.torchColor,
        emissiveIntensity: 1.2,
        roughness: 0.3,
      });

      const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.3, TILE_SIZE);
      const wallGeo = new THREE.BoxGeometry(TILE_SIZE, WALL_HEIGHT, TILE_SIZE);

      // Dungeon ceiling slab (castShadow=false so keyLight shadows still illuminate corridors)
      const totalSize = fl.width * TILE_SIZE;
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(totalSize, totalSize), ceilingMat);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(
        ((fl.width - 1) * TILE_SIZE) / 2,
        WALL_HEIGHT,
        ((fl.height - 1) * TILE_SIZE) / 2,
      );
      ceiling.castShadow = false;
      ceiling.receiveShadow = true;
      worldGroup.add(ceiling);

      for (let z = 0; z < fl.height; z++) {
        for (let x = 0; x < fl.width; x++) {
          const tile = fl.grid[z][x];
          const wp = gridToWorld(x, z);

          const floorMesh = new THREE.Mesh(tileGeo, floorMat);
          floorMesh.position.set(wp.x, -0.15, wp.z);
          floorMesh.receiveShadow = true;
          worldGroup.add(floorMesh);

          if (tile === 'wall') {
            const wallMesh = new THREE.Mesh(wallGeo, wallMat);
            wallMesh.position.set(wp.x, WALL_HEIGHT / 2, wp.z);
            wallMesh.castShadow = true;
            wallMesh.receiveShadow = true;
            worldGroup.add(wallMesh);

            if (fl.theme === 'engrenages' && (x + z) % 5 === 0) {
              const gear = new THREE.Mesh(
                new THREE.TorusGeometry(0.65, 0.12, 6, 8),
                new THREE.MeshStandardMaterial({
                  color: 0xd97706,
                  metalness: 0.85,
                  roughness: 0.25,
                }),
              );
              gear.position.set(wp.x, 1.7, wp.z + TILE_SIZE * 0.51);
              worldGroup.add(gear);
              wallGears.push(gear);
            }
          } else if (tile === 'stairs') {
            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(0.9, 0.12, 10, 24),
              new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                emissive: 0x0284c7,
                emissiveIntensity: 0.8,
                metalness: 0.4,
                roughness: 0.2,
              }),
            );
            ring.rotation.x = Math.PI / 2;
            ring.position.set(wp.x, 0.12, wp.z);
            stairsOrb = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.35, 0),
              new THREE.MeshStandardMaterial({
                color: 0xfef08a,
                emissive: 0xf59e0b,
                emissiveIntensity: 0.9,
              }),
            );
            stairsOrb.position.set(wp.x, 1.25, wp.z);
            worldGroup.add(ring, stairsOrb);
          } else if (tile === 'sanctuary') {
            capybaraGroup = buildCapybaraRoyalModel();
            capybaraGroup.position.set(wp.x, 0, wp.z);
            worldGroup.add(capybaraGroup);
          } else if (tile === 'gate') {
            gateModel = buildGateModel(fl.bannerColor);
            gateModel.group.position.set(wp.x, 0, wp.z);
            if (fl.grid[z][x - 1] === 'wall' && fl.grid[z][x + 1] === 'wall') {
              gateModel.group.rotation.y = 0;
            } else {
              gateModel.group.rotation.y = Math.PI / 2;
            }
            if (fl.gateOpen) {
              gateModel.bars.position.y = 2.6;
            }
            worldGroup.add(gateModel.group);
          }
        }
      }

      // Torches
      fl.torches.forEach((t, idx) => {
        const wp = gridToWorld(t.gridX, t.gridZ);
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.55, 6), torchWoodMat);
        stick.position.set(wp.x, 1.85, wp.z - TILE_SIZE * 0.45);
        stick.rotation.x = 0.35;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), flameMat);
        flame.position.set(wp.x, 2.18, wp.z - TILE_SIZE * 0.36);
        worldGroup.add(stick, flame);
        torchFlames.push(flame);

        if (!isSoftwareGl && idx % 2 === 0) {
          const pl = new THREE.PointLight(fl.torchColor, 1.25, 9.0, 1.7);
          pl.position.set(wp.x, 2.2, wp.z - TILE_SIZE * 0.28);
          worldGroup.add(pl);
        }
      });

      // Wall Banners
      fl.banners.forEach((b) => {
        const wp = gridToWorld(b.gridX, b.gridZ);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.5), bannerMat);
        banner.position.set(
          wp.x - b.dirX * (TILE_SIZE * 0.47),
          1.75,
          wp.z - b.dirZ * (TILE_SIZE * 0.47),
        );
        if (b.dirX !== 0) banner.rotation.y = b.dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
        worldGroup.add(banner);
      });

      // Key (only spawn on floor if not held by a boss)
      if (fl.key && !fl.key.collected && !fl.key.heldByBossId) {
        const kp = gridToWorld(fl.key.gridX, fl.key.gridZ);
        keyMesh = buildKeyModel(fl.key.colorHex);
        keyMesh.position.set(kp.x, 0.2, kp.z);
        keyMesh.add(makeContactShadow(0.45));
        worldGroup.add(keyMesh);
      }

      // Enemies
      for (const e of fl.enemies) {
        if (e.defeated) continue;
        const ep = gridToWorld(e.gridX, e.gridZ);
        const rig = buildEnemyModel(e.kind);
        rig.group.position.set(ep.x, 0, ep.z);
        rig.group.add(makeContactShadow(e.kind === 'boss' ? 1.15 : 0.7));
        if (e.dropsKey && fl.key && !fl.key.collected) {
          const bossKeyEmblem = buildKeyModel(fl.key.colorHex);
          bossKeyEmblem.scale.setScalar(0.55);
          bossKeyEmblem.position.set(0, 2.75, 0);
          bossKeyEmblem.userData.isBossKeyEmblem = true;
          rig.group.add(bossKeyEmblem);
        }
        rig.group.userData.enemyId = e.id;
        worldGroup.add(rig.group);
        enemyVisuals.set(e.id, { rig, baseX: ep.x, baseZ: ep.z });
      }

      // Traps & Chests
      for (const t of fl.traps) {
        const tp = gridToWorld(t.gridX, t.gridZ);
        const rig = buildTrapModel(t.kind);
        rig.group.position.set(tp.x, 0, tp.z);
        rig.group.userData.trapId = t.id;
        if (t.resolved) {
          if (rig.lid) rig.lid.rotation.x = -Math.PI * 0.45;
          else rig.hazardPart.scale.set(1, 0.05, 1);
          rig.pedestalOrb.visible = false;
        }
        worldGroup.add(rig.group);
        trapVisuals.set(t.id, { rig });
      }

      // Merchants
      for (const m of fl.merchants) {
        const mp = gridToWorld(m.gridX, m.gridZ);
        const rig = buildMerchantModel(m.maxPotions);
        rig.group.position.set(mp.x, 0, mp.z);
        rig.group.userData.merchantId = m.id;
        rig.group.add(makeContactShadow(0.9));
        // Face whichever adjacent tile is an open corridor (+Z default rotation = 0)
        if (fl.grid[m.gridZ + 1]?.[m.gridX] !== 'wall') {
          rig.group.rotation.y = 0;
        } else if (fl.grid[m.gridZ - 1]?.[m.gridX] !== 'wall') {
          rig.group.rotation.y = Math.PI;
        } else if (fl.grid[m.gridZ]?.[m.gridX + 1] !== 'wall') {
          rig.group.rotation.y = Math.PI / 2;
        } else if (fl.grid[m.gridZ]?.[m.gridX - 1] !== 'wall') {
          rig.group.rotation.y = -Math.PI / 2;
        }
        rig.bottles.forEach((b, idx) => {
          b.visible = idx < m.potionsLeft;
        });
        worldGroup.add(rig.group);
        merchantVisuals.set(m.id, { rig });
      }

      // Spawn player at start tile facing down the first open corridor
      const sp = gridToWorld(fl.startX, fl.startZ);
      playerGridX = fl.startX;
      playerGridZ = fl.startZ;
      targetPosX = sp.x;
      targetPosZ = sp.z;
      heroPos.set(sp.x, 0, sp.z);
      stepAnimTimer = 0;
      bumpTimer = 0;
      holdRepeatTimer = 0;
      pendingExitFloor = -1;
      if (fl.grid[fl.startZ][fl.startX + 1] !== 'wall') {
        targetYaw = -Math.PI / 2; // Look +X
      } else if (fl.grid[fl.startZ + 1]?.[fl.startX] !== 'wall') {
        targetYaw = Math.PI; // Look +Z
      } else if (fl.grid[fl.startZ][fl.startX - 1] !== 'wall') {
        targetYaw = Math.PI / 2; // Look -X
      } else {
        targetYaw = 0; // Look -Z
      }
      cameraYaw = targetYaw;
      cameraPitch = -0.04;
      lastReportedYaw = cameraYaw;
      callbacksRef.current.onPlayerMoveGrid(fl.startX, fl.startZ);
      callbacksRef.current.onPlayerYawChange(cameraYaw);
    };

    const syncEncounterVisuals = () => {
      clearGroup(encounterGroup);
      runeClickTargets.length = 0;
      encounterTargetPos = null;

      const enc = encounterRef.current;
      if (!enc) {
        // Re-align targetYaw cleanly to nearest 90° cardinal direction after encounter
        const quarter = Math.PI / 2;
        targetYaw = Math.round(targetYaw / quarter) * quarter;
        return;
      }

      const fl = floorRef.current;
      let tx = heroPos.x;
      let tz = heroPos.z;
      if (enc.mode === 'combat') {
        const ev = enemyVisuals.get(enc.targetId);
        if (ev) {
          tx = ev.rig.group.position.x;
          tz = ev.rig.group.position.z;
        }
      } else {
        const tr = fl.traps.find((t) => t.id === enc.targetId);
        if (tr) {
          const tp = gridToWorld(tr.gridX, tr.gridZ);
          tx = tp.x;
          tz = tp.z;
        }
      }

      encounterTargetPos = new THREE.Vector3(tx, 1.35, tz);

      // Step hero back slightly if right on top of target
      const dx = heroPos.x - tx;
      const dz = heroPos.z - tz;
      const distToTarget = Math.hypot(dx, dz);
      if (distToTarget > 0.05 && distToTarget < 2.2) {
        const nx = tx + (dx / distToTarget) * 2.25;
        const nz = tz + (dz / distToTarget) * 2.25;
        const { gx, gz } = worldToGrid(nx, nz);
        if (
          gz >= 0 &&
          gz < fl.height &&
          gx >= 0 &&
          gx < fl.width &&
          fl.grid[gz][gx] !== 'wall' &&
          (fl.grid[gz][gx] !== 'gate' || fl.gateOpen)
        ) {
          heroPos.x = nx;
          heroPos.z = nz;
        }
      }

      // Floating Math Billboard positioned right above target (answers are shown as compact 2D rectangles)
      const stepLabel =
        enc.stepsTotal > 1
          ? `${enc.title} · ${enc.stepsDone + 1}/${enc.stepsTotal}`
          : enc.title;
      const bbTex = createPromptBillboardTexture(
        enc.question.prompt,
        stepLabel,
        enc.mode === 'combat' ? '#f59e0b' : '#38bdf8',
      );
      const bbSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: bbTex, transparent: true, depthTest: false }),
      );
      bbSprite.position.set(tx, enc.kind === 'boss' ? 2.65 : 2.15, tz);
      bbSprite.scale.set(2.35, 0.9, 1);
      bbSprite.renderOrder = 20;
      encounterGroup.add(bbSprite);
    };

    rebuildFloorFnRef.current = buildFloorScene;
    rebuildHeroFnRef.current = buildHero;
    syncEncounterVisualsRef.current = syncEncounterVisuals;

    buildHero();
    buildFloorScene();
    syncEncounterVisuals();

    const tryAttemptStep = (direction: 1 | -1) => {
      if (screenRef.current !== 'playing' || encounterRef.current || activeMerchantIdRef.current) return;
      if (stepAnimTimer > 0.05) return;

      const fl = floorRef.current;
      const forwardX = Math.round(-Math.sin(targetYaw));
      const forwardZ = Math.round(-Math.cos(targetYaw));
      const stepDx = forwardX * direction;
      const stepDz = forwardZ * direction;
      const nx = playerGridX + stepDx;
      const nz = playerGridZ + stepDz;

      if (nz < 0 || nz >= fl.height || nx < 0 || nx >= fl.width) {
        bumpTimer = 0.14;
        bumpDirX = stepDx;
        bumpDirZ = stepDz;
        return;
      }

      const tile = fl.grid[nz][nx];
      if (tile === 'wall') {
        bumpTimer = 0.14;
        bumpDirX = stepDx;
        bumpDirZ = stepDz;
        return;
      }

      if (tile === 'gate' && !fl.gateOpen) {
        if (fl.key?.collected) {
          const gw = gridToWorld(fl.gateX, fl.gateZ);
          callbacksRef.current.onOpenGate();
          spawnBurst(new THREE.Vector3(gw.x, 1.0, gw.z), 16);
        } else {
          bumpTimer = 0.14;
          bumpDirX = stepDx;
          bumpDirZ = stepDz;
        }
        return;
      }

      // Check undefeated enemy on destination tile -> start combat immediately while standing 1 tile back
      const enemyOnTile = fl.enemies.find((e) => !e.defeated && e.gridX === nx && e.gridZ === nz);
      if (enemyOnTile) {
        callbacksRef.current.onStartEnemyEncounter(enemyOnTile.id);
        return;
      }

      // Check merchant on destination tile -> open potion shop while standing 1 tile back
      const merchantOnTile = fl.merchants.find((m) => m.gridX === nx && m.gridZ === nz);
      if (merchantOnTile) {
        callbacksRef.current.onOpenMerchant(merchantOnTile.id);
        return;
      }

      // Check unresolved trap/chest on destination tile -> trigger defusal/opening 1 tile back
      const trapOnTile = fl.traps.find((t) => !t.resolved && t.gridX === nx && t.gridZ === nz);
      if (trapOnTile) {
        callbacksRef.current.onStartTrapEncounter(trapOnTile.id);
        return;
      }

      // Valid discrete tile move!
      playerGridX = nx;
      playerGridZ = nz;
      const nextWorld = gridToWorld(nx, nz);
      targetPosX = nextWorld.x;
      targetPosZ = nextWorld.z;
      stepAnimTimer = STEP_DURATION;
      gameAudio.playFootstep();
      callbacksRef.current.onPlayerMoveGrid(nx, nz);
    };

    // Keyboard quarter-turn & discrete tile-by-tile movement + left-click on nearby chest/enemy (no mouse look/drag!)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (screenRef.current === 'playing' && !encounterRef.current && !activeMerchantIdRef.current) {
        if (!e.repeat) {
          if (e.code === 'KeyQ' || e.code === 'KeyA' || e.code === 'ArrowLeft') {
            targetYaw += Math.PI / 2;
          } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
            targetYaw -= Math.PI / 2;
          } else if (e.code === 'KeyW' || e.code === 'KeyZ' || e.code === 'ArrowUp') {
            holdRepeatTimer = 0.28;
            tryAttemptStep(1);
          } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
            holdRepeatTimer = 0.28;
            tryAttemptStep(-1);
          }
        }
      }
      if (e.code === 'Space' || e.code === 'KeyE') {
        interactTriggerRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return; // Ignore right-click completely
      if (screenRef.current !== 'playing' || encounterRef.current || activeMerchantIdRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);

      const clickableGroups: THREE.Object3D[] = [];
      enemyVisuals.forEach((v) => clickableGroups.push(v.rig.group));
      trapVisuals.forEach((v) => clickableGroups.push(v.rig.group));
      merchantVisuals.forEach((v) => clickableGroups.push(v.rig.group));
      const hits = raycaster.intersectObjects(clickableGroups, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.enemyId && !obj.userData.trapId && !obj.userData.merchantId) {
          obj = obj.parent;
        }
        if (obj?.userData.enemyId) {
          const eid = obj.userData.enemyId as string;
          const ev = enemyVisuals.get(eid);
          if (ev && heroPos.distanceTo(ev.rig.group.position) < TILE_SIZE * 1.6) {
            callbacksRef.current.onStartEnemyEncounter(eid);
          }
        } else if (obj?.userData.trapId) {
          const tid = obj.userData.trapId as string;
          const tv = trapVisuals.get(tid);
          if (tv && heroPos.distanceTo(tv.rig.group.position) < TILE_SIZE * 1.6) {
            callbacksRef.current.onStartTrapEncounter(tid);
          }
        } else if (obj?.userData.merchantId) {
          const mid = obj.userData.merchantId as string;
          const mv = merchantVisuals.get(mid);
          if (mv && heroPos.distanceTo(mv.rig.group.position) < TILE_SIZE * 1.6) {
            callbacksRef.current.onOpenMerchant(mid);
          }
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastNearPrompt: string | null = null;

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const currentScreen = screenRef.current;
      const fl = floorRef.current;
      const enc = encounterRef.current;

      if (combatPulseRef.current === 'hit') {
        slashTimer = 0.34;
        spawnBurst(encounterTargetPos || heroPos, 16);
        combatPulseRef.current = 'none';
      } else if (combatPulseRef.current === 'bounce') {
        bounceTimer = 0.34;
        combatPulseRef.current = 'none';
      }

      const isTitle = currentScreen === 'title';
      titleDioramaGroup.visible = isTitle;
      worldGroup.visible = !isTitle;
      if (fpRig) fpRig.group.visible = !isTitle;
      encounterGroup.visible = !isTitle && Boolean(enc);

      if (isTitle) {
        titleDioramaGroup.rotation.y = elapsed * 0.28;
        if (titleHeroRig) {
          titleHeroRig.swordArm.rotation.x = Math.sin(elapsed * 2.2) * 0.1;
          titleHeroRig.cape.rotation.x = 0.12 + Math.sin(elapsed * 3) * 0.05;
        }
        camera.position.set(0, 3.2, 7.2);
        camera.lookAt(0, 1.0, 0);
        heroTorchLight.position.set(0, 3.5, 2.5);
      } else {
        // 1. First-Person Tile-by-Tile Movement & Quarter-Turn Controls
        let isStepping = false;
        const shopId = activeMerchantIdRef.current;
        if (currentScreen === 'playing' && !enc && !shopId) {
          if (turnTriggerRef.current === 'left') {
            targetYaw += Math.PI / 2;
            turnTriggerRef.current = null;
          } else if (turnTriggerRef.current === 'right') {
            targetYaw -= Math.PI / 2;
            turnTriggerRef.current = null;
          }

          if (stepTriggerRef.current === 'forward') {
            tryAttemptStep(1);
            stepTriggerRef.current = null;
          } else if (stepTriggerRef.current === 'backward') {
            tryAttemptStep(-1);
            stepTriggerRef.current = null;
          }

          const holdingForward = keys['KeyW'] || keys['KeyZ'] || keys['ArrowUp'];
          const holdingBackward = keys['KeyS'] || keys['ArrowDown'];
          if (holdingForward || holdingBackward) {
            holdRepeatTimer -= delta;
            if (holdRepeatTimer <= 0) {
              tryAttemptStep(holdingForward ? 1 : -1);
              holdRepeatTimer = 0.24;
            }
          } else {
            holdRepeatTimer = 0;
          }

          cameraYaw = THREE.MathUtils.damp(cameraYaw, targetYaw, 15, delta);
        } else if (enc && encounterTargetPos) {
          // Smoothly orient first-person camera toward the enemy or trap during encounter
          const desiredYaw = Math.atan2(
            heroPos.x - encounterTargetPos.x,
            heroPos.z - encounterTargetPos.z,
          );
          let diff = desiredYaw - cameraYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          cameraYaw += diff * Math.min(1, delta * 8);
          cameraPitch = THREE.MathUtils.damp(cameraPitch, 0.02, 8, delta);
        } else if (shopId) {
          const mv = merchantVisuals.get(shopId);
          if (mv) {
            const desiredYaw = Math.atan2(
              heroPos.x - mv.rig.group.position.x,
              heroPos.z - mv.rig.group.position.z,
            );
            let diff = desiredYaw - cameraYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            cameraYaw += diff * Math.min(1, delta * 8);
          }
        }

        heroPos.x = THREE.MathUtils.damp(heroPos.x, targetPosX, 18, delta);
        heroPos.z = THREE.MathUtils.damp(heroPos.z, targetPosZ, 18, delta);

        let bumpX = 0;
        let bumpZ = 0;
        if (bumpTimer > 0) {
          bumpTimer = Math.max(0, bumpTimer - delta);
          const b = Math.sin((bumpTimer / 0.14) * Math.PI) * 0.16;
          bumpX = bumpDirX * b;
          bumpZ = bumpDirZ * b;
        }

        if (stepAnimTimer > 0) {
          stepAnimTimer = Math.max(0, stepAnimTimer - delta);
          isStepping = true;
        }

        if (Math.abs(cameraYaw - lastReportedYaw) > 0.08) {
          lastReportedYaw = cameraYaw;
          callbacksRef.current.onPlayerYawChange(cameraYaw);
        }

        // Camera head-bob & first-person arms animation
        const stepProgress = stepAnimTimer > 0 ? 1 - stepAnimTimer / STEP_DURATION : 0;
        const headBobY = isStepping ? Math.sin(stepProgress * Math.PI) * 0.065 : 0;

        camera.position.set(heroPos.x + bumpX, EYE_HEIGHT + headBobY, heroPos.z + bumpZ);
        _euler.set(cameraPitch, cameraYaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(_euler);

        if (fpRig) {
          if (slashTimer > 0) {
            slashTimer = Math.max(0, slashTimer - delta);
            const p = Math.sin((slashTimer / 0.34) * Math.PI);
            fpRig.swordPivot.rotation.set(-0.22 - p * 1.15, -0.18 + p * 0.65, 0.12 + p * 0.5);
            fpRig.swordPivot.position.z = -0.58 - p * 0.22;
          } else if (bounceTimer > 0) {
            bounceTimer = Math.max(0, bounceTimer - delta);
            const p = Math.sin((bounceTimer / 0.34) * Math.PI);
            fpRig.shieldPivot.position.set(-0.42 + p * 0.24, -0.34 + p * 0.16, -0.54);
            fpRig.shieldPivot.rotation.y = 0.45 - p * 0.35;
          } else {
            const swayX = isStepping
              ? Math.sin(stepProgress * Math.PI) * 0.025
              : Math.sin(elapsed * 1.5) * 0.005;
            const swayY = isStepping
              ? Math.sin(stepProgress * Math.PI) * 0.025
              : Math.cos(elapsed * 1.8) * 0.006;
            fpRig.swordPivot.position.set(0.42 + swayX, -0.32 - swayY, -0.58);
            fpRig.swordPivot.rotation.set(-0.22, -0.18, 0.12);
            fpRig.shieldPivot.position.set(-0.42 - swayX * 0.7, -0.34 - swayY * 0.7, -0.54);
            fpRig.shieldPivot.rotation.set(-0.1, 0.45, -0.06);
          }
        }

        heroTorchLight.position.set(heroPos.x, EYE_HEIGHT + 0.25, heroPos.z);

        // Animate torches & gears
        torchFlames.forEach((f, idx) => {
          const s = 0.88 + Math.sin(elapsed * 9 + idx * 1.7) * 0.16;
          f.scale.set(s, 0.9 + Math.cos(elapsed * 11 + idx) * 0.2, s);
        });
        wallGears.forEach((g, idx) => {
          g.rotation.z = elapsed * (idx % 2 === 0 ? 0.6 : -0.6);
        });
        if (stairsOrb) {
          stairsOrb.rotation.y = elapsed * 1.4;
          stairsOrb.position.y = 1.25 + Math.sin(elapsed * 2.5) * 0.18;
        }
        if (capybaraGroup) {
          capybaraGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.15;
        }

        // Key pickup (fallback for standalone floor keys if any)
        if (keyMesh && fl.key) {
          if (fl.key.collected) {
            keyMesh.visible = false;
          } else {
            keyMesh.rotation.y = elapsed * 2.0;
            keyMesh.position.y = 0.2 + Math.sin(elapsed * 3.0) * 0.15;
            if (playerGridX === fl.key.gridX && playerGridZ === fl.key.gridZ) {
              callbacksRef.current.onCollectKey();
              spawnBurst(keyMesh.position, 14);
            }
          }
        }

        // Gate animation
        if (gateModel) {
          const targetY = fl.gateOpen ? 2.7 : 0;
          gateModel.bars.position.y = THREE.MathUtils.damp(gateModel.bars.position.y, targetY, 6, delta);
        }

        // Enemies animation (stationary on grid tile)
        for (const e of fl.enemies) {
          const ev = enemyVisuals.get(e.id);
          if (!ev) continue;
          if (e.defeated) {
            if (ev.rig.group.visible) {
              spawnBurst(ev.rig.group.position, 16);
              ev.rig.group.visible = false;
            }
            continue;
          }
          ev.rig.shieldRing.rotation.z = elapsed * 1.5;
          ev.rig.body.position.y = Math.sin(elapsed * 3 + e.gridZ) * 0.07;

          const keyEmblem = ev.rig.group.children.find((c) => c.userData.isBossKeyEmblem);
          if (keyEmblem) {
            keyEmblem.rotation.y = elapsed * 2.2;
            keyEmblem.position.y = 2.75 + Math.sin(elapsed * 3.0) * 0.12;
          }

          const manhattan = Math.abs(playerGridX - e.gridX) + Math.abs(playerGridZ - e.gridZ);
          if (manhattan <= 2) {
            ev.rig.group.lookAt(heroPos.x, 0, heroPos.z);
          }
        }

        // Merchants animation, bottle stock sync & adjacency prompt
        let nearPrompt: string | null = null;
        let interactableTrapId: string | null = null;
        let interactableMerchantId: string | null = null;

        for (const m of fl.merchants) {
          const mv = merchantVisuals.get(m.id);
          if (!mv) continue;
          mv.rig.lantern.rotation.y = elapsed * 1.8;
          mv.rig.bottles.forEach((b, idx) => {
            b.visible = idx < m.potionsLeft;
          });
          const manhattan = Math.abs(playerGridX - m.gridX) + Math.abs(playerGridZ - m.gridZ);
          if (manhattan <= 1) {
            nearPrompt =
              m.potionsLeft > 0
                ? `${m.name} (${m.potionsLeft} potion${m.potionsLeft > 1 ? 's' : ''}) : avance ou appuie sur Espace`
                : `${m.name} : toutes les potions ont été vendues`;
            interactableMerchantId = m.id;
          }
        }

        // Traps, Chests & Gate adjacency prompt
        for (const t of fl.traps) {
          const tv = trapVisuals.get(t.id);
          if (!tv) continue;
          if (t.resolved) {
            if (tv.rig.lid) {
              tv.rig.lid.rotation.x = THREE.MathUtils.damp(tv.rig.lid.rotation.x, -Math.PI * 0.48, 8, delta);
            } else {
              tv.rig.hazardPart.scale.y = THREE.MathUtils.damp(tv.rig.hazardPart.scale.y, 0.04, 8, delta);
            }
            tv.rig.pedestalOrb.visible = false;
            continue;
          }
          tv.rig.pedestalOrb.rotation.y = elapsed * 2.2;
          const manhattan = Math.abs(playerGridX - t.gridX) + Math.abs(playerGridZ - t.gridZ);
          if (manhattan <= 1) {
            nearPrompt =
              t.kind === 'coffre'
                ? 'Coffre verrouillé : avance vers lui ou appuie sur Espace'
                : `${t.name} : avance vers le piège ou appuie sur Espace`;
            interactableTrapId = t.id;
          }
        }

        // Adjacent enemy prompt
        if (!nearPrompt) {
          for (const e of fl.enemies) {
            if (e.defeated) continue;
            const manhattan = Math.abs(playerGridX - e.gridX) + Math.abs(playerGridZ - e.gridZ);
            if (manhattan === 1) {
              nearPrompt =
                e.kind === 'boss'
                  ? `Boss ${e.name} : avance vers lui ou clique dessus pour combattre !`
                  : `${e.name} bloque la case : avance vers lui ou clique dessus !`;
              break;
            }
          }
        }

        // Gate adjacency check
        const gateDistGrid = Math.abs(playerGridX - fl.gateX) + Math.abs(playerGridZ - fl.gateZ);
        if (!fl.gateOpen && gateDistGrid <= 1) {
          if (fl.key?.collected) {
            const gateWorld = gridToWorld(fl.gateX, fl.gateZ);
            callbacksRef.current.onOpenGate();
            spawnBurst(new THREE.Vector3(gateWorld.x, 1.0, gateWorld.z), 16);
          } else {
            const boss = fl.enemies.find((e) => e.dropsKey && !e.defeated);
            nearPrompt = boss
              ? `Herse verrouillée — Vaincs ${boss.name} pour obtenir la clé !`
              : `Herse verrouillée — Obtiens d'abord : ${fl.key?.name ?? 'la clé'}`;
          }
        }

        // Exit tile arrival check (only allowed once boss is defeated and key obtained)
        const bossStillAlive = fl.enemies.some((e) => e.dropsKey && !e.defeated);
        const keyReady = !fl.key || fl.key.collected;
        if (
          currentScreen === 'playing' &&
          !enc &&
          !bossStillAlive &&
          keyReady &&
          playerGridX === fl.exitX &&
          playerGridZ === fl.exitZ &&
          stepAnimTimer <= 0.03 &&
          pendingExitFloor !== fl.index
        ) {
          pendingExitFloor = fl.index;
          callbacksRef.current.onReachExit();
        }

        if (interactTriggerRef.current) {
          interactTriggerRef.current = false;
          if (currentScreen === 'playing' && !enc && !shopId) {
            if (interactableTrapId) {
              callbacksRef.current.onStartTrapEncounter(interactableTrapId);
            } else if (interactableMerchantId) {
              callbacksRef.current.onOpenMerchant(interactableMerchantId);
            }
          }
        }

        if (nearPrompt !== lastNearPrompt) {
          lastNearPrompt = nearPrompt;
          callbacksRef.current.onNearPromptChange(
            nearPrompt,
            interactableTrapId,
            interactableMerchantId,
          );
        }

        if (enc && runeClickTargets.length > 0) {
          runeClickTargets.forEach((crystal) => {
            const baseY = crystal.userData.baseY as number;
            const phase = crystal.userData.phase as number;
            crystal.position.y = baseY + Math.sin(elapsed * 3.0 + phase) * 0.08;
            crystal.lookAt(camera.position.x, crystal.position.y, camera.position.z);
          });
        }

        keyLight.position.set(heroPos.x + 12, 22, heroPos.z + 14);
        keyLight.target.position.copy(heroPos);
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= delta;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
          continue;
        }
        p.vel.y -= 7.5 * delta;
        p.mesh.position.addScaledVector(p.vel, delta);
        p.mesh.rotation.x += delta * 5;
        p.mesh.rotation.y += delta * 6;
        const sc = Math.max(0.05, p.life / 0.7);
        p.mesh.scale.setScalar(sc);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      clearGroup(worldGroup);
      clearGroup(titleDioramaGroup);
      clearGroup(encounterGroup);
      shadowTex.dispose();
      shadowMat.dispose();
      envTex.dispose();
      particleGeo.dispose();
      particleGoldMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 h-full w-full cursor-default overflow-hidden bg-[#14161F]"
      aria-label="Vue à la première personne du donjon"
    />
  );
};
