import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { VoiceAssistantState } from '../services/geminiLiveClient';

interface Avatar3DProps {
  state: VoiceAssistantState;
  inputLevel: number;
  outputLevel: number;
  reactionTrigger?: number;
  onTap?: () => void;
  className?: string;
}

/**
 * Animated 3D AI Companion ("Thrive Buddy") built with Three.js.
 * Supports synchronized mouth lip-sync, natural blinking, facial expressions,
 * idle/listening/thinking/speaking animations, and tap reactions.
 */
export const Avatar3D: React.FC<Avatar3DProps> = ({
  state,
  inputLevel,
  outputLevel,
  reactionTrigger = 0,
  onTap,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<VoiceAssistantState>(state);
  const inputRef = useRef<number>(inputLevel);
  const outputRef = useRef<number>(outputLevel);
  const reactionUntilRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    inputRef.current = inputLevel;
  }, [inputLevel]);

  useEffect(() => {
    outputRef.current = outputLevel;
  }, [outputLevel]);

  useEffect(() => {
    if (reactionTrigger > 0) {
      reactionUntilRef.current = performance.now() + 900;
    }
  }, [reactionTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0xdcd4ff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(2.5, 4, 4);
    scene.add(keyLight);

    const mintRim = new THREE.PointLight(0x8ed1bd, 2.4, 12);
    mintRim.position.set(-2.6, 1.2, 2.2);
    scene.add(mintRim);

    const lavenderRim = new THREE.PointLight(0xb89fe8, 2.4, 12);
    lavenderRim.position.set(2.6, -0.5, 2.2);
    scene.add(lavenderRim);

    // Root character group
    const buddy = new THREE.Group();
    scene.add(buddy);

    // Body / Torso
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0ff,
      roughness: 0.28,
      metalness: 0.08,
    });
    const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 32), bodyMat);
    bodyMesh.scale.set(1.0, 1.12, 0.88);
    bodyMesh.position.set(0, -1.05, 0);
    buddy.add(bodyMesh);

    // Glowing collar / heart core
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x8fd2b8,
      emissive: 0x64b59a,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const coreMesh = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 16, 48), coreMat);
    coreMesh.rotation.x = Math.PI / 2.2;
    coreMesh.position.set(0, -0.45, 0.05);
    buddy.add(coreMesh);

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.42, 0);
    buddy.add(headGroup);

    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.06,
    });
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.98, 40, 40), headMat);
    headMesh.scale.set(1.06, 0.96, 0.98);
    headGroup.add(headMesh);

    // Visor / Face plate
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x1c1f3b,
      roughness: 0.14,
      metalness: 0.35,
    });
    const visorMesh = new THREE.Mesh(new THREE.SphereGeometry(0.84, 36, 36), visorMat);
    visorMesh.scale.set(1.0, 0.78, 0.48);
    visorMesh.position.set(0, -0.02, 0.58);
    headGroup.add(visorMesh);

    // Cute glowing side ear-pods
    const podMat = new THREE.MeshStandardMaterial({
      color: 0xb59ce2,
      emissive: 0x7b69b5,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    });
    const leftPod = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), podMat);
    leftPod.scale.set(0.55, 1.05, 0.9);
    leftPod.position.set(-1.05, 0.02, 0);
    headGroup.add(leftPod);

    const rightPod = leftPod.clone();
    rightPod.position.set(1.05, 0.02, 0);
    headGroup.add(rightPod);

    // Eyes (with blinking scaleY)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xa6f0da });
    const leftEyeGroup = new THREE.Group();
    leftEyeGroup.position.set(-0.3, 0.1, 0.97);
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 24), eyeMat);
    leftEye.scale.set(0.9, 1.18, 0.35);
    leftEyeGroup.add(leftEye);
    headGroup.add(leftEyeGroup);

    const rightEyeGroup = new THREE.Group();
    rightEyeGroup.position.set(0.3, 0.1, 0.97);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 24), eyeMat);
    rightEye.scale.set(0.9, 1.18, 0.35);
    rightEyeGroup.add(rightEye);
    headGroup.add(rightEyeGroup);

    // Eyebrows
    const browMat = new THREE.MeshBasicMaterial({ color: 0xcab9f4 });
    const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 8, 12), browMat);
    leftBrow.rotation.z = Math.PI / 2;
    leftBrow.position.set(-0.3, 0.29, 0.96);
    headGroup.add(leftBrow);

    const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 8, 12), browMat);
    rightBrow.rotation.z = Math.PI / 2;
    rightBrow.position.set(0.3, 0.29, 0.96);
    headGroup.add(rightBrow);

    // Soft blush cheeks
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf4a6c2, transparent: true, opacity: 0.45 });
    const leftCheek = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), cheekMat);
    leftCheek.position.set(-0.46, -0.08, 0.94);
    leftCheek.rotation.y = -0.3;
    headGroup.add(leftCheek);

    const rightCheek = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), cheekMat);
    rightCheek.position.set(0.46, -0.08, 0.94);
    rightCheek.rotation.y = 0.3;
    headGroup.add(rightCheek);

    // Synchronized Mouth
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x9ef0d6 });
    const mouthMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 10, 16), mouthMat);
    mouthMesh.rotation.z = Math.PI / 2;
    mouthMesh.position.set(0, -0.2, 0.97);
    headGroup.add(mouthMesh);

    // Orbiting Futuristic Halo Ring
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xb59ce2,
      transparent: true,
      opacity: 0.55,
    });
    const haloMesh = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.02, 12, 64), haloMat);
    haloMesh.rotation.x = Math.PI / 2.3;
    haloMesh.position.set(0, 0.1, -0.2);
    buddy.add(haloMesh);

    // Floating sparkle particles
    const particleCount = 24;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 1.45 + (i % 3) * 0.28;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = ((i % 5) - 2) * 0.42;
      positions[i * 3 + 2] = Math.sin(angle) * radius * 0.6;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xa6e8d4,
      size: 0.06,
      transparent: true,
      opacity: 0.75,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    buddy.add(particles);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop
    let rafId = 0;
    let nextBlinkAt = performance.now() + 2600;
    let smoothMouth = 0;
    let smoothInput = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const t = now * 0.001;
      const currentState = stateRef.current;

      smoothInput += (inputRef.current - smoothInput) * 0.25;
      const targetMouth = currentState === 'speaking' ? Math.max(0.12, outputRef.current * 1.4) : 0;
      smoothMouth += (targetMouth - smoothMouth) * 0.38;

      // Reaction bounce on tap
      const isReacting = now < reactionUntilRef.current;
      const reactionBounce = isReacting ? Math.abs(Math.sin(t * 14)) * 0.18 : 0;

      // Idle / State body motion
      if (currentState === 'speaking' || currentState === 'responding') {
        buddy.position.y = Math.sin(t * 4.5) * 0.07 + smoothMouth * 0.08 + reactionBounce;
        headGroup.rotation.z = Math.sin(t * 3.2) * 0.06;
        headGroup.rotation.x = Math.sin(t * 5.0) * 0.05;
        headGroup.rotation.y = Math.sin(t * 1.8) * 0.08;
      } else if (currentState === 'user-speaking') {
        buddy.position.y = Math.sin(t * 3.0) * 0.06 + smoothInput * 0.06 + reactionBounce;
        headGroup.rotation.x = -0.1 + smoothInput * 0.08;
        headGroup.rotation.z = Math.sin(t * 2.1) * 0.05;
        headGroup.rotation.y = Math.sin(t * 1.2) * 0.04;
      } else if (currentState === 'listening') {
        buddy.position.y = Math.sin(t * 2.2) * 0.05 + reactionBounce;
        headGroup.rotation.x = -0.05;
        headGroup.rotation.z = Math.sin(t * 1.4) * 0.04;
        headGroup.rotation.y = Math.sin(t * 0.9) * 0.05;
      } else if (currentState === 'thinking' || currentState === 'connecting' || currentState === 'reconnecting') {
        buddy.position.y = Math.sin(t * 3.0) * 0.06 + reactionBounce;
        headGroup.rotation.z = 0.11;
        headGroup.rotation.x = -0.08;
        headGroup.rotation.y = Math.sin(t * 2.2) * 0.18;
      } else if (currentState === 'error') {
        buddy.position.y = Math.sin(t * 1.4) * 0.03 + reactionBounce;
        headGroup.rotation.z = -0.08;
        headGroup.rotation.x = 0.08;
        headGroup.rotation.y = Math.sin(t * 4.0) * 0.04;
      } else {
        buddy.position.y = Math.sin(t * 1.6) * 0.06 + reactionBounce;
        headGroup.rotation.z = Math.sin(t * 0.9) * 0.03;
        headGroup.rotation.x = Math.sin(t * 1.1) * 0.02;
        headGroup.rotation.y = Math.sin(t * 0.6) * 0.06;
      }

      // Natural Eye Blinking
      let blinkScale = 1;
      if (now >= nextBlinkAt) {
        const blinkElapsed = now - nextBlinkAt;
        if (blinkElapsed < 140) {
          blinkScale = Math.max(0.08, Math.abs(Math.cos((blinkElapsed / 140) * Math.PI)));
        } else {
          nextBlinkAt = now + 2400 + Math.random() * 2500;
        }
      }
      leftEyeGroup.scale.y = blinkScale;
      rightEyeGroup.scale.y = blinkScale;

      // Eyebrow expressions
      const browLift =
        currentState === 'speaking' || currentState === 'responding'
          ? 0.04 + smoothMouth * 0.05
          : currentState === 'listening' || currentState === 'user-speaking'
          ? 0.03 + smoothInput * 0.05
          : currentState === 'thinking' || currentState === 'reconnecting'
          ? 0.05
          : currentState === 'error'
          ? -0.03
          : 0;
      leftBrow.position.y = 0.29 + browLift;
      rightBrow.position.y = 0.29 + browLift;

      // Synchronized 3D Mouth Movement
      if (currentState === 'speaking') {
        mouthMesh.scale.set(1 + smoothMouth * 1.9, 0.85 + smoothMouth * 0.45, 1);
      } else if (currentState === 'user-speaking' || currentState === 'listening') {
        mouthMesh.scale.set(0.75 + smoothInput * 0.3, 0.85, 1);
      } else if (isReacting) {
        mouthMesh.scale.set(1.4, 1.2, 1);
      } else {
        mouthMesh.scale.set(0.85, 0.9, 1);
      }

      // Halo & Ear-pod glow
      const haloSpeed =
        currentState === 'thinking' || currentState === 'connecting' || currentState === 'reconnecting' ? 2.4 : 0.7;
      haloMesh.rotation.z = t * haloSpeed;
      haloMesh.scale.setScalar(1 + smoothInput * 0.1 + smoothMouth * 0.08);
      podMat.emissiveIntensity = 0.4 + smoothInput * 1.2 + smoothMouth * 0.8;
      coreMat.emissiveIntensity = 0.7 + smoothMouth * 1.1 + smoothInput * 0.7;

      particles.rotation.y = t * 0.25;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onClick={onTap}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onTap?.();
      }}
      aria-label="3D AI Companion Avatar — tap for friendly reaction"
      className={`relative select-none cursor-pointer ${className}`}
    />
  );
};
