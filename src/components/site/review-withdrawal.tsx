"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { WithdrawalWords } from "./i18n/review-form";
import { withdrawReview } from "./review-request";

/** The author takes the review down, without asking anybody. Asked twice: there is no way back. */
export function ReviewWithdrawal({ token, words }: { token: string; words: WithdrawalWords }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<"offer" | "question" | "done">("offer");
  const [failure, setFailure] = useState("");
  const [isSending, setIsSending] = useState(false);

  /** The title says what just changed: the keyboard and the screen readers go on from there. */
  const goTo = (next: typeof step) => {
    setFailure("");
    flushSync(() => setStep(next));
    titleRef.current?.focus();
  };

  const withdraw = async () => {
    if (isSending) return;
    setFailure("");
    setIsSending(true);
    const answer = await withdrawReview(token);
    setIsSending(false);
    if (answer === "done") goTo("done");
    else setFailure(words.failures[answer]);
  };

  if (step === "done") {
    return (
      <div className="sent withdrawn">
        <h2 ref={titleRef} tabIndex={-1}>
          {words.done}
        </h2>
        <p>{words.doneText}</p>
      </div>
    );
  }

  const isAsking = step === "question";
  return (
    <div className="sent">
      <h2 ref={titleRef} tabIndex={-1}>
        {isAsking ? words.question : words.title}
      </h2>
      <p>
        {words.text} {isAsking && words.warning}
      </p>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      <div className="actions">
        {isAsking ? (
          <>
            <button type="button" className="pill pill-dark" aria-disabled={isSending} onClick={() => void withdraw()}>
              {isSending ? words.sending : words.confirm}
            </button>
            <button type="button" className="pill pill-outline" onClick={() => goTo("offer")}>
              {words.keep}
            </button>
          </>
        ) : (
          <button type="button" className="pill pill-outline" onClick={() => goTo("question")}>
            {words.ask}
          </button>
        )}
      </div>
    </div>
  );
}
