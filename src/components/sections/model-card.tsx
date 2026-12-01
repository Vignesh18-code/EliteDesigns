"use client";

import { Suspense, useEffect, useRef, type RefObject } from "react";
import { Bounds } from "@react-three/drei/core/Bounds.js";
import { useGLTF } from "@react-three/drei/core/Gltf.js";
import { Canvas, useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { cn } from "@/lib/utils";
import { withBasePath } from "@/lib/base-path";

const MODEL_SIDE_VIEW_ROTATION_Y = Math.PI / 4;
const PARALLAX_ROTATION_Y = 0.32;
const PARALLAX_ROTATION_X = 0.16;
const PARALLAX_MOVE_X = 0.15;
const PARALLAX_MOVE_Y = 0.1;
const PARALLAX_SMOOTHING = 0.07;

function Model({
  pointerRef,
}: {
  pointerRef: RefObject<{ x: number; y: number }>;
}) {
  const { scene } = useGLTF(withBasePath("/model.glb"));
  const ref = useRef<Group>(null);

  useFrame(() => {
    if (!ref.current) return;
    const pointer = pointerRef.current;

    ref.current.rotation.y = MathUtils.lerp(
      ref.current.rotation.y,
      MODEL_SIDE_VIEW_ROTATION_Y + pointer.x * PARALLAX_ROTATION_Y,
      PARALLAX_SMOOTHING
    );
    ref.current.rotation.x = MathUtils.lerp(
      ref.current.rotation.x,
      -pointer.y * PARALLAX_ROTATION_X,
      PARALLAX_SMOOTHING
    );
    ref.current.position.x = MathUtils.lerp(
      ref.current.position.x,
      pointer.x * PARALLAX_MOVE_X,
      PARALLAX_SMOOTHING
    );
    ref.current.position.y = MathUtils.lerp(
      ref.current.position.y,
      pointer.y * PARALLAX_MOVE_Y,
      PARALLAX_SMOOTHING
    );
  });

  return (
    <primitive
      ref={ref}
      object={scene}
      rotation={[0, MODEL_SIDE_VIEW_ROTATION_Y, 0]}
    />
  );
}

export default function ModelCard({ className }: { className?: string }) {
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-neutral-100 to-neutral-200 p-6 ring-1 ring-black/10",
        className
      )}
    >
      <div className="text-center">
        <h3 className="text-2xl font-extrabold leading-tight text-neutral-900 sm:text-3xl">
          Unique Animations
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-neutral-700">
          Stand out from the crowd with impressive effects and animations that
          leave a mark on your visitors.
        </p>
      </div>
      <div className="relative -mx-6 mt-1 min-h-40 w-[calc(100%+3rem)] flex-1">
        <Canvas camera={{ position: [0, 0, 3], fov: 45 }}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[3, 3, 3]} intensity={1.2} />
          <directionalLight position={[-3, -2, -3]} intensity={0.4} />
          <Suspense fallback={null}>
            <Bounds fit clip observe margin={1.02}>
              <Model pointerRef={pointerRef} />
            </Bounds>
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
