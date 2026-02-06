"use client";

import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Billboard, Text, RoundedBox } from "@react-three/drei";
import { useTheme } from "next-themes";
import * as THREE from "three";

interface NodeDef {
  id: string;
  label: string;
  position: [number, number, number];
  isCenter?: boolean;
  isConflict?: boolean;
}

interface EdgeDef {
  from: string;
  to: string;
  conflict?: boolean;
  dashed?: boolean;
}

/* Molecular-style node positions — compact to fit within view */
const NODES: NodeDef[] = [
  { id: "graph", label: "GRAPH", position: [0, 0, 0], isCenter: true },
  { id: "eng",   label: "ENG",   position: [-1.6, 1.0, 0.6], isConflict: true },
  { id: "sales", label: "SALES", position: [1.6, 1.0, -0.5], isConflict: true },
  { id: "prod",  label: "PROD",  position: [-1.2, -1.05, 0.8] },
  { id: "ops",   label: "OPS",   position: [1.2, -1.05, -0.65] },
  { id: "hr",    label: "HR",    position: [-2.1, -0.2, -0.5] },
  { id: "fin",   label: "FIN",   position: [2.1, -0.2, 0.5] },
];

/* Bonds between nodes */
const EDGES: EdgeDef[] = [
  { from: "eng", to: "graph" },
  { from: "sales", to: "graph" },
  { from: "prod", to: "graph" },
  { from: "ops", to: "graph" },
  { from: "hr", to: "eng" },
  { from: "hr", to: "prod" },
  { from: "fin", to: "sales" },
  { from: "fin", to: "ops" },
  { from: "prod", to: "ops", dashed: true },
  { from: "eng", to: "prod", dashed: true },
  { from: "eng", to: "sales", conflict: true },
];

const NODE_MAP: Record<string, [number, number, number]> = {};
NODES.forEach((n) => { NODE_MAP[n.id] = n.position; });

/* ── Pulsing glow ring for conflict nodes ───────────────── */
function ConflictGlow({ width, height }: { width: number; height: number }) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (matRef.current) {
      matRef.current.opacity = 0.12 + Math.sin(state.clock.elapsedTime * 2.5) * 0.08;
    }
  });
  return (
    <RoundedBox args={[width + 0.22, height + 0.22, 0.003]} radius={0.18} smoothness={4} position={[0, 0, -0.01]}>
      <meshBasicMaterial ref={matRef} color="#ef4444" transparent opacity={0.15} />
    </RoundedBox>
  );
}

/* ── Node: Billboard-facing rounded box with text label ── */
function NodeBox({ node, isDark }: { node: NodeDef; isDark: boolean }) {
  const floatRef = useRef<THREE.Group>(null);

  const width = node.isCenter ? 1.15 : node.label.length > 3 ? 1.0 : 0.72;
  const height = 0.38;

  const bgColor = node.isCenter
    ? (isDark ? "#d4d4d8" : "#18181b")
    : (isDark ? "#18181b" : "#ffffff");

  const textColor = node.isCenter
    ? (isDark ? "#18181b" : "#fafafa")
    : (isDark ? "#d4d4d8" : "#27272a");

  const borderColor = node.isConflict
    ? "#ef4444"
    : node.isCenter
      ? (isDark ? "#71717a" : "#52525b")
      : (isDark ? "#3f3f46" : "#d4d4d8");

  useFrame((state) => {
    if (floatRef.current) {
      floatRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 0.5 + node.position[0] * 2) * 0.04;
    }
  });

  return (
    <group position={node.position}>
      <group ref={floatRef}>
        <Billboard>
          {/* Conflict pulsing glow */}
          {node.isConflict && <ConflictGlow width={width} height={height} />}

          {/* Center halo */}
          {node.isCenter && (
            <RoundedBox args={[width + 0.22, height + 0.22, 0.003]} radius={0.18} smoothness={4} position={[0, 0, -0.01]}>
              <meshBasicMaterial color={isDark ? "#d4d4d8" : "#18181b"} transparent opacity={0.06} />
            </RoundedBox>
          )}

          {/* Border */}
          <RoundedBox args={[width + 0.06, height + 0.06, 0.005]} radius={0.15} smoothness={4}>
            <meshBasicMaterial color={borderColor} />
          </RoundedBox>

          {/* Background fill */}
          <RoundedBox args={[width, height, 0.007]} radius={0.12} smoothness={4} position={[0, 0, 0.002]}>
            <meshBasicMaterial color={bgColor} />
          </RoundedBox>

          {/* Label text */}
          <Text
            position={[0, 0, 0.012]}
            fontSize={0.13}
            color={textColor}
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.08}
          >
            {node.label}
          </Text>
        </Billboard>
      </group>
    </group>
  );
}

/* ── Bond line between two nodes ─────────────────────────── */
function Bond({ from, to, color, opacity, dashed }: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  opacity: number;
  dashed?: boolean;
}) {
  const line = useMemo(() => {
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...from),
      new THREE.Vector3(...to),
    ]);
    const mat = dashed
      ? new THREE.LineDashedMaterial({ color, dashSize: 0.15, gapSize: 0.1, transparent: true, opacity })
      : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    const l = new THREE.Line(geom, mat);
    if (dashed) l.computeLineDistances();
    return l;
  }, [from, to, color, opacity, dashed]);
  return <primitive object={line} />;
}

/* ── Floating conflict badge ─────────────────────────────── */
function FloatingBadge({ isDark }: { isDark: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = 1.55 + Math.sin(state.clock.elapsedTime * 1.0) * 0.04;
    }
  });
  return (
    <group ref={ref} position={[0, 1.55, 0]}>
      <Billboard>
        <RoundedBox args={[1.5, 0.26, 0.005]} radius={0.1} smoothness={4}>
          <meshBasicMaterial color={isDark ? "#1c1917" : "#fef2f2"} />
        </RoundedBox>
        <Text
          position={[0, 0, 0.006]}
          fontSize={0.08}
          color={isDark ? "#fca5a5" : "#dc2626"}
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.12}
        >
          CONFLICT DETECTED
        </Text>
      </Billboard>
    </group>
  );
}

/* ── Scene: rotating group with nodes + bonds ────────────── */
function Scene({ isDark }: { isDark: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.06;
  });

  const lineColor = isDark ? "#52525b" : "#a1a1aa";
  const conflictColor = isDark ? "#ef4444" : "#dc2626";

  return (
    <group ref={groupRef}>
      {EDGES.map((edge, i) => (
        <Bond
          key={i}
          from={NODE_MAP[edge.from]}
          to={NODE_MAP[edge.to]}
          color={edge.conflict ? conflictColor : lineColor}
          opacity={edge.conflict ? 0.7 : edge.dashed ? 0.3 : 0.5}
          dashed={edge.dashed}
        />
      ))}
      {NODES.map((node) => (
        <NodeBox key={node.id} node={node} isDark={isDark} />
      ))}
      <FloatingBadge isDark={isDark} />
    </group>
  );
}

/* ── Exported component ──────────────────────────────────── */
export function HeroGraph3D() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="w-full h-105 md:h-125 rounded-2xl bg-zinc-100 dark:bg-zinc-900/50" />;
  }

  return (
    <div className="w-full h-105 md:h-125 rounded-2xl bg-zinc-50 dark:bg-zinc-950 cursor-grab active:cursor-grabbing relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <Canvas
        camera={{ position: [0, 0.3, 5.5], fov: 44 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
        frameloop="always"
      >
        <ambientLight intensity={0.6} />
        <Scene isDark={isDark} />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={(3 * Math.PI) / 4}
          dampingFactor={0.05}
          enableDamping
        />
      </Canvas>
    </div>
  );
}
