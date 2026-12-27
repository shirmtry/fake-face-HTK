import * as THREE from 'three';

/**
 * Generates a subtle procedural human skin texture (diffuse + bump)
 * with warm undertones, micro-pores, and soft blush contour.
 */
export function createSkinTextures() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Base warm skin gradient
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.45, 20, size * 0.5, size * 0.5, size * 0.58);
  grad.addColorStop(0, '#eac0a2');
  grad.addColorStop(0.55, '#dfa886');
  grad.addColorStop(1, '#c88d6c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle rosy warmth in mid-face
  const blush = ctx.createRadialGradient(size * 0.5, size * 0.52, 10, size * 0.5, size * 0.52, size * 0.34);
  blush.addColorStop(0, 'rgba(218, 128, 112, 0.16)');
  blush.addColorStop(1, 'rgba(218, 128, 112, 0)');
  ctx.fillStyle = blush;
  ctx.fillRect(0, 0, size, size);

  // Fine organic skin grain
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 9;
    d[i] = Math.min(255, Math.max(0, d[i] + n));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n * 0.9));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n * 0.8));
  }
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  // Bump canvas for subtle pores
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext('2d');
  const bImg = bCtx.createImageData(256, 256);
  for (let i = 0; i < bImg.data.length; i += 4) {
    const v = 115 + Math.floor(Math.random() * 26);
    bImg.data[i] = v;
    bImg.data[i + 1] = v;
    bImg.data[i + 2] = v;
    bImg.data[i + 3] = 255;
  }
  bCtx.putImageData(bImg, 0, 0);
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

/**
 * Generates a realistic eye iris + sclera texture.
 */
function createEyeTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Off-white warm sclera
  ctx.fillStyle = '#f3eee8';
  ctx.fillRect(0, 0, size, size);

  // Subtle sclera shading near edges
  const cx = size * 0.5;
  const cy = size * 0.5;
  const scleraShade = ctx.createRadialGradient(cx, cy, 48, cx, cy, size * 0.45);
  scleraShade.addColorStop(0, 'rgba(255,255,255,0)');
  scleraShade.addColorStop(1, 'rgba(180,150,140,0.22)');
  ctx.fillStyle = scleraShade;
  ctx.fillRect(0, 0, size, size);

  // Iris outer limbal ring
  const irisR = 72;
  const irisGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, irisR);
  irisGrad.addColorStop(0, '#5a3a22');
  irisGrad.addColorStop(0.55, '#3b2415');
  irisGrad.addColorStop(0.88, '#26170e');
  irisGrad.addColorStop(1, '#120a05');
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Radial iris fibers
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(irisR - 6, 0);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(155, 108, 64, 0.28)' : 'rgba(25, 15, 8, 0.3)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.rotate(-a);
  }
  ctx.restore();

  // Pupil
  ctx.beginPath();
  ctx.arc(cx, cy, 29, 0, Math.PI * 2);
  ctx.fillStyle = '#070606';
  ctx.fill();

  // Crisp studio catchlight
  ctx.beginPath();
  ctx.arc(cx - 20, cy - 22, 11, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx + 18, cy + 16, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a natural sculpted human bust (head, neck, shoulders, ears, nose,
 * eyelids, glossy eyes, eyebrows, lips, and layered hair).
 */
export function buildDemoFaceGroup(materials) {
  const group = new THREE.Group();
  group.name = 'DemoFaceBust';

  const eyeTex = createEyeTexture();
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1815,
    roughness: 0.68,
    metalness: 0.08
  });

  const browMat = new THREE.MeshStandardMaterial({
    color: 0x241c17,
    roughness: 0.78,
    metalness: 0.02
  });

  const lipMat = new THREE.MeshPhysicalMaterial({
    color: 0xb96c62,
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35
  });

  // 1) Sculpted Head
  const headGeo = new THREE.SphereGeometry(0.86, 64, 64);
  const pos = headGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Overall cranial proportion
    x *= 0.84;
    y *= 1.12;
    z *= 0.96;

    // Jawline & chin taper
    if (y < 0.02) {
      const t = Math.min(1, Math.abs(y - 0.02) / 0.98);
      const taper = 1.0 - Math.pow(t, 1.45) * 0.42;
      x *= taper;
      if (z > 0) {
        // Gentle forward chin projection
        const chin = Math.exp(-Math.pow(x / 0.24, 2) - Math.pow((y + 0.74) / 0.2, 2));
        z += chin * 0.14;
      } else {
        // Taper back of jaw into neck base
        z *= 1.0 - t * 0.28;
      }
      // Slight jaw angle corner around y = -0.45
      const jawCorner = Math.exp(-Math.pow((Math.abs(x) - 0.42) / 0.18, 2) - Math.pow((y + 0.42) / 0.2, 2));
      x += Math.sign(x) * jawCorner * 0.045;
    }

    // Back of cranium fullness
    if (z < -0.1 && y > -0.2) {
      z -= Math.exp(-Math.pow((y - 0.15) / 0.55, 2)) * 0.08;
    }

    // Forehead flatness & slight brow ridge
    if (z > 0.35 && y > 0.22) {
      const forehead = Math.exp(-Math.pow(x / 0.48, 2) - Math.pow((y - 0.52) / 0.28, 2));
      z += forehead * 0.03;
      const brow = Math.exp(-Math.pow(x / 0.38, 2) - Math.pow((y - 0.29) / 0.06, 2));
      z += brow * 0.065;
    }

    // Cheekbones (zygomatic arch)
    if (z > 0.18 && y > -0.22 && y < 0.18) {
      const cheek =
        Math.exp(-Math.pow((Math.abs(x) - 0.36) / 0.2, 2)) *
        Math.exp(-Math.pow((y - 0.01) / 0.17, 2));
      z += cheek * 0.095;
      x += Math.sign(x) * cheek * 0.045;
    }

    // Eye sockets (soft recess)
    const eyeY = 0.14;
    const eyeX = 0.265;
    if (z > 0.32) {
      const eyeL = Math.exp(-Math.pow((x + eyeX) / 0.13, 2) - Math.pow((y - eyeY) / 0.085, 2));
      const eyeR = Math.exp(-Math.pow((x - eyeX) / 0.13, 2) - Math.pow((y - eyeY) / 0.085, 2));
      z -= (eyeL + eyeR) * 0.09;
    }

    // Nose bridge + tip + wings
    if (z > 0.42 && y > -0.26 && y < 0.24) {
      const bridgeProfile = Math.max(0, 1 - (y + 0.18) / 0.48);
      const bridge = Math.exp(-Math.pow(x / (0.072 + bridgeProfile * 0.025), 2)) *
        Math.exp(-Math.pow((y - 0.01) / 0.21, 2));
      z += bridge * (0.14 + bridgeProfile * 0.13);

      const tip = Math.exp(-Math.pow(x / 0.088, 2) - Math.pow((y + 0.165) / 0.065, 2));
      z += tip * 0.16;

      const alar = Math.exp(-Math.pow((Math.abs(x) - 0.105) / 0.055, 2) - Math.pow((y + 0.185) / 0.045, 2));
      z += alar * 0.075;
    }

    // Mouth recess + philtrum
    if (z > 0.38 && y > -0.58 && y < -0.24) {
      const mouthGroove = Math.exp(-Math.pow(x / 0.2, 2) - Math.pow((y + 0.405) / 0.026, 2));
      z -= mouthGroove * 0.055;
      const philtrum = Math.exp(-Math.pow(x / 0.032, 2) - Math.pow((y + 0.285) / 0.05, 2));
      z -= philtrum * 0.018;
    }

    pos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, materials.skin);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headMesh.name = 'HeadMesh';
  group.add(headMesh);

  const headWire = new THREE.Mesh(headGeo, materials.wire);
  headWire.scale.setScalar(1.004);
  headWire.visible = false;
  group.add(headWire);

  // 2) Sculpted Lips
  const upperLipGeo = new THREE.SphereGeometry(0.165, 24, 16);
  upperLipGeo.scale(1.18, 0.27, 0.5);
  const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
  upperLip.position.set(0, -0.37, 0.725);
  upperLip.rotation.x = -0.15;

  const lowerLipGeo = new THREE.SphereGeometry(0.148, 24, 16);
  lowerLipGeo.scale(1.12, 0.31, 0.52);
  const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
  lowerLip.position.set(0, -0.435, 0.71);
  lowerLip.rotation.x = 0.2;
  group.add(upperLip, lowerLip);

  // 3) Glossy Realistic Eyes + Upper Eyelid Folds
  const eyeballGeo = new THREE.SphereGeometry(0.102, 28, 28);
  const lidGeo = new THREE.TorusGeometry(0.108, 0.02, 12, 24, Math.PI * 0.92);

  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.265, 0.14, 0.695);

    const eye = new THREE.Mesh(eyeballGeo, eyeMat);
    // Rotate sphere texture so iris faces +Z
    eye.rotation.y = -Math.PI / 2;
    eyePivot.add(eye);

    const upperLid = new THREE.Mesh(lidGeo, materials.skin);
    upperLid.position.set(0, 0.022, 0.015);
    upperLid.rotation.z = 0.12;
    upperLid.rotation.x = -0.3;
    eyePivot.add(upperLid);

    const lowerLid = new THREE.Mesh(lidGeo, materials.skin);
    lowerLid.scale.set(0.96, 0.68, 0.78);
    lowerLid.position.set(0, -0.024, 0.018);
    lowerLid.rotation.z = Math.PI + 0.12;
    lowerLid.rotation.x = 0.32;
    eyePivot.add(lowerLid);

    group.add(eyePivot);
  });

  // 4) Eyebrows (placed cleanly in front of the brow ridge)
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.295, 0.81),
      new THREE.Vector3(side * 0.27, 0.34, 0.78),
      new THREE.Vector3(side * 0.43, 0.29, 0.68)
    ]);
    const browGeo = new THREE.TubeGeometry(curve, 16, 0.025, 8, false);
    const brow = new THREE.Mesh(browGeo, browMat);
    brow.scale.set(1, 0.78, 0.78);
    group.add(brow);
  });

  // 5) Ears
  const earGeo = new THREE.SphereGeometry(0.18, 20, 20);
  earGeo.scale(0.32, 1.05, 0.68);
  const innerEarGeo = new THREE.TorusGeometry(0.085, 0.018, 8, 16);
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.72, 0.02, -0.03);
    ear.rotation.y = side * 0.25;
    ear.rotation.z = -side * 0.1;

    const outer = new THREE.Mesh(earGeo, materials.skin);
    outer.castShadow = true;
    const rim = new THREE.Mesh(innerEarGeo, materials.skin);
    rim.position.set(side * 0.032, 0.02, 0);
    rim.rotation.y = Math.PI / 2;
    rim.scale.set(0.7, 1.15, 1);

    ear.add(outer, rim);
    group.add(ear);
  });

  // 6) Natural Hair Cap + Layered Front Volume (sits high above brow)
  const hairCapGeo = new THREE.SphereGeometry(0.88, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.44);
  hairCapGeo.scale(0.86, 1.04, 0.98);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.22, -0.08);
  hairCap.rotation.x = -0.38;
  hairCap.castShadow = true;
  group.add(hairCap);

  // Back hair fullness
  const backHairGeo = new THREE.SphereGeometry(0.75, 32, 24);
  backHairGeo.scale(0.94, 1.0, 0.76);
  const backHair = new THREE.Mesh(backHairGeo, hairMat);
  backHair.position.set(0, 0.16, -0.32);
  group.add(backHair);

  // Front styled swoop (high on forehead, well above eyebrows)
  const swoopGeo = new THREE.SphereGeometry(0.52, 24, 18);
  swoopGeo.scale(1.16, 0.36, 0.68);
  const swoop = new THREE.Mesh(swoopGeo, hairMat);
  swoop.position.set(-0.06, 0.86, 0.24);
  swoop.rotation.z = -0.14;
  swoop.rotation.x = -0.32;
  group.add(swoop);

  [-1, 1].forEach((side) => {
    const sideburnGeo = new THREE.BoxGeometry(0.11, 0.42, 0.24);
    const sideburn = new THREE.Mesh(sideburnGeo, hairMat);
    sideburn.position.set(side * 0.67, 0.18, 0.08);
    sideburn.rotation.z = side * 0.08;
    group.add(sideburn);
  });

  // 7) Neck & Upper Shoulders Bust
  const neckGeo = new THREE.CylinderGeometry(0.32, 0.37, 0.78, 32);
  const neck = new THREE.Mesh(neckGeo, materials.skin);
  neck.position.set(0, -1.04, -0.08);
  neck.castShadow = true;
  neck.receiveShadow = true;
  group.add(neck);

  // Minimal dark turtleneck / studio bust shoulders
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f28,
    roughness: 0.85,
    metalness: 0.04
  });

  const shouldersGeo = new THREE.SphereGeometry(1.18, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.46);
  shouldersGeo.scale(1.12, 0.56, 0.54);
  const shoulders = new THREE.Mesh(shouldersGeo, shirtMat);
  shoulders.position.set(0, -1.78, -0.08);
  shoulders.castShadow = true;
  shoulders.receiveShadow = true;
  group.add(shoulders);

  const collarGeo = new THREE.TorusGeometry(0.355, 0.068, 14, 36);
  const collar = new THREE.Mesh(collarGeo, shirtMat);
  collar.position.set(0, -1.27, -0.08);
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  group.position.set(0, 0.52, 0);
  return { group, headMesh, headWire, lipMat, hairMat, browMat, shirtMat, eyeMat };
}

/**
 * Generates a realistic sculpted human hand (rounded palm, thumb pad, tapered fingers, nails).
 */
export function buildDemoHand(side, materials) {
  const hand = new THREE.Group();
  hand.name = side === 'left' ? 'DemoHandLeft' : 'DemoHandRight';

  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xeed3c5,
    roughness: 0.25,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18
  });

  // Rounded palm
  const palmGeo = new THREE.SphereGeometry(0.28, 24, 24);
  palmGeo.scale(0.84, 0.96, 0.3);
  const palm = new THREE.Mesh(palmGeo, materials.skin);
  palm.castShadow = true;
  palm.receiveShadow = true;
  hand.add(palm);

  // Thumb mound (thenar eminence)
  const moundGeo = new THREE.SphereGeometry(0.125, 16, 16);
  moundGeo.scale(0.88, 1.2, 0.65);
  const mound = new THREE.Mesh(moundGeo, materials.skin);
  mound.position.set(side === 'left' ? 0.13 : -0.13, -0.06, 0.045);
  hand.add(mound);

  // Forearm wrist stump
  const wristGeo = new THREE.CylinderGeometry(0.145, 0.16, 0.38, 20);
  wristGeo.scale(1, 1, 0.68);
  const wrist = new THREE.Mesh(wristGeo, materials.skin);
  wrist.position.set(0, -0.34, 0);
  hand.add(wrist);

  const fingers = [];
  const s = side === 'left' ? 1 : -1;
  const fingerDefs = [
    { name: 'thumb', x: s * 0.22, y: -0.04, rotZ: -s * 0.68, lens: [0.15, 0.13, 0.1], radii: [0.052, 0.046, 0.04] },
    { name: 'index', x: s * 0.15, y: 0.21, rotZ: -s * 0.07, lens: [0.17, 0.13, 0.1], radii: [0.042, 0.037, 0.032] },
    { name: 'middle', x: s * 0.045, y: 0.24, rotZ: 0, lens: [0.195, 0.15, 0.11], radii: [0.044, 0.039, 0.033] },
    { name: 'ring', x: -s * 0.06, y: 0.22, rotZ: s * 0.06, lens: [0.175, 0.135, 0.1], radii: [0.041, 0.036, 0.031] },
    { name: 'pinky', x: -s * 0.155, y: 0.175, rotZ: s * 0.13, lens: [0.13, 0.105, 0.085], radii: [0.035, 0.031, 0.027] }
  ];

  for (const def of fingerDefs) {
    const basePivot = new THREE.Group();
    basePivot.position.set(def.x, def.y, 0);
    basePivot.rotation.z = def.rotZ;
    hand.add(basePivot);

    const pivots = [];
    let parent = basePivot;

    def.lens.forEach((len, idx) => {
      const rBot = def.radii[idx];
      const rTop = def.radii[idx] * 0.88;

      const joint = new THREE.Mesh(new THREE.SphereGeometry(rBot * 0.96, 12, 12), materials.skin);
      parent.add(joint);

      const segGeo = new THREE.CylinderGeometry(rTop, rBot, len, 14);
      const seg = new THREE.Mesh(segGeo, materials.skin);
      seg.position.y = len / 2;
      seg.castShadow = true;
      parent.add(seg);

      const nextPivot = new THREE.Group();
      nextPivot.position.y = len;
      parent.add(nextPivot);
      pivots.push(parent);
      parent = nextPivot;
    });

    const tipR = def.radii[2] * 0.86;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(tipR, 12, 12), materials.skin);
    parent.add(tip);

    // Subtle fingernail
    const nailGeo = new THREE.SphereGeometry(tipR * 0.72, 10, 10);
    nailGeo.scale(0.82, 1.05, 0.25);
    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.position.set(0, 0.005, tipR * 0.72);
    parent.add(nail);

    fingers.push({ pivots, phase: Math.random() * Math.PI * 2 });
  }

  hand.position.set(side === 'left' ? -1.16 : 1.16, -0.48, 0.42);
  hand.rotation.y = side === 'left' ? 0.32 : -0.32;
  return { hand, fingers };
}
