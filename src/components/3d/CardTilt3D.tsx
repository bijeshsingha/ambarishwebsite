"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

interface CardTilt3DProps {
  children: ReactNode;
  className?: string;
  surfaceClassName?: string;
  maxTilt?: number;
}

export default function CardTilt3D({ children, className = "", surfaceClassName = "", maxTilt = 4 }: CardTilt3DProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const motionQuery = useRef<MediaQueryList | null>(null);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !surfaceRef.current) return;

    motionQuery.current ??= window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!motionQuery.current.matches) return;

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const horizontal = Math.max(-0.5, Math.min(0.5, (event.clientX - left) / width - 0.5));
    const vertical = Math.max(-0.5, Math.min(0.5, (event.clientY - top) / height - 0.5));
    surfaceRef.current.style.setProperty("--tilt-x", `${-vertical * maxTilt * 2}deg`);
    surfaceRef.current.style.setProperty("--tilt-y", `${horizontal * maxTilt * 2}deg`);
  };

  const reset = () => {
    surfaceRef.current?.style.removeProperty("--tilt-x");
    surfaceRef.current?.style.removeProperty("--tilt-y");
  };

  return (
    <div className={`tilt-card ${className}`} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
      <div ref={surfaceRef} className={`tilt-card-surface relative h-full ${surfaceClassName}`}>
        {children}
      </div>
    </div>
  );
}
