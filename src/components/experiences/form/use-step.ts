"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { EXPERIENCE_STEPS, type ExperienceStep } from "./checks";

const toStep = (search: Pick<URLSearchParams, "get">): ExperienceStep =>
  EXPERIENCE_STEPS.find((step) => step === search.get("step")) ?? EXPERIENCE_STEPS[0];

/**
 * Step of the form, kept in the address (?step=route): "Back" and a reload find it again. The
 * screen does not wait for the router, which follows a little later.
 */
export function useStep(): [ExperienceStep, (step: ExperienceStep) => void] {
  const inAddress = toStep(useSearchParams());
  const [step, setStep] = useState(inAddress);
  const [lastAddress, setLastAddress] = useState(inAddress);
  if (inAddress !== lastAddress) {
    setLastAddress(inAddress);
    setStep(inAddress);
  }

  const open = (next: ExperienceStep) => {
    setStep(next);
    if (next !== toStep(new URLSearchParams(window.location.search))) window.history.pushState(null, "", `?step=${next}`);
  };
  return [step, open];
}
