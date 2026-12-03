import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Generates a subtle procedural matte ABS pebble-grain texture for authentic
 * 1990s retro computer hardware plastic surfaces (SRGB albedo + linear bump).
 */
function createRetroPlasticTextures(maxAnisotropy: number): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;

  // Deterministic pseudo-random helper so surface texture is crisp and consistent
  let seed = 19940815;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (aCtx && bCtx) {
    aCtx.fillStyle = '#C9C7BE';
    aCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 6400; i++) {
      const x = nextRand() * size;
      const y = nextRand() * size;
      const r = 0.5 + nextRand() * 1.1;
      const shade = Math.floor(194 + (nextRand() - 0.5) * 16);
      aCtx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 8})`;
      aCtx.fillRect(x, y, r, r);

      const bumpVal = Math.floor(110 + nextRand() * 38);
      bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
      bCtx.fillRect(x, y, r, r);
    }
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(3, 3);
  albedoMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  bumpMap.anisotropy = maxAnisotropy;

  return { albedoMap, bumpMap };
}

/**
 * Generates a sculpted ergonomic 1990s retro mouse upper shell geometry
 * with rounded front nose, tapered waist, and raised palm crown.
 */
function createSculptedMouseShellGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(1.56, 0.54, 2.52, 28, 12, 36);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const nx = x / 0.78; // -1..1 across width
    const ny = y / 0.27; // -1..1 across height
    const nz = z / 1.26; // -1..1 front (-z) to back (+z)

    // Classic 90s mouse planform silhouette: gently tapered nose, fuller palm heel
    const widthProfile =
      0.86 +
      0.16 * Math.sin((nz + 0.35) * 1.35) -
      0.18 * Math.pow(Math.max(0, -nz), 2.1) -
      0.14 * Math.pow(Math.max(0, nz), 2.3);

    // Round horizontal corners into smooth stadium profile
    const radial = Math.min(1, Math.hypot(nx * 0.92, nz * 0.85));
    const cornerTaper = 1 - 0.14 * Math.pow(radial, 3);

    // Ergonomic arch: low front click slope (-z), crown slightly behind center (+0.22), gentle rear taper
    const archHeight =
      0.72 +
      0.34 * Math.exp(-Math.pow((nz - 0.22) / 0.68, 2)) -
      0.38 * Math.pow(Math.max(0, -nz + 0.1) * 0.95, 1.55) -
      0.22 * Math.pow(Math.max(0, nz - 0.35), 1.8);

    // Transverse dome curvature (higher along spine, rounded flanks)
    const spineDome = Math.max(0.22, 1 - 0.56 * Math.pow(Math.abs(nx), 1.85));

    let outX = x * widthProfile * cornerTaper;
    let outZ = z;

    // Slight front/back rounding in Z
    const endCurve = 1 - 0.1 * Math.pow(Math.abs(nx), 2.2);
    outZ *= endCurve;

    let outY: number;
    if (ny >= 0) {
      outY = 0.04 + ny * 0.56 * archHeight * spineDome;
    } else {
      // Flat underside lip slightly tucked inward
      const tuck = 1 - 0.05 * Math.abs(ny);
      outX *= tuck;
      outY = ny * 0.12;
    }

    // Subtly depress the front center cradle where left/right buttons & scroll wheel sit
    if (ny > 0 && nz < -0.15) {
      const cradleMask = Math.min(1, (-nz - 0.15) * 1.8);
      outY -= cradleMask * 0.065;
    }

    pos.setXYZ(i, outX, outY, outZ);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a contoured left or right retro mouse click paddle with crisp seam gap.
 */
function createClickButtonGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(0.62, 0.13, 0.98, 16, 4, 20);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const lx = x / 0.31; // -1..1 local width
    const ly = y / 0.065; // -1..1 height
    const lz = z / 0.49; // -1..1 front (-z) to rear (+z)

    // Outer edge tapers gracefully into the front mouse nose
    const outerSide = side < 0 ? lx < 0 : lx > 0;
    const outerFactor = outerSide ? Math.abs(lx) : 0;
    const noseCurve =
      lz < 0 ? 1 - 0.24 * Math.pow(-lz, 2.1) * (0.35 + outerFactor * 0.65) : 1;

    const outX = x * noseCurve;

    // Slope forward cleanly and curve softly toward outer shoulder
    const forwardSlope = -lz * 0.085;
    const lateralCurve = outerSide ? -0.045 * Math.pow(outerFactor, 1.9) : 0;
    const bevelTop =
      ly > 0
        ? 0.045 * (1 - 0.35 * Math.pow(Math.abs(lx), 2.4))
        : -0.03;

    const outY = bevelTop + forwardSlope + lateralCurve;

    // Front arc bevel
    const frontArc = lz < -0.55 ? -0.04 * Math.pow((-lz - 0.55) / 0.45, 2) * Math.abs(lx) : 0;
    const outZ = z + (lz < 0 ? frontArc : 0);

    pos.setXYZ(i, outX, outY, outZ);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a rounded stadium chassis base plate geometry using ExtrudeGeometry.
 */
function createChassisBaseGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const w = 0.72;
  const l = 1.18;

  shape.moveTo(0, -l);
  shape.bezierCurveTo(w * 0.72, -l, w, -l * 0.62, w * 0.96, -l * 0.1);
  shape.bezierCurveTo(w * 0.94, l * 0.5, w * 0.78, l, 0, l);
  shape.bezierCurveTo(-w * 0.78, l, -w * 0.94, l * 0.5, -w * 0.96, -l * 0.1);
  shape.bezierCurveTo(-w, -l * 0.62, -w * 0.72, -l, 0, -l);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 24,
  });

  // Orient shape on XZ plane, bottom centered
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

const RetroMouseScene: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL cleanly from GPU renderer string
    const isSoftwareGl = (() => {
      const testCanvas = document.createElement('canvas');
      const gl2 = testCanvas.getContext('webgl2');
      if (!gl2) return true;
      const ext = gl2.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl2.RENDERER;
      const gpu = String(gl2.getParameter(param) || '');
      gl2.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(window.innerWidth, 320);
    const height = Math.max(window.innerHeight, 320);
    const isMobile = width < 1024;
    const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl && !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.25, isMobile ? 10.6 : 8.8);

    // Studio Environment Reflections (RoomEnvironment + PMREMGenerator)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Balanced 3-Point Warm/Cool Studio Rig + Pointer-Reactive Highlight Light
    const hemiLight = new THREE.HemisphereLight(0xf7f3e9, 0x262936, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.2);
    keyLight.position.set(4.5, 6.8, 5.8);
    if (renderer.shadowMap.enabled) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88aaff, 1.35);
    rimLight.position.set(-5.5, 3.2, -5.2);
    scene.add(rimLight);

    const cursorLight = new THREE.PointLight(0xffe58a, 2.8, 22);
    cursorLight.position.set(2.2, 2.8, 5.2);
    scene.add(cursorLight);

    if (!isSoftwareGl && !isMobile) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.4, 5.5, 3.8);
      softbox.position.set(3.2, 4.2, 4.4);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    // Separate Parent -> Child Transform Hierarchy:
    // scrollRig (GSAP ScrollTrigger) -> mouseRig (Damped Pointer Tracking) -> mouseModel (9-Part Retro Hardware)
    const scrollRig = new THREE.Group();
    const mouseRig = new THREE.Group();
    const mouseModel = new THREE.Group();
    scrollRig.add(mouseRig);
    mouseRig.add(mouseModel);
    scene.add(scrollRig);

    // Procedural Textures & Realistic Retro Hardware Materials
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const { albedoMap, bumpMap } = createRetroPlasticTextures(maxAnisotropy);

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C5C3BA'),
      map: albedoMap,
      bumpMap,
      bumpScale: 0.004,
      roughness: 0.48,
      metalness: 0.06,
      clearcoat: 0.24,
      clearcoatRoughness: 0.42,
      reflectivity: 0.55,
    });

    const buttonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#CECCC3'),
      map: albedoMap,
      bumpMap,
      bumpScale: 0.003,
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.3,
      clearcoatRoughness: 0.36,
      reflectivity: 0.6,
    });

    const chassisDarkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2A2D34'),
      roughness: 0.68,
      metalness: 0.12,
    });

    const wheelWellMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2F333B'),
      roughness: 0.72,
      metalness: 0.08,
    });

    const wheelRubberMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1C1E24'),
      roughness: 0.84,
      metalness: 0.04,
    });

    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B8BCC4'),
      roughness: 0.22,
      metalness: 0.88,
    });

    const skatePadMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#171923'),
      roughness: 0.4,
      metalness: 0.08,
    });

    const specPlateMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B5B3AA'),
      roughness: 0.62,
      metalness: 0.14,
    });

    // 1. Dark Base Chassis
    const chassisMesh = new THREE.Mesh(
      createChassisBaseGeometry(),
      chassisDarkMat,
    );
    chassisMesh.position.set(0, -0.1, 0.02);
    chassisMesh.castShadow = renderer.shadowMap.enabled;
    chassisMesh.receiveShadow = renderer.shadowMap.enabled;
    mouseModel.add(chassisMesh);

    // 2. Sculpted Putty-Grey Upper Shell
    const shellMesh = new THREE.Mesh(
      createSculptedMouseShellGeometry(),
      shellMat,
    );
    shellMesh.position.set(0, -0.01, 0.02);
    shellMesh.castShadow = renderer.shadowMap.enabled;
    shellMesh.receiveShadow = renderer.shadowMap.enabled;
    mouseModel.add(shellMesh);

    // 3. Recessed Side Seam Trim Band
    const seamMesh = new THREE.Mesh(
      createChassisBaseGeometry(),
      chassisDarkMat,
    );
    seamMesh.scale.set(1.01, 0.22, 1.01);
    seamMesh.position.set(0, -0.01, 0.02);
    mouseModel.add(seamMesh);

    // 4. Left Main Click Button (with subtle crisp seam)
    const leftButtonMesh = new THREE.Mesh(
      createClickButtonGeometry(-1),
      buttonMat,
    );
    leftButtonMesh.position.set(-0.37, 0.24, -0.71);
    leftButtonMesh.castShadow = renderer.shadowMap.enabled;
    leftButtonMesh.receiveShadow = renderer.shadowMap.enabled;
    mouseModel.add(leftButtonMesh);

    // 5. Right Main Click Button
    const rightButtonMesh = new THREE.Mesh(
      createClickButtonGeometry(1),
      buttonMat,
    );
    rightButtonMesh.position.set(0.37, 0.24, -0.71);
    rightButtonMesh.castShadow = renderer.shadowMap.enabled;
    rightButtonMesh.receiveShadow = renderer.shadowMap.enabled;
    mouseModel.add(rightButtonMesh);

    // 6. Center Scroll Wheel Housing Well
    const wheelWellGeo = new THREE.BoxGeometry(0.18, 0.16, 0.62);
    const wheelWellMesh = new THREE.Mesh(wheelWellGeo, wheelWellMat);
    wheelWellMesh.position.set(0, 0.2, -0.68);
    mouseModel.add(wheelWellMesh);

    // 7. Grooved Central Scroll Wheel + Steel Axle Pins
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 0.28, -0.69);

    const wheelCoreGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.11, 28);
    wheelCoreGeo.rotateZ(Math.PI / 2);
    const wheelCoreMesh = new THREE.Mesh(wheelCoreGeo, wheelRubberMat);
    wheelCoreMesh.castShadow = renderer.shadowMap.enabled;
    wheelGroup.add(wheelCoreMesh);

    // Knurled rubber tread ribs around wheel circumference
    const ribGeo = new THREE.BoxGeometry(0.115, 0.022, 0.026);
    const ribCount = 16;
    for (let r = 0; r < ribCount; r++) {
      const angle = (r / ribCount) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, wheelRubberMat);
      rib.position.set(0, Math.cos(angle) * 0.142, Math.sin(angle) * 0.142);
      rib.rotation.x = angle;
      wheelGroup.add(rib);
    }

    const axleGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.16, 16);
    axleGeo.rotateZ(Math.PI / 2);
    const axleMesh = new THREE.Mesh(axleGeo, brushedSteelMat);
    wheelGroup.add(axleMesh);
    mouseModel.add(wheelGroup);

    // 8. Front Cord Strain-Relief Boot & Short Stylized Retro Cord Stub
    const bootGeo = new THREE.CylinderGeometry(0.065, 0.088, 0.24, 16);
    bootGeo.rotateX(Math.PI / 2);
    const bootMesh = new THREE.Mesh(bootGeo, chassisDarkMat);
    bootMesh.position.set(0, -0.03, -1.32);
    mouseModel.add(bootMesh);

    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.03, -1.42),
      new THREE.Vector3(0.04, -0.05, -1.78),
      new THREE.Vector3(0.24, -0.08, -2.08),
      new THREE.Vector3(0.55, -0.09, -2.2),
    ]);
    const cableGeo = new THREE.TubeGeometry(cableCurve, 24, 0.038, 12, false);
    const cableMesh = new THREE.Mesh(cableGeo, wheelRubberMat);
    cableMesh.castShadow = renderer.shadowMap.enabled;
    mouseModel.add(cableMesh);

    // 9. Underside Mechanical Detail (Retro Ball Cover Ring, Spec Plate, Glide Pads)
    const undersideRingGeo = new THREE.TorusGeometry(0.22, 0.025, 10, 28);
    undersideRingGeo.rotateX(Math.PI / 2);
    const undersideRingMesh = new THREE.Mesh(undersideRingGeo, wheelRubberMat);
    undersideRingMesh.position.set(0, -0.21, 0.18);
    mouseModel.add(undersideRingMesh);

    const specPlateGeo = new THREE.BoxGeometry(0.58, 0.015, 0.34);
    const specPlateMesh = new THREE.Mesh(specPlateGeo, specPlateMat);
    specPlateMesh.position.set(0, -0.208, -0.35);
    mouseModel.add(specPlateMesh);

    const padGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16);
    const padCoords: [number, number][] = [
      [-0.42, -0.78],
      [0.42, -0.78],
      [-0.46, 0.84],
      [0.46, 0.84],
    ];
    for (const [px, pz] of padCoords) {
      const pad = new THREE.Mesh(padGeo, skatePadMat);
      pad.position.set(px, -0.21, pz);
      mouseModel.add(pad);
    }

    // Subtle Soft Ground Shadow Receiver Plane under mouseRig
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 14, 128, 128, 126);
      grad.addColorStop(0, 'rgba(23, 25, 35, 0.28)');
      grad.addColorStop(0.55, 'rgba(23, 25, 35, 0.08)');
      grad.addColorStop(1, 'rgba(23, 25, 35, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 4.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.78, 0);
    mouseRig.add(shadowPlane);

    // Scroll & Resting Choreography State (zero React re-renders)
    const scrollState = {
      x: 1.9,
      y: -0.05,
      z: 0,
      scale: 1.0,
      rx: 0.42,
      ry: -0.58,
      rz: -0.14,
      opacity: 1,
      wheelSpin: 0,
      warmIntensity: 2.8,
    };

    const applyScrollState = () => {
      scrollRig.position.set(scrollState.x, scrollState.y, scrollState.z);
      scrollRig.scale.setScalar(scrollState.scale);
      scrollRig.rotation.set(scrollState.rx, scrollState.ry, scrollState.rz);
      cursorLight.intensity = scrollState.warmIntensity;
      wheelGroup.rotation.x = scrollState.wheelSpin;
      container.style.opacity = String(
        Math.max(0, Math.min(1, scrollState.opacity)),
      );
    };

    let scrollTimeline: gsap.core.Timeline | null = null;

    const buildScrollChoreography = () => {
      scrollTimeline?.kill();
      const vw = window.innerWidth;
      const desktop = vw >= 1024;
      const wide = vw >= 1280;

      // Hero Starting Pose: Centered inside Right Open Staging Frame on Desktop; balanced lower stage on Mobile
      scrollState.x = desktop ? (wide ? 1.88 : 1.56) : 0;
      scrollState.y = desktop ? 0.04 : -1.55;
      scrollState.z = desktop ? 0 : -0.35;
      scrollState.scale = desktop ? (wide ? 1.12 : 0.96) : 0.68;
      scrollState.rx = 0.44;
      scrollState.ry = -0.62;
      scrollState.rz = -0.14;
      scrollState.opacity = 1;
      scrollState.wheelSpin = 0;
      scrollState.warmIntensity = 2.8;
      applyScrollState();

      const mainEl = document.querySelector('main');
      if (!mainEl) return;

      scrollTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: mainEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.1,
          invalidateOnRefresh: true,
        },
        onUpdate: applyScrollState,
      });

      // Stage 1 -> INTRO (#intro): Bold rotation toward viewer right flank
      scrollTimeline.to(scrollState, {
        x: desktop ? 2.15 : 0.9,
        y: desktop ? 0.15 : -1.85,
        z: 0.1,
        scale: desktop ? 0.98 : 0.42,
        rx: 0.68,
        ry: 0.85,
        rz: 0.18,
        opacity: desktop ? 0.96 : 0.35,
        wheelSpin: 2.4,
        warmIntensity: 3.1,
        duration: 1.2,
        ease: 'none',
      });

      // Stage 2 -> SERVICES (#services): Tucks subtly into outer right margin behind z-10 cards
      scrollTimeline.to(scrollState, {
        x: desktop ? 3.55 : 1.15,
        y: desktop ? 1.55 : 1.95,
        z: -0.6,
        scale: desktop ? 0.52 : 0.28,
        rx: -0.35,
        ry: 2.35,
        rz: 0.35,
        opacity: desktop ? 0.72 : 0,
        wheelSpin: 5.2,
        warmIntensity: 2.4,
        duration: 1.6,
        ease: 'none',
      });

      // Stage 3 -> PORTFOLIO (#work): Sweeps cleanly to outer lower-left architectural margin
      scrollTimeline.to(scrollState, {
        x: desktop ? -3.45 : -1.1,
        y: desktop ? -1.45 : 1.95,
        z: -0.3,
        scale: desktop ? 0.56 : 0.28,
        rx: 0.72,
        ry: 3.85,
        rz: -0.45,
        opacity: desktop ? 0.78 : 0,
        wheelSpin: 8.4,
        warmIntensity: 2.9,
        duration: 1.5,
        ease: 'none',
      });

      // Stage 4 -> ABOUT (#about): Right flank balanced studio angle
      scrollTimeline.to(scrollState, {
        x: desktop ? 3.45 : 1.1,
        y: desktop ? 1.35 : 1.95,
        z: -0.2,
        scale: desktop ? 0.58 : 0.28,
        rx: -0.48,
        ry: 5.3,
        rz: 0.28,
        opacity: desktop ? 0.76 : 0,
        wheelSpin: 11.2,
        warmIntensity: 3.3,
        duration: 1.4,
        ease: 'none',
      });

      // Stage 5 -> PROCESS (#process): Smooth glide while rotating to reveal underside hardware
      scrollTimeline.to(scrollState, {
        x: desktop ? 3.55 : -1.0,
        y: desktop ? 1.6 : 1.95,
        z: -0.45,
        scale: desktop ? 0.5 : 0.26,
        rx: 1.15,
        ry: 6.45,
        rz: -0.32,
        opacity: desktop ? 0.68 : 0,
        wheelSpin: 13.8,
        warmIntensity: 2.7,
        duration: 1.2,
        ease: 'none',
      });

      // Stage 6 -> CONTACT & FOOTER (#contact): Fades cleanly clear so Contact form & Footer stay 100% crisp
      scrollTimeline.to(scrollState, {
        x: desktop ? -3.5 : 0.9,
        y: desktop ? -1.75 : 2.1,
        z: -0.6,
        scale: desktop ? 0.42 : 0.24,
        rx: 0.36,
        ry: 7.4,
        rz: 0.14,
        opacity: 0,
        wheelSpin: 16.0,
        warmIntensity: 2.2,
        duration: 1.3,
        ease: 'none',
      });
    };

    buildScrollChoreography();

    // Pointer & Touch Tracking (zero React state updates)
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (isTouch) return;
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      targetMouseX = ((touch.clientX / window.innerWidth) * 2 - 1) * 0.6;
      targetMouseY = -((touch.clientY / window.innerHeight) * 2 + 1) * 0.6;
    };

    const onPointerLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    const onResize = () => {
      const w = Math.max(window.innerWidth, 320);
      const h = Math.max(window.innerHeight, 320);
      const mobileNow = w < 1024;
      camera.aspect = w / h;
      camera.position.z = mobileNow ? 10.6 : 8.8;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      buildScrollChoreography();
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Main Render Loop with Exponential Damping & Software WebGL Fence Pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!reducedMotion) {
        currentMouseX = THREE.MathUtils.damp(
          currentMouseX,
          targetMouseX,
          4.4,
          dt,
        );
        currentMouseY = THREE.MathUtils.damp(
          currentMouseY,
          targetMouseY,
          4.4,
          dt,
        );

        // Cursor tracking on mouseRig (isolated from scrollRig)
        mouseRig.rotation.y = currentMouseX * 0.48;
        mouseRig.rotation.x = -currentMouseY * 0.34;
        mouseRig.rotation.z = -currentMouseX * 0.1;
        mouseRig.position.x = currentMouseX * 0.24;
        mouseRig.position.y =
          currentMouseY * 0.18 + Math.sin(elapsed * 1.25) * 0.075;

        // Subtle idle breathing tilt on mouseModel
        mouseModel.rotation.z = Math.sin(elapsed * 0.7) * 0.04;

        // Cursor-reactive glossy specular highlight sweep
        cursorLight.position.x = 1.8 + currentMouseX * 4.2;
        cursorLight.position.y = 2.4 + currentMouseY * 3.4;
      } else {
        mouseRig.rotation.set(0, 0, 0);
        mouseRig.position.set(0, 0, 0);
        mouseModel.rotation.set(0, 0, 0);
      }

      renderer.render(scene, camera);

      if (reducedMotion) return;

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      scrollTimeline?.kill();

      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });

      albedoMap.dispose();
      bumpMap.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-32 right-12 z-[5] hidden lg:flex items-center justify-center"
      >
        <div className="w-36 h-52 rounded-[44px] bg-[#C5C3BA] border-2 border-[#171923] shadow-[8px_8px_0px_#171923] flex flex-col items-center pt-5">
          <div className="w-3 h-8 rounded-full bg-[#1C1E24] border border-[#171923]" />
          <div className="w-full h-[1.5px] bg-[#171923]/30 mt-5" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none"
    />
  );
};

export default RetroMouseScene;
