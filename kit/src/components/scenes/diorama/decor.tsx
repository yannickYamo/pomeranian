// The secondary objects that make the board a place, drawn from a short list of pieces: a
// potted plant, spools, a tray of finished parcels, a plain block. By default a shrub, spools
// waiting by the entrance and parcels by the exit; a caller passes its own to show what its
// product handles.
import { RoundedBox } from "@react-three/drei";

import { DEFAULT_DECOR, type DecorPiece, type DecorShape } from "./data";
import type { Palette } from "./palette";
import { Clay } from "./pieces";

type PieceProps = { palette: Palette; tone?: string };

function Plant({ palette, tone = palette.tones[4] }: PieceProps) {
  return (
    <group>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.36, 0.28, 0.54, 40]} />
        <Clay color={tone} />
      </mesh>
      <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.06, 16, 48]} />
        <Clay color={tone} />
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

/** Spools of raw stock, `levels` high, each with a band in the tone. */
function Spools({ palette, tone = palette.tones[0], levels }: PieceProps & { levels: number }) {
  return (
    <group>
      {Array.from({ length: levels }, (_, level) => (
        <group key={level} position={[0, 0.17 + level * 0.36, 0]}>
          <mesh>
            <cylinderGeometry args={[0.3, 0.3, 0.34, 40]} />
            <Clay color={palette.raw} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.305, 0.305, 0.08, 40]} />
            <Clay color={tone} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const PARCELS: [number, number, number, number][] = [
  [-0.24, 0, -0.14, 0.3],
  [0.26, 0, 0.1, -0.4],
  [0, 0.42, 0, 0.9],
];

/** A tray of finished parcels, each wrapped with a band; one tone for all of them when given. */
function ParcelTray({ palette, tone }: PieceProps) {
  return (
    <group>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.78, 0.82, 0.12, 48]} />
        <Clay color={palette.tile} />
      </mesh>
      {PARCELS.map(([x, y, z, turn], i) => (
        <group key={i} position={[x, 0.32 + y, z]} rotation={[0, turn, 0]}>
          <RoundedBox args={[0.44, 0.4, 0.44]} radius={0.11} smoothness={4}>
            <Clay color={tone ?? palette.tones[(i + 1) % palette.tones.length]} />
          </RoundedBox>
          <RoundedBox args={[0.12, 0.43, 0.47]} radius={0.05} smoothness={3}>
            <Clay color={palette.band} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

/** A plain rounded block, for anything boxy the product holds. */
function Block({ palette, tone = palette.tones[2] }: PieceProps) {
  return (
    <RoundedBox args={[0.7, 0.56, 0.7]} radius={0.14} smoothness={4} position={[0, 0.28, 0]}>
      <Clay color={tone} />
    </RoundedBox>
  );
}

function Piece({ shape, palette, tone }: PieceProps & { shape: DecorShape }) {
  if (shape === "plant") return <Plant palette={palette} tone={tone} />;
  if (shape === "stack") return <Spools palette={palette} tone={tone} levels={2} />;
  if (shape === "disc") return <Spools palette={palette} tone={tone} levels={1} />;
  if (shape === "parcel") return <ParcelTray palette={palette} tone={tone} />;
  return <Block palette={palette} tone={tone} />;
}

/** A piece's tone: a station tone by index, a colour as given, or the piece's own default. */
function toneOf(tone: DecorPiece["tone"], palette: Palette): string | undefined {
  if (typeof tone === "number") return palette.tones[Math.abs(Math.round(tone)) % palette.tones.length];
  return tone;
}

export function Decor({ palette, pieces = DEFAULT_DECOR }: { palette: Palette; pieces?: DecorPiece[] }) {
  return (
    <group>
      {pieces.map((piece, i) => (
        <group key={i} position={[piece.at[0], 0.06, piece.at[1]]}>
          <Piece shape={piece.shape} palette={palette} tone={toneOf(piece.tone, palette)} />
        </group>
      ))}
    </group>
  );
}
