"use client";

import { useSyncExternalStore } from "react";
import { hasRefusalSignal, isRefused, onChoice, setRefused } from "./audience-choice";

const readChoice = () => (hasRefusalSignal() ? "signal" : isRefused() ? "refused" : "counted");
/** The page is the same for everybody: the choice is read in the browser. */
const unknownChoice = () => "counted";

/** Refuses to be counted, or accepts again (page /privacy). */
export function AudienceButton({ words }: { words: { refuse: string; refused: string; accept: string; signal: string } }) {
  const choice = useSyncExternalStore(onChoice, readChoice, unknownChoice);
  return (
    <div className="audience">
      <p role="status">{choice === "signal" ? words.signal : choice === "refused" && words.refused}</p>
      {choice !== "signal" && (
        <button type="button" className="pill pill-outline" onClick={() => setRefused(choice === "counted")}>
          {choice === "refused" ? words.accept : words.refuse}
        </button>
      )}
    </div>
  );
}
