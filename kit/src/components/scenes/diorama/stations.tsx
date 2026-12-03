// The stations along the belt, one shape per kind. Each squashes softly when an item
// reaches it (the first one when an item leaves it), and the ring's lamp glows as it checks.
import { useMemo, useRef, type RefObject } from "react";
import { DoubleSide, type Group, type MeshPhysicalMaterial } from "three";
import { useFrame } from "@react-three/fiber";

import { useTime } from "./clock";
import type { Station } from "./data";
import { BELT, REST, bob, phaseAt, stationX } from "./layout";
import type { Palette } from "./palette";
import { Clay, useDisposed } from "./pieces";
import { archGeometry } from "./shapes";

type KindProps = { tone: string; palette: Palette; glow: RefObject<MeshPhysicalMaterial | null> };

const ARCH = { half: 0.92, height: 2.15, depth: 1.15, openHalf: 0.5, openHeight: 1.5, bevel: 0.12 };

/** An arch the belt runs through, dark inside; an item resting in it is out of sight. */
function Gate({ tone, palette }: KindProps) {
  const geometry = useMemo(() => archGeometry(ARCH), []);
  useDisposed(geometry);
  const top = BELT.top - 0.06;
  const inner = ARCH.openHalf - 0.01;
  const shoulder = ARCH.openHeight - ARCH.openHalf;
  return (
    <group position={[0, 0, BELT.z]}>
      <mesh geometry={geometry}>
        <Clay color={tone} />
      </mesh>
      <mesh position={[0, (top + shoulder) / 2, 0]}>
        <boxGeometry args={[ARCH.depth - 0.1, shoulder - top, inner * 2]} />
        <meshStandardMaterial color={palette.mouth} roughness={0.95} />
      </mesh>
      <mesh position={[0, shoulder, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[inner, inner, ARCH.depth - 0.1, 40]} />
        <meshStandardMaterial color={palette.mouth} roughness={0.95} />
      </mesh>
    </group>
  );
}

/** A bowl on a post behind the belt, a few sorted pieces resting in it. */
function Bowl({ tone, palette }: KindProps) {
  const z = BELT.z - 1.0;
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.42, 0.48, 0.16, 40]} />
        <Clay color={palette.plinth} />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 1.3, 32]} />
        <Clay color={tone} />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[Math.PI, 0, 0]}>
        <sphereGeometry args={[0.68, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color={tone} roughness={0.62} sheen={0.55} sheenColor="#ffffff" side={DoubleSide} />
      </mesh>
      <mesh position={[0, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.075, 16, 56]} />
        <Clay color={tone} />
      </mesh>
      {[palette.raw, palette.tones[2], palette.tones[4]].map((color, i) => (
        <mesh key={i} position={[(i - 1) * 0.28, 1.52 + (i === 1 ? 0.06 : 0), (i % 2) * 0.12 - 0.05]}>
          <sphereGeometry args={[0.17, 24, 16]} />
          <Clay color={color} />
        </mesh>
      ))}
    </group>
  );
}

/** An arch over the belt that items pass through, with a lamp on top that glows when it checks one. */
function Ring({ tone, palette, glow }: KindProps) {
  return (
    <group position={[0, 0, BELT.z]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 0.4, side * 0.92]}>
          <cylinderGeometry args={[0.16, 0.19, 0.8, 32]} />
          <Clay color={tone} />
        </mesh>
      ))}
      <mesh position={[0, 0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.92, 0.16, 24, 64, Math.PI]} />
        <Clay color={tone} />
      </mesh>
      <mesh position={[0, 1.92, 0]}>
        <sphereGeometry args={[0.21, 32, 20]} />
        <meshPhysicalMaterial ref={glow} color={palette.raw} roughness={0.4} emissive={tone} emissiveIntensity={0} />
      </mesh>
    </group>
  );
}

/** Discs stacked on a post behind the belt, each a little narrower than the one below. */
function Stack({ tone, palette }: KindProps) {
  const discs = [tone, palette.raw, tone];
  return (
    <group position={[0, 0, BELT.z - 1.0]}>
      {discs.map((color, i) => (
        <mesh key={i} position={[0, 0.13 + i * 0.27, 0]}>
          <cylinderGeometry args={[0.55 - i * 0.07, 0.58 - i * 0.07, 0.24, 48]} />
          <Clay color={color} />
        </mesh>
      ))}
      <mesh position={[0, 0.98, 0]}>
        <sphereGeometry args={[0.17, 24, 16]} />
        <Clay color={palette.band} />
      </mesh>
    </group>
  );
}

const KINDS = { gate: Gate, bowl: Bowl, ring: Ring, stack: Stack };

export function StationModel({ station, index, count, palette }: { station: Station; index: number; count: number; palette: Palette }) {
  const group = useRef<Group>(null);
  const glow = useRef<MeshPhysicalMaterial>(null);
  const time = useTime();
  const tone = palette.tones[index % palette.tones.length];
  const Kind = KINDS[station.kind];

  useFrame(() => {
    const { into } = phaseAt(time.current);
    // The first station gives an item away as the glide starts; the others take one as it ends.
    const since = index === 0 ? into - REST : into;
    const b = bob(since);
    group.current?.scale.set(1 + b * 0.03, 1 - b * 0.06, 1 + b * 0.03);
    if (glow.current) glow.current.emissiveIntensity = into < 0.9 ? 0.9 * (1 - into / 0.9) : 0;
  });

  return (
    <group ref={group} position={[stationX(index, count), 0.06, 0]}>
      <Kind tone={tone} palette={palette} glow={glow} />
    </group>
  );
}
