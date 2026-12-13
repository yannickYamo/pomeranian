// The five primitives as meshes, cut from the same proportions as their colliders. Enough
// segments that a silhouette is round at the size it is shown, no more: these are drawn
// three times a frame (the picture, the key light's shadow, the floor's shadow).
import { useMemo } from "react";
import { LatheGeometry, Vector2 } from "three";
import { RoundedBox } from "@react-three/drei";

import type { ShapeSpec } from "./data";
import { PROPORTIONS } from "./layout";

/**
 * Pastel under studio light: fully rough-ish and not metal, so the colour comes from the
 * paint and the highlight is a wide soft sheen, never a white dot. Gloss adds a clear coat
 * over the same base, so its colour stays the tone's and only the reflection sharpens.
 */
function Paint({ color, gloss }: { color: string; gloss: boolean }) {
  if (gloss) return <meshPhysicalMaterial color={color} roughness={0.42} metalness={0} clearcoat={0.6} clearcoatRoughness={0.28} envMapIntensity={0.9} />;
  return <meshStandardMaterial color={color} roughness={0.72} metalness={0} envMapIntensity={0.8} />;
}

/** A cone with its tip and its base edge rounded: the outline of one side, spun round the axis. */
function coneOutline(radius: number, half: number, round: number): Vector2[] {
  // The slanted side meets the rounding at the tip and at the base tangentially.
  const slope = Math.atan2(radius - round, 2 * (half - round));
  const points: Vector2[] = [new Vector2(0, -half)];
  const arc = (cx: number, cy: number, from: number, to: number) => {
    for (let i = 0; i <= 8; i++) {
      const angle = from + ((to - from) * i) / 8;
      points.push(new Vector2(Math.max(0, cx + Math.cos(angle) * round), cy + Math.sin(angle) * round));
    }
  };
  arc(radius - round, -half + round, -Math.PI / 2, slope);
  arc(0, half - round, slope, Math.PI / 2);
  return points;
}

function Cone({ size }: { size: number }) {
  const { radius, half, round } = PROPORTIONS.cone;
  const geometry = useMemo(() => new LatheGeometry(coneOutline(radius * size, half * size, round * size), 40), [size, radius, half, round]);
  return <primitive object={geometry} attach="geometry" />;
}

function Geometry({ spec }: { spec: ShapeSpec }) {
  const s = spec.size;
  if (spec.kind === "ball") return <sphereGeometry args={[s * PROPORTIONS.ball.radius, 40, 28]} />;
  if (spec.kind === "capsule") return <capsuleGeometry args={[s * PROPORTIONS.capsule.radius, s * PROPORTIONS.capsule.half * 2, 10, 28]} />;
  if (spec.kind === "ring") return <torusGeometry args={[s * PROPORTIONS.ring.radius, s * PROPORTIONS.ring.tube, 20, 56]} />;
  return <Cone size={s} />;
}

export function ShapeMesh({ spec, color }: { spec: ShapeSpec; color: string }) {
  const gloss = spec.finish === "gloss";
  if (spec.kind === "block") {
    const side = spec.size * PROPORTIONS.block.half * 2;
    return (
      <RoundedBox args={[side, side, side]} radius={spec.size * PROPORTIONS.block.round} smoothness={5} castShadow receiveShadow>
        <Paint color={color} gloss={gloss} />
      </RoundedBox>
    );
  }
  return (
    <mesh castShadow receiveShadow>
      <Geometry spec={spec} />
      <Paint color={color} gloss={gloss} />
    </mesh>
  );
}
