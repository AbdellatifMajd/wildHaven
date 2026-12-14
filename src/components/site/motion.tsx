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

/**
 * Sticky site header that slides away while the visitor scrolls down and comes back
 * as soon as they scroll up, so "Book a trip" stays one gesture away on long pages.
 * With reduced motion it simply stays (CSS drops the transition).
 */
export function StickyNav({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    let last = scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = scrollY;
      // Hide only past the header itself, and ignore tiny moves.
      if (Math.abs(y - last) < 6) return;
      nav.dataset.hidden = y > last && y > nav.offsetHeight * 2 && !nav.contains(document.activeElement) ? "true" : "false";
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <nav ref={ref} className="nav" aria-label="Main" data-hidden="false">
      {children}
    </nav>
  );
}

/**
 * Scrolls to `#slug` once the trip list is on the page. The list streams in after
 * the first paint (it is read from the database at request time), so on a full page
 * load the browser looks for the anchor before it exists and stays at the top.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    target?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  }, []);
  return null;
}
