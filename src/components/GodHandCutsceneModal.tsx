import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { sound } from '../game/audio';

export interface BossDialogueLine {
  speaker: string;
  text: string;
}

interface GodHandCutsceneModalProps {
  onComplete: () => void;
}

const CUTSCENE_LINES: BossDialogueLine[] = [
  {
    speaker: 'SOLARIS ECLIPSE',
    text: 'Os Nove Círculos... se partiram... Como um mortal pôde...',
  },
  {
    speaker: 'A VERDADE (SER BRANCO)',
    text: 'Que pena, Solaris... Sua chama não foi suficiente para conter esta anomalia.',
  },
  {
    speaker: 'A VERDADE (SER BRANCO)',
    text: 'Ainda preciso do seu corpo de Arquimago para os meus planos nesta dimensão. Vou levá-lo comigo.',
  },
  {
    speaker: 'A VERDADE (SER BRANCO)',
    text: 'Quanto a você, sobrevivente... guarde bem este momento. Logo, logo... nós dois iremos nos conhecer.',
  },
];

interface FingerRig {
  base: THREE.Group;
  proximal: THREE.Group;
  middle: THREE.Group;
  distal: THREE.Group;
  curlScale: number;
  baseCurl: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const GodHandCutsceneModal: React.FC<GodHandCutsceneModalProps> = ({ onComplete }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const [lineIdx, setLineIdx] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [phase, setPhase] = useState<'dialogue' | 'flash' | 'epilogue'>('dialogue');

  // Shared refs read by the Three.js render loop without tearing down the WebGL context
  const cutsceneStateRef = useRef({
    portalOpenTarget: 0.15,
    graspTarget: 0,
    ascendTarget: 0,
    flashIntensity: 0,
    speakerIsTruth: false,
  });

  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const currentLine = CUTSCENE_LINES[lineIdx] || CUTSCENE_LINES[CUTSCENE_LINES.length - 1];
  const isTyping = typedChars < currentLine.text.length;
  const isTruthSpeaker = currentLine.speaker.includes('VERDADE');

  useEffect(() => {
    const st = cutsceneStateRef.current;
    st.speakerIsTruth = lineIdx >= 1;
    st.portalOpenTarget = lineIdx >= 1 ? 1.0 : 0.18;
    st.graspTarget = lineIdx >= 2 ? 1.0 : lineIdx === 1 ? 0.45 : 0.0;
    st.ascendTarget = lineIdx >= 3 ? 1.0 : 0.0;
    if (phase === 'flash') {
      st.flashIntensity = 1.0;
    }
  }, [lineIdx, phase]);

  // Typewriter progression
  useEffect(() => {
    if (phase !== 'dialogue') return;
    if (typedChars >= currentLine.text.length) return;
    const timer = window.setTimeout(() => {
      setTypedChars((c) => {
        const next = c + 1;
        if (next % 4 === 0) {
          sound.playUiTick('slider');
        }
        return next;
      });
    }, 22);
    return () => window.clearTimeout(timer);
  }, [phase, typedChars, currentLine.text.length]);

  const triggerSkip = useCallback(() => {
    sound.playUiTick('cancel');
    completeRef.current();
  }, []);

  const handleAdvance = useCallback(() => {
    if (phase === 'epilogue') {
      sound.playUiTick('confirm');
      completeRef.current();
      return;
    }
    if (phase === 'flash') return;

    if (isTyping) {
      setTypedChars(currentLine.text.length);
      return;
    }

    sound.playUiTick('select');
    if (lineIdx < CUTSCENE_LINES.length - 1) {
      const nextIdx = lineIdx + 1;
      setLineIdx(nextIdx);
      setTypedChars(0);
      if (nextIdx === 1) {
        sound.playFusionChime();
      }
    } else {
      setPhase('flash');
      sound.playBossRoar();
      window.setTimeout(() => {
        setPhase('epilogue');
      }, 650);
    }
  }, [phase, isTyping, currentLine.text.length, lineIdx]);

  // Keyboard bindings (Escape skips without pausing engine underneath; Space/Enter advances)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        triggerSkip();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAdvance, triggerSkip]);

  // Three.js 3D Scene Initialization (mounts once, disposes all GPU resources cleanly)
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false;
    renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050208);
    scene.fog = new THREE.FogExp2(0x050208, 0.042);

    const aspect = (mountEl.clientWidth || window.innerWidth) / Math.max(1, mountEl.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 140);
    camera.position.set(0, 1.4, 9.8);
    camera.lookAt(0, 0.4, 0);

    // Studio IBL environment so dark bronze/bone/crimson metallic materials pop cleanly
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Warm/Cool dramatic 3-point lighting + Truth flare + Solaris rim
    const hemiLight = new THREE.HemisphereLight(0xd9e8ff, 0x1a0814, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe8c2, 1.6);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);

    const truthPointLight = new THREE.PointLight(0xffffff, 4.0, 26, 1.4);
    truthPointLight.position.set(0, 4.1, -1.6);
    scene.add(truthPointLight);

    const solarisRimLight = new THREE.PointLight(0xff387d, 3.2, 18, 1.5);
    solarisRimLight.position.set(0, -1.4, 2.2);
    scene.add(solarisRimLight);

    // 1. Lunar Sphere & Eclipse Corona + Abyssal Starfield
    const moonGroup = new THREE.Group();
    moonGroup.position.set(0, 1.5, -14);
    scene.add(moonGroup);

    const moonSphereGeo = new THREE.SphereGeometry(4.2, 32, 24);
    const moonSphereMat = new THREE.MeshStandardMaterial({
      color: 0x0b0710,
      roughness: 0.85,
      metalness: 0.15,
      emissive: 0x180512,
      emissiveIntensity: 0.6,
    });
    const moonMesh = new THREE.Mesh(moonSphereGeo, moonSphereMat);
    moonGroup.add(moonMesh);

    const coronaGeo = new THREE.TorusGeometry(4.35, 0.14, 16, 64);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.85,
    });
    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    moonGroup.add(coronaMesh);

    const starCount = 160;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 44;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      starPositions[i * 3 + 2] = -6 - Math.random() * 24;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf4e4c1,
      size: 0.12,
      transparent: true,
      opacity: 0.78,
    });
    const starsPoints = new THREE.Points(starGeo, starMat);
    scene.add(starsPoints);

    // 2. White Core of Truth + 4 Storm Rings
    const truthPortalGroup = new THREE.Group();
    truthPortalGroup.position.set(0, 4.0, -2.0);
    scene.add(truthPortalGroup);

    const truthCoreGeo = new THREE.SphereGeometry(1.15, 28, 22);
    const truthCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
    });
    const truthCoreMesh = new THREE.Mesh(truthCoreGeo, truthCoreMat);
    truthPortalGroup.add(truthCoreMesh);

    const truthHaloGeo = new THREE.TorusGeometry(1.75, 0.08, 12, 48);
    const truthHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf5f9ff,
      transparent: true,
      opacity: 0.72,
    });
    const truthHaloMesh = new THREE.Mesh(truthHaloGeo, truthHaloMat);
    truthPortalGroup.add(truthHaloMesh);

    const stormRings: THREE.Mesh[] = [];
    const stormRingRadii = [2.2, 2.85, 3.5, 4.2];
    const stormRingColors = [0xffffff, 0xffd166, 0xff387d, 0xc084fc];
    for (let i = 0; i < 4; i++) {
      const rGeo = new THREE.TorusGeometry(stormRingRadii[i], 0.045, 10, 56);
      const rMat = new THREE.MeshBasicMaterial({
        color: stormRingColors[i],
        transparent: true,
        opacity: 0.65,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.rotation.set(0.45 * (i + 1), 0.3 * i, 0.2 * i);
      truthPortalGroup.add(ring);
      stormRings.push(ring);
    }

    // 3. 6 Branching Lightning Bolts radiating from Porta da Verdade
    const lightningMeshes: THREE.Line[] = [];
    const lightningMat = new THREE.LineBasicMaterial({
      color: 0xfff5e4,
      transparent: true,
      opacity: 0.85,
    });
    for (let b = 0; b < 6; b++) {
      const pts: THREE.Vector3[] = [];
      const baseAngle = (b / 6) * Math.PI * 2;
      for (let seg = 0; seg <= 6; seg++) {
        const dist = 0.8 + seg * 0.75;
        const jitter = seg === 0 ? 0 : (Math.random() - 0.5) * 0.55;
        pts.push(
          new THREE.Vector3(
            Math.cos(baseAngle) * dist + jitter,
            Math.sin(baseAngle) * dist * 0.72 + (Math.random() - 0.5) * 0.45,
            (Math.random() - 0.5) * 0.7
          )
        );
      }
      const bGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const bolt = new THREE.Line(bGeo, lightningMat);
      truthPortalGroup.add(bolt);
      lightningMeshes.push(bolt);
    }

    // 4. Composite Solaris Prism + 3 Orbital Seal Rings
    const solarisGroup = new THREE.Group();
    solarisGroup.position.set(0, -1.35, 0.3);
    scene.add(solarisGroup);

    const prismGeo = new THREE.OctahedronGeometry(0.68, 0);
    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0xff2a7a,
      emissive: 0x6b0b34,
      emissiveIntensity: 0.9,
      roughness: 0.16,
      metalness: 0.35,
      clearcoat: 1.0,
    });
    const prismMesh = new THREE.Mesh(prismGeo, prismMat);
    solarisGroup.add(prismMesh);

    const prismCoreGeo = new THREE.OctahedronGeometry(0.36, 0);
    const prismCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });
    const prismCore = new THREE.Mesh(prismCoreGeo, prismCoreMat);
    solarisGroup.add(prismCore);

    const solarisSealRings: THREE.Mesh[] = [];
    for (let r = 0; r < 3; r++) {
      const srGeo = new THREE.TorusGeometry(1.05 + r * 0.36, 0.03, 8, 42);
      const srMat = new THREE.MeshBasicMaterial({
        color: r === 1 ? 0xffe46b : 0xff387d,
        transparent: true,
        opacity: 0.75,
      });
      const sr = new THREE.Mesh(srGeo, srMat);
      sr.rotation.set(Math.PI * 0.35 + r * 0.3, r * 0.5, 0);
      solarisGroup.add(sr);
      solarisSealRings.push(sr);
    }

    // 5. Colossal Articulated 5-Finger Hand ("A Mão de God")
    const handGroup = new THREE.Group();
    handGroup.position.set(0, 3.6, 0.3);
    scene.add(handGroup);

    const handArmorMat = new THREE.MeshStandardMaterial({
      color: 0xe6e8f0,
      roughness: 0.28,
      metalness: 0.65,
      emissive: 0x242636,
      emissiveIntensity: 0.35,
    });
    const handJointMat = new THREE.MeshStandardMaterial({
      color: 0x261d2e,
      roughness: 0.6,
      metalness: 0.3,
    });
    const handGoldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf3d078,
      roughness: 0.22,
      metalness: 0.88,
    });

    // Forearm + Ritual Cuff
    const forearmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 2.4, 12), handArmorMat);
    forearmMesh.position.set(0, 2.2, -0.3);
    handGroup.add(forearmMesh);

    const cuffMesh = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 10, 24), handGoldTrimMat);
    cuffMesh.rotation.x = Math.PI / 2;
    cuffMesh.position.set(0, 1.15, -0.15);
    handGroup.add(cuffMesh);

    // Sculpted Palm
    const palmMesh = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.35, 0.62), handArmorMat);
    palmMesh.position.set(0, 0.2, 0);
    handGroup.add(palmMesh);

    const palmCrestMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), handGoldTrimMat);
    palmCrestMesh.position.set(0, 0.25, 0.36);
    handGroup.add(palmCrestMesh);

    const fingers: FingerRig[] = [];
    const phalanxGeo = new THREE.BoxGeometry(0.28, 0.56, 0.28);
    const tipGeo = new THREE.ConeGeometry(0.16, 0.42, 6);
    const knuckleGeo = new THREE.SphereGeometry(0.16, 10, 8);

    const fingerSpecs = [
      // Thumb
      { x: -0.96, y: -0.1, z: 0.26, rotZ: 0.58, scale: 0.92, curlScale: 0.9, baseCurl: 0.25 },
      // Index
      { x: -0.62, y: -0.48, z: 0.08, rotZ: 0.14, scale: 1.0, curlScale: 1.15, baseCurl: 0.15 },
      // Middle
      { x: -0.18, y: -0.54, z: 0.06, rotZ: 0.03, scale: 1.08, curlScale: 1.2, baseCurl: 0.14 },
      // Ring
      { x: 0.26, y: -0.5, z: 0.06, rotZ: -0.06, scale: 1.0, curlScale: 1.15, baseCurl: 0.16 },
      // Pinky
      { x: 0.68, y: -0.42, z: 0.1, rotZ: -0.18, scale: 0.84, curlScale: 1.08, baseCurl: 0.2 },
    ];

    for (const spec of fingerSpecs) {
      const base = new THREE.Group();
      base.position.set(spec.x, spec.y, spec.z);
      base.rotation.z = spec.rotZ;
      base.scale.setScalar(spec.scale);
      handGroup.add(base);

      const knuckle = new THREE.Mesh(knuckleGeo, handJointMat);
      base.add(knuckle);

      const proximal = new THREE.Group();
      const proxMesh = new THREE.Mesh(phalanxGeo, handArmorMat);
      proxMesh.position.y = -0.32;
      proximal.add(proxMesh);
      base.add(proximal);

      const middle = new THREE.Group();
      middle.position.y = -0.62;
      const midKnuckle = new THREE.Mesh(knuckleGeo, handJointMat);
      middle.add(midKnuckle);
      const midMesh = new THREE.Mesh(phalanxGeo, handArmorMat);
      midMesh.scale.set(0.88, 0.85, 0.88);
      midMesh.position.y = -0.27;
      middle.add(midMesh);
      proximal.add(middle);

      const distal = new THREE.Group();
      distal.position.y = -0.52;
      const tipMesh = new THREE.Mesh(tipGeo, handArmorMat);
      tipMesh.rotation.x = Math.PI;
      tipMesh.position.y = -0.22;
      distal.add(tipMesh);
      middle.add(distal);

      fingers.push({
        base,
        proximal,
        middle,
        distal,
        curlScale: spec.curlScale,
        baseCurl: spec.baseCurl,
      });
    }

    // Handle Resize
    const handleResize = () => {
      if (!renderer || !mountEl) return;
      const w = mountEl.clientWidth || window.innerWidth;
      const h = Math.max(1, mountEl.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Continuous Animation Loop (paced by afterDraw on Software WebGL, rAF on hardware GPU)
    let disposed = false;
    let frameId = 0;
    let portalProgress = 0.15;
    let graspProgress = 0;
    let ascendProgress = 0;
    let lastTs = performance.now();

    const afterDraw = (cb: () => void) => {
      if (!renderer || disposed) return;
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
    };

    const tick = () => {
      if (disposed || !renderer) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = now * 0.001;

      const st = cutsceneStateRef.current;
      portalProgress = THREE.MathUtils.damp(portalProgress, st.portalOpenTarget, 2.8, dt);
      graspProgress = THREE.MathUtils.damp(graspProgress, st.graspTarget, 2.4, dt);
      ascendProgress = THREE.MathUtils.damp(ascendProgress, st.ascendTarget, 1.5, dt);

      // Porta da Verdade expansion & storm rings
      truthPortalGroup.scale.setScalar(0.35 + portalProgress * 0.95);
      truthHaloMesh.rotation.z = elapsed * 0.45;
      truthPointLight.intensity = 1.6 + portalProgress * 5.2 + Math.sin(elapsed * 6) * 0.35;
      for (let i = 0; i < stormRings.length; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        stormRings[i].rotation.z += dt * dir * (0.45 + i * 0.16);
        stormRings[i].rotation.y += dt * dir * 0.25;
      }

      // Lightning flicker
      lightningMat.opacity = portalProgress > 0.35 ? 0.35 + Math.abs(Math.sin(elapsed * 14)) * 0.6 : 0;
      for (let b = 0; b < lightningMeshes.length; b++) {
        lightningMeshes[b].rotation.z = Math.sin(elapsed * 2.5 + b) * 0.22;
      }

      // Solaris prism & counter-rotating seal rings (pulled upward by the colossal hand)
      const prismY = THREE.MathUtils.lerp(-1.35, 1.85, ascendProgress);
      solarisGroup.position.y = prismY + Math.sin(elapsed * 2.2) * 0.08 * (1 - graspProgress * 0.6);
      prismMesh.rotation.y += dt * 0.95;
      prismCore.rotation.y -= dt * 1.45;
      solarisGroup.scale.setScalar(1.0 - ascendProgress * 0.45);
      for (let r = 0; r < solarisSealRings.length; r++) {
        solarisSealRings[r].rotation.z += dt * (r % 2 === 0 ? 1.1 : -1.35);
      }

      // Colossal Hand descending & gripping Solaris Prism
      const handTargetY = THREE.MathUtils.lerp(4.4, 0.25, Math.min(1, portalProgress * 0.9 + graspProgress * 0.4));
      const liftedHandY = handTargetY + ascendProgress * 2.2;
      handGroup.position.y = liftedHandY;
      handGroup.position.z = THREE.MathUtils.lerp(-1.2, 0.35, portalProgress);
      handGroup.rotation.x = THREE.MathUtils.lerp(-0.22, -0.58, graspProgress);
      handGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.04;

      for (const f of fingers) {
        const curl = f.baseCurl + graspProgress * 0.72 * f.curlScale;
        f.proximal.rotation.x = -curl;
        f.middle.rotation.x = -curl * 1.05;
        f.distal.rotation.x = -curl * 0.85;
      }

      // Subtle cinematic camera orbit
      camera.position.x = Math.sin(elapsed * 0.32) * 0.65;
      camera.position.y = 1.2 + Math.cos(elapsed * 0.26) * 0.22 + ascendProgress * 0.6;
      camera.lookAt(0, 0.35 + ascendProgress * 1.1, 0);

      coronaMesh.rotation.z = elapsed * 0.15;
      starsPoints.rotation.y = elapsed * 0.018;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints) {
          const renderable = obj as THREE.Mesh | THREE.Line | THREE.Points;
          renderable.geometry?.dispose();
          if (Array.isArray(renderable.material)) {
            renderable.material.forEach((m) => m.dispose());
          } else {
            renderable.material?.dispose();
          }
        }
      });
      envRT.dispose();
      renderer?.dispose();
    };
  }, []);

  // Graceful 2D fallback canvas if WebGL is unavailable on a constrained device
  useEffect(() => {
    if (!webglUnavailable) return;
    const cvs = fallbackCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render2d = (now: number) => {
      const w = (cvs.width = window.innerWidth);
      const h = (cvs.height = window.innerHeight);
      const t = now * 0.001;
      const st = cutsceneStateRef.current;

      ctx.fillStyle = '#050208';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h * 0.38;
      const portalR = 45 + st.portalOpenTarget * 95;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, portalR * 1.4);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, st.speakerIsTruth ? 'rgba(240,248,255,0.65)' : 'rgba(255,56,125,0.45)');
      grad.addColorStop(1, 'rgba(5,2,8,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, portalR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (i % 2 === 0 ? 0.6 : -0.75) + i);
        ctx.beginPath();
        ctx.ellipse(0, 0, portalR * (0.7 + i * 0.22), portalR * (0.35 + i * 0.12), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render2d);
    };
    rafId = requestAnimationFrame(render2d);
    return () => cancelAnimationFrame(rafId);
  }, [webglUnavailable]);

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col justify-between bg-[#050208] select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Cutscene A Mão da Verdade"
      data-testid="god-hand-cutscene"
    >
      {/* Isolated Three.js WebGL / 2D fallback mount surface */}
      {!webglUnavailable ? (
        <div ref={mountRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      ) : (
        <canvas ref={fallbackCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      )}

      {/* White Truth Transition Flash */}
      <div
        className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-500 z-30 ${
          phase === 'flash' ? 'opacity-95' : 'opacity-0'
        }`}
      />

      {/* Top Cinematic Letterbox Bar + Skip Control */}
      <div className="relative z-20 min-h-11 sm:min-h-13 safe-hud-top bg-[#050307] border-b border-[#3a2a24] flex items-center justify-between px-4 sm:px-6 shrink-0">
        <div className="font-pixel-title text-[10px] sm:text-xs text-[#f3d078] tracking-wider uppercase truncate">
          ATO I · PORTA DA VERDADE
        </div>
        <button
          type="button"
          onClick={triggerSkip}
          className="px-3 py-1 bg-[#1b1410] border border-[#c89d54] text-[#f3d078] hover:bg-[#2a1e16] font-pixel-title text-[10px] sm:text-xs uppercase cursor-pointer whitespace-nowrap shrink-0"
        >
          [ESC] PULAR
        </button>
      </div>

      {/* Bottom Cinematic Letterbox + Dialogue Box (during dialogue phase) */}
      {phase !== 'epilogue' && (
        <div className="relative z-20 safe-hud-bottom sm:pb-5 pt-2 px-3 sm:px-6 bg-[#050307]/95 border-t border-[#4d3b2d] shrink-0">
          <div className="max-w-3xl mx-auto">
            <button
              type="button"
              onClick={handleAdvance}
              className={`w-full text-left p-4 sm:p-5 border-2 transition-colors cursor-pointer ${
                isTruthSpeaker
                  ? 'bg-[#121622]/95 border-[#e2e8f0] hover:border-white'
                  : 'bg-[#1b0e14]/95 border-[#ff387d] hover:border-[#ffe46b]'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <span
                  className={`font-pixel-title text-xs sm:text-sm tracking-wider uppercase ${
                    isTruthSpeaker ? 'text-white' : 'text-[#ffe46b]'
                  }`}
                >
                  {currentLine.speaker}
                </span>
                <span className="font-pixel text-sm sm:text-base text-[#c7b8a0] shrink-0">
                  {lineIdx + 1} / {CUTSCENE_LINES.length} · Clique / [ESPAÇO]
                </span>
              </div>
              <p className="font-pixel text-xl sm:text-2xl text-[#f7efe4] leading-snug min-h-[3.2rem]">
                {currentLine.text.slice(0, typedChars)}
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Act I Epilogue Card */}
      {phase === 'epilogue' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#060409]/88">
          <div className="grimoire-folio max-w-xl w-full p-6 sm:p-8 text-center flex flex-col items-center gap-4">
            <div className="font-pixel-title text-[11px] sm:text-xs text-[#c89d54] tracking-widest uppercase">
              CRÔNICA DO ABISMO
            </div>
            <h2 className="font-pixel-display text-base sm:text-xl text-[#f3d078] leading-relaxed">
              FIM DO ATO I — O ECLIPSE DESFEITO
            </h2>
            <p className="font-pixel text-xl sm:text-2xl text-[#e8dcc8] leading-snug">
              A Entidade Branca levou o corpo de Solaris através da Porta da Verdade. O verdadeiro arquiteto aguarda.
            </p>
            <button
              type="button"
              onClick={handleAdvance}
              className="mt-2 px-6 py-3 expedition-gate font-pixel-title text-xs sm:text-sm uppercase cursor-pointer"
            >
              Continuar no Modo Infinito
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
