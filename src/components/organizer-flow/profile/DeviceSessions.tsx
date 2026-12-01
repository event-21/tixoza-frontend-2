"use client";

// "Active Device Sessions" on the organizer Settings tab: same accounts/sessions/ API as the attendee account page.
import React from "react";
import { toast } from "sonner";
import { Laptop, MonitorSmartphone, Smartphone } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { sessionToDevice } from "@/lib/api/attendeeAdapters";
import { useRevokeOtherSessions, useRevokeSession, useSessions } from "@/lib/attendeeQueries";
import { SkeletonRows } from "@/components/ui/skeletons";
import { Button, cx } from "../ui/kit";

const message = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

export function DeviceSessions() {
  const query = useSessions();
  const revokeOne = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const sessions = query.data?.map((s) => sessionToDevice(s)) ?? [];

  const signOutOthers = () =>
    revokeOthers.mutate(undefined, {
      onSuccess: ({ revoked }) =>
        toast.success(revoked ? `Signed out of ${revoked} other ${revoked === 1 ? "device" : "devices"}` : "No other devices were signed in"),
      onError: (err) => toast.error(message(err, "Couldn't sign out other devices. Try again.")),
    });

  return (
    <div className="mt-5 rounded-xl border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
            <MonitorSmartphone className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-bold leading-[22px] text-ink">Active Device Sessions</h3>
            <p className="text-[13px] leading-5 text-body">Browsers and apps signed in to your account. Sign out any you don&apos;t recognise.</p>
          </div>
        </div>
        {sessions.some((s) => !s.current) && (
          <Button variant="outline" size="sm" onClick={signOutOthers} loading={revokeOthers.isPending} className="w-full sm:w-auto">
            Log Out All Other Sessions
          </Button>
        )}
      </div>

      {query.isPending && <SkeletonRows rows={2} label="Loading signed-in devices" className="mt-[18px] rounded-xl bg-blush" />}
      {query.isError && (
        <p role="alert" className="mt-[18px] rounded-xl bg-blush px-4 py-4 text-[13px] text-body">
          Couldn&apos;t load your devices.{" "}
          <button type="button" onClick={() => query.refetch()} className="cursor-pointer font-semibold text-brand-accent hover:underline">
            Try again
          </button>
        </p>
      )}
      {query.isSuccess && sessions.length === 0 && (
        <p className="mt-[18px] rounded-xl bg-blush px-4 py-4 text-[13px] text-body">
          No devices listed yet. Sign-ins from before device tracking started appear here after you next log in.
        </p>
      )}

      {sessions.length > 0 && (
        <ul className="mt-[18px] space-y-3">
          {sessions.map((s) => {
            const revoking = revokeOne.isPending && revokeOne.variables === s.id;
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-blush px-4 py-3.5 sm:flex-nowrap">
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-lg", s.current ? "bg-[#ECFDF5] text-[#059669]" : "bg-white text-body")}>
                  {s.device === "desktop" ? <Laptop className="size-5" aria-hidden="true" /> : <Smartphone className="size-5" aria-hidden="true" />}
                </span>
                {/* On phones the status / revoke control drops under the text, lined up with it. */}
                <div className="min-w-0 basis-[calc(100%-52px)] sm:flex-1 sm:basis-auto">
                  <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold leading-5 text-ink">
                    {s.name}
                    {s.current && <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold leading-3 text-[#059669]">This Device</span>}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-5 text-body">
                    {s.location} • {s.activity}
                  </p>
                </div>
                {s.current ? (
                  <span className="ml-[52px] flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#059669] sm:ml-0">
                    <span className="size-2 rounded-full bg-[#059669]" aria-hidden="true" />
                    Active Now
                  </span>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={revoking}
                    onClick={() =>
                      revokeOne.mutate(s.id, {
                        onSuccess: () => toast.success(`${s.name} has been signed out`),
                        onError: (err) => toast.error(message(err, `Couldn't sign out ${s.name}. Try again.`)),
                      })
                    }
                    className="ml-[52px] shrink-0 sm:ml-0"
                  >
                    Revoke Session
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
