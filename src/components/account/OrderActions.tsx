"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Loader2, MessageSquarePlus, RotateCcw, Star, Ticket } from "lucide-react";
import { toast } from "sonner";
import { Field, Modal, ModalButton, TextArea } from "@/components/portal/ui/Modal";
import type { ApiOrderDetail } from "@/lib/api/attendee";
import { AWAITING_PAYMENT, canReview, orderStatus, refundTypeLabel } from "@/lib/api/attendeeAdapters";
import { ApiError, apiFieldErrors } from "@/lib/api/client";
import type { Review } from "@/lib/api/reviews";
import { useCancelOrder, useMyReviews, useOrder, useRefundPreview, useRefundStatus, useSaveReview } from "@/lib/attendeeQueries";
import { reasonSchema, reviewCreateSchema, validate } from "@/lib/validation";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";

const CARD = "rounded-2xl border border-slate-200 bg-surface p-5 sm:px-6 sm:py-[22px]";
const ACTION =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-brand-accent bg-surface px-5 text-sm font-semibold text-brand-accent transition hover:bg-rose-50 cursor-pointer disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-surface";

/** Not formatPrice: that prints 0 as "Free", which is wrong for a refund of nothing. */
const amount = (value: string | number | undefined) => `₹${(Number(value ?? 0) || 0).toLocaleString("en-IN")}`;
const longDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

/** Preview breakdown keys worth showing; the rest are deductions on the organizer's side. */
const PREVIEW_ROWS: [string, string][] = [
  ["ticket_amount", "Ticket amount"],
  ["convenience_fee", "Convenience fee (not refunded)"],
  ["promo_discount", "Promo discount"],
];

function CancelModal({ code, onClose }: { code: string; onClose: () => void }) {
  const preview = useRefundPreview(code, true);
  const cancel = useCancelOrder(code);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string>();

  const confirm = () => {
    if (cancel.isPending) return;
    const text = reason.trim();
    if (text) {
      const check = validate(reasonSchema, text);
      if (!check.ok) return setReasonError(check.errors._);
    }
    cancel.mutate(text || undefined, {
      onSuccess: (result) => {
        toast.success(result.message || "Your order was cancelled");
        onClose();
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : "This order couldn't be cancelled"),
    });
  };

  const data = preview.data;
  return (
    <Modal
      title="Cancel this order?"
      subtitle={`Order ${code}. The whole order is cancelled; single tickets can't be.`}
      icon={Ban}
      tone="red"
      width={480}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Keep Order</ModalButton>
          <ModalButton variant="danger" onClick={confirm} disabled={!data || cancel.isPending}>
            {cancel.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Cancel Order
          </ModalButton>
        </>
      }
    >
      {preview.isPending && (
        // Same shape as the refund breakdown below: policy line, amount rows, total, reason box.
        <SkeletonRegion label="Calculating your refund" className="space-y-3">
          <Bone className="h-3.5 w-4/5" />
          <div className="space-y-2 rounded-lg bg-zinc-50 px-3.5 py-3">
            {["w-24", "w-28", "w-20"].map((w) => (
              <div key={w} className="flex justify-between">
                <Bone className={`h-3 ${w}`} />
                <Bone className="h-3 w-14" />
              </div>
            ))}
            <div className="flex justify-between border-t border-zinc-200 pt-2">
              <Bone className="h-3.5 w-32" />
              <Bone className="h-3.5 w-16" />
            </div>
          </div>
          <Bone className="h-3 w-28" />
          <Bone className="h-20 w-full rounded-md" />
        </SkeletonRegion>
      )}
      {preview.isError && (
        <p role="alert" className="text-sm text-red-700">
          {preview.error instanceof Error ? preview.error.message : "The refund couldn't be calculated."}
        </p>
      )}
      {data && (
        <>
          {data.policy_message && <p className="text-sm leading-5 text-zinc-700">{data.policy_message}</p>}
          <dl className="space-y-1.5 rounded-lg bg-zinc-50 px-3.5 py-3 text-[13px]">
            {PREVIEW_ROWS.filter(([key]) => Number(data.breakdown[key] ?? 0) > 0).map(([key, label]) => (
              <div key={key} className="flex justify-between gap-3 text-zinc-600">
                <dt>{label}</dt>
                <dd>{amount(data.breakdown[key])}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-zinc-200 pt-1.5 font-semibold text-zinc-900">
              <dt>You get back ({data.refund_percentage}%)</dt>
              <dd>{amount(data.breakdown.total_refund_amount)}</dd>
            </div>
          </dl>
          <Field label="Reason (optional)">
            <TextArea
              value={reason}
              maxLength={500}
              disabled={cancel.isPending}
              aria-invalid={Boolean(reasonError) || undefined}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(undefined);
              }}
            />
            {reasonError && <span className="mt-1 block text-[11px] text-red-600">{reasonError}</span>}
          </Field>
        </>
      )}
    </Modal>
  );
}

const REFUND_STATUS: Record<string, { label: string; note: string }> = {
  pending: { label: "Requested", note: "Your refund is waiting to be processed." },
  approved: { label: "Approved", note: "Your refund is approved and on its way to the payment gateway." },
  processing: { label: "Processing", note: "The gateway is processing your refund." },
  completed: { label: "Completed", note: "The refund was sent to your original payment method." },
  failed: { label: "Failed", note: "The refund didn't go through. Please contact support from the Help Center." },
  rejected: { label: "Rejected", note: "This refund was rejected. Please contact support from the Help Center." },
};

function RefundCard({ code }: { code: string }) {
  const refund = useRefundStatus(code, true);
  // 404 = no refund on this order, e.g. a cancelled unpaid one.
  if (refund.error instanceof ApiError && refund.error.status === 404) return null;
  if (refund.isPending) {
    return (
      <SkeletonRegion label="Loading refund status" className={CARD}>
        <div className="flex items-center justify-between gap-2">
          <Bone className="h-5 w-32" />
          <Bone className="h-6 w-20 rounded-full" />
        </div>
        <Bone className="mt-2.5 h-3.5 w-3/4" />
        <div className="mt-4 space-y-2">
          {["w-28", "w-16", "w-24"].map((w) => (
            <div key={w} className="flex justify-between">
              <Bone className={`h-3 ${w}`} />
              <Bone className="h-3 w-20" />
            </div>
          ))}
        </div>
      </SkeletonRegion>
    );
  }
  if (refund.isError || !refund.data) {
    return (
      <div role="alert" className={CARD}>
        <p className="text-sm text-slate-600">Your refund status couldn&apos;t be loaded.</p>
        <button type="button" onClick={() => refund.refetch()} className={`mt-3 ${ACTION}`}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Try Again
        </button>
      </div>
    );
  }
  const r = refund.data;
  const copy = REFUND_STATUS[r.status] ?? { label: r.status, note: "" };
  return (
    <section aria-labelledby="refund-title" className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="refund-title" className="text-base font-semibold text-slate-900">
          Refund Status
        </h2>
        <span className="inline-flex h-6 items-center rounded-full bg-rose-100 px-3 text-xs font-medium text-brand-accent">{copy.label}</span>
      </div>
      {copy.note && <p className="mt-1.5 text-[13px] leading-5 text-slate-600">{copy.note}</p>}
      <dl className="mt-3 space-y-1.5 text-[13px]">
        {r.breakdown?.total_refund_amount !== undefined && (
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Refund amount</dt>
            <dd className="font-semibold text-slate-900">{amount(r.breakdown.total_refund_amount)}</dd>
          </div>
        )}
        {r.refund_type && (
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Type</dt>
            <dd className="text-slate-800">{refundTypeLabel(r.refund_type)}</dd>
          </div>
        )}
        {r.created_at && (
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Requested</dt>
            <dd className="text-slate-800">{longDate(r.created_at)}</dd>
          </div>
        )}
        {r.completed_at && (
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Completed</dt>
            <dd className="text-slate-800">{longDate(r.completed_at)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

type ReviewField = "rating" | "body";

/** Two steps: the rating (required), then a few words about the event (optional). */
function ReviewModal({ orderId, existing, onClose }: { orderId: string; existing?: Review; onClose: () => void }) {
  const save = useSaveReview();
  const [step, setStep] = useState<1 | 2>(1);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [body, setBody] = useState(existing?.body ?? "");
  const [errors, setErrors] = useState<Partial<Record<ReviewField, string>>>({});

  const next = () => {
    if (!rating) return setErrors({ rating: "Pick a rating" });
    setStep(2);
  };

  const submit = () => {
    if (save.isPending) return;
    // A new review leaves an empty text out; an edit sends it, so the old text can be cleared.
    const check = validate(reviewCreateSchema, { order: orderId, rating, body: body.trim() || (existing?.body ? "" : undefined) });
    if (!check.ok) return setErrors(check.errors);
    save.mutate(
      { id: existing?.id, ...check.data },
      {
        onSuccess: () => {
          toast.success(existing ? "Your review was updated" : "Thanks for your review");
          onClose();
        },
        onError: (err) => {
          const fields = apiFieldErrors(err);
          if (fields.rating || fields.body) {
            setErrors(fields);
            if (fields.rating) setStep(1);
          } else toast.error(err instanceof Error ? err.message : "Your review couldn't be saved");
        },
      },
    );
  };

  return (
    <Modal
      title={existing ? "Edit your review" : "Review this event"}
      subtitle={`Step ${step} of 2`}
      icon={MessageSquarePlus}
      width={480}
      onClose={onClose}
      footer={
        <>
          {step === 1 ? (
            <ModalButton onClick={onClose}>Close</ModalButton>
          ) : (
            <ModalButton onClick={() => setStep(1)} disabled={save.isPending}>
              Back
            </ModalButton>
          )}
          {/* One button for both steps: the second click of a double-click on Next must not submit. */}
          <ModalButton variant="primary" onClick={(e) => (step === 1 ? next() : e.detail < 2 && submit())} disabled={save.isPending}>
            {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {step === 1 ? "Next" : existing ? "Save Changes" : "Submit Review"}
          </ModalButton>
        </>
      }
    >
      {step === 1 ? (
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-zinc-800">Rating *</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                aria-pressed={rating === n}
                onClick={() => {
                  setRating(n);
                  setErrors((prev) => ({ ...prev, rating: undefined }));
                }}
                className="grid size-9 place-items-center rounded-md hover:bg-rose-50 cursor-pointer"
              >
                <Star className={`size-6 ${n <= rating ? "fill-brand-accent text-brand-accent" : "text-zinc-300"}`} aria-hidden="true" />
              </button>
            ))}
          </div>
          {errors.rating && (
            <p role="alert" className="mt-1 text-[11px] text-red-600">
              {errors.rating}
            </p>
          )}
        </fieldset>
      ) : (
        <Field label="Write about your experience (optional)">
          <TextArea
            autoFocus
            value={body}
            rows={4}
            maxLength={2000}
            aria-invalid={Boolean(errors.body) || undefined}
            onChange={(e) => {
              setBody(e.target.value);
              setErrors((prev) => ({ ...prev, body: undefined }));
            }}
          />
          {errors.body && <span className="mt-1 block text-[11px] text-red-600">{errors.body}</span>}
        </Field>
      )}
    </Modal>
  );
}

function ReviewCard({ order }: { order: ApiOrderDetail }) {
  const mine = useMyReviews(true);
  const [open, setOpen] = useState(false);
  const review = mine.data?.find((r) => String(r.order) === order.id);
  const loaded = mine.isSuccess;

  // Links from My Tickets and the event page end in #review: bring this card into view and open the form.
  useEffect(() => {
    if (!loaded || window.location.hash !== "#review") return;
    const frame = requestAnimationFrame(() => {
      // Drop the hash so a refresh or Back doesn't open the form again.
      history.replaceState(null, "", window.location.pathname + window.location.search);
      document.getElementById("review")?.scrollIntoView({ behavior: "smooth", block: "center" });
      setOpen(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [loaded]);

  return (
    <section id="review" aria-labelledby="review-title" className={`${CARD} scroll-mt-24`}>
      <h2 id="review-title" className="text-base font-semibold text-slate-900">
        {review ? "Your Review" : "How was the event?"}
      </h2>
      {review ? (
        <>
          <p className="mt-1.5 flex items-center gap-1 text-[13px] font-medium text-slate-800">
            <Star className="size-3.5 fill-brand-accent text-brand-accent" aria-hidden="true" />
            {review.rating} / 5{review.title && <span className="min-w-0 truncate">• {review.title}</span>}
          </p>
          {review.body && <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-[13px] leading-5 text-slate-600">{review.body}</p>}
        </>
      ) : (
        <p className="mt-1.5 text-[13px] leading-5 text-slate-600">Your review helps other attendees and the organizer.</p>
      )}
      <button type="button" disabled={mine.isPending || mine.isError} onClick={() => setOpen(true)} className={`mt-3 ${ACTION}`}>
        {review ? "Edit Review" : "Write a Review"}
      </button>
      {mine.isError && <p className="mt-2 text-[11px] text-red-600">Your reviews couldn&apos;t be loaded. Please refresh and try again.</p>}
      {open && <ReviewModal orderId={order.id} existing={review} onClose={() => setOpen(false)} />}
    </section>
  );
}

const REFUND_STATES = ["refund_pending", "refund_failed", "refunded", "cancelled"];

/** Everything that can be done with an order, under its gate pass. Rules come from the API (`can_cancel`, order status). */
export function OrderActions({ code }: { code: string }) {
  const order = useOrder(code);
  const [cancelOpen, setCancelOpen] = useState(false);
  const o = order.data;
  if (!o) return null;

  const status = orderStatus(o);
  const passes = (o.tickets ?? []).length;
  const reviewable = canReview(o);
  const showCancel = status === "paid" && !reviewable;
  const showRefund = REFUND_STATES.includes(status);
  const awaiting = AWAITING_PAYMENT.includes(status);
  if (!showCancel && !showRefund && !reviewable && !awaiting && passes < 2) return null;

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pb-12 print:hidden">
      <div className="grid gap-4 md:grid-cols-2">
        {awaiting && (
          <section className={CARD}>
            <h2 className="text-base font-semibold text-slate-900">Payment not finished</h2>
            <p className="mt-1.5 text-[13px] leading-5 text-slate-600">No tickets are issued until this order is paid.</p>
            <Link href={`/checkout/payment?order=${encodeURIComponent(code)}`} className={`mt-3 ${ACTION}`}>
              Go to Payment
            </Link>
          </section>
        )}

        {passes > 1 && (
          <nav aria-label="Passes in this order" className={CARD}>
            <h2 className="text-base font-semibold text-slate-900">Passes in This Order</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {o.tickets.map((t, i) => (
                <Link
                  key={t.uuid ?? i}
                  href={`/tickets/${encodeURIComponent(code)}?ticket=${i + 1}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-rose-50 px-3 text-xs font-medium text-slate-800 hover:bg-rose-100"
                >
                  <Ticket className="size-3.5 text-brand-accent" aria-hidden="true" />
                  Pass {i + 1}
                </Link>
              ))}
            </div>
          </nav>
        )}

        {showCancel && (
          <section aria-labelledby="cancel-title" className={CARD}>
            <h2 id="cancel-title" className="text-base font-semibold text-slate-900">
              Cancel Booking
            </h2>
            <p className="mt-1.5 text-[13px] leading-5 text-slate-600">
              {o.can_cancel
                ? "See exactly what you'd get back before you decide."
                : o.is_order_refundable
                  ? "This order can no longer be cancelled."
                  : "Tickets for this event are non-refundable."}
            </p>
            <button type="button" disabled={!o.can_cancel} onClick={() => setCancelOpen(true)} className={`mt-3 ${ACTION}`}>
              <Ban className="size-4" aria-hidden="true" />
              Cancel Order
            </button>
          </section>
        )}

        {showRefund && <RefundCard code={code} />}
        {reviewable && <ReviewCard order={o} />}
      </div>
      {cancelOpen && <CancelModal code={code} onClose={() => setCancelOpen(false)} />}
    </div>
  );
}
