"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Ban, History, Mail, Trash2, X } from "lucide-react";
import { ORGANIZER_DASHBOARD, organizerEvent, organizerProfileTab } from "@/lib/organizer";
import { ORG_KEYS } from "@/lib/organizer-flow/keys";
import {
  clearDraft,
  createEventFlow,
  draftKey,
  emptyForm,
  failureOf,
  formFromServer,
  isVerificationError,
  LAST_STEP,
  loadDraft,
  notifiesHolders,
  planEdit,
  planIsEmpty,
  saveDraft,
  saveEditFlow,
  STANDARD_CITIES,
  stepErrors,
  stepOfField,
  STEPS,
  type CheckContext,
  type EditPlan,
  type Errors,
  type GuestList,
  type SubmitOutcome,
  type TierDraft,
  type WizardFiles,
  type WizardForm,
  useWizardOrganizer,
  useWizardSource,
} from "@/lib/organizer-flow/wizard";
import { categoryOptions, type EventDetailData } from "@/lib/portal/eventsAdapters";
import { useEventsMeta } from "@/lib/portal/eventsQueries";
import { useCurrentUser } from "@/lib/session";
import { Card, cx, ErrorState, PageContainer, Skeleton } from "../ui/kit";
import { ConfirmDialog } from "../ui/modal";
import { timeAgo } from "../ui/format";
import { BottomBar, Stepper } from "./parts";
import { StepDetails } from "./StepDetails";
import { StepVenue } from "./StepVenue";
import { StepTickets } from "./StepTickets";
import { StepPhotos } from "./StepPhotos";
import { StepPreview } from "./StepPreview";
import { SubmittedForReview } from "./SubmittedForReview";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";

const NO_FILES: WizardFiles = { thumbnail: null, gallery: [], removedAttachments: [], guests: null };
/** Form keys a server error may sit on, cleared as soon as that input changes. */
const CLEARS: Partial<Record<keyof WizardForm, string[]>> = { startTime: ["startDate"], endTime: ["endDate"], visibility: ["guests"] };

/**
 * Create Event wizard (screens 12–16). With `eventId` it edits that event: prefilled from the API, saves only what
 * changed and says "Save Changes" on the last step.
 */
export function EventWizard({ eventId }: { eventId?: string }) {
  const me = useCurrentUser();
  const source = useWizardSource(eventId);
  const userId = me.data?.id ?? "me";

  if (!eventId) return <Wizard key="new" userId={userId} initial={emptyForm()} />;

  const failed = source.event.error ?? source.tickets.error;
  if (failed)
    return (
      <Frame>
        <Card className="mt-[31px]">
          <ErrorState
            error={failed}
            onRetry={() => {
              void source.event.refetch();
              void source.tickets.refetch();
            }}
          />
        </Card>
      </Frame>
    );
  if (!source.event.data || !source.tickets.data) return <WizardSkeleton />;
  const event = source.event.data;
  // null while unknown (loading or failed): an existing private event isn't forced to upload a list again.
  const invitedCount = event.privacy !== "private" ? 0 : (source.invitations.data?.length ?? null);
  return <Wizard key={event.id} userId={userId} event={event} initial={formFromServer(event, source.tickets.data)} invitedCount={invitedCount} />;
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer>
      <Link href={ORGANIZER_DASHBOARD} className="relative ml-2.5 mt-3 inline-flex items-center gap-2 text-sm before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] font-semibold text-brand-accent hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Dashboard
      </Link>
      {children}
    </PageContainer>
  );
}

function WizardSkeleton() {
  return (
    <Frame>
      <Card as="div" className="mt-[31px] p-[33px]">
        <span className="sr-only" role="status">
          Loading event
        </span>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-80" />
        <div className="mt-6 grid grid-cols-5 gap-[13px]">
          {STEPS.map((s) => (
            <Skeleton key={s} className="h-[68px] rounded-xl" />
          ))}
        </div>
        <div className="mt-10 grid grid-cols-2 gap-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </Card>
    </Frame>
  );
}

function Wizard({
  userId,
  initial,
  event,
  invitedCount = 0,
}: {
  userId: string;
  initial: WizardForm;
  event?: EventDetailData;
  invitedCount?: number | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const editing = !!event;
  const organizer = useWizardOrganizer(!editing);
  const meta = useEventsMeta();
  const key = draftKey(userId, event?.id);

  // The wizard only mounts in the browser (OrganizerOnly shows a spinner during SSR), so the draft can be read here.
  const [restored, setRestored] = useState(() => loadDraft(key));
  const [original] = useState(initial);
  const [form, setForm] = useState<WizardForm>(() => restored?.form ?? initial);
  const [step, setStep] = useState(() => restored?.step ?? 0);
  const [files, setFiles] = useState<WizardFiles>(NO_FILES);
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  /** Set after an event goes to review: the "submitted for review" popup, then its page. */
  const [reviewRedirect, setReviewRedirect] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(() => restored?.savedAt ?? null);
  const [now, setNow] = useState(() => Date.now());
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [removing, setRemoving] = useState<TierDraft | null>(null);
  const [notify, setNotify] = useState<EditPlan | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);
  const lastSaved = useRef(JSON.stringify(restored?.form ?? initial));

  const initialJson = useMemo(() => JSON.stringify(initial), [initial]);
  const originalTiers = useMemo(() => new Map(original.tiers.map((t) => [t.serverId!, t])), [original]);
  const attachments = useMemo(() => (event?.attachments ?? []).filter((a) => !files.removedAttachments.includes(a.id)), [event, files.removedAttachments]);
  const categories = useMemo(() => categoryOptions(meta.data?.categories, original.category), [meta.data, original.category]);
  const cities = useMemo(() => {
    const byKey = new Map<string, string>();
    for (const c of [original.city, ...(meta.data?.cities ?? []), ...STANDARD_CITIES].map((c) => c?.trim()).filter(Boolean)) if (!byKey.has(c.toLowerCase())) byKey.set(c.toLowerCase(), c);
    return [...byKey.values()].sort((a, b) => a.localeCompare(b));
  }, [meta.data, original.city]);

  const ctx: CheckContext = { editing, files, hasImage: !!event?.image, invitedCount, originalTiers, now };
  const errors: Errors = {};
  for (const s of checked) Object.assign(errors, stepErrors(s, form, ctx));
  Object.assign(errors, serverErrors);

  /* Draft auto-save: debounced, only once something changed, never after a successful submit. */
  useEffect(() => {
    if (submitted.current) return;
    const json = JSON.stringify(form);
    if (json === lastSaved.current) return;
    const timer = window.setTimeout(() => {
      if (submitted.current) return;
      lastSaved.current = json;
      if (json === initialJson) {
        clearDraft(key);
        setSavedAt(null);
      } else if (saveDraft(key, { form, step, savedAt: Date.now() })) setSavedAt(Date.now());
    }, 800);
    return () => window.clearTimeout(timer);
  }, [form, step, key, initialJson]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const update = useCallback((patch: Partial<WizardForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setServerErrors((current) => {
      const drop = new Set(Object.keys(patch).flatMap((k) => [k, ...(CLEARS[k as keyof WizardForm] ?? [])]));
      if (![...drop].some((k) => k in current)) return current;
      return Object.fromEntries(Object.entries(current).filter(([k]) => !drop.has(k)));
    });
  }, []);

  const setFile = (patch: Partial<WizardFiles>, clears: string) => {
    setFiles((f) => ({ ...f, ...patch }));
    setServerErrors((current) => (clears in current ? Object.fromEntries(Object.entries(current).filter(([k]) => k !== clears)) : current));
  };

  const scrollToTop = () => requestAnimationFrame(() => root.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  const scrollToError = () =>
    requestAnimationFrame(() => {
      const target = root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]');
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (target.matches("input, select, textarea")) target.focus({ preventScroll: true });
    });

  /** Shows a step's errors; returns true when it has none. Opens collapsed tiers that have errors. */
  const checkStep = (s: number) => {
    const found = stepErrors(s, form, ctx);
    setChecked((set) => (set.has(s) ? set : new Set(set).add(s)));
    const keys = Object.keys(found);
    if (s === 2 && keys.length) setCollapsed((set) => new Set([...set].filter((k) => !keys.some((e) => e.startsWith(`tiers.${k}.`)))));
    return keys.length === 0;
  };

  /** Moves forward only through valid steps; stops on the first one with errors. */
  const goTo = (target: number) => {
    if (busy) return;
    if (target <= step) {
      setStep(target);
      scrollToTop();
      return;
    }
    for (let s = step; s < target; s++) {
      if (!checkStep(s)) {
        setStep(s);
        scrollToError();
        return;
      }
    }
    setStep(target);
    scrollToTop();
  };

  const firstInvalidStep = () => {
    for (let s = 0; s < LAST_STEP; s++) if (!checkStep(s)) return s;
    return null;
  };

  /** A failed save: fields go next to their inputs (on their step), the rest above the footer. */
  const showFailure = (err: unknown) => {
    const { fields, message } = failureOf(err);
    setServerErrors(fields);
    setFormError(message);
    const steps = Object.keys(fields)
      .map(stepOfField)
      .filter((s): s is number => s !== null);
    if (steps.length) {
      setStep(Math.min(...steps));
      scrollToError();
    } else scrollToError();
  };

  const openPage = (href: string) => {
    startNavigationProgress(href);
    router.push(href);
  };

  /** `forReview`: the event went to the review team, so the organizer sees that popup for 5 seconds before its page opens. */
  const finish = async (outcome: SubmitOutcome, successText: string, forReview = false) => {
    submitted.current = true;
    clearDraft(key);
    // Only what an event save changes: its own data, the events list and the dashboard numbers. Profile, payouts,
    // orders and documents stay cached instead of all being fetched again.
    await Promise.all(
      [ORG_KEYS.event(outcome.id), ORG_KEYS.events, ORG_KEYS.kpis, ORG_KEYS.monthlySales].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
    if (outcome.problems.length)
      toast.error(editing ? "Some changes didn't go through" : "Event created, but not everything went through", { description: outcome.problems.join(" "), duration: 20_000 });
    else if (!forReview) toast.success(successText);
    const next = organizerEvent(outcome.id, outcome.tab);
    if (forReview) setReviewRedirect(next);
    else openPage(next);
  };

  const create = async () => {
    setFormError("");
    let organizerId = organizer.data?.id;
    if (!organizerId) {
      try {
        organizerId = (await organizer.refetch({ throwOnError: true })).data?.id;
      } catch {
        organizerId = undefined;
      }
    }
    if (!organizerId) {
      setFormError("Your organizer profile couldn't be loaded. Refresh the page and try again.");
      return;
    }
    setBusy(true);
    try {
      const outcome = await createEventFlow(organizerId, form, files);
      await finish(outcome, "Event submitted for approval", true);
    } catch (err) {
      setBusy(false);
      showFailure(err);
    }
  };

  const runEdit = async (plan: EditPlan) => {
    setNotify(null);
    setFormError("");
    setBusy(true);
    try {
      const outcome = await saveEditFlow(event!.id, plan);
      await finish(outcome, plan.submitForApproval ? "Changes saved and sent for approval" : "Changes saved", plan.submitForApproval);
    } catch (err) {
      setBusy(false);
      showFailure(err);
    }
  };

  const submit = () => {
    if (busy) return;
    const bad = firstInvalidStep();
    if (bad !== null) {
      setStep(bad);
      scrollToError();
      return;
    }
    if (!editing) return void create();
    const plan = planEdit(event!, form, original, files);
    if (planIsEmpty(plan)) {
      toast("No changes to save");
      return;
    }
    if (notifiesHolders(plan.patch) && event!.sold !== 0) return setNotify(plan);
    void runEdit(plan);
  };

  const next = () => {
    if (step === LAST_STEP) return submit();
    if (!checkStep(step)) return scrollToError();
    setStep(step + 1);
    scrollToTop();
  };

  const removeTier = (tier: TierDraft) => {
    if (tier.serverId) return setRemoving(tier);
    update({ tiers: form.tiers.filter((t) => t.key !== tier.key) });
  };

  const discardDraft = () => {
    clearDraft(key);
    lastSaved.current = initialJson;
    setForm(initial);
    setStep(0);
    setChecked(new Set());
    setSavedAt(null);
    setRestored(null);
  };

  const cancelled = event?.status === "cancelled";
  const savedNote = savedAt ? `Draft auto-saved · ${timeAgo(new Date(savedAt), now)}` : "";
  const draftNote = editing && event?.status === "draft" ? "This event is still a draft. Saving sends it to the TixOza team for approval." : undefined;

  return (
    <Frame>
      <div ref={root} className="scroll-mt-24">
        <Card as="div" className="mt-3 sm:mt-[31px]">
          {/* Phones: smaller title, no subtitle, the step's name beside "Step n of 5" and the compact step circles. */}
          <div className="rounded-t-2xl bg-page px-4 pb-4 pt-4 sm:px-[33px] sm:pb-[33px] sm:pt-[33px]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <div className="min-w-0">
                <h1 className="text-xl font-extrabold leading-7 text-[#421824] sm:text-[26px] sm:leading-8">{editing ? "Edit Event" : "Create New Event"}</h1>
                <p className="hidden text-sm text-body sm:block">{editing ? "Update the details of your event listing." : "Fill in the details below to create a new event listing."}</p>
              </div>
              <p className="text-[13px] font-semibold text-brand-accent" aria-live="polite">
                Step {step + 1} of {STEPS.length}
                <span className="sm:hidden"> · {STEPS[step]}</span>
              </p>
            </div>
            <div className="mt-3.5 sm:mt-[21px]">
              <Stepper step={step} onSelect={goTo} />
            </div>
          </div>

          <div className="px-4 pb-6 pt-5 sm:px-[33px] sm:pb-[33px] sm:pt-[30px]">
            {restored && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-[13px] text-[#1E3A8A]" role="status">
                <History className="mt-0.5 size-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <p className="min-w-0 flex-1 leading-5">
                  We restored your unsaved draft from {timeAgo(new Date(restored.savedAt), now)}. Photos and the guest list aren&apos;t kept in drafts, so add them again.{" "}
                  <button type="button" onClick={discardDraft} className="font-semibold text-[#2563EB] underline underline-offset-2 cursor-pointer">
                    Discard draft
                  </button>
                </p>
                <button type="button" onClick={() => setRestored(null)} aria-label="Dismiss" className="grid size-6 shrink-0 place-items-center rounded-full text-[#2563EB] hover:bg-[#DBEAFE] cursor-pointer">
                  <X className="size-3.5" />
                </button>
              </div>
            )}
            {cancelled && (
              <p className="mb-6 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#B91C1C]" role="status">
                <Ban className="size-4 shrink-0" aria-hidden="true" />
                This event is cancelled, so it can no longer be edited.
              </p>
            )}

            <fieldset disabled={cancelled || busy} className="min-w-0">
              <legend className="sr-only">{STEPS[step]}</legend>
              {step === 0 && (
                <StepDetails
                  form={form}
                  update={update}
                  errors={errors}
                  categories={categories}
                  guests={files.guests}
                  onGuests={(guests: GuestList | null) => setFile({ guests }, "guests")}
                  invitedCount={invitedCount}
                  editing={editing}
                />
              )}
              {step === 1 && <StepVenue form={form} update={update} errors={errors} cities={cities} editing={editing} />}
              {step === 2 && (
                <StepTickets
                  form={form}
                  update={update}
                  errors={errors}
                  collapsed={collapsed}
                  onToggle={(k) =>
                    setCollapsed((set) => {
                      const nextSet = new Set(set);
                      if (!nextSet.delete(k)) nextSet.add(k);
                      return nextSet;
                    })
                  }
                  onRemove={removeTier}
                />
              )}
              {step === 3 && (
                <StepPhotos
                  thumbnail={files.thumbnail}
                  existingImage={event?.image ?? null}
                  onThumbnail={(thumbnail) => setFile({ thumbnail }, "thumbnail")}
                  gallery={files.gallery}
                  onGallery={(gallery) => setFile({ gallery }, "gallery")}
                  attachments={attachments}
                  onRemoveAttachment={(id) => setFile({ removedAttachments: [...files.removedAttachments, id] }, "gallery")}
                  errors={errors}
                />
              )}
              {step === 4 && <StepPreview form={form} thumbnail={files.thumbnail} existingImage={event?.image ?? null} draftNote={draftNote} />}
            </fieldset>

            {formError && (
              <p role="alert" className={cx("mt-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium leading-5 text-[#DC2626]")}>
                {formError}{" "}
                {isVerificationError(formError) && (
                  <Link href={organizerProfileTab("organizer")} className="underline underline-offset-2">
                    Check your organizer profile
                  </Link>
                )}
              </p>
            )}
          </div>

          <BottomBar step={step} last={step === LAST_STEP} editing={editing} busy={busy} savedNote={cancelled ? "" : savedNote} onPrevious={() => goTo(step - 1)} onNext={cancelled ? () => undefined : next} />
        </Card>
      </div>

      {removing && (
        <ConfirmDialog
          title="Delete this ticket type?"
          icon={Trash2}
          confirmLabel="Delete Ticket Type"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            update({ tiers: form.tiers.filter((t) => t.key !== removing.key) });
            setRemoving(null);
          }}
        >
          <p>
            <span className="font-semibold text-ink">{removing.name || "This ticket type"}</span> will be deleted when you save your changes. A ticket type that has already sold
            tickets can&apos;t be deleted; switch it to inactive instead.
          </p>
        </ConfirmDialog>
      )}

      {notify && (
        <ConfirmDialog
          title="Email ticket holders?"
          icon={Mail}
          tone="amber"
          confirmLabel="Save & Notify"
          confirmVariant="primary"
          busy={busy}
          onClose={() => setNotify(null)}
          onConfirm={() => void runEdit(notify)}
        >
          <p>
            You changed the date, time or venue.{" "}
            {event?.sold ? `${event.sold.toLocaleString("en-IN")} ${event.sold === 1 ? "ticket has" : "tickets have"} been sold, and everyone` : "Everyone"} with a ticket will be emailed about
            the change when you save.
          </p>
        </ConfirmDialog>
      )}

      {reviewRedirect && <SubmittedForReview eventName={form.title.trim() || "Your event"} onContinue={() => openPage(reviewRedirect)} />}
    </Frame>
  );
}

