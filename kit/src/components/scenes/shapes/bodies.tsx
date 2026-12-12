// The physics: one rigid body per shape, a pull to the centre in place of gravity, and the
// pointer as a body of its own. Everything here is tuned to one end: the shapes drift in,
// knock into each other, come to rest within a few seconds, and fall asleep, so the page
// stops paying for them until the pointer wakes them.
import { useEffect, useRef, type ReactNode } from "react";
import { Plane, Raycaster, Vector2, Vector3 } from "three";
import { useThree } from "@react-three/fiber";
import {
  BallCollider,
  CapsuleCollider,
  Physics,
  RigidBody,
  RoundConeCollider,
  RoundCuboidCollider,
  RoundCylinderCollider,
  useAfterPhysicsStep,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";

import type { ShapeSpec } from "./data";
import { PROPORTIONS, holdOf, pullOn, type Placed } from "./layout";
import { ShapeMesh } from "./meshes";

/**
 * Damping is what lets the scene end. Linear 2.4 against a pull of 5 leaves each shape a
 * little under-damped: it overshoots once, nudges a neighbour and stops. Angular 2.5 stops
 * a spin within a second. Lower either and the pile churns for many seconds; raise them
 * and the shapes move as if through syrup.
 */
const MOTION = { linearDamping: 2.4, angularDamping: 2.5, restitution: 0.25, friction: 0.5 } as const;

/** Primitive colliders only: they are exact for these shapes and far cheaper than a hull or a mesh. */
function Collider({ spec }: { spec: ShapeSpec }) {
  const s = spec.size;
  if (spec.kind === "ball") return <BallCollider args={[s * PROPORTIONS.ball.radius]} />;
  if (spec.kind === "capsule") return <CapsuleCollider args={[s * PROPORTIONS.capsule.half, s * PROPORTIONS.capsule.radius]} />;
  if (spec.kind === "ring") {
    // A torus has no primitive collider. A thin disc with the tube's radius as its rounded
    // edge has the ring's outline exactly; nothing passes through the hole, which also
    // keeps two rings from linking and never letting go.
    const { radius, tube } = PROPORTIONS.ring;
    return <RoundCylinderCollider args={[0.01, s * radius, s * tube]} rotation={[Math.PI / 2, 0, 0]} />;
  }
  if (spec.kind === "block") {
    const { half, round } = PROPORTIONS.block;
    const inner = s * (half - round);
    return <RoundCuboidCollider args={[inner, inner, inner, s * round]} />;
  }
  const { radius, half, round } = PROPORTIONS.cone;
  return <RoundConeCollider args={[s * (half - round), s * (radius - round), s * round]} />;
}

function Body({ spec, start, color }: { spec: ShapeSpec; start: Placed; color: string }) {
  const body = useRef<RapierRigidBody>(null);
  // The pull, as an impulse each step. A sleeping body is left alone and the impulse never
  // wakes one: a force that woke its body would keep the whole scene awake for ever.
  useBeforePhysicsStep((world) => {
    const current = body.current;
    if (!current || current.isSleeping()) return;
    const at = current.translation();
    const pull = pullOn([at.x, at.y, at.z]);
    const v = current.linvel();
    const scale = current.mass() * world.timestep * holdOf(Math.hypot(v.x, v.y, v.z));
    current.applyImpulse({ x: pull[0] * scale, y: pull[1] * scale, z: pull[2] * scale }, false);
  });
  return (
    <RigidBody ref={body} colliders={false} position={start.at} rotation={start.rotation} {...MOTION}>
      <Collider spec={spec} />
      <ShapeMesh spec={spec} color={color} />
    </RigidBody>
  );
}


/** Where the pointer's body waits while the pointer is away: behind the camera's far side, touching nothing. */
const AWAY = { x: 0, y: 0, z: -400 };

/**
 * The pointer as a kinematic ball in the plane through the centre that faces the camera.
 * It is moved, never forced: the engine works out its speed from where it was to where it
 * is asked to be, so a fast sweep throws shapes and a slow one leans on them.
 */
function Pointer({ radius }: { radius: number }) {
  const body = useRef<RapierRigidBody>(null);
  const next = useRef<Vector3 | "away" | null>(null);
  const here = useRef(false);
  const canvas = useThree((state) => state.gl.domElement);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    const ray = new Raycaster();
    const plane = new Plane();
    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const point = new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
      ray.setFromCamera(point, camera);
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()), new Vector3());
      next.current = ray.ray.intersectPlane(plane, new Vector3());
    };
    const onLeave = () => (next.current = "away");
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);
    return () => {
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
    };
  }, [canvas, camera]);

  // Only a pointer that moved touches the body, so a still pointer lets everything sleep.
  useBeforePhysicsStep(() => {
    const to = next.current;
    const current = body.current;
    if (!to || !current) return;
    next.current = null;
    if (to === "away") {
      current.setTranslation(AWAY, false);
      here.current = false;
    } else if (here.current) {
      current.setNextKinematicTranslation(to);
    } else {
      // Arriving is a jump, not a sweep in from far away at an enormous speed.
      current.setTranslation(to, true);
      here.current = true;
    }
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[AWAY.x, AWAY.y, AWAY.z]}>
      <BallCollider args={[radius]} />
    </RigidBody>
  );
}

/** Slower than this (world units and radians per second) is a crawl nobody sees. */
const CRAWL = { linear: 0.2, angular: 0.6, steps: 30 } as const;

/**
 * Puts the pile to sleep, and tells the shell when the last body sleeps and when one wakes.
 * A pile held together by a pull never quite stops by itself: the solver trades tiny
 * corrections between neighbours for ever, and each one restarts the engine's own sleep
 * timer for the whole pile. So once every body has crawled for three quarters of a second,
 * they are all put to sleep; the pointer's touch wakes them. At rest nothing is simulated or drawn.
 */
function Rest({ onRest }: { onRest: (rest: boolean) => void }) {
  const resting = useRef<boolean | null>(null);
  const calm = useRef(0);
  useAfterPhysicsStep((world) => {
    let awake = 0;
    let crawling = true;
    world.forEachActiveRigidBody((body) => {
      if (!body.isDynamic()) return;
      awake++;
      const v = body.linvel();
      const w = body.angvel();
      if (Math.hypot(v.x, v.y, v.z) > CRAWL.linear || Math.hypot(w.x, w.y, w.z) > CRAWL.angular) crawling = false;
    });
    calm.current = awake > 0 && crawling ? calm.current + 1 : 0;
    if (calm.current >= CRAWL.steps) {
      world.forEachActiveRigidBody((body) => body.sleep());
      awake = 0;
    }
    const rest = awake === 0;
    if (rest === resting.current) return;
    resting.current = rest;
    onRest(rest);
  });
  return null;
}

export type LiveProps = {
  shapes: ShapeSpec[];
  starts: Placed[];
  colors: string[];
  /** The pointer's ball, in world units. */
  pointer: number;
  playing: boolean;
  onRest: (rest: boolean) => void;
  children?: ReactNode;
};

/**
 * The simulated world. No gravity: the pull is the only force. The engine steps on its own
 * clock and asks for a frame only while a body is awake, so a settled scene costs nothing.
 */
export default function Live({ shapes, starts, colors, pointer, playing, onRest, children }: LiveProps) {
  return (
    <Physics gravity={[0, 0, 0]} colliders={false} paused={!playing} updateLoop="independent">
      {shapes.map((spec, i) => (
        <Body key={i} spec={spec} start={starts[i]} color={colors[i]} />
      ))}
      <Pointer radius={pointer} />
      <Rest onRest={onRest} />
      {children}
    </Physics>
  );
}
