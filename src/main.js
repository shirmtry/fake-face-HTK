import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { FaceLandmarker, HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { createSkinTextures, buildDemoFaceGroup, buildDemoHand } from './demoGeometry.js';
import { buildStudioEnvironment } from './studioScene.js';

// ---------- DOM ----------
const canvas = document.getElementById('three-canvas');
const video = document.getElementById('webcam');
const overlayCanvas = document.getElementById('overlay-canvas');
const overlayCtx = overlayCanvas.getContext('2d');
const pipEl = document.getElementById('camera-pip');
const pipPlaceholder = document.getElementById('pip-placeholder');
const pipStatus = document.getElementById('pip-status');
const modeBadge = document.getElementById('mode-badge');
const modeText = document.getElementById('mode-text');
const fpsBadge = document.getElementById('fps-badge');
const statFace = document.getElementById('stat-face');
const statHands = document.getElementById('stat-hands');
const statMsg = document.getElementById('stat-msg');
const toastEl = document.getElementById('toast');

const btnCamera = document.getElementById('btn-camera');
const btnCameraLabel = document.getElementById('btn-camera-label');
const btnDemo = document.getElementById('btn-demo');
const btnFreeze = document.getElementById('btn-freeze');
const btnResetCam = document.getElementById('btn-reset-cam');
const btnExportGlb = document.getElementById('btn-export-glb');
const btnExportPng = document.getElementById('btn-export-png');
const btnTogglePip = document.getElementById('btn-toggle-pip');

const toggleFace = document.getElementById('toggle-face');
const toggleHands = document.getElementById('toggle-hands');
const toggleMirror = document.getElementById('toggle-mirror');
const toggleEnv = document.getElementById('toggle-env');

// ---------- State ----------
const state = {
  mode: 'demo', // 'demo' | 'live' | 'frozen'
  style: 'realistic', // 'realistic' | 'marble' | 'metal' | 'wireframe'
  lighting: 'studio', // 'studio' | 'golden' | 'cinema'
  showFace: true,
  showHands: true,
  mirror: true,
  showEnv: true,
  cameraActive: false,
  visionReady: false,
  loadingVision: false
};

let faceLandmarker = null;
let handLandmarker = null;
let stream = null;
let videoTexture = null;
let lastVideoTime = -1;

// ---------- Three.js Renderer & Scene ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1e222b, 0.048);

// Realistic soft studio reflections via RoomEnvironment
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 100);
const DEFAULT_CAM_POS = new THREE.Vector3(0.25, 0.36, 5.05);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 0.12, 0);
controls.minDistance = 1.3;
controls.maxDistance = 11;
controls.maxPolarAngle = Math.PI * 0.56;

// Build Portrait Studio Environment
const studio = buildStudioEnvironment(scene);

// Procedural human skin textures
const skinTex = createSkinTextures();

// Shared Materials
const materials = {
  skin: new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: skinTex.map,
    bumpMap: skinTex.bumpMap,
    bumpScale: 0.008,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xf4b6a0),
    side: THREE.FrontSide
  }),
  liveFace: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.0,
    side: THREE.DoubleSide
  }),
  wire: new THREE.MeshBasicMaterial({
    color: 0xe0b37e,
    wireframe: true,
    transparent: true,
    opacity: 0.48
  }),
  line: new THREE.LineBasicMaterial({
    color: 0xe0b37e,
    transparent: true,
    opacity: 0.65
  })
};

// Root container for exportable 3D models
const modelRoot = new THREE.Group();
modelRoot.name = 'PortraitRoot';
scene.add(modelRoot);

// ---------- Demo Bust & Hands ----------
const demoGroup = new THREE.Group();
demoGroup.name = 'DemoPortraitGroup';
modelRoot.add(demoGroup);

const demoFace = buildDemoFaceGroup(materials);
const demoLeftHand = buildDemoHand('left', materials);
const demoRightHand = buildDemoHand('right', materials);
demoGroup.add(demoFace.group, demoLeftHand.hand, demoRightHand.hand);

// ---------- Live Tracked Face & Hands ----------
const liveGroup = new THREE.Group();
liveGroup.name = 'LivePortraitGroup';
liveGroup.visible = false;
modelRoot.add(liveGroup);

const FACE_COUNT = 478;
const faceLivePositions = new Float32Array(FACE_COUNT * 3);
const faceLiveUVs = new Float32Array(FACE_COUNT * 2);
const faceLiveGeo = new THREE.BufferGeometry();
faceLiveGeo.setAttribute('position', new THREE.BufferAttribute(faceLivePositions, 3));
faceLiveGeo.setAttribute('uv', new THREE.BufferAttribute(faceLiveUVs, 2));

const liveFaceGroup = new THREE.Group();
liveFaceGroup.name = 'LiveFace';
liveGroup.add(liveFaceGroup);

const liveFaceMesh = new THREE.Mesh(faceLiveGeo, materials.liveFace);
liveFaceMesh.castShadow = true;
const liveFaceWire = new THREE.LineSegments(new THREE.BufferGeometry(), materials.line);
liveFaceWire.visible = false;
liveFaceGroup.add(liveFaceMesh, liveFaceWire);
liveFaceGroup.visible = false;

let faceTopologyReady = false;
function setupFaceTopology() {
  if (faceTopologyReady) return;
  const tess = FaceLandmarker.FACE_LANDMARKS_TESSELATION;
  if (!tess || !tess.length) return;

  // Wireframe edges
  const lineIndices = new Uint16Array(tess.length * 2);
  for (let i = 0; i < tess.length; i++) {
    lineIndices[i * 2] = tess[i].start;
    lineIndices[i * 2 + 1] = tess[i].end;
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', faceLiveGeo.attributes.position);
  lineGeo.setIndex(new THREE.BufferAttribute(lineIndices, 1));
  liveFaceWire.geometry.dispose();
  liveFaceWire.geometry = lineGeo;

  // Build triangles from adjacency
  const adj = new Map();
  for (const edge of tess) {
    if (!adj.has(edge.start)) adj.set(edge.start, new Set());
    if (!adj.has(edge.end)) adj.set(edge.end, new Set());
    adj.get(edge.start).add(edge.end);
    adj.get(edge.end).add(edge.start);
  }
  const triSet = new Set();
  const triIndices = [];
  for (const [a, neighbors] of adj.entries()) {
    const nArr = Array.from(neighbors);
    for (let i = 0; i < nArr.length; i++) {
      const b = nArr[i];
      if (b <= a) continue;
      const bNeighbors = adj.get(b);
      for (let j = i + 1; j < nArr.length; j++) {
        const c = nArr[j];
        if (c <= b) continue;
        if (bNeighbors && bNeighbors.has(c)) {
          const key = `${a},${b},${c}`;
          if (!triSet.has(key)) {
            triSet.add(key);
            triIndices.push(a, b, c);
          }
        }
      }
    }
  }
  faceLiveGeo.setIndex(triIndices);
  faceTopologyReady = true;
}

// Live Hands (21 joints + rounded skin bones + palm mesh)
const HAND_BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
];

const handRigs = [];
function createHandRig(idx) {
  const group = new THREE.Group();
  group.name = `LiveHand_${idx}`;
  group.visible = false;

  const joints = [];
  for (let i = 0; i < 21; i++) {
    const r = i === 0 ? 0.068 : i % 4 === 0 ? 0.03 : 0.038;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), materials.skin);
    sphere.castShadow = true;
    group.add(sphere);
    joints.push(sphere);
  }

  const boneGeo = new THREE.CylinderGeometry(0.03, 0.036, 1, 12);
  const bones = [];
  for (let i = 0; i < HAND_BONES.length; i++) {
    const cyl = new THREE.Mesh(boneGeo, materials.skin);
    cyl.castShadow = true;
    group.add(cyl);
    bones.push(cyl);
  }

  const palmGeo = new THREE.BufferGeometry();
  const palmPos = new Float32Array(18 * 3);
  palmGeo.setAttribute('position', new THREE.BufferAttribute(palmPos, 3));
  const palmMesh = new THREE.Mesh(palmGeo, materials.skin);
  palmMesh.castShadow = true;
  group.add(palmMesh);

  liveGroup.add(group);
  return { group, joints, bones, palmMesh, palmPos };
}
handRigs.push(createHandRig(0), createHandRig(1));

// ---------- Style & Material Presets ----------
function applyStyle(styleName) {
  state.style = styleName;
  document.querySelectorAll('#style-chips .chip').forEach((el) => {
    el.classList.toggle('active', el.dataset.style === styleName);
  });

  if (styleName === 'realistic') {
    materials.skin.map = skinTex.map;
    materials.skin.color.setHex(0xffffff);
    materials.skin.roughness = 0.52;
    materials.skin.metalness = 0.0;
    materials.skin.wireframe = false;
    materials.skin.needsUpdate = true;

    demoFace.headWire.visible = false;
    demoFace.lipMat.color.setHex(0xb96c62);
    demoFace.hairMat.color.setHex(0x1e1815);
    demoFace.browMat.color.setHex(0x241c17);
    demoFace.shirtMat.color.setHex(0x1a1f28);

    liveFaceMesh.visible = true;
    liveFaceWire.visible = false;
    if (videoTexture) {
      materials.liveFace.map = videoTexture;
      materials.liveFace.color.setHex(0xffffff);
      materials.liveFace.roughness = 0.58;
      materials.liveFace.metalness = 0.0;
      materials.liveFace.needsUpdate = true;
    }
  } else if (styleName === 'marble') {
    materials.skin.map = null;
    materials.skin.color.setHex(0xe8e2d9);
    materials.skin.roughness = 0.38;
    materials.skin.metalness = 0.02;
    materials.skin.wireframe = false;
    materials.skin.needsUpdate = true;

    demoFace.headWire.visible = false;
    demoFace.lipMat.color.setHex(0xe1dad0);
    demoFace.hairMat.color.setHex(0xd6cfc5);
    demoFace.browMat.color.setHex(0xd0c9bf);
    demoFace.shirtMat.color.setHex(0xc8c0b4);

    materials.liveFace.map = null;
    materials.liveFace.color.setHex(0xe8e2d9);
    materials.liveFace.roughness = 0.38;
    materials.liveFace.metalness = 0.02;
    materials.liveFace.needsUpdate = true;
    liveFaceMesh.visible = true;
    liveFaceWire.visible = false;
  } else if (styleName === 'metal') {
    materials.skin.map = null;
    materials.skin.color.setHex(0xc9b196);
    materials.skin.roughness = 0.24;
    materials.skin.metalness = 0.88;
    materials.skin.wireframe = false;
    materials.skin.needsUpdate = true;

    demoFace.headWire.visible = false;
    demoFace.lipMat.color.setHex(0xb89b7e);
    demoFace.hairMat.color.setHex(0x6e6053);
    demoFace.browMat.color.setHex(0x5c5045);
    demoFace.shirtMat.color.setHex(0x3a3530);

    materials.liveFace.map = null;
    materials.liveFace.color.setHex(0xc9b196);
    materials.liveFace.roughness = 0.24;
    materials.liveFace.metalness = 0.88;
    materials.liveFace.needsUpdate = true;
    liveFaceMesh.visible = true;
    liveFaceWire.visible = false;
  } else if (styleName === 'wireframe') {
    materials.skin.map = null;
    materials.skin.color.setHex(0x9a8f82);
    materials.skin.roughness = 0.6;
    materials.skin.metalness = 0.1;
    materials.skin.wireframe = true;
    materials.skin.needsUpdate = true;

    demoFace.headWire.visible = true;
    liveFaceMesh.visible = false;
    liveFaceWire.visible = true;
  }
}

applyStyle('realistic');

// ---------- UI Helpers ----------
let toastTimer = null;
function showToast(msg, ms = 3200) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  if (ms > 0) {
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }
}

function updateModeUI() {
  modeBadge.classList.remove('live', 'frozen');
  if (state.mode === 'live') {
    modeBadge.classList.add('live');
    modeText.textContent = 'Đang quét mặt thật (Live)';
    demoGroup.visible = false;
    liveGroup.visible = true;
    btnFreeze.textContent = 'Đóng băng 3D';
    btnFreeze.classList.remove('active');
  } else if (state.mode === 'frozen') {
    modeBadge.classList.add('frozen');
    modeText.textContent = 'Đã đóng băng mẫu 3D';
    btnFreeze.textContent = 'Quét tiếp (Live)';
    btnFreeze.classList.add('active');
  } else {
    modeText.textContent = 'Chân dung mẫu 3D';
    demoGroup.visible = true;
    liveGroup.visible = false;
    btnFreeze.textContent = 'Đóng băng 3D';
    btnFreeze.classList.remove('active');
    statFace.textContent = 'Chân dung mẫu';
    statHands.textContent = '2 bàn tay mẫu';
  }
}

// ---------- MediaPipe Init ----------
async function initVisionModels() {
  if (state.visionReady) return true;
  if (state.loadingVision) return false;
  state.loadingVision = true;
  showToast('Đang tải AI quét mặt & tay thật (MediaPipe)...', 0);
  statMsg.textContent = 'Đang tải model AI lần đầu...';

  try {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numFaces: 1
    });

    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 2
    });

    setupFaceTopology();
    state.visionReady = true;
    state.loadingVision = false;
    showToast('Sẵn sàng! Đưa mặt & bàn tay vào camera để áp trực tiếp lên 3D.', 3400);
    return true;
  } catch (err) {
    console.error('MediaPipe load error:', err);
    state.loadingVision = false;
    showToast('Lỗi tải AI: ' + err.message, 5000);
    return false;
  }
}

// ---------- Camera Control ----------
async function startCamera() {
  if (state.cameraActive) {
    stopCamera();
    return;
  }

  try {
    showToast('Đang xin quyền bật Camera...', 0);
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
      audio: false
    });
    video.srcObject = stream;
    await video.play();

    // Create live VideoTexture mapped onto the 478-point 3D face mesh
    videoTexture = new THREE.VideoTexture(video);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    if (state.style === 'realistic') {
      materials.liveFace.map = videoTexture;
      materials.liveFace.needsUpdate = true;
    }

    overlayCanvas.width = video.videoWidth || 640;
    overlayCanvas.height = video.videoHeight || 480;
    video.classList.toggle('mirrored', state.mirror);
    overlayCanvas.classList.toggle('mirrored', state.mirror);

    pipPlaceholder.classList.add('hidden');
    pipStatus.textContent = 'CAMERA LIVE';
    state.cameraActive = true;
    btnCameraLabel.textContent = 'Tắt Camera';

    const ok = await initVisionModels();
    if (ok) {
      state.mode = 'live';
      updateModeUI();
      statMsg.textContent = 'Khuôn mặt thật của bạn đang được phủ trực tiếp lên mô hình 3D!';
    }
  } catch (err) {
    console.error('Camera error:', err);
    showToast('Không bật được camera: ' + (err.message || err.name), 5000);
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  if (videoTexture) {
    videoTexture.dispose();
    videoTexture = null;
  }
  video.srcObject = null;
  overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
  pipPlaceholder.classList.remove('hidden');
  pipStatus.textContent = 'CAMERA PREVIEW';
  state.cameraActive = false;
  btnCameraLabel.textContent = 'Bật Camera Quét Mặt Thật';
  state.mode = 'demo';
  updateModeUI();
}

// ---------- Coordinate Mapping ----------
function mapLandmarkToWorld(lm, scaleX = 4.2, scaleY = 3.15, scaleZ = 3.6) {
  const nx = state.mirror ? 1 - lm.x : lm.x;
  return new THREE.Vector3(
    (nx - 0.5) * scaleX,
    -(lm.y - 0.5) * scaleY + 0.35,
    -lm.z * scaleZ
  );
}

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function updateHandRig(rig, landmarks) {
  rig.group.visible = true;
  const pts = landmarks.map((lm) => mapLandmarkToWorld(lm, 4.2, 3.15, 3.8));

  for (let i = 0; i < 21; i++) {
    rig.joints[i].position.copy(pts[i]);
  }
  for (let i = 0; i < HAND_BONES.length; i++) {
    const [aIdx, bIdx] = HAND_BONES[i];
    _vA.copy(pts[aIdx]);
    _vB.copy(pts[bIdx]);
    _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
    _dir.subVectors(_vB, _vA);
    const len = _dir.length();
    const bone = rig.bones[i];
    bone.position.copy(_mid);
    bone.scale.set(1, Math.max(len, 0.001), 1);
    bone.quaternion.setFromUnitVectors(_up, _dir.normalize());
  }

  const palmTris = [
    [0, 1, 2], [0, 2, 5], [0, 5, 9],
    [0, 9, 13], [0, 13, 17], [1, 2, 5]
  ];
  const pArr = rig.palmPos;
  let offset = 0;
  for (const [a, b, c] of palmTris) {
    pArr[offset++] = pts[a].x; pArr[offset++] = pts[a].y; pArr[offset++] = pts[a].z;
    pArr[offset++] = pts[b].x; pArr[offset++] = pts[b].y; pArr[offset++] = pts[b].z;
    pArr[offset++] = pts[c].x; pArr[offset++] = pts[c].y; pArr[offset++] = pts[c].z;
  }
  rig.palmMesh.geometry.attributes.position.needsUpdate = true;
  rig.palmMesh.geometry.computeVertexNormals();
}

function draw2DOverlay(faceRes, handRes) {
  const w = overlayCanvas.width;
  const h = overlayCanvas.height;
  overlayCtx.clearRect(0, 0, w, h);
  overlayCtx.strokeStyle = 'rgba(224, 179, 126, 0.78)';
  overlayCtx.fillStyle = 'rgba(224, 179, 126, 0.85)';

  if (handRes?.landmarks?.length) {
    overlayCtx.lineWidth = 2;
    for (const hLm of handRes.landmarks) {
      for (const [a, b] of HAND_BONES) {
        overlayCtx.beginPath();
        overlayCtx.moveTo(hLm[a].x * w, hLm[a].y * h);
        overlayCtx.lineTo(hLm[b].x * w, hLm[b].y * h);
        overlayCtx.stroke();
      }
      for (const p of hLm) {
        overlayCtx.beginPath();
        overlayCtx.arc(p.x * w, p.y * h, 2.8, 0, Math.PI * 2);
        overlayCtx.fill();
      }
    }
  }
}

// ---------- Export ----------
function exportGLB() {
  const exporter = new GLTFExporter();
  const target = state.mode === 'demo' ? demoGroup : liveGroup;
  showToast('Đang xuất file 3D .GLB...', 0);
  exporter.parse(
    target,
    (result) => {
      const blob = new Blob([result], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chan-dung-3d-${Date.now()}.glb`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã xuất file .GLB thành công!', 2800);
    },
    (err) => {
      console.error(err);
      showToast('Lỗi xuất .GLB: ' + err.message, 4000);
    },
    { binary: true }
  );
}

function exportPNG() {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `chan-dung-3d-${Date.now()}.png`;
  a.click();
  showToast('Đã chụp ảnh chân dung 3D (.PNG)!', 2400);
}

// ---------- Events ----------
btnCamera.addEventListener('click', startCamera);
btnDemo.addEventListener('click', () => {
  if (state.cameraActive) stopCamera();
  else {
    state.mode = 'demo';
    updateModeUI();
  }
});

btnFreeze.addEventListener('click', () => {
  if (state.mode === 'live') {
    state.mode = 'frozen';
    updateModeUI();
    showToast('Đã đóng băng mẫu 3D! Kéo chuột để xoay 360°.', 3000);
  } else if (state.mode === 'frozen') {
    state.mode = state.cameraActive ? 'live' : 'demo';
    updateModeUI();
  } else {
    showToast('Hãy bật Camera để chụp mặt thật của bạn!', 2600);
  }
});

btnResetCam.addEventListener('click', () => {
  camera.position.copy(DEFAULT_CAM_POS);
  controls.target.set(0, 0.12, 0);
  controls.update();
});

btnExportGlb.addEventListener('click', exportGLB);
btnExportPng.addEventListener('click', exportPNG);

btnTogglePip.addEventListener('click', () => {
  pipEl.classList.toggle('collapsed');
  btnTogglePip.textContent = pipEl.classList.contains('collapsed') ? '+' : '—';
});

toggleFace.addEventListener('change', (e) => {
  state.showFace = e.target.checked;
  demoFace.group.visible = state.showFace;
  liveFaceGroup.visible = state.showFace && state.mode !== 'demo';
});

toggleHands.addEventListener('change', (e) => {
  state.showHands = e.target.checked;
  demoLeftHand.hand.visible = state.showHands;
  demoRightHand.hand.visible = state.showHands;
  handRigs.forEach((r) => {
    if (!state.showHands) r.group.visible = false;
  });
});

toggleMirror.addEventListener('change', (e) => {
  state.mirror = e.target.checked;
  video.classList.toggle('mirrored', state.mirror);
  overlayCanvas.classList.toggle('mirrored', state.mirror);
});

toggleEnv.addEventListener('change', (e) => {
  state.showEnv = e.target.checked;
  studio.envGroup.visible = state.showEnv;
});

document.querySelectorAll('#style-chips .chip').forEach((el) => {
  el.addEventListener('click', () => applyStyle(el.dataset.style));
});

document.querySelectorAll('#lighting-chips .chip').forEach((el) => {
  el.addEventListener('click', () => {
    const preset = el.dataset.light;
    state.lighting = preset;
    studio.applyLightingPreset(preset);
    document.querySelectorAll('#lighting-chips .chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.light === preset);
    });
  });
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Render Loop ----------
const clock = new THREE.Clock();
let frameCount = 0;
let fpsLastTime = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // Gentle studio dust motes drift
  studio.motes.rotation.y = t * 0.015;

  // Natural breathing & alive idle motion for demo bust
  if (state.mode === 'demo') {
    demoFace.group.rotation.y = Math.sin(t * 0.45) * 0.14;
    demoFace.group.rotation.x = Math.sin(t * 0.35) * 0.035;
    demoFace.group.position.y = 0.52 + Math.sin(t * 1.1) * 0.018;

    [demoLeftHand, demoRightHand].forEach((rig, sIdx) => {
      const sign = sIdx === 0 ? -1 : 1;
      rig.hand.position.y = -0.48 + Math.sin(t * 1.15 + sIdx * 1.1) * 0.04;
      rig.hand.rotation.y = sign * (0.34 + Math.sin(t * 0.55) * 0.08);
      rig.fingers.forEach((f, fIdx) => {
        const curl = (Math.sin(t * 1.3 + f.phase + fIdx * 0.25) * 0.5 + 0.5) * 0.32;
        f.pivots.forEach((p, idx) => {
          p.rotation.x = curl * (idx === 0 ? 0.45 : 0.8);
        });
      });
    });
  }

  // Live MediaPipe tracking + direct video texture projection
  if (state.mode === 'live' && state.cameraActive && state.visionReady && video.readyState >= 2) {
    const now = performance.now();
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const faceRes = faceLandmarker.detectForVideo(video, now);
      const handRes = handLandmarker.detectForVideo(video, now);

      draw2DOverlay(faceRes, handRes);

      if (state.showFace && faceRes.faceLandmarks && faceRes.faceLandmarks.length > 0) {
        const lm = faceRes.faceLandmarks[0];
        const posAttr = faceLiveGeo.attributes.position;
        const uvAttr = faceLiveGeo.attributes.uv;
        for (let i = 0; i < Math.min(lm.length, FACE_COUNT); i++) {
          const v = mapLandmarkToWorld(lm[i], 4.2, 3.15, 3.6);
          posAttr.setXYZ(i, v.x, v.y, v.z);
          // Map exact webcam UV directly onto the 3D face mesh
          uvAttr.setXY(i, lm[i].x, 1 - lm[i].y);
        }
        posAttr.needsUpdate = true;
        uvAttr.needsUpdate = true;
        faceLiveGeo.computeVertexNormals();
        liveFaceGroup.visible = true;
        statFace.textContent = `${lm.length} điểm (Mặt thật)`;
      } else {
        liveFaceGroup.visible = false;
        statFace.textContent = state.showFace ? 'Chưa thấy mặt' : 'Đã ẩn';
      }

      const detectedHands = state.showHands ? handRes.landmarks || [] : [];
      for (let i = 0; i < handRigs.length; i++) {
        if (i < detectedHands.length) {
          updateHandRig(handRigs[i], detectedHands[i]);
        } else {
          handRigs[i].group.visible = false;
        }
      }
      statHands.textContent = state.showHands
        ? detectedHands.length > 0
          ? `${detectedHands.length} tay (${detectedHands.length * 21} khớp)`
          : 'Chưa thấy tay'
        : 'Đã ẩn';
    }
  }

  controls.update();
  renderer.render(scene, camera);

  // FPS counter
  frameCount++;
  const nowMs = performance.now();
  if (nowMs - fpsLastTime >= 600) {
    const fps = Math.round((frameCount * 1000) / (nowMs - fpsLastTime));
    fpsBadge.textContent = `FPS: ${fps}`;
    frameCount = 0;
    fpsLastTime = nowMs;
  }
}

animate();
updateModeUI();
