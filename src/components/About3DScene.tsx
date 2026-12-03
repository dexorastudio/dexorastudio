import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const About3DScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const gl = renderer.getContext();
    const rendererInfo =
      (gl.getParameter(gl.RENDERER) as string | null) || '';
    const isSoftwareGl = /swiftshader|llvmpipe|softpipe/i.test(rendererInfo);

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 0.3, 6.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = new RoomEnvironment();
    const envTex = pmrem.fromScene(env, 0.04);
    scene.environment = envTex.texture;
    env.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfff9ea, 0x2455e8, 0.9);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
    dirLight.position.set(4, 5, 4);
    scene.add(dirLight);

    const orangeLight = new THREE.PointLight(0xff7138, 2.2, 12);
    orangeLight.position.set(-3, -2, 3);
    scene.add(orangeLight);

    // Modular Kinetic Totem (4 geometric Neo-Pop architectural solids)
    const totem = new THREE.Group();
    scene.add(totem);

    const cobaltMat = new THREE.MeshPhysicalMaterial({
      color: '#2455E8',
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    const butterMat = new THREE.MeshPhysicalMaterial({
      color: '#FFE58A',
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 0.95,
    });
    const tangerineMat = new THREE.MeshPhysicalMaterial({
      color: '#FF7138',
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.9,
    });
    const inkMat = new THREE.MeshStandardMaterial({
      color: '#171923',
      roughness: 0.48,
      metalness: 0.2,
    });

    const baseDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 0.36, 48),
      inkMat,
    );
    baseDisk.position.y = -1.1;
    totem.add(baseDisk);

    const archTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.24, 32, 80),
      cobaltMat,
    );
    archTorus.position.set(0, 0.05, 0);
    totem.add(archTorus);

    const floatingCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.72, 0.72),
      butterMat,
    );
    floatingCube.position.set(0, 0.05, 0);
    floatingCube.rotation.set(0.45, 0.65, 0.2);
    totem.add(floatingCube);

    const topSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 36, 36),
      tangerineMat,
    );
    topSphere.position.set(0.65, 1.15, 0.25);
    totem.add(topSphere);

    let targetX = 0;
    let targetY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();

      if (!reducedMotion) {
        totem.rotation.y += (targetX * 0.55 - totem.rotation.y) * 0.05 + 0.004;
        totem.rotation.x += (targetY * 0.2 - totem.rotation.x) * 0.05;
        floatingCube.rotation.x = t * 0.55;
        floatingCube.rotation.y = t * 0.7;
        topSphere.position.y = 1.15 + Math.sin(t * 1.8) * 0.14;
      }

      renderer.render(scene, camera);

      if (reducedMotion) return;
      if (isSoftwareGl) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(tick);
        }, 45);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (fallback) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-36 h-36 rounded-2xl bg-[#FFE58A] border-2 border-[#171923] shadow-[6px_6px_0px_#171923]" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="w-full h-full min-h-[280px] select-none cursor-grab active:cursor-grabbing"
    />
  );
};
