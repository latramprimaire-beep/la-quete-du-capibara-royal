import * as THREE from 'three';
import { EnemyKind, HeroGender, TrapKind } from './types';

export interface HeroRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  swordArm: THREE.Group;
  shieldArm: THREE.Group;
  cape: THREE.Mesh;
  headGroup: THREE.Group;
}

export function buildHeroModel(gender: HeroGender): HeroRig {
  const group = new THREE.Group();

  const isKnight = gender === 'chevalier';
  const tunicColor = isKnight ? 0x2563eb : 0x059669;
  const plumeColor = isKnight ? 0x38bdf8 : 0xfbbf24;
  const trimColor = 0xf59e0b;

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.28,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: tunicColor,
    metalness: 0.08,
    roughness: 0.75,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    metalness: 0.85,
    roughness: 0.22,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    metalness: 0.05,
    roughness: 0.82,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf6c9a5,
    metalness: 0.0,
    roughness: 0.68,
  });
  const plumeMat = new THREE.MeshStandardMaterial({
    color: plumeColor,
    metalness: 0.1,
    roughness: 0.6,
  });

  // 1-2. Articulated legs (bottom-center pivot at y=0)
  const makeLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.56, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 10), armorMat);
    legMesh.position.y = -0.24;
    legMesh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.32), leatherMat);
    boot.position.set(0, -0.48, 0.04);
    boot.castShadow = true;
    legPivot.add(legMesh, boot);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  group.add(leftLeg, rightLeg);

  // 3. Torso breastplate + tunic skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.42, 12), tunicMat);
  skirt.position.y = 0.68;
  skirt.castShadow = true;
  group.add(skirt);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.4), armorMat);
  chest.position.y = 1.08;
  chest.castShadow = true;
  group.add(chest);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.44), goldMat);
  belt.position.y = 0.84;
  group.add(belt);

  // 4. Cape
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.84, 0.08), tunicMat);
  cape.position.set(0, 0.92, -0.26);
  cape.rotation.x = 0.12;
  cape.castShadow = true;
  group.add(cape);

  // 5. Head & Helmet/Crest
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.29, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    armorMat,
  );
  helm.rotation.x = -0.15;
  helm.castShadow = true;
  headGroup.add(helm);

  // Visor / Crown band
  const visor = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 8, 20, Math.PI), goldMat);
  visor.rotation.x = Math.PI / 2;
  visor.rotation.z = Math.PI;
  visor.position.y = 0.04;
  headGroup.add(visor);

  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
  leftEye.position.set(-0.09, -0.02, 0.24);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.09;
  headGroup.add(leftEye, rightEye);

  if (isKnight) {
    // Tall knight crest plume
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.38), plumeMat);
    plume.position.set(0, 0.32, -0.05);
    headGroup.add(plume);
  } else {
    // Chevalière golden tiara crest + flowing braid plume
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 6), goldMat);
    crest.position.set(0, 0.34, 0.05);
    const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.34, 6, 8), plumeMat);
    braid.position.set(0, 0.08, -0.28);
    braid.rotation.x = 0.35;
    headGroup.add(crest, braid);
  }

  group.add(headGroup);

  // 6. Sword Arm (Right)
  const swordArm = new THREE.Group();
  swordArm.position.set(0.42, 1.24, 0);

  const pauldronR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), goldMat);
  swordArm.add(pauldronR);

  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 6, 8), armorMat);
  armR.position.set(0.05, -0.22, 0.06);
  armR.rotation.x = -0.5;
  swordArm.add(armR);

  // Broadsword (handle + crossguard + blade)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.08, -0.35, 0.22);
  swordGroup.rotation.x = Math.PI / 3;

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), leatherMat);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.07), goldMat);
  guard.position.y = 0.12;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.03), armorMat);
  blade.position.y = 0.5;
  blade.castShadow = true;
  swordGroup.add(hilt, guard, blade);
  swordArm.add(swordGroup);
  group.add(swordArm);

  // 7. Shield Arm (Left)
  const shieldArm = new THREE.Group();
  shieldArm.position.set(-0.42, 1.24, 0);

  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), goldMat);
  shieldArm.add(pauldronL);

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 8), armorMat);
  armL.position.set(-0.04, -0.22, 0.08);
  shieldArm.add(armL);

  const shieldBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.07, 6), tunicMat);
  shieldBase.rotation.x = Math.PI / 2;
  shieldBase.position.set(-0.14, -0.26, 0.24);
  shieldBase.castShadow = true;

  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 6), goldMat);
  shieldRim.position.set(-0.14, -0.26, 0.28);

  const yuzuCrest = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 }),
  );
  yuzuCrest.position.set(-0.14, -0.26, 0.29);
  shieldArm.add(shieldBase, shieldRim, yuzuCrest);
  group.add(shieldArm);

  return { group, leftLeg, rightLeg, swordArm, shieldArm, cape, headGroup };
}

export interface FirstPersonRig {
  group: THREE.Group;
  swordPivot: THREE.Group;
  shieldPivot: THREE.Group;
}

export function buildFirstPersonArms(gender: HeroGender): FirstPersonRig {
  const group = new THREE.Group();
  const isKnight = gender === 'chevalier';
  const tunicColor = isKnight ? 0x2563eb : 0x059669;

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.8,
    roughness: 0.25,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: tunicColor,
    metalness: 0.08,
    roughness: 0.75,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.22,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    metalness: 0.05,
    roughness: 0.82,
  });

  // Right Hand: Gauntlet + Sword
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.42, -0.32, -0.58);

  const gauntletR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.28), armorMat);
  gauntletR.position.set(0.02, -0.04, 0.12);
  const cuffR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.08), tunicMat);
  cuffR.position.set(0.02, -0.05, 0.24);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), leatherMat);
  hilt.rotation.x = 0.2;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.036, 0.05), goldMat);
  guard.position.set(0, 0.09, -0.02);
  guard.rotation.x = 0.2;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.02), armorMat);
  blade.position.set(0, 0.37, -0.08);
  blade.rotation.x = 0.2;

  swordPivot.add(gauntletR, cuffR, hilt, guard, blade);
  swordPivot.rotation.set(-0.22, -0.18, 0.12);

  // Left Hand: Shield with Royal Yuzu Crest
  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(-0.42, -0.34, -0.54);

  const shieldBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.045, 6), tunicMat);
  shieldBody.rotation.x = Math.PI / 2;
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 6), goldMat);
  shieldRim.position.z = 0.02;
  const yuzuCrest = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.2 }),
  );
  yuzuCrest.position.z = 0.03;

  shieldPivot.add(shieldBody, shieldRim, yuzuCrest);
  shieldPivot.rotation.set(-0.1, 0.45, -0.06);

  group.add(swordPivot, shieldPivot);
  return { group, swordPivot, shieldPivot };
}

export interface EnemyRig {
  group: THREE.Group;
  body: THREE.Group;
  shieldRing: THREE.Mesh;
}

export function buildEnemyModel(kind: EnemyKind): EnemyRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffbeb,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });

  if (kind === 'slime') {
    const slimeMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.65),
      slimeMat,
    );
    dome.scale.y = 1.1;
    dome.position.y = 0.02;
    dome.castShadow = true;
    body.add(dome);

    // Floating arithmetic cube inside slime
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.5,
        roughness: 0.25,
      }),
    );
    core.position.y = 0.35;
    body.add(core);

    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), eyeMat);
    eL.position.set(-0.2, 0.42, 0.48);
    const eR = eL.clone();
    eR.position.x = 0.2;
    const pL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), pupilMat);
    pL.position.set(-0.2, 0.42, 0.55);
    const pR = pL.clone();
    pR.position.x = 0.2;
    body.add(eL, eR, pL, pR);
  } else if (kind === 'golem') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.85,
      metalness: 0.1,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.3,
    });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.45), stoneMat);
    legs.position.y = 0.23;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.65), stoneMat);
    torso.position.y = 0.9;
    torso.castShadow = true;

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
    core.position.set(0, 0.92, 0.34);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.48), stoneMat);
    head.position.y = 1.56;
    head.castShadow = true;

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.08), crystalMat);
    visor.position.set(0, 1.58, 0.24);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.32), stoneMat);
    armL.position.set(-0.72, 0.85, 0);
    armL.castShadow = true;
    const armR = armL.clone();
    armR.position.x = 0.72;

    body.add(legs, torso, core, head, visor, armL, armR);
  } else if (kind === 'spectre') {
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x4338ca,
      roughness: 0.65,
      metalness: 0.15,
    });
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xeab308,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });

    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 10), cloakMat);
    robe.position.y = 0.88;
    robe.castShadow = true;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), cloakMat);
    hood.position.y = 1.58;

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), orbMat);
    eyeL.position.set(-0.1, 1.58, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;

    // Orbiting math crystals
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), orbMat);
      orb.position.set(Math.cos(ang) * 0.68, 1.15, Math.sin(ang) * 0.68);
      body.add(orb);
    }
    body.add(robe, hood, eyeL, eyeR);
  } else {
    // BOSS: Gardien Sombre-Calcul
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.85,
    });
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.5, 8), obsidianMat);
    plinth.position.y = 0.25;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 0.85), obsidianMat);
    torso.position.y = 1.1;
    torso.castShadow = true;

    const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 16), bronzeMat);
    chestRing.position.set(0, 1.12, 0.44);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emberMat);
    heart.position.set(0, 1.12, 0.44);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.6, 0.6), obsidianMat);
    head.position.y = 1.98;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 6), bronzeMat);
    hornL.position.set(-0.34, 2.32, 0);
    hornL.rotation.z = 0.35;
    const hornR = hornL.clone();
    hornR.position.x = 0.34;
    hornR.rotation.z = -0.35;

    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.1), emberMat);
    eyes.position.set(0, 2.0, 0.31);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.36), bronzeMat);
    armL.position.set(-0.92, 1.1, 0);
    const armR = armL.clone();
    armR.position.x = 0.92;

    body.add(plinth, torso, chestRing, heart, head, hornL, hornR, eyes, armL, armR);
  }

  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(kind === 'boss' ? 1.25 : 0.85, 0.05, 8, 24),
    new THREE.MeshStandardMaterial({
      color: kind === 'boss' ? 0xf59e0b : 0x38bdf8,
      emissive: kind === 'boss' ? 0xd97706 : 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    }),
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.85;
  group.add(shieldRing);

  return { group, body, shieldRing };
}

export interface TrapRig {
  group: THREE.Group;
  hazardPart: THREE.Object3D;
  pedestalOrb: THREE.Mesh;
  lid?: THREE.Group;
}

export function buildTrapModel(kind: TrapKind): TrapRig {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.8,
    roughness: 0.28,
  });
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

  // Pedestal orb beside trap/chest for defusal feedback
  const pedestalOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat);

  if (kind === 'coffre') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.76), woodMat);
    base.position.y = 0.28;
    base.castShadow = true;

    const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 0.8), brassMat);
    bandL.position.set(-0.38, 0.29, 0);
    const bandR = bandL.clone();
    bandR.position.x = 0.38;

    const lid = new THREE.Group();
    lid.position.set(0, 0.55, -0.38);
    const lidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 1.1, 12, 1, false, 0, Math.PI),
      woodMat,
    );
    lidMesh.rotation.z = Math.PI / 2;
    lidMesh.position.set(0, 0, 0.38);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.1), brassMat);
    lock.position.set(0, 0.02, 0.78);
    lid.add(lidMesh, lock);

    pedestalOrb.position.set(0, 1.15, 0);
    group.add(base, bandL, bandR, lid, pedestalOrb);
    return { group, hazardPart: lid, pedestalOrb, lid };
  }

  if (kind === 'flammes') {
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 0.45, 8), brassMat);
    brazier.position.y = 0.23;
    brazier.castShadow = true;
    const baseStone = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.4), stoneMat);
    baseStone.position.y = 0.05;

    const flameGroup = new THREE.Group();
    flameGroup.position.y = 0.5;
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22 - i * 0.04, 0.7 - i * 0.12, 8), flameMat);
      cone.position.set((i - 1) * 0.18, 0.3, (i % 2) * 0.1);
      flameGroup.add(cone);
    }

    pedestalOrb.position.set(0.85, 0.75, 0);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.6, 6), stoneMat);
    ped.position.set(0.85, 0.3, 0);

    group.add(baseStone, brazier, flameGroup, ped, pedestalOrb);
    return { group, hazardPart: flameGroup, pedestalOrb };
  }

  // 'dalle' pressure plate + spikes
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 1.6), stoneMat);
  plate.position.y = 0.05;
  const spikes = new THREE.Group();
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.25,
  });
  for (let x = -1; x <= 1; x += 2) {
    for (let z = -1; z <= 1; z += 2) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 6), spikeMat);
      s.position.set(x * 0.42, 0.3, z * 0.42);
      spikes.add(s);
    }
  }
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.65, 6), stoneMat);
  ped.position.set(0.95, 0.33, 0);
  pedestalOrb.position.set(0.95, 0.82, 0);

  group.add(plate, spikes, ped, pedestalOrb);
  return { group, hazardPart: spikes, pedestalOrb };
}

export function buildKeyModel(colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const keyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.88,
    roughness: 0.2,
    emissive: colorHex,
    emissiveIntensity: 0.25,
  });

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16), keyMat);
  bow.position.y = 1.1;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 8), keyMat);
  shaft.position.y = 0.65;
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), keyMat);
  tooth1.position.set(0.1, 0.45, 0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), keyMat);
  tooth2.position.set(0.08, 0.56, 0);

  group.add(bow, shaft, tooth1, tooth2);
  return group;
}

export function buildGateModel(accentHex: number): { group: THREE.Group; bars: THREE.Group } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.3,
  });
  const lockMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.85,
    roughness: 0.2,
    emissive: accentHex,
    emissiveIntensity: 0.35,
  });

  // Stone archway pillars
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.9, 0.55), stoneMat);
  pillarL.position.set(-1.35, 1.45, 0);
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.35;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.6), stoneMat);
  lintel.position.set(0, 2.85, 0);

  const bars = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), ironMat);
    bar.position.set(i * 0.45, 1.3, 0);
    bars.add(bar);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), ironMat);
  cross.position.set(0, 1.25, 0);
  const lockMedallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lockMat);
  lockMedallion.position.set(0, 1.25, 0.12);
  bars.add(cross, lockMedallion);

  group.add(pillarL, pillarR, lintel, bars);
  return { group, bars };
}

export function buildCapybaraRoyalModel(): THREE.Group {
  const group = new THREE.Group();

  const furMat = new THREE.MeshStandardMaterial({ color: 0x9c6b43, roughness: 0.85, metalness: 0.02 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0x734b2b, roughness: 0.88 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.9,
    roughness: 0.18,
  });
  const yuzuMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.05,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });

  // Plush royal cushion
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.28, 16), cushionMat);
  cushion.position.y = 0.14;
  cushion.receiveShadow = true;
  cushion.castShadow = true;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.05, 8, 24), goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.26;
  group.add(cushion, trim);

  // Capybara body
  const capyBody = new THREE.Group();
  capyBody.position.y = 0.28;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.52, 8, 14), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.44, -0.05);
  torso.castShadow = true;
  capyBody.add(torso);

  // 4 stubby legs
  for (const lx of [-0.24, 0.24]) {
    for (const lz of [-0.28, 0.24]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.24, 8), snoutMat);
      leg.position.set(lx, 0.12, lz);
      capyBody.add(leg);
    }
  }

  // Signature blocky-gentle capybara head & snout
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.58), furMat);
  head.position.set(0, 0.72, 0.44);
  head.castShadow = true;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.22), snoutMat);
  nose.position.set(0, 0.65, 0.74);

  // Ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), snoutMat);
  earL.position.set(-0.2, 0.94, 0.28);
  const earR = earL.clone();
  earR.position.x = 0.2;

  // Peaceful half-lidded eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.3 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.04), eyeMat);
  eyeL.position.set(-0.24, 0.78, 0.52);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.24;

  // Royal Golden Crown
  const crown = new THREE.Group();
  crown.position.set(0, 0.96, 0.44);
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.14, 8), goldMat);
  crown.add(crownBand);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), goldMat);
    tip.position.set(Math.cos(a) * 0.14, 0.13, Math.sin(a) * 0.14);
    crown.add(tip);
  }
  const jewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.06, 0),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    }),
  );
  jewel.position.set(0, 0.04, 0.17);
  crown.add(jewel);

  capyBody.add(head, nose, earL, earR, eyeL, eyeR, crown);
  group.add(capyBody);

  // Surrounding Yuzu citrus fruits!
  const yuzuCoords = [
    [-0.95, 0.85],
    [0.9, 0.8],
    [-1.15, -0.3],
    [1.1, -0.35],
    [0.0, 1.15],
  ];
  yuzuCoords.forEach(([yx, yz], i) => {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 2) * 0.04, 12, 12), yuzuMat);
    fruit.position.set(yx, 0.18, yz);
    fruit.castShadow = true;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.07), leafMat);
    leaf.position.set(yx + 0.04, 0.36, yz);
    leaf.rotation.z = 0.4;
    group.add(fruit, leaf);
  });

  return group;
}

export interface MerchantRig {
  group: THREE.Group;
  bottles: THREE.Group[];
  lantern: THREE.Mesh;
}

export function buildMerchantModel(maxPotions: number): MerchantRig {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x452b15, roughness: 0.9 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5d0a9, roughness: 0.75 });
  const potionMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.1,
  });
  const corkMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });

  // Wooden counter in front of merchant (+Z side)
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.68), woodMat);
  counterTop.position.set(0, 0.85, 0.38);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;

  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.78, 0.56), darkWoodMat);
  counterBase.position.set(0, 0.39, 0.38);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;

  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.58), trimMat);
  trimBand.position.set(0, 0.74, 0.38);
  group.add(counterTop, counterBase, trimBand);

  // Merchant character standing behind counter
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.95, 10), cloakMat);
  torso.position.set(0, 0.92, -0.18);
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skinMat);
  head.position.set(0, 1.56, -0.16);
  head.castShadow = true;

  // Friendly merchant hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14), cloakMat);
  brim.position.set(0, 1.72, -0.16);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 10), cloakMat);
  hatCone.position.set(0, 1.92, -0.16);
  hatCone.rotation.z = -0.12;

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.08, 1.58, 0.03);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;

  // Glowing lantern hanging beside counter
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), darkWoodMat);
  post.position.set(-0.62, 1.22, 0.48);
  const lantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
  );
  lantern.position.set(-0.62, 1.55, 0.48);

  group.add(torso, head, brim, hatCone, eyeL, eyeR, post, lantern);

  // Potion bottles displayed on the counter
  const bottles: THREE.Group[] = [];
  const spacing = 0.34;
  const startX = -((maxPotions - 1) * spacing) / 2;
  for (let i = 0; i < maxPotions; i++) {
    const bottle = new THREE.Group();
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), potionMat);
    flask.position.y = 0.11;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.09, 8), potionMat);
    neck.position.y = 0.23;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.05, 8), corkMat);
    cork.position.y = 0.29;
    bottle.add(flask, neck, cork);
    bottle.position.set(startX + i * spacing, 0.91, 0.42);
    group.add(bottle);
    bottles.push(bottle);
  }

  return { group, bottles, lantern };
}

