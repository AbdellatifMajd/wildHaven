"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Hero whose photo follows the pointer a little (fine pointers only, never with reduced motion). */
export function ParallaxHero({ className, children }: { className: string; children: ReactNode }) {
  const move = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || calm()) return;
    const hero = event.currentTarget;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--px", ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
    hero.style.setProperty("--py", ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const reset = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--px", "0");
    event.currentTarget.style.setProperty("--py", "0");
  };

  return (
    <header className={className} onPointerMove={move} onPointerLeave={reset}>
      {children}
    </header>
  );
}

/**
 * Arch photo that rises into view once. The parent section is observed, because
 * a fully clipped element never counts as visible.
 */
export function RevealArch({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el?.parentElement || calm() || !("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.reveal = "wait";
    const watcher = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        el.dataset.reveal = "in";
        watcher.disconnect();
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    watcher.observe(el.parentElement);
    return () => watcher.disconnect();
  }, []);

  return (
    <div ref={ref} className="arch" data-reveal="">
      {children}
    </div>
  );
}
