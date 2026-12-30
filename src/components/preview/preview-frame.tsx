"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/states";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import { PREVIEW_PATH, readMessage, readyMessage, sendMessage, type PageMessage } from "./message";

/** Width of the screen shown, in CSS pixels. */
const WIDTHS = { phone: 390, computer: 1280 } as const;
export type Device = keyof typeof WIDTHS;

/** After this time without a sign of the frame, something is wrong. */
const PATIENCE_MS = 15_000;

type Room = { width: number; height: number };

/** A phone is shown at its size, or a little narrower; a computer is made smaller to fit in the room. */
function layoutOf(device: Device, room: Room) {
  const width = device === "phone" ? Math.min(WIDTHS.phone, room.width) : WIDTHS.computer;
  const scale = Math.min(1, room.width / width);
  return {
    screen: { width: width * scale, height: room.height },
    frame: { width, height: room.height / scale, transform: `scale(${scale})`, transformOrigin: "0 0" },
  };
}

/** The room that an element takes, followed as it changes. A hidden page has none: the last one is kept. */
function useRoom() {
  const [room, setRoom] = useState<Room | null>(null);
  const measure = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const { width, height } = contentRect;
      if (width > 0 && height > 0) setRoom({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [room, measure] as const;
}

/** The page of the site, drawn in a frame by the site's own components (./preview-screen.tsx), with what `message` says. */
export function PreviewFrame({ message, device, className }: { message: PageMessage; device: Device; className?: string }) {
  const { t } = useTranslation("preview");
  const [room, measure] = useRoom();
  const frame = useRef<HTMLIFrameElement>(null);
  /** How many times the frame said that it is ready: again each time it is loaded. */
  const [loads, setLoads] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [isLate, setIsLate] = useState(false);
  const isLoading = loads === 0;

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (readMessage(event, frame.current?.contentWindow, readyMessage)) setLoads((count) => count + 1);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    const target = frame.current?.contentWindow;
    if (loads > 0 && target) sendMessage(target, message);
  }, [message, loads]);

  useEffect(() => {
    if (!isLoading) return;
    const timer = window.setTimeout(() => setIsLate(true), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [isLoading, attempt]);

  const retry = () => {
    setIsLate(false);
    setAttempt((count) => count + 1);
  };
  const layout = room && layoutOf(device, room);

  return (
    <div ref={measure} aria-busy={isLoading} className={cn("relative min-w-0 overflow-hidden bg-muted", className)}>
      {isLoading && !isLate && <Skeleton className="absolute inset-0" />}
      {layout && (
        <div className="mx-auto overflow-hidden" style={layout.screen}>
          <iframe
            key={attempt}
            ref={frame}
            src={PREVIEW_PATH}
            title={t(`frame.${device}`)}
            // No form, no new tab, and the dashboard around it cannot be replaced.
            sandbox="allow-scripts allow-same-origin"
            className={cn("block max-w-none border-0", isLoading && "invisible")}
            style={layout.frame}
          />
        </div>
      )}
      {isLoading && isLate && (
        <div className="absolute inset-0 bg-background p-4">
          <ErrorState title={t("late.title")} description={t("late.description")} onRetry={retry} />
        </div>
      )}
    </div>
  );
}
