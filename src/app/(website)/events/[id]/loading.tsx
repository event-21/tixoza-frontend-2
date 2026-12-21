// Event page outline while the event loads: poster, title and details on the left, the ticket panel on the right.
import { Bone, SkeletonRegion, SkeletonText } from "@/components/ui/skeletons";

export default function Loading() {
  return (
    <SkeletonRegion label="Loading event" className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-4 sm:pt-10 xl:pt-12 pb-28 lg:pb-[52px]">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_383px] xl:gap-14">
        <div className="min-w-0">
          <Bone className="aspect-[16/9] w-full rounded-[20px]" />
          <div className="mt-6 flex gap-2">
            <Bone className="h-6 w-20 rounded-full" />
            <Bone className="h-6 w-24 rounded-full" />
          </div>
          <Bone className="mt-4 h-9 w-3/4" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Bone className="size-10 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Bone className="h-3 w-20" />
                  <Bone className="h-4 w-36" />
                </div>
              </div>
            ))}
          </div>
          <Bone className="mt-8 h-6 w-32" />
          <SkeletonText lines={4} className="mt-3" />
        </div>
        <div className="space-y-4 rounded-2xl border border-hex-f4ecee bg-surface p-5">
          <Bone className="h-5 w-32" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-hex-f4ecee p-3.5">
              <div className="space-y-2">
                <Bone className="h-4 w-28" />
                <Bone className="h-3 w-16" />
              </div>
              <Bone className="h-9 w-24 rounded-full" />
            </div>
          ))}
          <Bone className="h-12 w-full rounded-full" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
