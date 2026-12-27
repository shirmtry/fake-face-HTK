import * as THREE from 'three';

/**
 * Creates a realistic portrait photography studio environment around the face bust:
 * - Seamless curved gradient backdrop
 * - Grounded brushed stone/slate pedestal with warm rim trim
 * - Subtle studio softbox halo behind the portrait
 * - Warm atmospheric dust motes
 * - 3 lighting presets: studio | golden | cinema
 */
export function buildStudioEnvironment(scene) {
  const envGroup = new THREE.Group();
  envGroup.name = 'PortraitStudioEnv';
  scene.add(envGroup);

  // Seamless curved backdrop canvas texture
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 1024;
  bgCanvas.height = 1024;
  const bgCtx = bgCanvas.getContext('2d');
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;

  function paintBackdrop(inner, mid, outer) {
    const g = bgCtx.createRadialGradient(512, 430, 80, 512, 512, 620);
    g.addColorStop(0, inner);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, outer);
    bgCtx.fillStyle = g;
    bgCtx.fillRect(0, 0, 1024, 1024);
    bgTex.needsUpdate = true;
  }

  const backdropGeo = new THREE.SphereGeometry(22, 32, 24);
  const backdropMat = new THREE.MeshBasicMaterial({
    map: bgTex,
    side: THREE.BackSide,
    depthWrite: false
  });
  const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
  envGroup.add(backdrop);

  // Studio floor plane
  const floorGeo = new THREE.CircleGeometry(14, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e222b,
    roughness: 0.72,
    metalness: 0.08
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.56;
  floor.receiveShadow = true;
  envGroup.add(floor);

  // Subtle sculpted pedestal plinth seated cleanly under the bust shoulders
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x262a33,
    roughness: 0.55,
    metalness: 0.16
  });
  const plinthGeo = new THREE.CylinderGeometry(1.18, 1.28, 0.42, 48);
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.set(0, -1.36, -0.08);
  plinth.receiveShadow = true;
  envGroup.add(plinth);

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc9a97e,
    roughness: 0.3,
    metalness: 0.85
  });
  const trimGeo = new THREE.TorusGeometry(1.19, 0.012, 12, 64);
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.set(0, -1.15, -0.08);
  envGroup.add(trim);

  // Soft portrait framing arch / backlight halo behind the head
  const archMat = new THREE.MeshBasicMaterial({
    color: 0xfff0df,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide
  });
  const archGeo = new THREE.RingGeometry(1.52, 1.56, 64);
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.position.set(0, 0.48, -1.45);
  envGroup.add(arch);

  const softGlowCanvas = document.createElement('canvas');
  softGlowCanvas.width = 512;
  softGlowCanvas.height = 512;
  const sgCtx = softGlowCanvas.getContext('2d');
  const sgGrad = sgCtx.createRadialGradient(256, 256, 20, 256, 256, 250);
  sgGrad.addColorStop(0, 'rgba(255, 232, 205, 0.36)');
  sgGrad.addColorStop(0.45, 'rgba(255, 220, 185, 0.12)');
  sgGrad.addColorStop(1, 'rgba(255, 220, 185, 0)');
  sgCtx.fillStyle = sgGrad;
  sgCtx.fillRect(0, 0, 512, 512);
  const softGlowTex = new THREE.CanvasTexture(softGlowCanvas);
  const softGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({
      map: softGlowTex,
      transparent: true,
      depthWrite: false
    })
  );
  softGlow.position.set(0, 0.45, -2.35);
  envGroup.add(softGlow);

  // Subtle floating studio dust motes
  const moteCount = 120;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 9;
    motePos[i * 3 + 1] = Math.random() * 5 - 1.2;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffe8cc,
    size: 0.025,
    transparent: true,
    opacity: 0.32
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  envGroup.add(motes);

  // 3-Point Portrait Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff5eb, 0x262d3d, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.35);
  keyLight.position.set(2.8, 3.6, 3.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xc8dcf8, 0.95);
  fillLight.position.set(-3.8, 1.4, 2.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffdcb0, 1.35);
  rimLight.position.set(-1.5, 2.6, -3.5);
  scene.add(rimLight);

  const PRESETS = {
    studio: {
      bg: ['#3e4452', '#262b36', '#14171f'],
      fog: 0x1e222b,
      floor: 0x1f232c,
      hemiSky: 0xfff5eb,
      hemiGround: 0x262d3d,
      key: [0xfff1e0, 2.35],
      fill: [0xc8dcf8, 0.95],
      rim: [0xffdcb0, 1.35],
      archOpacity: 0.16,
      moteColor: 0xffe8cc
    },
    golden: {
      bg: ['#5c4338', '#332420', '#181110'],
      fog: 0x2b1e1b,
      floor: 0x2a1f1b,
      hemiSky: 0xffd7b0,
      hemiGround: 0x332018,
      key: [0xffba75, 2.75],
      fill: [0x8ea9d4, 0.72],
      rim: [0xff9e54, 1.9],
      archOpacity: 0.22,
      moteColor: 0xffd2a0
    },
    cinema: {
      bg: ['#223045', '#121926', '#090c14'],
      fog: 0x101622,
      floor: 0x111621,
      hemiSky: 0xbcd4f5,
      hemiGround: 0x1a1520,
      key: [0xffdec0, 2.1],
      fill: [0x5886c4, 1.25],
      rim: [0x7eb8ff, 1.7],
      archOpacity: 0.14,
      moteColor: 0xc8e0ff
    }
  };

  function applyLightingPreset(name) {
    const p = PRESETS[name] || PRESETS.studio;
    paintBackdrop(p.bg[0], p.bg[1], p.bg[2]);
    scene.fog.color.setHex(p.fog);
    floorMat.color.setHex(p.floor);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    keyLight.color.setHex(p.key[0]);
    keyLight.intensity = p.key[1];
    fillLight.color.setHex(p.fill[0]);
    fillLight.intensity = p.fill[1];
    rimLight.color.setHex(p.rim[0]);
    rimLight.intensity = p.rim[1];
    archMat.opacity = p.archOpacity;
    moteMat.color.setHex(p.moteColor);
  }

  applyLightingPreset('studio');

  return {
    envGroup,
    motes,
    arch,
    applyLightingPreset
  };
}
