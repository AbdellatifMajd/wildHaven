"use client";

import type { KeyboardEvent, PointerEvent } from "react";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import { AppImage } from "@/components/shared/app-image";

/** Shapes the site crops the cover to: trip cards, then the banner of the trip page. */
const CROPS = [
  { key: "card", ratio: "aspect-[16/10]" },
  { key: "banner", ratio: "aspect-[3/1]" },
] as const;

const STEP = 2;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

/** "50% 46%" -> [50, 46] (the centre while the typed value is incomplete). */
const parse = (value: string): [number, number] => {
  const match = /^(\d{1,3})%\s+(\d{1,3})%$/.exec(value.trim());
  return match ? [Number(match[1]), Number(match[2])] : [50, 50];
};
const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/** The whole cover with the point that stays visible when it is cropped, and both crops. */
export function FocalPointPicker({ src, value, onChange }: { src: string; value: string; onChange: (value: string) => void }) {
  const { t } = useTranslation("experiences");
  const [x, y] = parse(value);
  const move = (nextX: number, nextY: number) => onChange(`${clamp(nextX)}% ${clamp(nextY)}%`);

  const handlePointer = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.type === "pointermove" && event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    move(((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100);
  };

  const handleKey = (event: KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    move(x + step[0], y + step[1]);
  };

  return (
    <div className="flex flex-wrap items-start gap-4">
      <button
        type="button"
        aria-label={t("form.focalPoint.label", { x, y })}
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        onKeyDown={handleKey}
        className="relative w-56 cursor-crosshair touch-none overflow-hidden rounded-md border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <Image src={src} alt="" width={224} height={150} unoptimized draggable={false} className="h-auto w-full" />
        <span
          className="pointer-events-none absolute size-6 -translate-1/2 rounded-full border-2 border-white shadow-popover ring-2 ring-foreground"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </button>
      {CROPS.map(({ key, ratio }) => (
        <figure key={key} className="grid w-48 gap-1">
          <div className={`relative overflow-hidden rounded-md border bg-muted ${ratio}`}>
            <AppImage src={src} alt="" sizes="192px" position={`${x}% ${y}%`} />
          </div>
          <figcaption className="text-xs text-muted-foreground">{t(`form.focalPoint.${key}`)}</figcaption>
        </figure>
      ))}
    </div>
  );
}
