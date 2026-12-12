// The live scene: everything that needs three.js, loaded only when the stage asks for it;
// the physics engine is a second lazy chunk, fetched only when something will be simulated. A long lens looking slightly down, a studio built from light
// panels (no image file), one key light that casts the soft shadows the shapes lay on each
// other, and a floor shadow under the cluster.
//
// Colour: tones arrive as sRGB hex and three.js converts them to linear for lighting and
// back to sRGB on output (its default colour management, left on). Neutral tone mapping
// then keeps a pastel's hue and lightness where filmic curves would grey it.
import { Suspense, lazy, useEffect, useMemo, useRef } from "react";
import { NeutralToneMapping } from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";

import type { ShapeSpec } from "./data";
import { LENS, PACKED, clusterRadius, compose, scatter, spanOf, zoomFor } from "./layout";
import { ShapeMesh } from "./meshes";
import { toneOf, type Palette } from "./palette";

// The engine is some 800 kB of WebAssembly on the wire: reduced motion, which simulates nothing, never asks for it.
const Live = lazy(() => import("./bodies"));

export type SceneProps = {
  shapes: ShapeSpec[];
  palette: Palette;
  /** false stops the simulation where it is: off screen, in a hidden tab, or paused by the reader. */
  playing: boolean;
  /** true shows the composed arrangement in 3D with no physics at all: reduced motion. */
  still: boolean;
  /** A phone's stage: a lower pixel-ratio cap and a smaller shadow map. */
  narrow: boolean;
  onReady: () => void;
  /** The browser took the 3D context away mid-session: the canvas is blank from here on. */
  onLost: () => void;
  onRest: (rest: boolean) => void;
};

const CAMERA_AT: [number, number, number] = [0, Math.sin(LENS.tilt) * LENS.distance, Math.cos(LENS.tilt) * LENS.distance];

/** Keeps the cluster and the room round it in view: the zoom follows the stage's shorter side. */
function Fit({ span }: { span: number }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    camera.zoom = zoomFor(size.width, size.height, span);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, span, invalidate]);
  return null;
}

/** Tells the shell once a frame with the shapes in it is on screen, so the still can step aside. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const told = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => invalidate(), [invalidate]);
  useFrame(() => {
    if (told.current) return;
    told.current = true;
    requestAnimationFrame(() => requestAnimationFrame(onReady));
  });
  return null;
}

/**
 * The studio. The environment is three panels and a dim room, rendered once into a cube
 * map: a wide soft box overhead for the sheen, a tall strip to one side for a rim, and a
 * warm card below so an underside is a colour and not grey. The key light adds direction
 * and the shadows. Together they stay under the level that would bleach a pastel.
 */
function Studio({ palette, reach, narrow }: { palette: Palette; reach: number; narrow: boolean }) {
  const dark = palette.dark;
  const map = narrow ? 1024 : 2048;
  return (
    <>
      <Environment resolution={256} frames={1} environmentIntensity={dark ? 0.55 : 0.85}>
        <color attach="background" args={[dark ? "#1b1d26" : "#8f8f95"]} />
        <Lightformer form="rect" intensity={dark ? 3 : 2.2} color="#ffffff" position={[0, 10, 4]} rotation-x={Math.PI / 2} scale={[16, 10, 1]} />
        <Lightformer form="rect" intensity={dark ? 2 : 1.2} color={palette.key} position={[-11, 2, 4]} rotation-y={Math.PI / 2} scale={[8, 12, 1]} />
        <Lightformer form="rect" intensity={dark ? 0.9 : 1.1} color={palette.bounce} position={[0, -9, 2]} rotation-x={-Math.PI / 2} scale={[18, 12, 1]} />
      </Environment>
      <directionalLight
        castShadow
        color={palette.key}
        intensity={dark ? 1.5 : 1.35}
        position={[-reach * 1.2, reach * 2.2, reach * 2.6]}
        shadow-mapSize={[map, map]}
        shadow-radius={6}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach * 1.6, reach * 1.6, reach * 1.6, -reach * 1.6, 0.5, reach * 8]} />
      </directionalLight>
    </>
  );
}

/** The composed arrangement as plain meshes: what reduced motion shows, with no engine loaded behind it. */
function Composed({ shapes, colors }: { shapes: ShapeSpec[]; colors: string[] }) {
  const placed = useMemo(() => compose(shapes), [shapes]);
  return shapes.map((spec, i) => (
    <group key={i} position={placed[i].at} rotation={placed[i].rotation}>
      <ShapeMesh spec={spec} color={colors[i]} />
    </group>
  ));
}

type WorldProps = Pick<SceneProps, "shapes" | "playing" | "still" | "onReady" | "onRest"> & { colors: string[]; radius: number };

function World({ shapes, colors, radius, playing, still, onReady, onRest }: WorldProps) {
  // The ring starts at the stage's edges: the shapes are seen arriving, not waited for.
  const starts = useMemo(() => scatter(shapes, radius * 1.1), [shapes, radius]);
  if (still)
    return (
      <>
        <Composed shapes={shapes} colors={colors} />
        <FirstFrame onReady={onReady} />
      </>
    );
  return (
    // The engine arrives a moment after the canvas; nothing is drawn, and the still stays, until it has.
    <Suspense fallback={null}>
      <Live shapes={shapes} starts={starts} colors={colors} pointer={radius * 0.3} playing={playing} onRest={onRest}>
        <FirstFrame onReady={onReady} />
      </Live>
    </Suspense>
  );
}

export default function Scene({ shapes, palette, playing, still, narrow, onReady, onLost, onRest }: SceneProps) {
  const composed = useMemo(() => clusterRadius(shapes, compose(shapes)), [shapes]);
  // The radius everything is sized by: the camera's fit, the light's reach, the floor's distance.
  const radius = still ? composed : composed * PACKED;
  const colors = useMemo(() => shapes.map((spec) => toneOf(spec.tone, palette)), [shapes, palette]);
  return (
    <Canvas
      // Percentage-closer filtering: the soft-edged shadow map this three.js version has.
      shadows="percentage"
      // Past 2 (1.5 on a phone) the extra pixels cost frames and show nothing on shapes this soft.
      dpr={[1, narrow ? 1.5 : 2]}
      // A frame is drawn when something asks for one: the engine while a body moves, the fit on a resize.
      frameloop="demand"
      camera={{ fov: LENS.fov, position: CAMERA_AT, near: 1, far: LENS.distance * 2 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", onLost, { once: true });
      }}
    >
      <Fit span={spanOf(radius)} />
      <Studio palette={palette} reach={radius} narrow={narrow} />
      <World shapes={shapes} colors={colors} radius={radius} playing={playing} still={still} onReady={onReady} onRest={onRest} />
      {/* The floor shadow: the cluster seen from below, blurred. It is what says the shapes float over something. */}
      <ContactShadows position={[0, -radius * 1.05, 0]} scale={radius * 3.2} resolution={narrow ? 256 : 512} blur={2.6} far={radius * 2.2} opacity={palette.dark ? 0.75 : 0.42} color={palette.shadow} />
    </Canvas>
  );
}
