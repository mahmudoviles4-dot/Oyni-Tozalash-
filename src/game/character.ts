import * as THREE from 'three';
import { CHARACTER_PRESETS, DEFAULT_CHARACTER, FACE_STYLES } from './catalog';
import { createToolMesh } from './models';
import { CharacterCustomization, CharacterReactionState, ToolId } from './types';

export interface CartoonCharacterRig {
  root: THREE.Group;
  squashGroup: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  toolMount: THREE.Group;
  currentToolId: ToolId;
  customization: CharacterCustomization;
  toolSpinParts: THREE.Object3D[];
  setTool: (toolId: ToolId) => void;
  setCustomization: (next: CharacterCustomization) => void;
  triggerReaction: (state: CharacterReactionState, durationSec?: number) => void;
  triggerLandSquash: () => void;
  setSeatedMode: (seated: boolean) => void;
  animate: (
    dt: number,
    elapsed: number,
    moveSpeed: number,
    isCleaning: boolean,
    animStyle: string,
    isGrounded: boolean,
    velY: number,
  ) => void;
  dispose: () => void;
}

function softMat(
  color: number | string,
  roughness = 0.48,
  metalness = 0.05,
  sheen = 0.35,
  emissive?: number,
  emissiveIntensity = 0,
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    sheen,
    sheenRoughness: 0.55,
    clearcoat: 0.14,
    clearcoatRoughness: 0.35,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
  });
}

function glossyMat(color: number | string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
}

export function createCartoonCharacterRig(
  initialCustom: CharacterCustomization = DEFAULT_CHARACTER,
): CartoonCharacterRig {
  const root = new THREE.Group();
  const squashGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(squashGroup);
  squashGroup.add(bodyGroup);

  const visualContainer = new THREE.Group();
  bodyGroup.add(visualContainer);

  // References updated whenever customization rebuilds
  let upperBodyGroup = new THREE.Group();
  let headGroup = new THREE.Group();
  let leftLeg = new THREE.Group();
  let rightLeg = new THREE.Group();
  let leftAnkle = new THREE.Group();
  let rightAnkle = new THREE.Group();
  let leftArm = new THREE.Group();
  let rightArm = new THREE.Group();
  let toolMount = new THREE.Group();
  let leftEyeGroup = new THREE.Group();
  let rightEyeGroup = new THREE.Group();
  let leftEyelid = new THREE.Mesh();
  let rightEyelid = new THREE.Mesh();
  let leftPupil = new THREE.Mesh();
  let rightPupil = new THREE.Mesh();
  let leftBrow = new THREE.Mesh();
  let rightBrow = new THREE.Mesh();
  let mouthSmile = new THREE.Mesh();
  let mouthSurprise = new THREE.Mesh();
  let capeMesh: THREE.Mesh | null = null;
  let antennaTips: THREE.Object3D[] = [];

  let currentCustom: CharacterCustomization = { ...initialCustom };
  let currentToolId: ToolId = 'toothbrush';
  let toolSpinParts: THREE.Object3D[] = [];
  let isSeated = false;
  let crouchFactor = 0;

  // Squash & Stretch and Reaction state
  let squashY = 1.0;
  let reaction: CharacterReactionState = 'none';
  let reactionTimer = 0;
  let blinkTimer = 2.4;
  let blinkProgress = 0;

  const disposeObjectChildren = (group: THREE.Object3D) => {
    while (group.children.length > 0) {
      const ch = group.children[0];
      group.remove(ch);
      ch.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  };

  const buildCharacterMeshes = (custom: CharacterCustomization) => {
    disposeObjectChildren(visualContainer);
    antennaTips = [];
    capeMesh = null;

    const preset = CHARACTER_PRESETS.find((p) => p.id === custom.preset) || CHARACTER_PRESETS[0];
    const faceDef = FACE_STYLES.find((f) => f.id === custom.face) || FACE_STYLES[0];

    const suitMat = softMat(custom.suitColor, 0.46, 0.06, 0.45);
    const trimMat = softMat('#1e293b', 0.35, 0.45, 0.2);
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      roughness: 0.2,
      metalness: 0.85,
      clearcoat: 0.8,
    });
    const skinMat = softMat(preset.skinTint, 0.52, 0.02, 0.3);
    const bootMat = softMat('#f97316', 0.36, 0.15, 0.25);
    const soleMat = softMat('#1e293b', 0.78, 0.1, 0.1);
    const gloveMat = softMat('#ffffff', 0.42, 0.05, 0.35);

    // 1. BIG CHUNKY CARTOON BOOTS & SHORT LEGS (y = 0 at sole bottom!)
    upperBodyGroup = new THREE.Group();
    visualContainer.add(upperBodyGroup);

    const makeCartoonLeg = (side: -1 | 1): { hip: THREE.Group; ankle: THREE.Group } => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.17, 0.52, 0);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.16, 8, 12), suitMat);
      thigh.position.y = -0.15;

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.27, 0.01);

      // Oversized rounded Pixar space boot!
      const bootBody = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), bootMat);
      bootBody.scale.set(0.95, 0.82, 1.38);
      bootBody.position.set(0, -0.10, 0.06);

      const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.045, 10, 18), trimMat);
      bootCuff.rotation.x = Math.PI * 0.5;
      bootCuff.position.set(0, 0, 0);

      const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.185, 0.07, 16), soleMat);
      sole.scale.set(0.95, 1, 1.38);
      sole.position.set(0, -0.215, 0.06);

      ankle.add(bootBody, bootCuff, sole);
      hip.add(thigh, ankle);
      return { hip, ankle };
    };

    const legL = makeCartoonLeg(-1);
    const legR = makeCartoonLeg(1);
    leftLeg = legL.hip;
    rightLeg = legR.hip;
    leftAnkle = legL.ankle;
    rightAnkle = legR.ankle;
    visualContainer.add(leftLeg, rightLeg);

    // 2. SMALL CHUBBY ROUND TORSO & JETPACK
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), suitMat);
    torso.scale.set(1.02, 1.08, 0.94);
    torso.position.y = 0.78;

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.052, 10, 24), trimMat);
    belt.rotation.x = Math.PI * 0.5;
    belt.position.y = 0.62;

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), goldMat);
    buckle.position.set(0, 0.62, 0.34);

    // Chest Star Emblem
    const chestBadge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.04, 5),
      goldMat,
    );
    chestBadge.rotation.x = Math.PI * 0.5;
    chestBadge.position.set(0, 0.85, 0.31);

    // Chubby Rounded Jetpack
    const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.24), suitMat);
    jetpack.position.set(0, 0.82, -0.34);
    const jetTrim = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.11, 0.26), goldMat);
    jetTrim.position.set(0, 0.96, -0.34);
    for (const tx of [-0.12, 0.12]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.14, 12), trimMat);
      nozzle.position.set(tx, 0.55, -0.35);
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 10),
        softMat(0x38bdf8, 0.2, 0.2, 0.2, 0x0ea5e9, 1.5),
      );
      glow.position.set(tx, 0.48, -0.35);
      upperBodyGroup.add(nozzle, glow);
    }

    upperBodyGroup.add(torso, belt, buckle, chestBadge, jetpack, jetTrim);

    // 3. FUNNY OUTFITS (Cape / Bowtie / Duck Floaty)
    if (custom.outfit === 'cape') {
      const capeGeo = new THREE.BoxGeometry(0.56, 0.72, 0.04);
      capeGeo.translate(0, -0.34, 0);
      capeMesh = new THREE.Mesh(capeGeo, softMat('#ef4444', 0.65, 0.02, 0.6));
      capeMesh.position.set(0, 1.04, -0.32);
      capeMesh.rotation.x = 0.22;
      upperBodyGroup.add(capeMesh);
    } else if (custom.outfit === 'bowtie') {
      const bowMat = softMat('#e11d48', 0.45, 0.1, 0.4);
      const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 4), bowMat);
      wingL.rotation.z = -Math.PI * 0.5;
      wingL.position.set(-0.09, 1.05, 0.28);
      const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 4), bowMat);
      wingR.rotation.z = Math.PI * 0.5;
      wingR.position.set(0.09, 1.05, 0.28);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), goldMat);
      knot.position.set(0, 1.05, 0.3);
      upperBodyGroup.add(wingL, wingR, knot);
    } else if (custom.outfit === 'floaty') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.39, 0.11, 14, 28),
        softMat('#facc15', 0.3, 0.08, 0.2),
      );
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(0, 0.62, 0);
      const duckHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 12),
        softMat('#facc15', 0.3, 0.08, 0.2),
      );
      duckHead.position.set(0, 0.72, 0.42);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 8), bootMat);
      beak.rotation.x = Math.PI * 0.5;
      beak.position.set(0, 0.71, 0.53);
      upperBodyGroup.add(ring, duckHead, beak);
    }

    // 4. PUFFY CARTOON ARMS & TOOL MOUNT
    const makeCartoonArm = (side: -1 | 1): THREE.Group => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.38, 0.94, 0);

      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.2, 8, 12), suitMat);
      sleeve.position.y = -0.15;

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 8, 16), trimMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.y = -0.26;

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), gloveMat);
      hand.position.set(0, -0.34, 0.03);

      shoulder.add(sleeve, cuff, hand);
      return shoulder;
    };

    leftArm = makeCartoonArm(-1);
    rightArm = makeCartoonArm(1);
    toolMount = new THREE.Group();
    toolMount.position.set(0, -0.35, 0.07);
    rightArm.add(toolMount);
    upperBodyGroup.add(leftArm, rightArm);

    // 5. BIG ROUND HEAD, FUNNY EXPRESSIVE EYES, CHEEKS, MOUTH & HELMET
    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.44, 0);
    upperBodyGroup.add(headGroup);

    const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 12, 24), goldMat);
    neckCollar.rotation.x = Math.PI * 0.5;
    neckCollar.position.y = -0.32;
    headGroup.add(neckCollar);

    // Big cute round cartoon head
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.39, 26, 22), skinMat);
    headGroup.add(headMesh);

    // Preset head features
    if (custom.preset === 'bobo') {
      // Cute curly hair tuft on forehead
      const tuft1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), softMat('#92400e', 0.6, 0.02));
      tuft1.position.set(-0.04, 0.37, 0.14);
      const tuft2 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), softMat('#92400e', 0.6, 0.02));
      tuft2.position.set(0.06, 0.36, 0.18);
      headGroup.add(tuft1, tuft2);
    } else if (custom.preset === 'luni_cat') {
      const earMat = softMat('#f59e0b', 0.5, 0.05);
      const innerEarMat = softMat('#fda4af', 0.55, 0.02);
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 12), earMat);
        ear.position.set(sx * 0.24, 0.36, 0.02);
        ear.rotation.z = -sx * 0.35;
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 10), innerEarMat);
        inner.position.set(sx * 0.24, 0.35, 0.055);
        inner.rotation.z = -sx * 0.35;
        headGroup.add(ear, inner);
      }
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), innerEarMat);
      nose.position.set(0, -0.02, 0.39);
      headGroup.add(nose);
    } else if (custom.preset === 'puff_bot') {
      const visorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.34, 0.2),
        softMat('#1e293b', 0.25, 0.7),
      );
      visorFrame.position.set(0, 0.03, 0.26);
      const earPodL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12).rotateZ(Math.PI * 0.5), goldMat);
      earPodL.position.set(-0.39, 0.04, 0);
      const earPodR = earPodL.clone();
      earPodR.position.x = 0.39;
      headGroup.add(visorFrame, earPodL, earPodR);
    } else if (custom.preset === 'kiki_alien') {
      const antMat = softMat('#34d399', 0.4, 0.1);
      const bulbMat = softMat('#facc15', 0.2, 0.2, 0.2, 0xfacc15, 1.3);
      for (const sx of [-1, 1]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.28, 8), antMat);
        stalk.position.set(sx * 0.16, 0.44, 0);
        stalk.rotation.z = -sx * 0.28;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), bulbMat);
        bulb.position.set(sx * 0.22, 0.56, 0);
        headGroup.add(stalk, bulb);
        antennaTips.push(bulb);
      }
    }

    // BIG GLOSSY CARTOON EYES
    const scleraMat = glossyMat('#ffffff');
    const irisMat = glossyMat(
      custom.face === 'cheeky' ? '#10b981' : faceDef.eyeColor,
    );
    const pupilMat = glossyMat('#0f172a');
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyelidMat = softMat(preset.skinTint, 0.5, 0.02);

    const buildEye = (side: -1 | 1) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.145, 0.06, 0.325);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 16), scleraMat);
      sclera.scale.set(0.95, 1.12, 0.72);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), irisMat);
      iris.scale.set(1, 1.08, 0.55);
      iris.position.set(-side * 0.01, 0, 0.052);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), pupilMat);
      pupil.scale.set(1, 1.05, 0.5);
      pupil.position.set(0, 0, 0.022);
      iris.add(pupil);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), catchlightMat);
      shine.position.set(0.022, 0.026, 0.032);
      iris.add(shine);

      if (custom.face === 'starry') {
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.026, 0),
          new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        );
        star.position.set(-0.018, -0.015, 0.034);
        iris.add(star);
      }

      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.122, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        eyelidMat,
      );
      lid.scale.set(1, 1.12, 0.76);
      lid.rotation.x = -0.9; // Open by default
      eg.add(sclera, iris, lid);
      headGroup.add(eg);
      return { eg, lid, pupil };
    };

    const eL = buildEye(-1);
    const eR = buildEye(1);
    leftEyeGroup = eL.eg;
    rightEyeGroup = eR.eg;
    leftEyelid = eL.lid;
    rightEyelid = eR.lid;
    leftPupil = eL.pupil;
    rightPupil = eR.pupil;

    // Expressive 3D Eyebrows
    const browMat = softMat('#78350f', 0.6, 0.05);
    leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.1, 6, 8), browMat);
    leftBrow.rotation.z = Math.PI * 0.5 + 0.12;
    leftBrow.position.set(-0.145, 0.21, 0.34);

    rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.1, 6, 8), browMat);
    rightBrow.rotation.z = Math.PI * 0.5 - 0.12;
    rightBrow.position.set(0.145, 0.21, 0.34);
    headGroup.add(leftBrow, rightBrow);

    // Rosy Cheeks
    const cheekMat = softMat('#fb7185', 0.65, 0.02);
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), cheekMat);
      cheek.scale.set(1.2, 0.72, 0.45);
      cheek.position.set(sx * 0.24, -0.055, 0.31);
      headGroup.add(cheek);
    }

    // Animated Mouth (Happy Smile + Surprised "O")
    const mouthMat = softMat('#9f1239', 0.4, 0.05);
    mouthSmile = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.024, 8, 16, Math.PI),
      mouthMat,
    );
    mouthSmile.rotation.z = Math.PI;
    mouthSmile.position.set(0, -0.08, 0.355);

    mouthSurprise = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.022, 10, 18), mouthMat);
    mouthSurprise.position.set(0, -0.12, 0.365);
    mouthSurprise.visible = false;
    headGroup.add(mouthSmile, mouthSurprise);

    // Optional Funny Glasses
    if (custom.face === 'glasses') {
      const frameMat = softMat('#0f172a', 0.25, 0.8);
      for (const sx of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 22), frameMat);
        rim.position.set(sx * 0.145, 0.06, 0.415);
        headGroup.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), frameMat);
      bridge.position.set(0, 0.07, 0.415);
      headGroup.add(bridge);
    }

    // HELMET STYLES
    if (custom.helmet === 'bubble' || custom.helmet === 'antenna') {
      const bubbleGlass = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.51, 28, 22), bubbleGlass);
      dome.renderOrder = 6;
      dome.position.y = 0.03;
      headGroup.add(dome);

      if (custom.helmet === 'antenna') {
        for (const sx of [-1, 1]) {
          const earCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.06, 12).rotateZ(Math.PI * 0.5), goldMat);
          earCap.position.set(sx * 0.5, 0.04, 0);
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8), trimMat);
          rod.position.set(sx * 0.52, 0.24, 0);
          const tip = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 10, 10),
            softMat(0xf59e0b, 0.2, 0.2, 0.2, 0xf59e0b, 1.4),
          );
          tip.position.set(sx * 0.52, 0.42, 0);
          headGroup.add(earCap, rod, tip);
          antennaTips.push(tip);
        }
      }
    } else if (custom.helmet === 'open') {
      const hood = new THREE.Mesh(
        new THREE.SphereGeometry(0.43, 22, 18, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.72),
        suitMat,
      );
      hood.rotation.x = -0.35;
      hood.position.set(0, 0.01, -0.05);
      headGroup.add(hood);
    } else if (custom.helmet === 'gold_visor') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
        suitMat,
      );
      cap.position.y = 0.04;
      const visorShield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.47, 0.47, 0.22, 24, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
        goldMat,
      );
      visorShield.position.set(0, 0.26, 0.05);
      visorShield.rotation.x = -0.38;
      headGroup.add(cap, visorShield);
    }

    visualContainer.traverse((m) => {
      if (m instanceof THREE.Mesh && !m.material.transparent) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  };

  const disposeTool = () => {
    disposeObjectChildren(toolMount);
    toolSpinParts = [];
  };

  const setTool = (toolId: ToolId) => {
    disposeTool();
    currentToolId = toolId;
    const built = createToolMesh(toolId);
    built.group.scale.setScalar(0.88);
    toolMount.add(built.group);
    toolSpinParts = built.spinParts;
  };

  buildCharacterMeshes(currentCustom);
  setTool(currentToolId);

  const rig: CartoonCharacterRig = {
    root,
    squashGroup,
    bodyGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    toolMount,
    currentToolId,
    customization: currentCustom,
    toolSpinParts,
    setTool,
    setCustomization: (next) => {
      currentCustom = { ...next };
      rig.customization = currentCustom;
      buildCharacterMeshes(currentCustom);
      setTool(currentToolId);
      rig.headGroup = headGroup;
      rig.leftLeg = leftLeg;
      rig.rightLeg = rightLeg;
      rig.leftArm = leftArm;
      rig.rightArm = rightArm;
      rig.toolMount = toolMount;
      toolMount.visible = !isSeated;
    },
    triggerReaction: (state, durationSec = 1.1) => {
      reaction = state;
      reactionTimer = durationSec;
      if (state === 'collect' || state === 'celebrate' || state === 'mount') {
        squashY = 1.18;
      } else if (state === 'surprised') {
        squashY = 1.26;
      } else if (state === 'fall') {
        squashY = 0.72;
      }
    },
    triggerLandSquash: () => {
      squashY = 0.74;
    },
    setSeatedMode: (seated) => {
      isSeated = seated;
      toolMount.visible = !seated;
    },
    animate: (dt, elapsed, moveSpeed, isCleaning, animStyle, isGrounded, velY) => {
      // Update reaction timer
      if (reactionTimer > 0) {
        reactionTimer -= dt;
        if (reactionTimer <= 0) {
          reaction = 'none';
        }
      }

      // Natural blinking
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkProgress = 0.16;
        blinkTimer = 2.2 + Math.random() * 2.8;
      }
      if (blinkProgress > 0) {
        blinkProgress -= dt;
      }
      const isBlinking = blinkProgress > 0;

      // Seated driver animation (e.g. riding open Moon Buggy)
      if (isSeated) {
        crouchFactor = 0;
        upperBodyGroup.position.set(0, 0, 0);
        upperBodyGroup.rotation.set(0, 0, 0);
        leftLeg.position.set(-0.17, 0.52, 0);
        rightLeg.position.set(0.17, 0.52, 0);
        leftLeg.rotation.set(-1.25, 0, 0);
        rightLeg.rotation.set(-1.25, 0, 0);
        leftAnkle.rotation.x = 0;
        rightAnkle.rotation.x = 0;
        leftArm.rotation.x = -0.78;
        leftArm.rotation.z = 0;
        rightArm.rotation.x = -0.78;
        rightArm.rotation.z = 0;
        bodyGroup.position.y = -0.14 + Math.sin(elapsed * 8) * 0.025;
        bodyGroup.rotation.set(0, 0, 0);
        headGroup.rotation.x = 0;
        headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.18;
        squashGroup.scale.set(1, 1, 1);
        return;
      }

      const isMoving = moveSpeed > 0.45;
      const isRunning = moveSpeed > 8.2;
      const canCrouchClean =
        isCleaning && isGrounded && reaction !== 'fall' && reaction !== 'celebrate';
      const targetCrouch = canCrouchClean ? (isMoving ? 0.68 : 1.0) : 0;
      crouchFactor = THREE.MathUtils.damp(crouchFactor, targetCrouch, 10, dt);

      // Volume-preserving Squash & Stretch Spring
      let targetSquash = 1.0;
      if (!isGrounded) {
        targetSquash = velY > 0.5 ? 1.24 : 0.92;
      } else if (reaction === 'fall') {
        targetSquash = 0.82;
      } else if (crouchFactor > 0.05) {
        targetSquash = 1 - 0.06 * crouchFactor + Math.sin(elapsed * 14) * 0.02 * crouchFactor;
      }
      squashY = THREE.MathUtils.damp(squashY, targetSquash, 12, dt);
      const xzScale = 1 / Math.sqrt(Math.max(0.55, squashY));
      squashGroup.scale.set(xzScale, squashY, xzScale);

      // Facial expressions (Eyes, Brows, Mouth)
      const isSurprised = reaction === 'surprised' || (!isGrounded && velY > 2.0);
      const isHappy = reaction === 'celebrate' || reaction === 'collect';
      const isDizzy = reaction === 'fall';

      const eyeScale = isSurprised ? 1.25 : isHappy ? 1.08 : 1.0;
      leftEyeGroup.scale.setScalar(THREE.MathUtils.damp(leftEyeGroup.scale.x, eyeScale, 14, dt));
      rightEyeGroup.scale.setScalar(THREE.MathUtils.damp(rightEyeGroup.scale.x, eyeScale, 14, dt));

      const lidRot = isBlinking ? -0.1 : isHappy ? -0.55 : isDizzy ? -0.35 : -0.95;
      leftEyelid.rotation.x = lidRot;
      rightEyelid.rotation.x = lidRot;

      if (isDizzy) {
        leftPupil.position.set(Math.cos(elapsed * 14) * 0.03, Math.sin(elapsed * 14) * 0.03, 0.022);
        rightPupil.position.set(Math.cos(-elapsed * 14) * 0.03, Math.sin(-elapsed * 14) * 0.03, 0.022);
      } else {
        const glanceX = isSurprised ? 0 : Math.sin(elapsed * 1.1) * 0.015;
        leftPupil.position.set(glanceX, 0, 0.022);
        rightPupil.position.set(glanceX, 0, 0.022);
      }

      leftBrow.position.y = isSurprised ? 0.26 : isCleaning ? 0.19 : 0.21;
      rightBrow.position.y = leftBrow.position.y;
      leftBrow.rotation.z = Math.PI * 0.5 + (isCleaning ? -0.22 : isSurprised ? 0.28 : 0.12);
      rightBrow.rotation.z = Math.PI * 0.5 - (isCleaning ? -0.22 : isSurprised ? 0.28 : 0.12);

      mouthSmile.visible = !isSurprised && !isDizzy;
      mouthSurprise.visible = isSurprised || isDizzy;
      if (isHappy) {
        mouthSmile.scale.set(1.3, 1.35, 1);
      } else {
        mouthSmile.scale.set(1, 1, 1);
      }

      // Funny Fall / Tumble Animation
      if (reaction === 'fall') {
        upperBodyGroup.position.set(0, 0, 0);
        upperBodyGroup.rotation.set(0, 0, 0);
        leftLeg.position.set(-0.17, 0.52, 0);
        rightLeg.position.set(0.17, 0.52, 0);
        leftLeg.rotation.z = 0;
        rightLeg.rotation.z = 0;
        leftAnkle.rotation.x = 0;
        rightAnkle.rotation.x = 0;
        bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 1.32, 10, dt);
        bodyGroup.rotation.z = Math.sin(elapsed * 16) * 0.22;
        bodyGroup.position.y = 0.35;
        leftLeg.rotation.x = Math.sin(elapsed * 18) * 0.7;
        rightLeg.rotation.x = -Math.sin(elapsed * 18) * 0.7;
        leftArm.rotation.x = -2.2 + Math.cos(elapsed * 16) * 0.5;
        rightArm.rotation.x = -2.2 - Math.cos(elapsed * 16) * 0.5;
        return;
      }

      // Celebration Twirl & Victory Arms
      if (reaction === 'celebrate') {
        upperBodyGroup.position.set(0, 0, 0);
        upperBodyGroup.rotation.set(0, 0, 0);
        leftLeg.position.set(-0.17, 0.52, 0);
        rightLeg.position.set(0.17, 0.52, 0);
        leftLeg.rotation.z = 0;
        rightLeg.rotation.z = 0;
        leftAnkle.rotation.x = 0;
        rightAnkle.rotation.x = 0;
        bodyGroup.rotation.x = 0;
        bodyGroup.rotation.y += dt * 9.5;
        bodyGroup.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.45;
        leftArm.rotation.x = -2.6;
        leftArm.rotation.z = 0.45;
        rightArm.rotation.x = -2.6;
        rightArm.rotation.z = -0.45;
        leftLeg.rotation.x = Math.sin(elapsed * 12) * 0.35;
        rightLeg.rotation.x = -Math.sin(elapsed * 12) * 0.35;
        return;
      }

      bodyGroup.rotation.y = THREE.MathUtils.damp(bodyGroup.rotation.y, 0, 14, dt);

      // Smooth Seated / Crouched Posture Offsets when Cleaning
      const hipY = 0.52 - 0.24 * crouchFactor;
      const hipSpread = 0.17 + 0.055 * crouchFactor;
      leftLeg.position.set(-hipSpread, hipY, 0);
      rightLeg.position.set(hipSpread, hipY, 0);
      upperBodyGroup.position.y = -0.25 * crouchFactor;
      upperBodyGroup.rotation.x = 0.34 * crouchFactor;

      // Movement / Sprint / Jump / Seated-Clean Kinematics
      const freq = isRunning ? 14.5 : 8.5;
      const amp = isRunning ? 0.92 : isMoving ? 0.58 : 0;

      if (!isGrounded) {
        bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, -0.1, 8, dt);
        bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, 0, 8, dt);
        bodyGroup.position.y = 0;
        leftLeg.rotation.x = 0.42;
        rightLeg.rotation.x = -0.35;
        leftLeg.rotation.z = THREE.MathUtils.damp(leftLeg.rotation.z, 0, 10, dt);
        rightLeg.rotation.z = THREE.MathUtils.damp(rightLeg.rotation.z, 0, 10, dt);
        leftAnkle.rotation.x = THREE.MathUtils.damp(leftAnkle.rotation.x, 0, 10, dt);
        rightAnkle.rotation.x = THREE.MathUtils.damp(rightAnkle.rotation.x, 0, 10, dt);
        leftArm.rotation.x = -1.95;
        leftArm.rotation.z = 0.45;
      } else if (isMoving) {
        const s = Math.sin(elapsed * freq);
        const legSwing = s * amp * (1 - 0.35 * crouchFactor);
        const crouchBend = -0.82 * crouchFactor;
        leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, crouchBend + legSwing, 14, dt);
        rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, crouchBend - legSwing, 14, dt);
        leftLeg.rotation.z = THREE.MathUtils.damp(leftLeg.rotation.z, -0.22 * crouchFactor, 12, dt);
        rightLeg.rotation.z = THREE.MathUtils.damp(rightLeg.rotation.z, 0.22 * crouchFactor, 12, dt);
        leftAnkle.rotation.x = THREE.MathUtils.damp(leftAnkle.rotation.x, 0.68 * crouchFactor, 12, dt);
        rightAnkle.rotation.x = THREE.MathUtils.damp(rightAnkle.rotation.x, 0.68 * crouchFactor, 12, dt);
        // Funny cartoon waddle & forward lean (stays low when crouch-cleaning!)
        bodyGroup.position.y =
          Math.abs(Math.cos(elapsed * freq)) * (isRunning ? 0.14 : 0.08) * (1 - 0.55 * crouchFactor);
        bodyGroup.rotation.z = s * (isRunning ? 0.14 : 0.09);
        bodyGroup.rotation.x = THREE.MathUtils.damp(
          bodyGroup.rotation.x,
          isRunning ? 0.24 : 0.08,
          10,
          dt,
        );
        leftArm.rotation.x = THREE.MathUtils.damp(
          leftArm.rotation.x,
          isCleaning ? -0.52 - s * 0.35 : -s * (isRunning ? 1.2 : 0.75),
          12,
          dt,
        );
        leftArm.rotation.z = THREE.MathUtils.damp(
          leftArm.rotation.z,
          isCleaning ? 0.32 : isRunning ? 0.35 : 0.14,
          12,
          dt,
        );
      } else {
        // Seated/crouched legs extended forward & splayed stably while cleaning
        const sitLegX = -1.34 * crouchFactor;
        const sitAnkleX = 1.12 * crouchFactor;
        leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, sitLegX, 12, dt);
        rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, sitLegX, 12, dt);
        leftLeg.rotation.z = THREE.MathUtils.damp(leftLeg.rotation.z, -0.26 * crouchFactor, 12, dt);
        rightLeg.rotation.z = THREE.MathUtils.damp(rightLeg.rotation.z, 0.26 * crouchFactor, 12, dt);
        leftAnkle.rotation.x = THREE.MathUtils.damp(leftAnkle.rotation.x, sitAnkleX, 12, dt);
        rightAnkle.rotation.x = THREE.MathUtils.damp(rightAnkle.rotation.x, sitAnkleX, 12, dt);

        bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, 0, 12, dt);
        bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0, 12, dt);
        bodyGroup.position.y = Math.sin(elapsed * 2.6) * 0.025 * (1 - crouchFactor);

        const targetLeftArmX = isCleaning
          ? -0.58 + Math.sin(elapsed * 10) * 0.06
          : Math.sin(elapsed * 2.6) * 0.08;
        const targetLeftArmZ = isCleaning ? 0.38 : 0.12;
        leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, targetLeftArmX, 10, dt);
        leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, targetLeftArmZ, 10, dt);
      }

      // Funny head bob, downward cleaning focus & antenna wiggle
      headGroup.rotation.x = THREE.MathUtils.damp(
        headGroup.rotation.x,
        0.14 * crouchFactor + (isCleaning ? Math.sin(elapsed * 14) * 0.035 : 0),
        10,
        dt,
      );
      headGroup.rotation.z = -bodyGroup.rotation.z * 0.7 + Math.sin(elapsed * 2.2) * 0.04;
      headGroup.rotation.y = Math.sin(elapsed * 1.4) * (isCleaning ? 0.12 : 0.08);
      for (const tip of antennaTips) {
        tip.position.y += Math.sin(elapsed * 12) * 0.002;
      }

      // Cape flutter
      if (capeMesh) {
        capeMesh.rotation.x =
          0.22 +
          0.18 * crouchFactor +
          (isMoving ? 0.45 + Math.sin(elapsed * 16) * 0.18 : Math.sin(elapsed * 3) * 0.06);
      }

      // Tool-specific funny crouched/seated cleaning animation
      if (isCleaning) {
        const reachDown = 0.28 * crouchFactor;
        if (animStyle === 'scrub') {
          rightArm.rotation.x = -0.92 - reachDown + Math.sin(elapsed * 22) * 0.34;
          rightArm.rotation.z = -0.18 + Math.cos(elapsed * 22) * 0.28;
          rightArm.rotation.y = Math.sin(elapsed * 11) * 0.18;
          bodyGroup.rotation.z += Math.sin(elapsed * 16) * 0.09; // Funny seated hip-wiggle!
        } else if (animStyle === 'sweep' || animStyle === 'push') {
          rightArm.rotation.x = -0.78 - reachDown + Math.sin(elapsed * 14) * 0.1;
          rightArm.rotation.y = Math.sin(elapsed * 8) * 0.62;
          rightArm.rotation.z = -0.15;
        } else {
          // Vacuum / Plasma crouched hover & recoil wiggle!
          rightArm.rotation.x = -0.72 - reachDown + Math.sin(elapsed * 18) * 0.09;
          rightArm.rotation.y = Math.sin(elapsed * 5.5) * 0.32;
          rightArm.rotation.z = -0.12;
        }
        for (const sp of toolSpinParts) {
          sp.rotation.y += dt * 18;
        }
      } else {
        const restX = isMoving ? Math.sin(elapsed * freq) * (isRunning ? 1.15 : 0.7) : -0.18;
        rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, restX, 12, dt);
        rightArm.rotation.y = THREE.MathUtils.damp(rightArm.rotation.y, 0, 12, dt);
        rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, isRunning ? -0.32 : -0.12, 12, dt);
      }
    },
    dispose: () => {
      disposeTool();
      disposeObjectChildren(visualContainer);
    },
  };

  return rig;
}
