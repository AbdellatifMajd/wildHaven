"use client";

import type { Ref } from "react";
import { dateText, peopleText, tripText, type BookingTrip, type RequestValues, type RequestWords } from "./booking-request";
import { fill } from "./journey/fill";

/** What was sent, and what it is worth: a request is never shown as a confirmed booking. */
export function BookingRecap({
  values,
  trip,
  reference,
  words,
  titleRef,
  onAgain,
}: {
  values: RequestValues;
  trip?: BookingTrip;
  /** Only a request for a chosen day has one. */
  reference?: string;
  words: RequestWords;
  titleRef: Ref<HTMLHeadingElement>;
  onAgain: () => void;
}) {
  const { sent } = words;
  const lines = [
    [sent.trip, trip ? tripText(trip, values.formula) : sent.noTrip],
    [sent.date, values.date ? dateText(values.date, words.dateLocale) : sent.noDate],
    [sent.people, peopleText(values, words)],
    [sent.contact, [values.email, values.phone].filter((text) => text.trim()).join(" · ")],
    ...(reference ? [[sent.reference, reference]] : []),
  ];
  return (
    <div className="sent">
      <h2 ref={titleRef} tabIndex={-1}>
        {fill(sent.thanks, { name: values.name.trim() })}
      </h2>
      <p>{reference ? sent.booking : trip ? sent.openDate : sent.question}</p>
      <dl className="facts">
        {lines.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="more" onClick={onAgain}>
        {sent.again}
      </button>
    </div>
  );
}
