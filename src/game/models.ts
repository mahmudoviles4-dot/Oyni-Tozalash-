import * as THREE from 'three';
import { ToolId, VehicleId } from './types';
import { ProceduralTextures } from './textures';

export interface AstronautRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  toolMount: THREE.Group;
  headGroup: THREE.Group;
  currentToolId: ToolId;
  toolSpinParts: THREE.Object3D[];
  disposeTool: () => void;
  setTool: (toolId: ToolId) => void;
  animate: (
    dt: number,
    elapsed: number,
    moveSpeed: number,
    isCleaning: boolean,
    animStyle: string,
    isGrounded: boolean,
  ) => void;
}

export interface VehicleRig {
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Mesh[];
  frontSteerPivots: THREE.Group[];
  sweeperDrums: THREE.Object3D[];
  wheelRadius: number;
  animate: (dt: number, speed: number, steerAngle: number, isCleaning: boolean) => void;
}

function makeMat(
  color: number | string,
  roughness: number,
  metalness: number,
  emissive?: number,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
  });
}

export function createToolMesh(toolId: ToolId): {
  group: THREE.Group;
  spinParts: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const spinParts: THREE.Object3D[] = [];

  const whitePlastic = makeMat(0xe2e8f0, 0.42, 0.15);
  const darkMetal = makeMat(0x1e293b, 0.3, 0.85);
  const brushedSteel = makeMat(0x94a3b8, 0.24, 0.9);
  const goldFoil = makeMat(0xd97706, 0.22, 0.92);
  const cyanGlow = makeMat(0x22d3ee, 0.2, 0.3, 0x06b6d4, 1.4);
  const amberMat = makeMat(0xf59e0b, 0.45, 0.25);

  if (toolId === 'toothbrush') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.46), whitePlastic);
    handle.position.set(0, 0, 0.18);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.048, 0.18), cyanGlow);
    grip.position.set(0, 0, 0.08);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.14), whitePlastic);
    head.position.set(0, -0.01, 0.42);
    const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.12), amberMat);
    bristles.position.set(0, -0.05, 0.42);
    group.add(handle, grip, head, bristles);
  } else if (toolId === 'big_brush') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 10), brushedSteel);
    pole.rotation.x = Math.PI * 0.38;
    pole.position.set(0, -0.1, 0.42);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.09), darkMetal);
    bracket.position.set(0, -0.46, 0.85);
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.15), amberMat);
    block.position.set(0, -0.5, 0.88);
    const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.13), makeMat(0x475569, 0.85, 0.05));
    bristles.position.set(0, -0.58, 0.88);
    group.add(pole, bracket, block, bristles);
  } else if (toolId === 'electric_cleaner') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 10), darkMetal);
    shaft.rotation.x = Math.PI * 0.36;
    shaft.position.set(0, -0.1, 0.4);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 14), makeMat(0x0284c7, 0.3, 0.5));
    motor.position.set(0, -0.42, 0.82);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.34), darkMetal);
    deck.position.set(0, -0.53, 0.84);

    for (const sx of [-0.2, 0.2]) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 16), cyanGlow);
      disc.position.set(sx, -0.58, 0.84);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 8), whitePlastic);
      pad.position.set(0, -0.04, 0);
      disc.add(pad);
      deck.add(disc); // Wait - keep independent world placement under group
      disc.position.set(sx, -0.58, 0.84);
      group.add(disc);
      spinParts.push(disc);
    }
    group.add(shaft, motor, deck);
  } else if (toolId === 'vacuum') {
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.15, 12), brushedSteel);
    wand.rotation.x = Math.PI * 0.37;
    wand.position.set(0, -0.12, 0.44);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 14), makeMat(0x0ea5e9, 0.3, 0.6));
    canister.rotation.x = Math.PI * 0.37;
    canister.position.set(0, 0.05, 0.22);
    const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.24), darkMetal);
    nozzle.position.set(0, -0.55, 0.9);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.03), cyanGlow);
    strip.position.set(0, -0.52, 1.02);
    group.add(wand, canister, nozzle, strip);
  } else if (toolId === 'space_vacuum') {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.72, 14), darkMetal);
    core.rotation.x = Math.PI * 0.42;
    core.position.set(0, -0.06, 0.34);
    const goldShield = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.26, 14), goldFoil);
    goldShield.rotation.x = Math.PI * 0.42;
    goldShield.position.set(0, -0.01, 0.25);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.19, 0.48, 16), brushedSteel);
    barrel.rotation.x = Math.PI * 0.38;
    barrel.position.set(0, -0.35, 0.78);
    const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 10, 24), makeMat(0x818cf8, 0.2, 0.4, 0x6366f1, 1.8));
    intakeRing.rotation.x = Math.PI * 0.5;
    intakeRing.position.set(0, -0.52, 0.98);
    const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 6), cyanGlow);
    turbine.position.set(0, -0.48, 0.94);
    spinParts.push(turbine);
    group.add(core, goldShield, barrel, intakeRing, turbine);
  } else if (toolId === 'robot_cleaner') {
    const controller = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.3), darkMetal);
    controller.position.set(0, 0.02, 0.24);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.22), makeMat(0x10b981, 0.2, 0.2, 0x34d399, 1.4));
    screen.position.set(0, 0.045, 0.24);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8), brushedSteel);
    antenna.position.set(0.08, 0.12, 0.34);
    group.add(controller, screen, antenna);
  } else if (toolId === 'moon_sweeper') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 10), darkMetal);
    pole.rotation.x = Math.PI * 0.34;
    pole.position.set(0, -0.1, 0.42);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.52), makeMat(0xf97316, 0.38, 0.45));
    hood.position.set(0, -0.46, 0.94);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.04, 14), amberMat);
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(0, -0.56, 0.98);
    spinParts.push(drum);
    const hopper = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.35), brushedSteel);
    hopper.position.set(0, -0.34, 0.72);
    group.add(pole, hood, drum, hopper);
  } else {
    // mega_harvester
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.85), darkMetal);
    arm.rotation.x = Math.PI * 0.25;
    arm.position.set(0, -0.05, 0.4);
    const beamBar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.48), goldFoil);
    beamBar.position.set(0, -0.45, 1.02);
    const coreGlow = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.24), makeMat(0xfacc15, 0.2, 0.3, 0xfacc15, 1.8));
    coreGlow.position.set(0, -0.54, 1.02);
    for (const rx of [-0.55, 0, 0.55]) {
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 8), cyanGlow);
      rotor.position.set(rx, -0.56, 1.05);
      group.add(rotor);
      spinParts.push(rotor);
    }
    group.add(arm, beamBar, coreGlow);
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
    }
  });
  return { group, spinParts };
}

export function createCompanionDrone(): {
  group: THREE.Group;
  rotor: THREE.Object3D;
} {
  const group = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.48, 0.24, 16),
    makeMat(0xf1f5f9, 0.32, 0.55),
  );
  hull.position.y = 0.35;
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.05, 10, 24),
    makeMat(0x1e293b, 0.3, 0.8),
  );
  trim.rotation.x = Math.PI * 0.5;
  trim.position.y = 0.32;
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    makeMat(0x34d399, 0.15, 0.2, 0x10b981, 1.8),
  );
  eye.position.set(0, 0.38, 0.38);
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.05, 8),
    makeMat(0x38bdf8, 0.25, 0.6, 0x0ea5e9, 0.8),
  );
  rotor.position.y = 0.16;

  group.add(hull, trim, eye, rotor);
  group.traverse((m) => {
    if (m instanceof THREE.Mesh) m.castShadow = true;
  });
  return { group, rotor };
}

export function createAstronautRig(accentHex = '#f59e0b'): AstronautRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const suitWhite = makeMat(0xeef2f6, 0.72, 0.08);
  const suitJoint = makeMat(0x475569, 0.6, 0.25);
  const bootMat = makeMat(0x1e293b, 0.8, 0.2);
  const accentMat = makeMat(accentHex, 0.4, 0.35);
  const goldVisor = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    metalness: 0.92,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  // Legs (pivot at hip y=0.82, boots end flush at y=0)
  function buildLeg(side: -1 | 1): THREE.Group {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0.82, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.42, 12), suitWhite);
    thigh.position.y = -0.21;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), suitJoint);
    knee.position.y = -0.42;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.34, 12), suitWhite);
    shin.position.y = -0.59;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.28), bootMat);
    boot.position.set(0, -0.76, 0.045);

    hip.add(thigh, knee, shin, boot);
    return hip;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Pelvis & Torso
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.22, 14), suitWhite);
  pelvis.position.y = 0.88;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.56, 16), suitWhite);
  torso.position.y = 1.24;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.08, 16), accentMat);
  belt.position.y = 0.99;

  // Chest DCM Pack
  const dcm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.12), makeMat(0xcbd5e1, 0.35, 0.7));
  dcm.position.set(0, 1.24, 0.24);
  const dcmLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.03, 0.02),
    makeMat(0x22d3ee, 0.2, 0.2, 0x06b6d4, 1.5),
  );
  dcmLed.position.set(0.06, 1.29, 0.305);

  // PLSS Backpack
  const plss = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), suitWhite);
  plss.position.set(0, 1.28, -0.27);
  const plssTrim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.26), accentMat);
  plssTrim.position.set(0, 1.48, -0.27);
  const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.48, 12), makeMat(0x94a3b8, 0.25, 0.85));
  tankL.position.set(-0.11, 1.24, -0.39);
  const tankR = tankL.clone();
  tankR.position.x = 0.11;

  bodyGroup.add(pelvis, torso, belt, dcm, dcmLed, plss, plssTrim, tankL, tankR);

  // Helmet / Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.68, 0);
  const neckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.08, 16), makeMat(0x64748b, 0.3, 0.8));
  neckRing.position.y = -0.14;
  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 18), suitWhite);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 20, 16, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.22, Math.PI * 0.52),
    goldVisor,
  );
  visor.rotation.y = Math.PI * 0.5;
  visor.position.set(0, 0.01, 0.055);
  const headlamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.05, 0.07),
    makeMat(0xf8fafc, 0.2, 0.5, 0xfef9c3, 1.2),
  );
  headlamp.position.set(0, 0.21, 0.14);
  headGroup.add(neckRing, helmetShell, visor, headlamp);
  bodyGroup.add(headGroup);

  // Arms
  function buildArm(side: -1 | 1): THREE.Group {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.34, 1.44, 0);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), accentMat);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 10), suitWhite);
    upper.position.y = -0.16;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), suitJoint);
    elbow.position.y = -0.32;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.28, 10), suitWhite);
    forearm.position.set(0, -0.44, 0.08);
    forearm.rotation.x = -0.45;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bootMat);
    glove.position.set(0, -0.56, 0.16);
    shoulder.add(pad, upper, elbow, forearm, glove);
    return shoulder;
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const toolMount = new THREE.Group();
  toolMount.position.set(0, -0.56, 0.18);
  rightArm.add(toolMount);
  bodyGroup.add(leftArm, rightArm);

  root.traverse((m) => {
    if (m instanceof THREE.Mesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  const rig: AstronautRig = {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    toolMount,
    headGroup,
    currentToolId: 'toothbrush',
    toolSpinParts: [],
    disposeTool: () => {
      while (toolMount.children.length > 0) {
        const ch = toolMount.children[0];
        toolMount.remove(ch);
        ch.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((mm) => mm.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
      }
      rig.toolSpinParts = [];
    },
    setTool: (toolId: ToolId) => {
      rig.disposeTool();
      rig.currentToolId = toolId;
      const built = createToolMesh(toolId);
      toolMount.add(built.group);
      rig.toolSpinParts = built.spinParts;
    },
    animate: (dt, elapsed, moveSpeed, isCleaning, animStyle, isGrounded) => {
      const moving = moveSpeed > 0.4;
      const strideFreq = moveSpeed > 8 ? 11 : 7;
      const strideAmp = moving ? THREE.MathUtils.clamp(moveSpeed * 0.08, 0.15, 0.65) : 0;

      if (!isGrounded) {
        leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0.28, 8, dt);
        rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, -0.22, 8, dt);
      } else if (moving) {
        const s = Math.sin(elapsed * strideFreq);
        leftLeg.rotation.x = s * strideAmp;
        rightLeg.rotation.x = -s * strideAmp;
        bodyGroup.position.y = Math.abs(Math.cos(elapsed * strideFreq)) * 0.055;
      } else {
        leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0, 10, dt);
        rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, 0, 10, dt);
        bodyGroup.position.y = Math.sin(elapsed * 2.1) * 0.015;
      }

      leftArm.rotation.x = moving ? -Math.sin(elapsed * strideFreq) * strideAmp * 0.7 : 0;

      if (isCleaning) {
        if (animStyle === 'scrub') {
          rightArm.rotation.x = -0.85 + Math.sin(elapsed * 18) * 0.25;
          rightArm.rotation.z = -0.15 + Math.cos(elapsed * 18) * 0.22;
        } else if (animStyle === 'sweep' || animStyle === 'push') {
          rightArm.rotation.x = -0.65;
          rightArm.rotation.y = Math.sin(elapsed * 7) * 0.5;
          rightArm.rotation.z = -0.1;
        } else {
          rightArm.rotation.x = -0.65 + Math.sin(elapsed * 4) * 0.08;
          rightArm.rotation.y = Math.sin(elapsed * 3.5) * 0.25;
          rightArm.rotation.z = -0.12;
        }
        for (const sp of rig.toolSpinParts) {
          sp.rotation.y += dt * 16;
        }
      } else {
        const restX = moving ? Math.sin(elapsed * strideFreq) * strideAmp * 0.5 : -0.15;
        rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, restX, 10, dt);
        rightArm.rotation.y = THREE.MathUtils.damp(rightArm.rotation.y, 0, 10, dt);
        rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, 0, 10, dt);
      }
    },
  };

  rig.setTool('toothbrush');
  return rig;
}

export function createVehicleRig(vehicleId: VehicleId, textures: ProceduralTextures): VehicleRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const wheels: THREE.Mesh[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const sweeperDrums: THREE.Object3D[] = [];

  const frameDark = makeMat(0x1e293b, 0.35, 0.8);
  const brushed = makeMat(0xcbd5e1, 0.26, 0.88);
  const goldFoil = makeMat(0xd97706, 0.22, 0.92);
  const tireMat = makeMat(0x334155, 0.78, 0.3);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1,
    transparent: true,
    opacity: 0.65,
  });
  const headLightMat = makeMat(0xfef9c3, 0.1, 0.2, 0xfef08a, 1.8);

  let wheelRadius = 0.45;

  const addWheel = (x: number, y: number, z: number, r: number, w: number, isSteerable: boolean) => {
    const geo = new THREE.CylinderGeometry(r, r, w, 18);
    geo.rotateZ(Math.PI * 0.5);
    const wheelMesh = new THREE.Mesh(geo, tireMat);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.52, r * 0.52, w + 0.04, 12).rotateZ(Math.PI * 0.5),
      goldFoil,
    );
    wheelMesh.add(hub);
    wheelMesh.castShadow = true;

    if (isSteerable) {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      pivot.add(wheelMesh);
      root.add(pivot);
      frontSteerPivots.push(pivot);
    } else {
      wheelMesh.position.set(x, y, z);
      root.add(wheelMesh);
    }
    wheels.push(wheelMesh);
  };

  if (vehicleId === 'buggy') {
    wheelRadius = 0.44;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 3.0), goldFoil);
    base.position.y = 0.55;
    const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 18, Math.PI), brushed);
    rollbar.position.set(0, 0.72, -0.2);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), frameDark);
    seat.position.set(0, 0.86, -0.25);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.06, 0.14, 14), brushed);
    dish.rotation.x = Math.PI * 0.35;
    dish.position.set(0.55, 1.35, 0.75);
    const bin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.8), makeMat(0xf59e0b, 0.4, 0.35));
    bin.position.set(0, 0.88, -1.0);
    const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), headLightMat);
    lightL.position.set(-0.55, 0.65, 1.52);
    const lightR = lightL.clone();
    lightR.position.x = 0.55;

    chassis.add(base, rollbar, seat, dish, bin, lightL, lightR);
    addWheel(-0.98, wheelRadius, 1.05, wheelRadius, 0.32, true);
    addWheel(0.98, wheelRadius, 1.05, wheelRadius, 0.32, true);
    addWheel(-0.98, wheelRadius, -1.05, wheelRadius, 0.32, false);
    addWheel(0.98, wheelRadius, -1.05, wheelRadius, 0.32, false);
  } else if (vehicleId === 'rover') {
    wheelRadius = 0.52;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 3.6), brushed);
    hull.position.y = 0.92;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.62, 1.4), glassMat);
    cab.position.set(0, 1.52, 0.65);
    const solar = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.06, 1.5),
      new THREE.MeshStandardMaterial({ map: textures.solarPanel, roughness: 0.2, metalness: 0.7 }),
    );
    solar.position.set(0, 1.38, -0.95);
    const intakeBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 0.42), makeMat(0x0284c7, 0.3, 0.6));
    intakeBar.position.set(0, 0.36, 1.98);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.35, 12), makeMat(0x38bdf8, 0.3, 0.5));
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(0, 0.26, 2.02);
    sweeperDrums.push(drum);

    chassis.add(hull, cab, solar, intakeBar, drum);
    for (const z of [1.3, 0, -1.3]) {
      addWheel(-1.22, wheelRadius, z, wheelRadius, 0.36, z > 0.5);
      addWheel(1.22, wheelRadius, z, wheelRadius, 0.36, z > 0.5);
    }
  } else if (vehicleId === 'collector_truck') {
    wheelRadius = 0.62;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.45, 1.6), makeMat(0xf97316, 0.4, 0.45));
    cab.position.set(0, 1.45, 1.35);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 0.12), glassMat);
    windshield.position.set(0, 1.68, 2.12);
    const hopper = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 2.9), brushed);
    hopper.position.set(0, 1.55, -0.95);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 4.6), frameDark);
    frame.position.set(0, 0.72, 0);
    const sweeperHead = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.75), makeMat(0xf59e0b, 0.35, 0.5));
    sweeperHead.position.set(0, 0.42, 2.45);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.05, 14), frameDark);
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(0, 0.32, 2.55);
    sweeperDrums.push(drum);

    chassis.add(cab, windshield, hopper, frame, sweeperHead, drum);
    for (const z of [1.55, -0.2, -1.65]) {
      addWheel(-1.42, wheelRadius, z, wheelRadius, 0.44, z > 1.0);
      addWheel(1.42, wheelRadius, z, wheelRadius, 0.44, z > 1.0);
    }
  } else if (vehicleId === 'robo_crawler') {
    wheelRadius = 0.64;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 3.8), frameDark);
    body.position.y = 1.05;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 2.1), brushed);
    canopy.position.set(0, 1.65, 0.15);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.18, 0.12),
      makeMat(0x38bdf8, 0.15, 0.2, 0x0ea5e9, 1.8),
    );
    visor.position.set(0, 1.65, 1.22);
    const plasmaBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 0.6), goldFoil);
    plasmaBar.position.set(0, 0.42, 2.2);
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 3.65, 12),
      makeMat(0x38bdf8, 0.2, 0.5, 0x0284c7, 1.1),
    );
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(0, 0.26, 2.28);
    sweeperDrums.push(drum);

    chassis.add(body, canopy, visor, plasmaBar, drum);
    for (const z of [1.35, -1.35]) {
      addWheel(-1.45, wheelRadius, z, wheelRadius, 0.52, z > 0);
      addWheel(1.45, wheelRadius, z, wheelRadius, 0.52, z > 0);
    }
  } else {
    // mega_tractor
    wheelRadius = 0.82;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 5.4), makeMat(0xfacc15, 0.35, 0.5));
    hull.position.y = 1.35;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 2.0), frameDark);
    cab.position.set(0, 2.45, 0.9);
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 1.85), glassMat);
    cabGlass.position.set(0, 2.55, 0.96);
    const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.7, 16), goldFoil);
    tankL.rotation.x = Math.PI * 0.5;
    tankL.position.set(-0.85, 2.15, -1.25);
    const tankR = tankL.clone();
    tankR.position.x = 0.85;
    const megaHead = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.58, 0.95), frameDark);
    megaHead.position.set(0, 0.55, 3.05);
    const megaDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 4.6, 16), makeMat(0xf97316, 0.4, 0.4));
    megaDrum.rotation.z = Math.PI * 0.5;
    megaDrum.position.set(0, 0.42, 3.15);
    sweeperDrums.push(megaDrum);

    chassis.add(hull, cab, cabGlass, tankL, tankR, megaHead, megaDrum);
    for (const z of [2.0, 0.65, -0.75, -2.1]) {
      addWheel(-1.82, wheelRadius, z, wheelRadius, 0.56, z > 0.5);
      addWheel(1.82, wheelRadius, z, wheelRadius, 0.56, z > 0.5);
    }
  }

  chassis.traverse((m) => {
    if (m instanceof THREE.Mesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  return {
    root,
    chassis,
    wheels,
    frontSteerPivots,
    sweeperDrums,
    wheelRadius,
    animate: (dt, speed, steerAngle, isCleaning) => {
      const angular = speed / wheelRadius;
      for (const w of wheels) {
        w.rotation.x += angular * dt;
      }
      for (const p of frontSteerPivots) {
        p.rotation.y = THREE.MathUtils.damp(p.rotation.y, steerAngle, 12, dt);
      }
      for (const d of sweeperDrums) {
        d.rotation.x += dt * (isCleaning || Math.abs(speed) > 0.5 ? 11 : 1.5);
      }
    },
  };
}

export function createLunarBase(textures: ProceduralTextures): {
  group: THREE.Group;
  commsDish: THREE.Object3D;
  beaconLights: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const beaconLights: THREE.Mesh[] = [];

  const habMat = new THREE.MeshStandardMaterial({
    map: textures.habPanel,
    roughness: 0.38,
    metalness: 0.65,
  });
  const darkMetal = makeMat(0x1e293b, 0.35, 0.85);
  const goldFoil = makeMat(0xd97706, 0.22, 0.92);
  const solarMat = new THREE.MeshStandardMaterial({
    map: textures.solarPanel,
    roughness: 0.2,
    metalness: 0.72,
  });

  // Landing Pad (grounded flush)
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11.4, 0.24, 32),
    new THREE.MeshStandardMaterial({ map: textures.hazardPad, roughness: 0.75, metalness: 0.2 }),
  );
  pad.position.set(0, 0.12, 0);
  pad.receiveShadow = true;
  group.add(pad);

  // Corner Beacons
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.2, 8), darkMetal);
    post.position.set(Math.cos(a) * 10.6, 0.6, Math.sin(a) * 10.6);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      makeMat(0xf59e0b, 0.2, 0.1, 0xf59e0b, 2.0),
    );
    bulb.position.y = 0.7;
    post.add(bulb);
    beaconLights.push(bulb);
    group.add(post);
  }

  // Main NASA Habitat Dome + Airlock
  const habBase = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 2.2, 24), habMat);
  habBase.position.set(-14, 1.1, -12);
  const habDome = new THREE.Mesh(
    new THREE.SphereGeometry(7.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    habMat,
  );
  habDome.position.set(-14, 2.2, -12);
  const domeGoldRing = new THREE.Mesh(new THREE.TorusGeometry(7.25, 0.24, 10, 32), goldFoil);
  domeGoldRing.rotation.x = Math.PI * 0.5;
  domeGoldRing.position.set(-14, 2.2, -12);

  const airlock = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 5.2), habMat);
  airlock.position.set(-14, 1.3, -4.5);
  const airlockDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 2.1, 0.25),
    makeMat(0x0ea5e9, 0.25, 0.6, 0x0284c7, 0.8),
  );
  airlockDoor.position.set(-14, 1.2, -1.9);

  group.add(habBase, habDome, domeGoldRing, airlock, airlockDoor);

  // Dual Solar Array Towers
  for (const sx of [-24, 24]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 7.5, 10), darkMetal);
    mast.position.set(sx, 3.75, -16);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.14, 4.4), solarMat);
    wing.position.set(sx, 6.8, -16);
    wing.rotation.x = 0.42;
    group.add(mast, wing);
  }

  // Deep Space Comms Dish Tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.75, 9.5, 8), darkMetal);
  tower.position.set(-14, 4.75, -22);
  const commsDish = new THREE.Group();
  commsDish.position.set(-14, 9.6, -22);
  const dishBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 0.4, 1.1, 20), habMat);
  dishBowl.rotation.x = Math.PI * 0.35;
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8), goldFoil);
  feed.rotation.x = Math.PI * 0.35;
  feed.position.set(0, 0.6, 0.9);
  commsDish.add(dishBowl, feed);
  group.add(tower, commsDish);

  // Refinery & Dust Sell Terminal at (14, 0, 12)
  const refGroup = new THREE.Group();
  refGroup.position.set(14, 0, 12);
  const refDeck = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.3, 7.5), darkMetal);
  refDeck.position.y = 0.15;
  const silo1 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 5.2, 16), habMat);
  silo1.position.set(-2.2, 2.75, -1.2);
  const silo2 = silo1.clone();
  silo2.position.set(1.2, 2.75, -1.2);
  const cap1 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), goldFoil);
  cap1.position.set(-2.2, 5.35, -1.2);
  const cap2 = cap1.clone();
  cap2.position.set(1.2, 5.35, -1.2);

  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 1.1), darkMetal);
  kiosk.position.set(0, 1.25, 2.2);
  const kioskScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.15, 0.12),
    makeMat(0x10b981, 0.15, 0.2, 0x34d399, 1.6),
  );
  kioskScreen.position.set(0, 1.55, 2.75);

  const sellPadRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 3.25, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide }),
  );
  sellPadRing.rotation.x = -Math.PI * 0.5;
  sellPadRing.position.set(0, 0.08, 4.8);

  refGroup.add(refDeck, silo1, silo2, cap1, cap2, kiosk, kioskScreen, sellPadRing);
  group.add(refGroup);

  group.traverse((m) => {
    if (m instanceof THREE.Mesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  return { group, commsDish, beaconLights };
}

export function createOrbitalStation(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const metal = makeMat(0xe2e8f0, 0.3, 0.85);
  const gold = makeMat(0xd97706, 0.22, 0.92);
  const solar = new THREE.MeshStandardMaterial({
    map: textures.solarPanel,
    roughness: 0.2,
    metalness: 0.75,
  });

  const truss = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 1.2), metal);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 9, 16), metal);
  hub.rotation.x = Math.PI * 0.5;
  const node = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 16), gold);
  group.add(truss, hub, node);

  for (const x of [-10, -5, 5, 10]) {
    const wing1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 14), solar);
    wing1.position.set(x, 0, 8);
    const wing2 = wing1.clone();
    wing2.position.z = -8;
    group.add(wing1, wing2);
  }

  return group;
}

export function createBrokenRobotMesh(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.5), makeMat(0x94a3b8, 0.4, 0.75));
  body.position.y = 0.55;
  body.rotation.z = 0.22;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 12), makeMat(0xf59e0b, 0.35, 0.4));
  head.position.set(0.15, 1.05, 0.35);
  head.rotation.z = -0.35;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    makeMat(0xef4444, 0.2, 0.2, 0xef4444, 2.0),
  );
  beacon.position.set(0.15, 1.38, 0.35);
  beacon.name = 'statusBeacon';

  for (const [wx, wz] of [
    [-0.68, 0.52],
    [0.68, 0.52],
    [-0.68, -0.52],
    [0.68, -0.52],
  ]) {
    const w = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12).rotateZ(Math.PI * 0.5),
      makeMat(0x1e293b, 0.7, 0.2),
    );
    w.position.set(wx, 0.28, wz);
    group.add(w);
  }

  group.add(body, head, beacon);
  group.traverse((m) => {
    if (m instanceof THREE.Mesh) m.castShadow = true;
  });
  return group;
}

export function createSpaceDebrisMesh(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.08, 0.85),
    new THREE.MeshStandardMaterial({ map: textures.solarPanel, roughness: 0.25, metalness: 0.75 }),
  );
  panel.position.y = 0.28;
  panel.rotation.set(0.24, 0.4, -0.18);
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.1, 10), makeMat(0xd97706, 0.25, 0.9));
  strut.rotation.z = Math.PI * 0.38;
  strut.position.y = 0.3;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    makeMat(0x38bdf8, 0.2, 0.2, 0x38bdf8, 1.8),
  );
  beacon.position.y = 0.72;
  group.add(panel, strut, beacon);
  group.traverse((m) => {
    if (m instanceof THREE.Mesh) m.castShadow = true;
  });
  return group;
}
