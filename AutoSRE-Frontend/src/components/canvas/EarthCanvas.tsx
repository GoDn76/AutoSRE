import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Continental boundary polygons in [longitude, latitude] degrees
const CONTINENTS = [
  // North America
  [
    [-168, 66], [-150, 70], [-100, 70], [-60, 75], [-50, 60], [-55, 45],
    [-80, 25], [-85, 9], [-95, 15], [-110, 8], [-120, 33], [-125, 48],
    [-165, 54]
  ],
  // South America
  [
    [-80, 12], [-70, 8], [-50, -5], [-35, -7], [-40, -22], [-60, -45],
    [-75, -55], [-73, -40], [-81, -20], [-80, -5]
  ],
  // Africa
  [
    [-17, 32], [-5, 36], [10, 37], [32, 31], [34, 27], [51, 11],
    [40, -15], [20, -35], [15, -34], [10, -10], [8, 5], [-10, 5]
  ],
  // Eurasia (Europe & Asia)
  [
    [-10, 65], [10, 70], [30, 72], [60, 75], [100, 75], [140, 72],
    [170, 70], [180, 65], [140, 45], [120, 30], [105, 10], [80, 10],
    [75, 20], [60, 15], [45, 12], [35, 30], [25, 35], [-10, 40]
  ],
  // Australia
  [
    [113, -22], [115, -33], [140, -38], [151, -30], [145, -15],
    [130, -10], [115, -15]
  ],
  // Greenland
  [
    [-73, 78], [-60, 82], [-10, 80], [-20, 70], [-40, 60], [-50, 60]
  ]
];

// Ray-casting polygon containment check
function isPointInPolygon(point: [number, number], polygon: number[][]) {
  const x = point[0], y = point[1];
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0], yi = polygon[i][1];
    const xj = polygon[j][0], yj = polygon[j][1];
    const intersect = ((yi > y) !== (yj > y))
        && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Check if latitude/longitude belongs to a continent (with pseudo-fractal noise support)
function checkIsLand(lat: number, lon: number): boolean {
  if (lat < -60) return true; // Antarctica
  for (const poly of CONTINENTS) {
    if (isPointInPolygon([lon, lat], poly)) return true;
  }
  // Deterministic sum of sines to create natural island details
  const n = Math.sin(lat * 0.15) * Math.cos(lon * 0.15) + Math.cos(lat * 0.3) * Math.sin(lon * 0.3) * 0.5;
  if (n > 0.98) return true; 
  return false;
}

// Interactive Orbital Trail component
const Ring = ({ radius, color, rotationSpeed, tiltX, tiltZ }: { radius: number; color: string; rotationSpeed: number; tiltX: number; tiltZ: number }) => {
  const ref = useRef<THREE.Line>(null);
  
  const points = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const count = 100;
    for (let i = 0; i <= count; i++) {
      const angle = (i / count) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    return pts;
  }, [radius]);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.getElapsedTime() * rotationSpeed;
    }
  });
  
  const lineGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);
  const lineMaterial = useMemo(() => new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
  }), [color]);
  
  const lineObj = useMemo(() => new THREE.Line(lineGeometry, lineMaterial), [lineGeometry, lineMaterial]);
  
  return (
    <primitive
      ref={ref}
      object={lineObj}
      rotation={[tiltX, 0, tiltZ]}
    />
  );
};

// Space Dust particle generator
function DustParticles({ isOnline }: { isOnline: boolean }) {
  const ref = useRef<THREE.Points>(null);
  
  const [positions, colors] = useMemo(() => {
    const count = 120;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const color1 = isOnline ? new THREE.Color('#a855f7') : new THREE.Color('#ef4444');
    const color2 = isOnline ? new THREE.Color('#06b6d4') : new THREE.Color('#7f1d1d');
    
    for (let i = 0; i < count; i++) {
      const r = 2.2 + Math.random() * 2.2;
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      
      const c = color1.clone().lerp(color2, Math.random());
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    return [pos, cols];
  }, [isOnline]);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = -state.clock.getElapsedTime() * 0.02;
    }
  });
  
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.015}
        vertexColors
        transparent
        opacity={0.35}
        sizeAttenuation
      />
    </points>
  );
}

function HighDensityGlobe({ radius, isOnline }: { radius: number; isOnline: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const targetRotation = useRef({ x: 0, y: 0 });
  const currentRotation = useRef({ x: 0, y: 0 });
  const mouse = useRef({ x: 0, y: 0 });

  // 1. Global Mouse Tracking with Proper Cleanups
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useFrame((state) => {
    targetRotation.current.y = mouse.current.x * 0.85;
    targetRotation.current.x = -mouse.current.y * 0.45;

    // Smooth inertia lerp rotation
    currentRotation.current.y += (targetRotation.current.y - currentRotation.current.y) * 0.05;
    currentRotation.current.x += (targetRotation.current.x - currentRotation.current.x) * 0.05;

    if (groupRef.current) {
      groupRef.current.rotation.y = currentRotation.current.y + state.clock.getElapsedTime() * 0.05;
      groupRef.current.rotation.x = currentRotation.current.x;
    }
  });

  // 2. Calculate Once, Render Many Performance Guard
  const [positions, colors] = useMemo(() => {
    const pts: { pos: THREE.Vector3; color: THREE.Color }[] = [];
    const latSegs = 95;
    const lonSegs = 190;
    
    // Online mode: vibrant teal / purple
    const colorPurple = new THREE.Color('#a855f7'); 
    const colorCyan = new THREE.Color('#06b6d4'); 
    const colorOceanOnline = new THREE.Color('#032530'); 

    // Offline mode: alarm red / dark red
    const colorRed = new THREE.Color('#ef4444');
    const colorCrimson = new THREE.Color('#7f1d1d');
    const colorOceanOffline = new THREE.Color('#38030e');

    const startColor = isOnline ? colorPurple : colorRed;
    const endColor = isOnline ? colorCyan : colorCrimson;
    const oceanColor = isOnline ? colorOceanOnline : colorOceanOffline;

    for (let i = 0; i < latSegs; i++) {
      const phi = (i / latSegs) * Math.PI; 
      const lat = 90 - (phi * 180 / Math.PI);
      
      for (let j = 0; j < lonSegs; j++) {
        const theta = (j / lonSegs) * 2 * Math.PI; 
        const lon = (theta * 180 / Math.PI) - 180;

        const isLand = checkIsLand(lat, lon);
        
        // Calculate 3D position
        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.sin(phi) * Math.sin(theta);
        const z = radius * Math.cos(phi);

        // Normalize X coordinate [-radius, radius] to [0, 1] range for gradient mapping
        const t = (x + radius) / (2 * radius);

        if (isLand) {
          // Tightly clustered continent nodes
          const col = startColor.clone().lerp(endColor, t);
          pts.push({
            pos: new THREE.Vector3(x, y, z),
            color: col
          });
        } else {
          // Sparser loose ocean nodes
          if (Math.random() < 0.15) {
            pts.push({
              pos: new THREE.Vector3(x, y, z),
              color: oceanColor
            });
          }
        }
      }
    }

    const posArray = new Float32Array(pts.length * 3);
    const colArray = new Float32Array(pts.length * 3);

    for (let i = 0; i < pts.length; i++) {
      posArray[i * 3] = pts[i].pos.x;
      posArray[i * 3 + 1] = pts[i].pos.y;
      posArray[i * 3 + 2] = pts[i].pos.z;

      colArray[i * 3] = pts[i].color.r;
      colArray[i * 3 + 1] = pts[i].color.g;
      colArray[i * 3 + 2] = pts[i].color.b;
    }

    return [posArray, colArray];
  }, [radius, isOnline]);

  const haloColor = isOnline ? '#a855f7' : '#ef4444';
  const ringColor1 = isOnline ? '#a855f7' : '#ef4444';
  const ringColor2 = isOnline ? '#06b6d4' : '#b91c1c';

  return (
    <group ref={groupRef}>
      {/* Outer Halo Glow */}
      <mesh>
        <sphereGeometry args={[radius * 1.025, 32, 32]} />
        <meshBasicMaterial
          color={haloColor}
          transparent
          opacity={0.05}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Ocean Wireframe Grid */}
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial
          color={isOnline ? "rgba(6, 182, 212, 0.45)" : "rgba(239, 68, 68, 0.35)"}
          wireframe
          transparent
          opacity={0.06}
        />
      </mesh>

      {/* Continental Particle Points */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[colors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.025}
          vertexColors
          transparent
          opacity={0.85}
          sizeAttenuation
        />
      </points>

      {/* Glowing Orbital Trails */}
      <Ring radius={radius * 1.14} color={ringColor1} rotationSpeed={0.06} tiltX={Math.PI / 4} tiltZ={Math.PI / 6} />
      <Ring radius={radius * 1.25} color={ringColor2} rotationSpeed={-0.04} tiltX={-Math.PI / 3} tiltZ={-Math.PI / 5} />
      <Ring radius={radius * 1.34} color={ringColor1} rotationSpeed={0.02} tiltX={Math.PI / 6} tiltZ={-Math.PI / 4} />

      {/* Background Floating Dust Particles */}
      <DustParticles isOnline={isOnline} />
    </group>
  );
}

export default function EarthCanvas({ isOnline = true }: { isOnline?: boolean }) {
  return (
    <div className="w-full h-[500px] md:h-[600px] relative">
      <Canvas
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[3, 3, 5]} intensity={0.8} />
        <HighDensityGlobe radius={1.35} isOnline={isOnline} />
      </Canvas>
    </div>
  );
}
