import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
function Air({ terrain }) {
  const ref = useRef(),
    pts = useMemo(
      () => Float32Array.from({ length: 165 }, () => Math.random() * 10 - 5),
      [],
    );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ref.current.rotation.y = t * 0.016;
    ref.current.position.y = Math.sin(t * 0.25) * 0.4;
    ref.current.material.opacity = 0.25 + Math.sin(t) * 0.1;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pts, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={terrain === "island" ? "#ceefff" : "#ffe2ad"}
        transparent
        size={0.028}
      />
    </points>
  );
}
export default function Scene({ terrain }) {
  const ok = useMemo(
    () => !!document.createElement("canvas").getContext("webgl2"),
    [],
  );
  return ok ? (
    <Canvas
      dpr={1}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
    >
      <Air terrain={terrain} />
    </Canvas>
  ) : null;
}
