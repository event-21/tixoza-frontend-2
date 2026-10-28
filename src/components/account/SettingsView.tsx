"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatDistanceStrict } from "date-fns";
import {
  ChevronRight,
  CircleCheck,
  FileX2,
  KeyRound,
  Laptop,
  LogOut,
  MonitorSmartphone,
  RotateCcwKey,
  ShieldUser,
  Smartphone,
  SmartphoneNfc,
  Tablet,
  TriangleAlert,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { Profile as ApiProfile } from "@/lib/api/auth";
import { changePassword } from "@/lib/api/attendee";
import { sessionToDevice } from "@/lib/api/attendeeAdapters";
import { ApiError } from "@/lib/api/client";
import { useRevokeOtherSessions, useRevokeSession, useSessions } from "@/lib/attendeeQueries";
import { ME_QUERY_KEY } from "@/lib/session";
import type { DeviceSession } from "@/data/account";
import { ChangePasswordDialog, DeleteAccountDialog } from "./AccountDialogs";

const ink = "text-[#131B2E]";

function DeviceIcon({ s }: { s: DeviceSession }) {
  const cls = "size-5";
  if (/iPad|Tablet/i.test(s.name)) return <Tablet className={cls} aria-hidden="true" />;
  if (s.device === "phone") return <Smartphone className={cls} aria-hidden="true" />;
  return <Laptop className={cls} aria-hidden="true" />;
}

export function SettingsView({ user }: { user: ApiProfile }) {
  const queryClient = useQueryClient();
  const sessionsQuery = useSessions();
  const revokeOne = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  // Current device first, then most recently used.
  const sessions = (sessionsQuery.data?.map((s) => sessionToDevice(s)) ?? []).sort((a, b) => Number(!!b.current) - Number(!!a.current));
  const [dialog, setDialog] = useState<"password" | "delete" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const phone = user.phone || "Not added";

  const flash = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote(null), 2800);
  };

  const passwordAge = user.password_changed_at
    ? `Last changed ${formatDistanceStrict(new Date(user.password_changed_at), new Date(), { roundingMethod: "floor" })} ago`
    : "Never changed";

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[23px] pb-12 xl:pb-[43px]">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs leading-4 text-[#757575]">
        <Link href="/" className="hover:text-brand-accent">
          Home
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href="/account" className="hover:text-brand-accent">
          Account
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span className="font-medium text-brand-accent" aria-current="page">
          Settings
        </span>
      </nav>

      {/* Heading + account pill */}
      <div className="mt-3 flex flex-col gap-3 sm:mt-[13px] lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className={`text-[30px] font-bold leading-10 tracking-[-0.02em] sm:text-4xl ${ink}`}>Settings</h1>
          <p className="mt-[7px] text-sm leading-5 text-[#574144]">
            Manage your account security credentials, active login sessions, and privacy preferences.
          </p>
        </div>
        <span className="flex min-h-[22px] w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-full bg-[#FFF1F2] px-3 py-1 text-[10px] leading-3 lg:py-0">
          <span className="size-2 shrink-0 rounded-full bg-[#059669]" aria-hidden="true" />
          <span className={`font-medium ${ink}`}>
            Account: <span className="break-all text-brand-accent">{user.email}</span>
          </span>
          <span className="text-[#757575]" aria-hidden="true">
            •
          </span>
          <span className="font-medium text-[#047857]">Active</span>
        </span>
      </div>

      {/* Security */}
      <div className="mt-8 flex items-center gap-3 sm:mt-8">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#FFEBF1] text-brand-accent">
          <ShieldUser className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className={`text-2xl font-semibold leading-7 ${ink}`}>Security</h2>
          <p className="mt-0.5 text-xs leading-4 text-[#757575]">Control how you access your TixOZA account and monitor authenticated devices.</p>
        </div>
      </div>

      <section aria-label="Security" className="mt-8 rounded-2xl border border-[#FFEBF1] bg-white px-4 py-6 sm:mt-[33px] sm:px-[31px] sm:pt-[33px] sm:pb-[31px]">
        {/* Password */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#FFD9DD] text-brand-accent">
              <KeyRound className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className={`text-base font-semibold leading-5 ${ink}`}>Password</h3>
              <p className="mt-[5px] text-xs leading-4 text-[#574144]">
                {passwordAge} <span className="tracking-[0.18em]">(••••••••••••)</span>
              </p>
              <p className="mt-2 flex items-center gap-1 text-[10px] leading-3 text-[#6C6C6C]">
                <CircleCheck className="size-3 text-[#059669]" aria-hidden="true" />
                Strong multi-character credential active
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDialog("password")}
            className="ml-[60px] flex h-9 w-fit shrink-0 cursor-pointer items-center gap-2 rounded-full bg-brand-accent px-4 text-xs font-semibold text-white transition hover:bg-[#b23546] active:scale-[0.98] sm:mt-3 sm:ml-0"
          >
            <RotateCcwKey className="size-4" aria-hidden="true" />
            Change Password
          </button>
        </div>

        <hr className="mt-8 border-[#FFEBF1] sm:mt-[58px]" />

        {/* Sessions */}
        <div className="mt-8 flex flex-col gap-3 sm:mt-[34px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#FFEBF1] text-brand-accent">
              <MonitorSmartphone className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className={`text-base font-semibold leading-5 ${ink}`}>Active Sessions</h3>
              <p className="mt-[5px] text-xs leading-[18px] text-[#757575] sm:max-w-[118px]">
                Manage devices and browsers currently logged into your TixOZA account.
              </p>
            </div>
          </div>
          {sessions.some((s) => !s.current) && (
            <button
              type="button"
              disabled={revokeOthers.isPending}
              onClick={() =>
                revokeOthers.mutate(undefined, {
                  onSuccess: ({ revoked }) =>
                    flash(revoked ? `Signed out of ${revoked} other ${revoked === 1 ? "device" : "devices"}.` : "No other devices were signed in."),
                  onError: (e) => flash(e instanceof ApiError ? e.message : "Couldn't sign out other devices. Try again."),
                })
              }
              className="ml-[60px] flex w-fit cursor-pointer items-center gap-2 text-xs font-medium leading-4 text-brand-accent underline underline-offset-2 transition hover:text-brand-deep disabled:cursor-default disabled:opacity-60 sm:ml-0"
            >
              <LogOut className="size-4" aria-hidden="true" />
              {revokeOthers.isPending ? "Signing out…" : "Log Out of All Other Sessions"}
            </button>
          )}
        </div>

        <div className="mt-6 sm:ml-[56px] sm:mt-[23px]">
          {sessionsQuery.isPending && <p className="rounded-xl bg-[#FFEBEB] px-4 py-4 text-xs text-[#574144]">Loading signed-in devices…</p>}
          {sessionsQuery.isError && (
            <p role="alert" className="rounded-xl bg-[#FFEBEB] px-4 py-4 text-xs text-[#574144]">
              Couldn&apos;t load your devices.{" "}
              <button type="button" onClick={() => sessionsQuery.refetch()} className="cursor-pointer font-semibold text-brand-accent hover:text-brand-deep">
                Try again
              </button>
            </p>
          )}
          {sessionsQuery.isSuccess && sessions.length === 0 && (
            <p className="rounded-xl bg-[#FFEBEB] px-4 py-4 text-xs text-[#574144]">
              No devices listed yet. Sign-ins from before device tracking started appear here after you next log in.
            </p>
          )}
          <ul className="flex flex-col">
            {sessions.map((s) =>
              s.current ? (
                <li key={s.id} className="flex flex-wrap items-center gap-4 rounded-xl bg-[#FFEBEB] px-4 py-5 sm:min-h-[138px] sm:flex-nowrap">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-brand-accent">
                    <DeviceIcon s={s} />
                  </span>
                  <div className="min-w-0 basis-[calc(100%-56px)] sm:flex-1 sm:basis-auto">
                    <p className={`text-base font-semibold leading-6 ${ink}`}>{s.name}</p>
                    <span className="mt-1.5 flex h-4 w-fit items-center rounded-full bg-[#D1FAE5] px-2 text-[10px] font-medium leading-3 text-[#065F46]">
                      Current Session
                    </span>
                    <p className="mt-1 text-xs leading-[18px] text-[#757474]">
                      {s.location} • Active now
                    </p>
                  </div>
                  <span className="ml-14 flex h-[22px] shrink-0 items-center rounded-full bg-white px-3 text-[10px] font-medium leading-3 text-[#047857] sm:ml-0">
                    This Device
                  </span>
                </li>
              ) : (
                <li key={s.id} className="flex flex-wrap items-center gap-4 px-4 py-[18px] sm:min-h-[93px] sm:flex-nowrap">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#FFEBF1] text-brand-accent">
                    <DeviceIcon s={s} />
                  </span>
                  <div className="min-w-0 basis-[calc(100%-56px)] sm:flex-1 sm:basis-auto">
                    <p className={`text-base font-medium leading-6 ${ink}`}>{s.name}</p>
                    <p className="mt-0.5 text-xs leading-[18px] text-[#757575]">
                      {s.location} • {s.activity}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={revokeOne.isPending && revokeOne.variables === s.id}
                    onClick={() =>
                      revokeOne.mutate(s.id, {
                        onSuccess: () => flash(`${s.name} has been signed out.`),
                        onError: (e) => flash(e instanceof ApiError ? e.message : `Couldn't sign out ${s.name}. Try again.`),
                      })
                    }
                    className="ml-14 h-7 shrink-0 cursor-pointer rounded-full bg-[#FFEBF1] px-[17px] text-xs font-medium text-[#574144] transition hover:bg-rose-100 hover:text-brand-accent disabled:cursor-default disabled:opacity-60 sm:ml-0"
                  >
                    {revokeOne.isPending && revokeOne.variables === s.id ? "Signing out…" : "Revoke"}
                  </button>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      {/* Delete account */}
      <section
        aria-labelledby="delete-title"
        className="mt-10 flex flex-col gap-5 rounded-2xl bg-[#FFF4F5] px-4 py-6 sm:mt-16 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pt-[33px] sm:pb-[33px]"
      >
        <div className="flex gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-[#BA1A1A]">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="delete-title" className={`text-lg font-semibold leading-6 ${ink}`}>
              Delete Account
            </h2>
            <p className="mt-[5px] max-w-[640px] text-sm leading-5 text-[#6C6C6C]">
              Permanently delete your TixOZA account, personal data, saved event bookmarks, and active ticketing history. Once deleted, this
              action cannot be undone and any digital passes in your wallet will become invalid.
            </p>
            <p className="mt-[13px] flex items-start gap-1.5 text-[10px] leading-3 text-[#574144]">
              <SmartphoneNfc className="size-3 shrink-0 text-[#BA1A1A]" aria-hidden="true" />
              Safety requirement: Requires OTP verification sent to registered mobile ({phone}).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDialog("delete")}
          className="ml-[60px] flex h-9 w-fit shrink-0 cursor-pointer items-center gap-2 rounded-full bg-white px-6 text-xs font-semibold text-[#BA1A1A] shadow-[0_2px_8px_rgba(15,23,42,0.05)] transition hover:bg-red-50 sm:ml-0"
        >
          <FileX2 className="size-4" aria-hidden="true" />
          Delete Account
        </button>
      </section>

      {note && (
        <p
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs text-white shadow-lg xl:bottom-8"
        >
          {note}
        </p>
      )}

      <ChangePasswordDialog
        open={dialog === "password"}
        onClose={() => setDialog(null)}
        onSubmit={async (current, next) => {
          await changePassword(current, next);
          queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
        }}
      />
      <DeleteAccountDialog open={dialog === "delete"} phone={phone} onClose={() => setDialog(null)} />
    </div>
  );
}
