// The live workshop: everything that needs three.js, loaded only when the stage asks for it.
// An orthographic camera at a three-quarter angle, soft studio light, contact shadows, and
// labels that are real text on the page.
import { useEffect, useRef, useState } from "react";
import { NeutralToneMapping } from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html } from "@react-three/drei";

import { Clock } from "./clock";
import type { DecorPiece, Item, Station } from "./data";
import { Decor } from "./decor";
import { StationPill } from "./label";
import { BOARD, SPAN, TARGET, VIEW_DIRECTION, labelAnchor } from "./layout";
import type { Palette } from "./palette";
import { BeltFrame, Board, FloorShadow } from "./pieces";
import { StationModel } from "./stations";
import { Chevrons, ItemSlot } from "./stream";

export type SceneProps = {
  stations: Station[];
  items: Item[];
  /** The secondary objects on the board; the default set when left out. */
  decor?: DecorPiece[];
  palette: Palette;
  playing: boolean;
  onReady: () => void;
  /** The browser took the 3D context away mid-session: the canvas is blank from here on. */
  onLost: () => void;
};

const CAMERA_AT: [number, number, number] = [
  TARGET[0] + VIEW_DIRECTION[0] * 30,
  TARGET[1] + VIEW_DIRECTION[1] * 30,
  TARGET[2] + VIEW_DIRECTION[2] * 30,
];

/** Keeps the whole board in view: the zoom follows the stage's width. */
function Fit() {
  const camera = useThree((state) => state.camera);
  const width = useThree((state) => state.size.width);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    camera.zoom = width / SPAN;
    camera.lookAt(...TARGET);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, width, invalidate]);
  return null;
}

/** Tells the shell once the first frame is on screen, so the still image can step aside. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const told = useRef(false);
  useFrame(() => {
    if (told.current) return;
    told.current = true;
    requestAnimationFrame(() => requestAnimationFrame(onReady));
  });
  return null;
}

/** Light: a bright, even studio. Dark: a dim room, one warm light pooled on the board. */
function Lights({ palette }: { palette: Palette }) {
  if (palette.dark)
    return (
      <>
        <hemisphereLight args={["#b9c2ff", palette.shadow, 0.55]} />
        <spotLight position={[-2, 14, 6]} angle={0.42} penumbra={0.9} decay={0} intensity={3.4} color="#fff1e0" />
        <directionalLight position={[6, 4, -6]} intensity={0.5} color="#c8d0ff" />
      </>
    );
  return (
    <>
      <hemisphereLight args={["#ffffff", palette.board, 1.5]} />
      <directionalLight position={[-6, 10, 7]} intensity={1.9} color="#fff6ec" />
      <directionalLight position={[7, 5, -5]} intensity={0.55} color="#eef1ff" />
    </>
  );
}

function Labels({ stations, palette }: { stations: Station[]; palette: Palette }) {
  const width = useThree((state) => state.size.width);
  return stations.map((station, i) => (
    <Html key={i} position={labelAnchor(i, stations.length, station.kind, width)} zIndexRange={[10, 0]} pointerEvents="none">
      <StationPill label={station.label} figure={station.figure} tone={palette.tones[i % palette.tones.length]} />
    </Html>
  ));
}

function Workshop({ stations, items, decor, palette }: Omit<SceneProps, "playing" | "onReady" | "onLost">) {
  const n = stations.length;
  return (
    <group>
      <Board palette={palette} />
      <BeltFrame palette={palette} chutes={[stations[0]?.kind !== "gate", stations[n - 1]?.kind !== "gate"]} />
      <Chevrons palette={palette} stations={n} />
      {stations.map((station, i) => (
        <StationModel key={i} station={station} index={i} count={n} palette={palette} />
      ))}
      {stations.map((_, i) => (
        <ItemSlot key={i} slot={i} count={n} items={items} palette={palette} appears={stations[0]?.kind !== "gate"} />
      ))}
      <Decor palette={palette} pieces={decor} />
    </group>
  );
}

export default function Scene({ stations, items, decor, palette, playing, onReady, onLost }: SceneProps) {
  // The labels join once the first frame is drawn: drei's Html can miss its first render
  // when it mounts in the same commit as the canvas, and the still's labels cover until then.
  const [drawn, setDrawn] = useState(false);
  return (
    <Canvas
      orthographic
      dpr={[1, 2]}
      frameloop={playing ? "always" : "demand"}
      camera={{ position: CAMERA_AT, zoom: 40, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", onLost, { once: true });
      }}
    >
      <Fit />
      <FirstFrame
        onReady={() => {
          setDrawn(true);
          onReady();
        }}
      />
      <Lights palette={palette} />
      <Clock playing={playing}>
        <Workshop stations={stations} items={items} decor={decor} palette={palette} />
      </Clock>
      <ContactShadows position={[0, 0.065, 0]} scale={[BOARD.width - 0.4, BOARD.depth - 0.4]} resolution={512} blur={1.4} far={2.2} opacity={palette.dark ? 0.7 : 0.55} color={palette.shadow} />
      <FloorShadow palette={palette} />
      {drawn && <Labels stations={stations} palette={palette} />}
    </Canvas>
  );
}
