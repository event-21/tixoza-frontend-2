"use client";

// Shown right after an event is submitted from the wizard's Preview step: tells the organizer it went to review,
// then opens the event's page after a 5-second countdown (or straight away with "Go to event now").
import React, { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "../ui/kit";
import { Modal } from "../ui/modal";

const SECONDS = 5;

export function SubmittedForReview({ eventName, onContinue }: { eventName: string; onContinue: () => void }) {
  const [left, setLeft] = useState(SECONDS);
  const done = useRef(false);
  const go = useRef(onContinue);
  useEffect(() => {
    go.current = onContinue;
  });

  useEffect(() => {
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left > 0 || done.current) return;
    done.current = true;
    go.current();
  }, [left]);

  const continueNow = () => {
    if (done.current) return;
    done.current = true;
    go.current();
  };

  return (
    <Modal
      title="Event submitted for review"
      subtitle={eventName}
      icon={Clock}
      width={460}
      onClose={continueNow}
      footer={
        <Button variant="solid" onClick={continueNow} className="w-full sm:w-auto">
          Go to event now
        </Button>
      }
    >
      <p className="text-[15px] leading-6 text-ink">Your event is automatically submitted for review. Our team will update shortly.</p>
      <p className="mt-4 flex items-center gap-2 text-sm text-body" aria-live="polite">
        <span className="grid size-7 place-items-center rounded-full bg-blush text-sm font-semibold text-brand-accent tabular-nums">{left}</span>
        Taking you to your event in {left} {left === 1 ? "second" : "seconds"}…
      </p>
    </Modal>
  );
}
