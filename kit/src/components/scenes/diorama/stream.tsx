// What moves along the belt: the chevrons printed on it and the items riding it. Everything
// moves together, one station at a time: a rest, then an eased glide to the next station.
import { useLayoutEffect, useMemo, useRef } from "react";
import { Object3D, type Group, type InstancedMesh } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

import { useTime } from "./clock";
import type { Item, ItemShape } from "./data";
import { BELT, easeInOut, phaseAt, stationX } from "./layout";
import type { Palette } from "./palette";
import { Clay, useDisposed } from "./pieces";

const SPACING = 0.62;
const RUN = BELT.to - BELT.from + 1.2;
const CHEVRONS = Math.ceil(RUN / SPACING);

/** The belt's printed chevrons, carried along by exactly the distance the items travel. */
export function Chevrons({ palette, stations }: { palette: Palette; stations: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new RoundedBoxGeometry(0.34, 0.035, 0.085, 1, 0.017), []);
  useDisposed(geometry);
  const dummy = useMemo(() => new Object3D(), []);
  const time = useTime();
  const step = (BELT.to - BELT.from) / Math.max(1, stations - 1);

  const place = (travelled: number) => {
    const m = mesh.current;
    if (!m) return;
    const offset = travelled % SPACING;
    for (let k = 0; k < CHEVRONS; k++) {
      const x = BELT.from - 0.6 + ((k * SPACING + offset) % RUN);
      for (const side of [-1, 1]) {
        dummy.position.set(x - 0.1, BELT.top + 0.01, BELT.z + side * 0.13);
        dummy.rotation.set(0, side * 0.62, 0);
        dummy.updateMatrix();
        m.setMatrixAt(k * 2 + (side + 1) / 2, dummy.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => place(0));
  useFrame(() => {
    const { cycle, glide } = phaseAt(time.current);
    place((cycle + glide) * step);
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, CHEVRONS * 2]}>
      <meshStandardMaterial color={palette.chevron} roughness={0.7} />
    </instancedMesh>
  );
}

const SHAPES: ItemShape[] = ["ball", "box", "disc"];

/** One raw shape in its colour; finished, it wears a band. Each rests on y = 0. */
function Shape({ shape, color, band }: { shape: ItemShape; color: string; band: string | null }) {
  if (shape === "box")
    return (
      <group position={[0, 0.2, 0]}>
        <RoundedBox args={[0.44, 0.4, 0.44]} radius={0.11} smoothness={4}>
          <Clay color={color} />
        </RoundedBox>
        {band && (
          <RoundedBox args={[0.12, 0.43, 0.47]} radius={0.05} smoothness={3}>
            <Clay color={band} />
          </RoundedBox>
        )}
      </group>
    );
  const disc = shape === "disc";
  return (
    <group position={[0, disc ? 0.13 : 0.23, 0]}>
      {disc ? (
        <mesh>
          <cylinderGeometry args={[0.28, 0.28, 0.24, 40]} />
          <Clay color={color} />
        </mesh>
      ) : (
        <mesh scale={[1, 0.92, 1]}>
          <sphereGeometry args={[0.25, 40, 28]} />
          <Clay color={color} />
        </mesh>
      )}
      {band && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[disc ? 0.285 : 0.245, 0.05, 16, 48]} />
          <Clay color={band} />
        </mesh>
      )}
    </group>
  );
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

type SlotProps = { slot: number; count: number; items: Item[]; palette: Palette; appears: boolean };

/** The item that rests at station `slot` this cycle, then glides on to the next; one per station. */
const ITEM_SCALE = 1.22;

export function ItemSlot({ slot, count, items, palette, appears }: SlotProps) {
  const group = useRef<Group>(null);
  const shapes = useRef<(Group | null)[]>([]);
  const time = useTime();
  const color = slot === 0 ? palette.raw : palette.tones[slot % palette.tones.length];
  const band = count > 2 && slot >= count - 2 ? palette.band : null;
  const last = slot === count - 1;

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const { cycle, into, glide } = phaseAt(time.current);
    const serial = cycle - slot;
    const shape = items.length ? items[mod(serial, items.length)].shape : "ball";
    shapes.current.forEach((s, i) => s && (s.visible = SHAPES[i] === shape));
    const from = stationX(slot, count);
    const to = last ? from : stationX(slot + 1, count);
    let y = BELT.top + Math.sin(Math.PI * glide) * 0.06;
    let scale = 1;
    // Off the end of the line: it sinks away into the last station or the chute.
    if (last) {
      y -= glide * 0.7;
      scale = 1 - 0.4 * glide;
    }
    // Onto the line where nothing hides it: it rises out of the chute.
    if (slot === 0 && appears) {
      const rise = easeInOut(into / 0.5);
      y -= (1 - rise) * 0.6;
      scale *= 0.6 + 0.4 * rise;
    }
    g.position.set(from + (to - from) * glide, y, BELT.z);
    g.scale.setScalar(scale * ITEM_SCALE);
    g.rotation.y = mod(serial, 7) * 0.4 + glide * 0.5;
  });

  return (
    <group ref={group}>
      {SHAPES.map((shape, i) => (
        <group key={shape} ref={(el) => void (shapes.current[i] = el)}>
          <Shape shape={shape} color={color} band={band} />
        </group>
      ))}
    </group>
  );
}
