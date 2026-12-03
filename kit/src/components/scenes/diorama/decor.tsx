// The small things that make the board a place: a potted shrub, spools waiting by the
// entrance, and a tray of finished parcels by the exit, which is where the work ends up.
import { RoundedBox } from "@react-three/drei";

import { BOARD } from "./layout";
import type { Palette } from "./palette";
import { Clay } from "./pieces";

const EDGE_X = BOARD.width / 2;
const EDGE_Z = BOARD.depth / 2;

function Shrub({ palette }: { palette: Palette }) {
  return (
    <group position={[EDGE_X - 0.95, 0.06, -EDGE_Z + 0.95]}>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.36, 0.28, 0.54, 40]} />
        <Clay color={palette.tones[4]} />
      </mesh>
      <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.06, 16, 48]} />
        <Clay color={palette.tones[4]} />
      </mesh>
      {[
        [0, 0.92, 0, 0.36],
        [0.24, 0.78, 0.12, 0.26],
        [-0.2, 0.8, 0.16, 0.24],
        [0.05, 1.22, -0.05, 0.22],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 32, 20]} />
          <Clay color={palette.leaf} />
        </mesh>
      ))}
    </group>
  );
}

function Spools({ palette }: { palette: Palette }) {
  const spots: [number, number, number][] = [
    [-EDGE_X + 1.0, 0, EDGE_Z - 1.05],
    [-EDGE_X + 1.7, 0, EDGE_Z - 0.85],
  ];
  return (
    <group>
      {spots.map(([x, , z], i) => (
        <group key={i} position={[x, 0.06, z]}>
          {Array.from({ length: 2 - i }, (_, level) => (
            <group key={level} position={[0, 0.17 + level * 0.36, 0]}>
              <mesh>
                <cylinderGeometry args={[0.3, 0.3, 0.34, 40]} />
                <Clay color={palette.raw} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.305, 0.305, 0.08, 40]} />
                <Clay color={palette.tones[0]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function FinishedTray({ palette }: { palette: Palette }) {
  const parcels: [number, number, number, number][] = [
    [-0.24, 0, -0.14, 0.3],
    [0.26, 0, 0.1, -0.4],
    [0, 0.42, 0, 0.9],
  ];
  return (
    <group position={[EDGE_X - 1.35, 0.06, EDGE_Z - 1.0]}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.78, 0.82, 0.12, 48]} />
        <Clay color={palette.tile} />
      </mesh>
      {parcels.map(([x, y, z, turn], i) => (
        <group key={i} position={[x, 0.32 + y, z]} rotation={[0, turn, 0]}>
          <RoundedBox args={[0.44, 0.4, 0.44]} radius={0.11} smoothness={4}>
            <Clay color={palette.tones[(i + 1) % palette.tones.length]} />
          </RoundedBox>
          <RoundedBox args={[0.12, 0.43, 0.47]} radius={0.05} smoothness={3}>
            <Clay color={palette.band} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

export function Decor({ palette }: { palette: Palette }) {
  return (
    <group>
      <Shrub palette={palette} />
      <Spools palette={palette} />
      <FinishedTray palette={palette} />
    </group>
  );
}
