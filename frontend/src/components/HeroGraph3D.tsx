"use client";

import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Billboard, Text } from "@react-three/drei";
import { useTheme } from "next-themes";
import * as THREE from "three";

interface NodeDef {
  id: string;
  label: string;
  position: [number, number, number];
  color: string;
  colorDark: string;
  radius: number;
  isCenter?: boolean;
  isConflict?: boolean;
}

interface EdgeDef {
  from: string;
  to: string;
  dashed?: boolean;
  conflict?: boolean;
}

const NODES: NodeDef[] = [
  { id: "eng", label: "ENG", position: [-2.5, 1.2, 0.8], color: "#4ade80", colorDark: "#22c55e", radius: 0.32, isConflict: true },
  { id: "sales", label: "SALES", position: [2.5, 1.2, -0.6], color: "#facc15", colorDark: "#eab308", radius: 0.32, isConflict: true },
  { id: "cg", label: "CG", position: [0, 0, 0], color: "#818cf8", colorDark: "#6366f1", radius: 0.42, isCenter: true },
  { id: "prod", label: "PROD", position: [-1.5, -1.5, 1.2], color: "#fb923c", colorDark: "#f97316", radius: 0.28 },
  { id: "ops", label: "OPS", position: [1.5, -1.5, -1.0], color: "#38bdf8", colorDark: "#0ea5e9", radius: 0.28 },
  { id: "hr", label: "HR", position: [-3.0, -0.5, -1.2], color: "#c084fc", colorDark: "#a855f7", radius: 0.24 },
  { id: "fin", label: "FIN", position: [3.0, -0.5, 1.0], color: "#f472b6", colorDark: "#ec4899", radius: 0.24 },
];

const EDGES: EdgeDef[] = [
  { from: "eng", to: "cg" },
  { from: "sales", to: "cg" },
  { from: "prod", to: "cg" },
  { from: "ops", to: "cg" },
  { from: "hr", to: "eng" },
  { from: "hr", to: "prod" },
  { from: "fin", to: "sales" },
  { from: "fin", to: "ops" },
  { from: "prod", to: "ops" },
  { from: "eng", to: "prod", dashed: true },
  { from: "sales", to: "ops", dashed: true },
  { from: "eng", to: "sales", conflict: true },
];

const NODE_MAP: Record<string, [number, number, number]> = {};
NODES.forEach((n) => { NODE_MAP[n.id] = n.position; });

function GraphSphere({ node, isDark }: { node: NodeDef; isDark: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const baseColor = isDark ? node.colorDark : node.color;
  const centerColor = isDark ? "#6366f1" : "#6366f1";
  const labelColor = isDark ? "#a1a1aa" : "#52525b";

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 0.8 + node.position[0] * 2) * 0.06;
    }
  });

  return (
    <group position={node.position}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[node.radius, 24, 24]} />
        <meshStandardMaterial
          color={node.isCenter ? centerColor : baseColor}
          emissive={node.isCenter ? centerColor : baseColor}
          emissiveIntensity={0.35}
          roughness={0.3}
          metalness={0.15}
          transparent
          opacity={0.95}
        />
      </mesh>

      {node.isConflict && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[node.radius + 0.08, 0.02, 12, 32]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.4} />
        </mesh>
      )}

      <Billboard position={[0, -node.radius - 0.22, 0]}>
        <Text fontSize={0.14} color={labelColor} anchorX="center" anchorY="top">
          {node.label}
        </Text>
      </Billboard>
    </group>
  );
}

function SolidEdge({
  from,
  to,
  color,
  opacity,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  opacity: number;
}) {
  const lineObj = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...from),
      new THREE.Vector3(...to),
    ]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    return new THREE.Line(geometry, material);
  }, [from, to, color, opacity]);

  return <primitive object={lineObj} />;
}

function DashedEdge({
  from,
  to,
  color,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
}) {
  const lineObj = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...from),
      new THREE.Vector3(...to),
    ]);
    const material = new THREE.LineDashedMaterial({ color, dashSize: 0.15, gapSize: 0.1 });
    const l = new THREE.Line(geometry, material);
    l.computeLineDistances();
    return l;
  }, [from, to, color]);

  return <primitive object={lineObj} />;
}

function ConflictLabel({ isDark }: { isDark: boolean }) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = 2.0 + Math.sin(state.clock.elapsedTime * 1.2) * 0.08;
    }
  });

  return (
    <group ref={ref} position={[0, 2.0, 0.1]}>
      <Billboard>
        <Text fontSize={0.13} color={isDark ? "#818cf8" : "#6366f1"} anchorX="center" anchorY="middle">
          CONFLICT DETECTED
        </Text>
      </Billboard>
    </group>
  );
}

function SceneContent({ isDark }: { isDark: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.08;
    }
  });

  const edgeColor = isDark ? "#3f3f46" : "#d4d4d8";

  return (
    <group ref={groupRef}>
      {EDGES.map((edge, i) => {
        const from = NODE_MAP[edge.from];
        const to = NODE_MAP[edge.to];
        if (edge.dashed) {
          return <DashedEdge key={i} from={from} to={to} color={edgeColor} />;
        }
        return (
          <SolidEdge
            key={i}
            from={from}
            to={to}
            color={edge.conflict ? "#6366f1" : edgeColor}
            opacity={edge.conflict ? 0.9 : 0.6}
          />
        );
      })}

      {NODES.map((node) => (
        <GraphSphere key={node.id} node={node} isDark={isDark} />
      ))}

      <ConflictLabel isDark={isDark} />
    </group>
  );
}

export function HeroGraph3D() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="w-full h-100 md:h-115 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900" />
    );
  }

  return (
    <div className="w-full h-100 md:h-115 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 overflow-hidden cursor-grab active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 1, 6], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
        frameloop="always"
      >
        <ambientLight intensity={isDark ? 0.4 : 0.6} />
        <directionalLight position={[5, 5, 5]} intensity={isDark ? 0.6 : 0.8} />
        <pointLight position={[-3, 3, -3]} intensity={0.3} color="#6366f1" />

        <SceneContent isDark={isDark} />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={(3 * Math.PI) / 4}
          dampingFactor={0.05}
          enableDamping
        />
      </Canvas>
    </div>
  );
}
