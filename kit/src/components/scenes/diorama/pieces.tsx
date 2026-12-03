// The still parts of the workshop: the tiled board, the belt's frame and the small props
// that make it a place. Soft clay, rounded edges, nothing sharp.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, ExtrudeGeometry, Matrix4, Shape, type InstancedMesh } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoundedBox } from "@react-three/drei";

import { BELT, BOARD } from "./layout";
import type { Palette } from "./palette";

/** Frees a geometry or texture made in a `useMemo` once it is replaced or the piece unmounts. */
export function useDisposed(resource: { dispose: () => void }) {
  useEffect(() => () => resource.dispose(), [resource]);
}

/** Clay: rough, with a soft sheen at the edges where light grazes it. */
export function Clay({ color, glow }: { color: string; glow?: string }) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={0.62}
      sheen={0.55}
      sheenRoughness={0.55}
      sheenColor="#ffffff"
      emissive={glow ?? "#000000"}
      emissiveIntensity={glow ? 0.5 : 0}
    />
  );
}

/** A slab rounded in plan, with a soft bevel round its top and bottom edges; its top at y = 0. */
function slab(width: number, depth: number, thickness: number, corner: number, bevel: number) {
  const w = width / 2 - bevel;
  const d = depth / 2 - bevel;
  const r = corner - bevel;
  const shape = new Shape();
  shape.moveTo(-w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d - r);
  shape.quadraticCurveTo(w, d, w - r, d);
  shape.lineTo(-w + r, d);
  shape.quadraticCurveTo(-w, d, -w, d - r);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);
  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 8,
    curveSegments: 24,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -(thickness - bevel), 0);
  return geometry;
}

const TILE = 0.86;
const PITCH = 0.95;

/** The board: a thick rounded slab, its top laid with slightly uneven tiles. */
export function Board({ palette }: { palette: Palette }) {
  const tiles = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new RoundedBoxGeometry(TILE, 0.12, TILE, 2, 0.06), []);
  const body = useMemo(() => slab(BOARD.width, BOARD.depth, BOARD.thickness, BOARD.radius, 0.16), []);
  useDisposed(geometry);
  useDisposed(body);
  const cols = Math.floor((BOARD.width - 0.5) / PITCH);
  const rows = Math.floor((BOARD.depth - 0.5) / PITCH);

  useLayoutEffect(() => {
    const mesh = tiles.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    const base = new Color(palette.tile);
    const tint = new Color();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        matrix.makeTranslation((c - (cols - 1) / 2) * PITCH, 0, (r - (rows - 1) / 2) * PITCH);
        mesh.setMatrixAt(i, matrix);
        // A hand-laid floor: each tile a hair lighter or darker than the next.
        const shade = 1 + (((c * 7 + r * 13) % 5) - 2) * 0.012;
        mesh.setColorAt(i, tint.copy(base).multiplyScalar(shade));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [palette.tile, cols, rows]);

  return (
    <group>
      <mesh geometry={body}>
        <Clay color={palette.board} />
      </mesh>
      <instancedMesh ref={tiles} args={[geometry, undefined, cols * rows]}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
}

/** The belt's body, rails and legs. The chevrons that move live in `stream.tsx`. */
export function BeltFrame({ palette, chutes }: { palette: Palette; chutes: [boolean, boolean] }) {
  const length = BELT.to - BELT.from + 1.4;
  const legs = [];
  for (let x = BELT.from + 0.3; x <= BELT.to - 0.3; x += 1.5) legs.push(x);
  return (
    <group position={[0, 0, BELT.z]}>
      <RoundedBox args={[length, 0.3, BELT.width]} radius={0.12} smoothness={4} position={[0, BELT.top - 0.15, 0]}>
        <Clay color={palette.belt} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[length, 0.1, 0.1]} radius={0.045} smoothness={3} position={[0, BELT.top + 0.02, side * (BELT.width / 2)]}>
          <Clay color={palette.chevron} />
        </RoundedBox>
      ))}
      {legs.flatMap((x) =>
        [-1, 1].map((side) => (
          <mesh key={`${x}${side}`} position={[x, (BELT.top - 0.3) / 2 + 0.03, side * 0.38]}>
            <cylinderGeometry args={[0.1, 0.12, BELT.top - 0.3, 24]} />
            <Clay color={palette.plinth} />
          </mesh>
        )),
      )}
      {chutes.map((open, end) =>
        open ? (
          <mesh key={end} position={[end ? BELT.to : BELT.from, BELT.top + 0.005, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.02, 32]} />
            <meshStandardMaterial color={palette.mouth} roughness={0.9} />
          </mesh>
        ) : null,
      )}
    </group>
  );
}

/** The board's shadow on the floor: one soft shape cast to the front right, as a key light from the back left would. */
export function FloorShadow({ palette }: { palette: Palette }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Drawn off the canvas so that only its blurred shadow lands on it.
      ctx.shadowColor = palette.shadow;
      ctx.shadowBlur = 48;
      ctx.shadowOffsetX = 2000;
      ctx.beginPath();
      ctx.roundRect(70 - 2000, 60, 372, 200, 56);
      ctx.fill();
    }
    return new CanvasTexture(canvas);
  }, [palette.shadow]);
  // A theme switch draws a new texture; the old one is freed here.
  useDisposed(texture);
  return (
    <mesh position={[0.7, -BOARD.thickness - 0.02, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[BOARD.width * 1.38, BOARD.depth * 1.6]} />
      <meshBasicMaterial map={texture} transparent opacity={palette.dark ? 0.9 : 0.42} depthWrite={false} />
    </mesh>
  );
}
