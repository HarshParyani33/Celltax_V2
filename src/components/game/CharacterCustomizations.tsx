import * as THREE from 'three';
import type { CharacterVariationId } from '../../types/game';

export interface RigPivotGroups {
  head: THREE.Group;
  torso: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export interface RigPivotCoords {
  head: readonly [number, number, number];
  torso: readonly [number, number, number];
  leftArm: readonly [number, number, number];
  rightArm: readonly [number, number, number];
  leftLeg: readonly [number, number, number];
  rightLeg: readonly [number, number, number];
}

function makeMat(
  color: string,
  opts: { roughness?: number; metalness?: number } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.04,
  });
}

/**
 * Places a custom mesh authored in model world coordinates cleanly into a rig pivot group
 * so procedural limb/head/torso animations drive the attachment without drift.
 */
function attachAtWorldPos(
  pivot: THREE.Group,
  pivotWorldPos: readonly [number, number, number],
  mesh: THREE.Object3D,
  worldPos: readonly [number, number, number],
  rotation?: readonly [number, number, number],
  scale?: readonly [number, number, number]
): void {
  mesh.position.set(
    worldPos[0] - pivotWorldPos[0],
    worldPos[1] - pivotWorldPos[1],
    worldPos[2] - pivotWorldPos[2]
  );
  if (rotation) {
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  }
  if (scale) {
    mesh.scale.set(scale[0], scale[1], scale[2]);
  }
  mesh.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  pivot.add(mesh);
}

function addSharedEyeGlints(headGroup: THREE.Group, headWorld: readonly [number, number, number]) {
  const glintMat = makeMat('#ffffff', { roughness: 0.2 });
  const geo = new THREE.SphereGeometry(0.015, 8, 8);
  const leftGlint = new THREE.Mesh(geo, glintMat);
  leftGlint.name = 'custom_eye_glint_left';
  attachAtWorldPos(headGroup, headWorld, leftGlint, [-0.088, 1.622, 0.273]);

  const rightGlint = new THREE.Mesh(geo, glintMat);
  rightGlint.name = 'custom_eye_glint_right';
  attachAtWorldPos(headGroup, headWorld, rightGlint, [0.118, 1.622, 0.273]);
}

function addGirlIdentityFeatures(
  headGroup: THREE.Group,
  headWorld: readonly [number, number, number],
  isPromDress: boolean
) {
  const hairMat = makeMat('#623123', { roughness: 0.75 });
  const cheekMat = makeMat('#f59aa8', { roughness: 0.85 });
  const lashMat = makeMat('#241a1d', { roughness: 0.65 });
  const bowMat = makeMat(isPromDress ? '#ff5f94' : '#f48fb1', { roughness: 0.5 });
  const goldMat = makeMat('#f7cd5d', { roughness: 0.35, metalness: 0.25 });

  // Soft cartoon rosy cheeks
  const cheekGeo = new THREE.SphereGeometry(0.044, 10, 8);
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
  attachAtWorldPos(headGroup, headWorld, leftCheek, [-0.175, 1.522, 0.238], [0, 0, 0], [1.15, 0.72, 0.45]);
  const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
  attachAtWorldPos(headGroup, headWorld, rightCheek, [0.175, 1.522, 0.238], [0, 0, 0], [1.15, 0.72, 0.45]);

  // Distinct stylized cartoon eyelashes (slightly flared outward so fringe never hides them)
  const lashGeo = new THREE.BoxGeometry(0.062, 0.017, 0.025);
  for (const side of [-1, 1] as const) {
    const outerLash = new THREE.Mesh(lashGeo, lashMat);
    attachAtWorldPos(
      headGroup,
      headWorld,
      outerLash,
      [side * 0.148, 1.638, 0.272],
      [0, side * -0.18, side * 0.45]
    );
    const upperLash = new THREE.Mesh(lashGeo, lashMat);
    attachAtWorldPos(
      headGroup,
      headWorld,
      upperLash,
      [side * 0.132, 1.652, 0.270],
      [0, side * -0.14, side * 0.22],
      [0.88, 0.9, 1]
    );
  }

  // Sweeping voluminous feminine side hair framing locks & lower curls
  const sideLockGeo = new THREE.CylinderGeometry(0.085, 0.105, 0.46, 8);
  const curlTipGeo = new THREE.DodecahedronGeometry(0.115, 0);

  for (const side of [-1, 1] as const) {
    const lock = new THREE.Mesh(sideLockGeo, hairMat);
    attachAtWorldPos(
      headGroup,
      headWorld,
      lock,
      [side * 0.295, 1.52, -0.01],
      [0.08, 0, side * -0.12]
    );
    const tip = new THREE.Mesh(curlTipGeo, hairMat);
    attachAtWorldPos(
      headGroup,
      headWorld,
      tip,
      [side * 0.315, 1.32, -0.02],
      [0, 0, 0],
      [0.95, 1.1, 0.95]
    );
  }

  // Flowing back wavy hair cascade behind neck & shoulders
  const backUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.31, 0.42, 10),
    hairMat
  );
  attachAtWorldPos(headGroup, headWorld, backUpper, [0, 1.53, -0.21], [0.18, 0, 0], [1, 1, 0.65]);

  const backLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.21, 0.28, 10),
    hairMat
  );
  attachAtWorldPos(headGroup, headWorld, backLower, [0, 1.30, -0.25], [0.24, 0, 0], [1, 1, 0.65]);

  // Crown hair tuft / subtle parting curve
  const crownWave = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), hairMat);
  attachAtWorldPos(headGroup, headWorld, crownWave, [-0.08, 1.94, 0.08], [0, 0.2, 0.2], [1.45, 0.55, 1.15]);

  // Signature bow / hairpin (stays consistent across both outfits!)
  if (isPromDress) {
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bowMat);
    attachAtWorldPos(headGroup, headWorld, bowCenter, [0.22, 1.88, -0.04]);
    const bowWingGeo = new THREE.ConeGeometry(0.075, 0.14, 6);
    const wingL = new THREE.Mesh(bowWingGeo, bowMat);
    attachAtWorldPos(headGroup, headWorld, wingL, [0.15, 1.91, -0.04], [0, 0, -Math.PI / 2.3]);
    const wingR = new THREE.Mesh(bowWingGeo, bowMat);
    attachAtWorldPos(headGroup, headWorld, wingR, [0.29, 1.89, -0.04], [0, 0, Math.PI / 2.3]);
  } else {
    const hairClip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.035), goldMat);
    attachAtWorldPos(headGroup, headWorld, hairClip, [0.19, 1.75, 0.265], [0, -0.45, -0.22]);
  }
}

function addGirlPromDressMeshes(
  pivots: RigPivotGroups,
  coords: RigPivotCoords
) {
  const dressMat = makeMat('#f693b6', { roughness: 0.62 });
  const skirtOuterMat = makeMat('#f8a8c6', { roughness: 0.68 });
  const tulleUndershirtMat = makeMat('#fde0eb', { roughness: 0.72 });
  const ribbonMat = makeMat('#e94f85', { roughness: 0.48 });
  const pearlMat = makeMat('#fff7fa', { roughness: 0.3 });

  // Sweetheart bodice front accent & pearl collar trim
  const bodiceHeart = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.29, 0.34, 10),
    dressMat
  );
  attachAtWorldPos(pivots.torso, coords.torso, bodiceHeart, [0, 1.03, 0.015], [0, 0, 0], [1.02, 1, 0.74]);

  const waistSash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.315, 0.335, 0.095, 12),
    ribbonMat
  );
  attachAtWorldPos(pivots.torso, coords.torso, waistSash, [0, 0.855, 0], [0, 0, 0], [1.06, 1, 0.78]);

  // Side satin bow at waist
  const bowHub = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), ribbonMat);
  attachAtWorldPos(pivots.torso, coords.torso, bowHub, [0.27, 0.85, 0.17]);
  const bowLoopGeo = new THREE.ConeGeometry(0.065, 0.13, 6);
  const bowLoop1 = new THREE.Mesh(bowLoopGeo, ribbonMat);
  attachAtWorldPos(pivots.torso, coords.torso, bowLoop1, [0.23, 0.87, 0.21], [0.2, 0.5, -1.2]);
  const bowLoop2 = new THREE.Mesh(bowLoopGeo, ribbonMat);
  attachAtWorldPos(pivots.torso, coords.torso, bowLoop2, [0.32, 0.86, 0.13], [-0.2, -0.4, 1.2]);

  // Necklace pearl detail on upper chest
  for (let i = -2; i <= 2; i++) {
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pearlMat);
    const angle = i * 0.25;
    attachAtWorldPos(
      pivots.torso,
      coords.torso,
      pearl,
      [Math.sin(angle) * 0.14, 1.24 - Math.abs(i) * 0.012, 0.16 + Math.cos(angle) * 0.05]
    );
  }

  // Dedicated hip pivot for the flared prom skirt so sitting/kneeling tilts the skirt over the lap cleanly
  const skirtPivotWorld: readonly [number, number, number] = [0, 0.84, 0];
  const promSkirtPivot = new THREE.Group();
  promSkirtPivot.name = 'promSkirtPivot';
  attachAtWorldPos(pivots.torso, coords.torso, promSkirtPivot, skirtPivotWorld);

  // Main flared low-poly prom dress bell skirt (hugs waist y=0.84 down to mid-shin y=0.33)
  const mainSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.58, 0.52, 12),
    skirtOuterMat
  );
  attachAtWorldPos(promSkirtPivot, skirtPivotWorld, mainSkirt, [0, 0.58, 0], [0, Math.PI / 12, 0], [1.02, 1, 0.82]);

  // Soft pastel under-petticoat ruff peeking slightly beneath hem
  const underSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.55, 0.14, 12),
    tulleUndershirtMat
  );
  attachAtWorldPos(promSkirtPivot, skirtPivotWorld, underSkirt, [0, 0.34, 0], [0, 0, 0], [1.02, 1, 0.82]);

  // Scalloped low-poly tulle overskirt petals around circumference for chunky stylized depth
  const petalCount = 8;
  const petalGeo = new THREE.ConeGeometry(0.20, 0.43, 5);
  for (let i = 0; i < petalCount; i++) {
    const theta = (i / petalCount) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, dressMat);
    const px = Math.cos(theta) * 0.34;
    const pz = Math.sin(theta) * 0.27;
    attachAtWorldPos(
      promSkirtPivot,
      skirtPivotWorld,
      petal,
      [px, 0.62, pz],
      [Math.sin(theta) * -0.34, -theta, Math.cos(theta) * 0.34],
      [1.0, 1.0, 0.64]
    );
  }

  // Cute puffy prom dress shoulder sleeves on left and right arm pivots
  const puffGeo = new THREE.DodecahedronGeometry(0.165, 1);
  const leftPuff = new THREE.Mesh(puffGeo, dressMat);
  attachAtWorldPos(pivots.leftArm, coords.leftArm, leftPuff, [-0.41, 1.12, 0], [0, 0, 0], [1.05, 0.92, 1.05]);
  const rightPuff = new THREE.Mesh(puffGeo, dressMat);
  attachAtWorldPos(pivots.rightArm, coords.rightArm, rightPuff, [0.41, 1.12, 0], [0, 0, 0], [1.05, 0.92, 1.05]);
}

function addGirlInvestigatorAccents(
  pivots: RigPivotGroups,
  coords: RigPivotCoords
) {
  const trimMat = makeMat('#f8dce4', { roughness: 0.72 });
  const bootCuffMat = makeMat('#fae8ef', { roughness: 0.75 });
  const jacketFlareMat = makeMat('#db5a82', { roughness: 0.78 });

  // Soft feminine belted jacket hem flare around torso waist
  const jacketHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.41, 0.18, 10),
    jacketFlareMat
  );
  attachAtWorldPos(pivots.torso, coords.torso, jacketHem, [0, 0.64, 0], [0, 0, 0], [1.02, 1, 0.72]);

  // Waist belt accent
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.355, 0.355, 0.055, 10),
    trimMat
  );
  attachAtWorldPos(pivots.torso, coords.torso, belt, [0, 0.74, 0], [0, 0, 0], [1.03, 1, 0.74]);

  // Cute boot cuffs on left & right legs
  const cuffGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.075, 10);
  const leftCuff = new THREE.Mesh(cuffGeo, bootCuffMat);
  attachAtWorldPos(pivots.leftLeg, coords.leftLeg, leftCuff, [-0.14, 0.22, 0.01]);
  const rightCuff = new THREE.Mesh(cuffGeo, bootCuffMat);
  attachAtWorldPos(pivots.rightLeg, coords.rightLeg, rightCuff, [0.14, 0.22, 0.01]);
}

function addBoyIdentityFeatures(
  headGroup: THREE.Group,
  headWorld: readonly [number, number, number]
) {
  const hairMat = makeMat('#241c1a', { roughness: 0.8 });
  const browMat = makeMat('#1f1715', { roughness: 0.7 });

  // Masculine expressive eyebrows
  const browGeo = new THREE.BoxGeometry(0.105, 0.026, 0.03);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  attachAtWorldPos(headGroup, headWorld, leftBrow, [-0.105, 1.692, 0.265], [0, 0, 0.1]);
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  attachAtWorldPos(headGroup, headWorld, rightBrow, [0.105, 1.692, 0.265], [0, 0, -0.1]);

  // Tousled stylized low-poly spiky crown tufts + sideburns
  const tuftGeo = new THREE.ConeGeometry(0.11, 0.22, 5);
  const tufts: { pos: [number, number, number]; rot: [number, number, number]; scl: [number, number, number] }[] = [
    { pos: [-0.08, 1.96, 0.10], rot: [0.38, 0.1, 0.28], scl: [1.1, 1.1, 0.9] },
    { pos: [0.07, 1.98, 0.06], rot: [0.28, -0.2, -0.32], scl: [1.2, 1.2, 0.95] },
    { pos: [0.18, 1.91, 0.02], rot: [0.22, -0.3, -0.58], scl: [0.95, 1.0, 0.9] },
    { pos: [-0.18, 1.89, -0.02], rot: [0.15, 0.2, 0.55], scl: [0.9, 0.95, 0.85] },
    { pos: [0.0, 1.93, -0.12], rot: [-0.4, 0, -0.15], scl: [1.2, 1.0, 0.9] },
  ];
  tufts.forEach((t) => {
    const tuft = new THREE.Mesh(tuftGeo, hairMat);
    attachAtWorldPos(headGroup, headWorld, tuft, t.pos, t.rot, t.scl);
  });

  // Crisp sideburns
  const burnGeo = new THREE.BoxGeometry(0.055, 0.15, 0.09);
  const leftBurn = new THREE.Mesh(burnGeo, hairMat);
  attachAtWorldPos(headGroup, headWorld, leftBurn, [-0.295, 1.62, 0.06]);
  const rightBurn = new THREE.Mesh(burnGeo, hairMat);
  attachAtWorldPos(headGroup, headWorld, rightBurn, [0.295, 1.62, 0.06]);
}

function addBoyInvestigatorAccents(
  pivots: RigPivotGroups,
  coords: RigPivotCoords
) {
  const lapelMat = makeMat('#2b527c', { roughness: 0.72 });

  // Notched detective jacket collar lapels framing the front zip
  const lapelGeo = new THREE.BoxGeometry(0.11, 0.26, 0.045);
  const leftLapel = new THREE.Mesh(lapelGeo, lapelMat);
  attachAtWorldPos(pivots.torso, coords.torso, leftLapel, [-0.105, 1.13, 0.215], [0, 0.12, -0.32]);
  const rightLapel = new THREE.Mesh(lapelGeo, lapelMat);
  attachAtWorldPos(pivots.torso, coords.torso, rightLapel, [0.105, 1.13, 0.215], [0, -0.12, 0.32]);
}

function addBoyFormalSuitMeshes(
  pivots: RigPivotGroups,
  coords: RigPivotCoords
) {
  const whiteShirtMat = makeMat('#f8f7f3', { roughness: 0.6 });
  const satinLapelMat = makeMat('#283142', { roughness: 0.42, metalness: 0.12 });
  const jacketHemMat = makeMat('#181f2b', { roughness: 0.65 });
  const bowtieMat = makeMat('#12151f', { roughness: 0.45 });
  const roseMat = makeMat('#f285aa', { roughness: 0.55 });
  const goldMat = makeMat('#e8c15d', { roughness: 0.3, metalness: 0.45 });

  // Crisp White V-shaped tuxedo shirt placket (tucked cleanly inside satin lapels)
  const shirtChest = new THREE.Mesh(
    new THREE.ConeGeometry(0.145, 0.40, 4),
    whiteShirtMat
  );
  attachAtWorldPos(
    pivots.torso,
    coords.torso,
    shirtChest,
    [0, 1.06, 0.222],
    [Math.PI, Math.PI / 4, 0],
    [1.08, 1.0, 0.24]
  );

  // Clean Tuxedo Shirt Collar at neck
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.185, 0.085, 10),
    whiteShirtMat
  );
  attachAtWorldPos(pivots.torso, coords.torso, collar, [0, 1.26, 0.02], [0, 0, 0], [1, 1, 0.9]);

  // Structured Satin Tuxedo Lapels (left and right framing the white V-shirt)
  const lapelGeo = new THREE.BoxGeometry(0.095, 0.39, 0.048);
  const leftLapel = new THREE.Mesh(lapelGeo, satinLapelMat);
  attachAtWorldPos(pivots.torso, coords.torso, leftLapel, [-0.105, 1.07, 0.232], [0, 0.14, -0.34]);
  const rightLapel = new THREE.Mesh(lapelGeo, satinLapelMat);
  attachAtWorldPos(pivots.torso, coords.torso, rightLapel, [0.105, 1.07, 0.232], [0, -0.14, 0.34]);

  // Crisp 3D Bowtie centered clearly on the white collar throat
  const bowtieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), bowtieMat);
  attachAtWorldPos(pivots.torso, coords.torso, bowtieKnot, [0, 1.215, 0.256]);
  const bowWingGeo = new THREE.ConeGeometry(0.048, 0.098, 5);
  const wingL = new THREE.Mesh(bowWingGeo, bowtieMat);
  attachAtWorldPos(pivots.torso, coords.torso, wingL, [-0.052, 1.215, 0.254], [0, 0, -Math.PI / 2]);
  const wingR = new THREE.Mesh(bowWingGeo, bowtieMat);
  attachAtWorldPos(pivots.torso, coords.torso, wingR, [0.052, 1.215, 0.254], [0, 0, Math.PI / 2]);

  // Coordinating Blush-Pink Rose Boutonniere pinned to left lapel
  const roseBloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.04, 0), roseMat);
  attachAtWorldPos(pivots.torso, coords.torso, roseBloom, [0.175, 1.09, 0.245]);

  // Suit coat buttons down center placket
  for (const by of [0.84, 0.72]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 8), goldMat);
    attachAtWorldPos(pivots.torso, coords.torso, btn, [0, by, 0.238], [Math.PI / 2, 0, 0]);
  }

  // Tailored structured suit coat lower hem skirt
  const coatSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.355, 0.395, 0.22, 12),
    jacketHemMat
  );
  attachAtWorldPos(pivots.torso, coords.torso, coatSkirt, [0, 0.62, 0], [0, 0, 0], [1.03, 1, 0.73]);

  // Crisp white shirt cuffs on both arms right above hands
  const cuffGeo = new THREE.CylinderGeometry(0.112, 0.112, 0.055, 10);
  const leftCuff = new THREE.Mesh(cuffGeo, whiteShirtMat);
  attachAtWorldPos(pivots.leftArm, coords.leftArm, leftCuff, [-0.44, 0.71, 0.01]);
  const rightCuff = new THREE.Mesh(cuffGeo, whiteShirtMat);
  attachAtWorldPos(pivots.rightArm, coords.rightArm, rightCuff, [0.44, 0.71, 0.01]);
}

/**
 * Applies material colorway rules, part visibility toggles, and additive 3D clothing/identity meshes
 * cleanly inside the Character component's procedural animation pivots.
 */
export function applyCharacterCustomization(
  meshes: THREE.Mesh[],
  pivots: RigPivotGroups,
  coords: RigPivotCoords,
  variation: CharacterVariationId,
  legacyTint: 'default' | 'colleague' = 'default'
): void {
  // Backwards-compatible legacy colleague tint when characterVariation === 'default'
  if (variation === 'default') {
    if (legacyTint === 'colleague') {
      for (const mesh of meshes) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const n = mesh.name;
        if (mat && mat.color) {
          if (/torso|upper_arm/i.test(n)) mat.color.set('#3f5b76');
          else if (/scarf/i.test(n)) mat.color.set('#c25e5e');
          else if (/leg/i.test(n)) mat.color.set('#382f2d');
        }
      }
    }
    return;
  }

  const isGirl = variation === 'girl_investigator' || variation === 'girl_prom_dress';
  const isPromDress = variation === 'girl_prom_dress';
  const isFormalSuit = variation === 'boy_formal_suit';

  // Slightly differentiate shoulder proportions cleanly without stretching head geometry
  if (isGirl) {
    pivots.torso.scale.set(0.94, 1.0, 0.95);
    pivots.head.scale.set(1.04 / 0.94, 1.03, 1.04 / 0.95);
  } else {
    pivots.torso.scale.set(1.06, 1.01, 1.04);
    pivots.head.scale.set(1 / 1.06, 1.0, 1 / 1.04);
  }

  // 1. Recolor and toggle base meshes per variation
  for (const mesh of meshes) {
    const n = mesh.name;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat || !mat.color) continue;

    // Slightly lift hair_fringe so expressive eyebrows and eyelashes remain crisp & visible
    if (/^hair_fringe$/i.test(n)) {
      mesh.position.y += isGirl ? 0.035 : 0.05;
    }

    // Hide investigator gear when wearing formal/prom attire
    if ((isPromDress || isFormalSuit) && /^(backpack|backpack_roll|jacket_zip|jacket_badge|scarf_wrap|scarf_tail)$/i.test(n)) {
      mesh.visible = false;
      continue;
    }

    if (variation === 'girl_investigator') {
      if (/^(torso|left_upper_arm|right_upper_arm)$/i.test(n)) mat.color.set('#e86f93');
      else if (/^(left_leg|right_leg)$/i.test(n)) mat.color.set('#463246');
      else if (/^(left_boot|right_boot)$/i.test(n)) mat.color.set('#b43f69');
      else if (/^(scarf_wrap|scarf_tail)$/i.test(n)) mat.color.set('#f8dce4');
      else if (/^(backpack|backpack_roll)$/i.test(n)) mat.color.set('#f2bfd0');
      else if (/^(jacket_zip|jacket_badge)$/i.test(n)) mat.color.set('#f7cd5d');
      else if (/^(hair_cap|hair_fringe)$/i.test(n)) mat.color.set('#623123');
      else if (/^(head|neck|left_ear|right_ear|left_hand|right_hand)$/i.test(n)) mat.color.set('#ecc09a');
      else if (/^smile$/i.test(n)) mat.color.set('#d46679');
    } else if (variation === 'girl_prom_dress') {
      if (/^torso$/i.test(n)) mat.color.set('#f48fb1');
      else if (/^(left_upper_arm|right_upper_arm|left_hand|right_hand|head|neck|left_ear|right_ear)$/i.test(n)) {
        mat.color.set('#ecc09a');
      } else if (/^(left_leg|right_leg)$/i.test(n)) {
        mat.color.set('#ecc09a');
        mesh.scale.set(0.84, 1, 0.84);
      } else if (/^(left_boot|right_boot)$/i.test(n)) {
        mat.color.set('#f07ba2');
        mesh.scale.set(0.88, 0.82, 0.9);
      } else if (/^(hair_cap|hair_fringe)$/i.test(n)) {
        mat.color.set('#623123');
      } else if (/^smile$/i.test(n)) {
        mat.color.set('#d95a74');
      }
    } else if (variation === 'boy_investigator') {
      if (/^(torso|left_upper_arm|right_upper_arm)$/i.test(n)) mat.color.set('#3b6ea5');
      else if (/^(left_leg|right_leg)$/i.test(n)) mat.color.set('#263242');
      else if (/^(left_boot|right_boot)$/i.test(n)) mat.color.set('#4c3125');
      else if (/^(scarf_wrap|scarf_tail)$/i.test(n)) mat.color.set('#80bdf0');
      else if (/^(backpack|backpack_roll)$/i.test(n)) mat.color.set('#2b4a6f');
      else if (/^(jacket_zip|jacket_badge)$/i.test(n)) mat.color.set('#f2c85b');
      else if (/^(hair_cap|hair_fringe)$/i.test(n)) mat.color.set('#241c1a');
      else if (/^(head|neck|left_ear|right_ear|left_hand|right_hand)$/i.test(n)) mat.color.set('#e5b389');
      else if (/^smile$/i.test(n)) mat.color.set('#b46b5c');
    } else if (variation === 'boy_formal_suit') {
      if (/^(torso|left_upper_arm|right_upper_arm)$/i.test(n)) mat.color.set('#1c222e');
      else if (/^(left_leg|right_leg)$/i.test(n)) mat.color.set('#161b26');
      else if (/^(left_boot|right_boot)$/i.test(n)) {
        mat.color.set('#0f1117');
        mesh.scale.set(0.95, 0.86, 1.02);
      } else if (/^(hair_cap|hair_fringe)$/i.test(n)) {
        mat.color.set('#241c1a');
      } else if (/^(head|neck|left_ear|right_ear|left_hand|right_hand)$/i.test(n)) {
        mat.color.set('#e5b389');
      } else if (/^smile$/i.test(n)) {
        mat.color.set('#b46b5c');
      }
    }
  }

  // 2. Attach shared stylized cartoon eye glints & character identity hair/facial geometry
  addSharedEyeGlints(pivots.head, coords.head);
  if (isGirl) {
    addGirlIdentityFeatures(pivots.head, coords.head, isPromDress);
  } else {
    addBoyIdentityFeatures(pivots.head, coords.head);
  }

  // 3. Attach separate stylized 3D clothing geometry per outfit
  if (variation === 'girl_investigator') {
    addGirlInvestigatorAccents(pivots, coords);
  } else if (variation === 'girl_prom_dress') {
    addGirlPromDressMeshes(pivots, coords);
  } else if (variation === 'boy_investigator') {
    addBoyInvestigatorAccents(pivots, coords);
  } else if (variation === 'boy_formal_suit') {
    addBoyFormalSuitMeshes(pivots, coords);
  }
}
