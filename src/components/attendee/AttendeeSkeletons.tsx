// Loading placeholders for the signed-in attendee pages, shaped like the pages they stand in for.
import React from "react";
import { Bone, SkeletonCardGrid, SkeletonFields, SkeletonRegion, SkeletonStats } from "@/components/ui/skeletons";

const CONTAINER = "w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 pb-12";

function Heading() {
  return (
    <>
      <Bone className="h-3 w-40" />
      <div className="mt-5 space-y-2.5">
        <Bone className="h-8 w-64 max-w-full" />
        <Bone className="h-4 w-96 max-w-full" />
      </div>
    </>
  );
}

function Tabs() {
  return (
    <div className="mt-6 flex gap-2" aria-hidden="true">
      {["w-24", "w-20", "w-28"].map((w) => (
        <Bone key={w} className={`h-9 rounded-full ${w}`} />
      ))}
    </div>
  );
}

/** My Account: greeting, stat tiles, next pass card and quick links. */
export function AccountSkeleton() {
  return (
    <SkeletonRegion label="Loading your account" className={CONTAINER}>
      <Heading />
      <SkeletonStats count={3} className="mt-8 lg:grid-cols-3" />
      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex gap-5 rounded-2xl border border-hex-f4ecee bg-surface p-5">
          <Bone className="size-28 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-3">
            <Bone className="h-5 w-3/4" />
            <Bone className="h-3.5 w-1/2" />
            <Bone className="h-3.5 w-2/5" />
            <Bone className="mt-4 h-9 w-36 rounded-full" />
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-hex-f4ecee bg-surface p-5">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Bone className="size-9 shrink-0 rounded-lg" />
              <Bone className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** My Tickets / Orders: heading, status tabs and stacked booking cards. */
export function BookingListSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <SkeletonRegion label={label} className={CONTAINER}>
      <Heading />
      <Tabs />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-4 rounded-xl border border-hex-f4ecee bg-surface p-4 sm:flex-row sm:items-center sm:p-5">
            <Bone className="h-36 w-full shrink-0 rounded-lg sm:h-24 sm:w-40" />
            <div className="min-w-0 flex-1 space-y-2.5">
              <Bone className="h-3 w-32" />
              <Bone className="h-5 w-3/4" />
              <Bone className="h-3.5 w-1/2" />
            </div>
            <div className="flex gap-2 sm:flex-col">
              <Bone className="h-9 w-28 rounded-full" />
              <Bone className="h-9 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** Saved events: heading and a grid of event cards. */
export function SavedSkeleton() {
  return (
    <SkeletonRegion label="Loading saved events" className={CONTAINER}>
      <Heading />
      <SkeletonCardGrid count={6} className="mt-8 lg:grid-cols-3 xl:grid-cols-4" />
    </SkeletonRegion>
  );
}

/** Account settings: heading and form cards. */
export function SettingsSkeleton() {
  return (
    <SkeletonRegion label="Loading settings" className={CONTAINER}>
      <Heading />
      <div className="mt-8 space-y-5">
        {[4, 2, 2].map((n, i) => (
          <div key={i} className="rounded-2xl border border-hex-f4ecee bg-surface p-5 sm:p-6">
            <Bone className="h-5 w-48" />
            <Bone className="mt-2 h-3.5 w-72 max-w-full" />
            <SkeletonFields count={n} className="mt-5" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** Gate pass: title row, the ticket card with its QR and the action buttons. */
export function PassSkeleton() {
  return (
    <SkeletonRegion label="Loading your pass" className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-12 pb-12">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2.5">
          <Bone className="h-8 w-72 max-w-full" />
          <Bone className="h-4 w-56" />
        </div>
        <div className="flex gap-2">
          <Bone className="h-10 w-32 rounded-full" />
          <Bone className="h-10 w-32 rounded-full" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="overflow-hidden rounded-[24px] border border-hex-f4ecee bg-surface">
          <Bone className="h-48 w-full rounded-none sm:h-60" />
          <div className="grid gap-4 p-6 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-2">
                <Bone className="h-3 w-20" />
                <Bone className="h-4 w-36" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 rounded-[24px] border border-hex-f4ecee bg-surface p-6">
          <Bone className="size-52 rounded-xl" />
          <Bone className="h-4 w-40" />
          <Bone className="h-10 w-full rounded-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
