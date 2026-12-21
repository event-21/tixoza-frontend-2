// Loading placeholders for checkout, payment and confirmation, shaped like those pages.
import React from "react";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";

const CONTAINER = "w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 pb-12";

function SummaryCard() {
  return (
    <div className="h-fit space-y-4 rounded-2xl border border-hex-f4ecee bg-surface p-5">
      <div className="flex gap-3">
        <Bone className="size-16 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Bone className="h-4 w-3/4" />
          <Bone className="h-3 w-1/2" />
        </div>
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex justify-between">
          <Bone className="h-3.5 w-28" />
          <Bone className="h-3.5 w-16" />
        </div>
      ))}
      <Bone className="h-12 w-full rounded-full" />
    </div>
  );
}

/**
 * Checkout and payment: a form (or the payment methods) on the left, the order summary on the right.
 * `blocks` is how many option cards the left column shows: 3 contact fields at checkout, 4 payment methods on the payment page.
 */
export function CheckoutSkeleton({ label = "Loading checkout", blocks = 3 }: { label?: string; blocks?: number }) {
  return (
    <SkeletonRegion label={label} className={CONTAINER}>
      <Bone className="h-3 w-40" />
      <Bone className="mt-5 h-8 w-56" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-4 rounded-2xl border border-hex-f4ecee bg-surface p-5 sm:p-6">
          <Bone className="h-5 w-44" />
          {Array.from({ length: blocks }, (_, i) => (
            <div key={i} className="space-y-2">
              <Bone className="h-3 w-24" />
              <Bone className="h-12 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <SummaryCard />
      </div>
    </SkeletonRegion>
  );
}

/** Booking confirmation: the success card with its tick, order lines and buttons. */
export function ConfirmationSkeleton() {
  return (
    <SkeletonRegion label="Loading your booking" className={`${CONTAINER} flex justify-center`}>
      <div className="w-full max-w-[640px] rounded-[24px] border border-hex-f4ecee bg-surface p-6 sm:p-10">
        <div className="flex flex-col items-center gap-3">
          <Bone className="size-16 rounded-full" />
          <Bone className="h-7 w-64 max-w-full" />
          <Bone className="h-4 w-80 max-w-full" />
        </div>
        <div className="mt-8 space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex justify-between">
              <Bone className="h-3.5 w-28" />
              <Bone className="h-3.5 w-24" />
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Bone className="h-11 flex-1 rounded-full" />
          <Bone className="h-11 flex-1 rounded-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
