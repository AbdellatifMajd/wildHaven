"use client";

import { useEffect, useRef, useState } from "react";

/** Whether the element has come on the screen: a map is heavy, and cannot be drawn in a hidden panel. */
export function useWasSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [wasSeen, setWasSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || wasSeen) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setWasSeen(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [wasSeen]);

  return { ref, wasSeen };
}
