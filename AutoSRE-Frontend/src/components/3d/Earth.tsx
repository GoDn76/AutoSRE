'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';

export default function Earth() {
  const earthGroupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!earthGroupRef.current) return;
    
    // 1. Mouse Tracking: Normalized mouse coordinates (-1 to +1) provided by state.mouse
    const mouseX = state.mouse.x;
    const mouseY = state.mouse.y;

    // 2. Scroll Tracking: Calculate scroll progress (0 to 1) based on window scroll
    const scrollY = window.scrollY || 0;
    // Assuming a typical 100vh hero section, scrolling past it represents progress
    const maxScroll = typeof window !== 'undefined' ? window.innerHeight : 1000;
    const scrollProgress = Math.min(scrollY / maxScroll, 1);

    // 3. Target Calculations
    // The earth naturally rotates slowly over time. 
    // Mouse X adds a yaw offset (Y axis rotation). Mouse Y adds a pitch offset (X axis rotation).
    const targetRotY = (state.clock.elapsedTime * 0.1) + (mouseX * 0.5);
    const targetRotX = -mouseY * 0.3;

    // 4. Smooth Interactive Physics (Lerp)
    // Smoothly interpolate (lerp) current rotation to target rotation.
    // Formula: current = current + (target - current) * alpha
    // Using 0.05 alpha gives a buttery smooth trailing effect.
    earthGroupRef.current.rotation.y = THREE.MathUtils.lerp(earthGroupRef.current.rotation.y, targetRotY, 0.05);
    earthGroupRef.current.rotation.x = THREE.MathUtils.lerp(earthGroupRef.current.rotation.x, targetRotX, 0.05);

    // Apply scroll effect to slightly push the earth backwards (zoom out) as you scroll down
    const targetPosZ = -scrollProgress * 3; 
    earthGroupRef.current.position.z = THREE.MathUtils.lerp(earthGroupRef.current.position.z, targetPosZ, 0.05);
  });

  return (
    <group ref={earthGroupRef}>
      {/* Solid inner sphere - Dark glowing base */}
      <Sphere args={[2.5, 64, 64]}>
        <meshStandardMaterial 
          color="#0a0f1d" 
          emissive="#1e1b4b"
          emissiveIntensity={0.6}
          roughness={0.4}
          metalness={0.8}
        />
      </Sphere>
      
      {/* Outer wireframe sphere - High-tech hologram effect */}
      <Sphere args={[2.52, 32, 32]}>
        <meshBasicMaterial 
          color="#7c3aed" 
          wireframe={true} 
          transparent={true} 
          opacity={0.15}
        />
      </Sphere>
    </group>
  );
}
