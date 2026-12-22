"use client";

// Figma 18/19: "Payout Settings" with Bank Account | UPI (VPA). A UPI ID can be verified, but only the bank account can
// be saved: the API has no UPI payout account yet (saveUpiPayout in missing.ts), so UPI's save stays disabled.
import React, { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Info, Landmark, Phone, ShieldCheck, Wallet } from "lucide-react";
import { verifyUpiVpa, type OrganizerProfile } from "@/lib/api/organizers";
import { errorText, fieldErrorsOf, useUpdateOrganizer } from "@/lib/organizer-flow/profile";
import { maskTail } from "@/lib/security";
import { payoutAccountSchema, validate } from "@/lib/validation";
import { Button, StatusBadge, cx, type BadgeTone } from "../ui/kit";
import { Field, Input } from "../ui/form";
import { Panel, PanelTitle, without } from "./parts";
import { TabFade, TabIndicator, useSlidingIndicator } from "@/components/ui/SlidingTabs";

type Method = "bank" | "upi";
type Key = "account_holder_name" | "bank_name" | "account_number" | "ifsc" | "branch_name";

const FIELDS: { key: Key; label: string; placeholder: string; max: number }[] = [
  { key: "account_holder_name", label: "Account Holder Name", placeholder: "As printed on your passbook", max: 120 },
  { key: "bank_name", label: "Bank Name", placeholder: "e.g. HDFC Bank", max: 120 },
  { key: "account_number", label: "Account Number", placeholder: "9 to 18 digits", max: 18 },
  { key: "ifsc", label: "IFSC Code", placeholder: "e.g. HDFC0001234", max: 11 },
  { key: "branch_name", label: "Branch Name", placeholder: "e.g. Ambawadi, Ahmedabad", max: 120 },
];

const PAYOUT_STATUS: Record<string, [string, BadgeTone]> = {
  pending: ["Verification Pending", "amber"],
  verified: ["Verified", "green"],
  failed: ["Verification Failed", "red"],
};

export function PayoutCard({ org }: { org: OrganizerProfile }) {
  const [method, setMethod] = useState<Method>("bank");
  const methodList = useRef<HTMLDivElement>(null);
  const methodSlider = useSlidingIndicator(methodList, method);
  const update = useUpdateOrganizer();
  const saved = org.payout_account && typeof org.payout_account === "object" ? org.payout_account : null;
  const savedMask = saved?.account_number ? maskTail(saved.account_number) : "";
  const initial = (): Record<Key, string> => ({
    account_holder_name: saved?.account_holder_name ?? "",
    bank_name: saved?.bank_name ?? "",
    // Never prefilled: the full number stays out of the page even when the API returns it.
    account_number: "",
    ifsc: saved?.ifsc ?? "",
    branch_name: saved?.branch_name ?? "",
  });
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const status = org.payout_status ? PAYOUT_STATUS[org.payout_status] : undefined;

  const set = (key: Key, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((current) => without(current, key));
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (method !== "bank" || update.isPending) return;
    const form = validate(payoutAccountSchema, { account_type: "bank_account", ...values });
    setErrors(form.errors);
    if (!form.ok) return;
    update.mutate(
      { payout_account: form.data },
      {
        onSuccess: () => {
          toast.success("Payout information saved");
          setValues((v) => ({ ...v, account_number: "" }));
        },
        onError: (err) => {
          const fields = fieldErrorsOf(err);
          setErrors(fields);
          if (!FIELDS.some((f) => fields[f.key])) toast.error(errorText(err));
        },
      },
    );
  };

  return (
    <Panel className="flex flex-col p-4 sm:p-6">
      <PanelTitle title="Payout Settings" subtitle="Where we send your event earnings" action={status && <StatusBadge label={status[0]} tone={status[1]} />} />
      <form onSubmit={save} noValidate className="flex flex-1 flex-col">
        <div ref={methodList} role="tablist" aria-label="Payout method" className="relative mt-[22px] grid grid-cols-2 gap-1 rounded-[10px] bg-hex-f4f4f5 p-1">
          <TabIndicator state={methodSlider} className="rounded-lg bg-surface shadow-[0_1px_4px_rgba(0,0,0,0.08)]" />
          <MethodTab active={method === "bank"} sliding={methodSlider.ready} onClick={() => setMethod("bank")} icon={Landmark} label="Bank Account" />
          <MethodTab active={method === "upi"} sliding={methodSlider.ready} onClick={() => setMethod("upi")} icon={Phone} label="UPI (VPA)" />
        </div>

        <TabFade tabKey={method}>
        {method === "bank" ? (
          <div role="tabpanel" aria-label="Bank Account" className="mt-[22px] space-y-5 [&_label]:mb-px [&_label]:leading-4">
            {FIELDS.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                htmlFor={`payout-${f.key}`}
                error={errors[f.key]}
                hint={f.key === "account_number" && savedMask ? `Saved account ${savedMask}. Enter the full number again to save any change.` : undefined}
              >
                <Input
                  id={`payout-${f.key}`}
                  value={values[f.key]}
                  onChange={(e) => set(f.key, f.key === "ifsc" ? e.target.value.toUpperCase() : f.key === "account_number" ? e.target.value.replace(/\D/g, "") : e.target.value)}
                  invalid={!!errors[f.key]}
                  maxLength={f.max}
                  autoComplete="off"
                  inputMode={f.key === "account_number" ? "numeric" : undefined}
                  placeholder={f.key === "account_number" && savedMask ? savedMask : f.placeholder}
                />
              </Field>
            ))}
          </div>
        ) : (
          <UpiPanel />
        )}
        </TabFade>

        <div className="mt-auto pt-6">
          <Button
            type="submit"
            loading={update.isPending}
            disabled={method !== "bank"}
            title={method === "bank" ? undefined : "Coming soon"}
            className="w-full shadow-[0_8px_18px_-8px_rgba(199,63,80,0.7)]"
          >
            {!update.isPending && <Check className="size-4" aria-hidden="true" />}
            Save Payout Information
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function MethodTab({ active, sliding, onClick, icon: Icon, label }: { active: boolean; sliding: boolean; onClick: () => void; icon: React.ElementType; label: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cx(
        "relative z-10 flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-200",
        active ? cx("text-brand-accent", !sliding && "bg-surface shadow-[0_1px_4px_rgba(0,0,0,0.08)]") : "text-hex-52525b hover:text-ink",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}

/** Image 19. "Verify" looks the VPA up; saving a UPI payout account isn't in the API yet (saveUpiPayout in missing.ts). */
function UpiPanel() {
  const [vpa, setVpa] = useState("");
  const verify = useMutation({ mutationFn: (value: string) => verifyUpiVpa(value) });
  const result = verify.data && verify.variables === vpa.trim() ? verify.data : null;
  const failed = verify.isError && verify.variables === vpa.trim();
  const submit = () => {
    const value = vpa.trim();
    if (value && !verify.isPending) verify.mutate(value);
  };
  return (
    <div role="tabpanel" aria-label="UPI (VPA)" className="mt-[22px]">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-ink">UPI Details</h3>
        <StatusBadge label="Coming soon" tone="grey" dot={false} />
      </div>
      <p className="mt-0.5 text-xs text-body">Add your UPI ID to receive your event earnings.</p>
      <label htmlFor="payout-vpa" className="mt-5 mb-1.5 block text-xs font-semibold text-ink">
        UPI ID (VPA)
      </label>
      <div className="flex h-9 items-center gap-2 rounded-lg border border-line-neutral bg-hex-f4f4f5 pl-3 pr-1">
        <Wallet className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />
        <input
          id="payout-vpa"
          value={vpa}
          onChange={(e) => setVpa(e.target.value.replace(/\s/g, ""))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          maxLength={100}
          autoComplete="off"
          placeholder="yourname@okhdfcbank"
          aria-invalid={failed || undefined}
          aria-describedby="payout-vpa-status"
          className="h-full min-w-0 flex-1 bg-transparent font-mono text-[13px] text-ink outline-none placeholder:text-hint disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!vpa.trim() || verify.isPending}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md bg-brand-accent dark:bg-[#c73f50] px-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          {verify.isPending ? "Verifying…" : "Verify"}
        </button>
      </div>
      <p id="payout-vpa-status" role={failed ? "alert" : undefined} className={cx("mt-2 flex items-center gap-1 text-[11px]", failed ? "text-destructive" : result ? "text-hex-059669" : "text-body")}>
        {result ? <Check className="size-3 shrink-0" aria-hidden="true" /> : <Info className="size-3 shrink-0" aria-hidden="true" />}
        {failed
          ? errorText(verify.error)
          : result
            ? `Verified: ${[result.recipient_name, result.bank_name].filter(Boolean).join(" · ")}`
            : "Supported handles: @okhdfcbank, @okaxis, @oksbi, @paytm, @ybl, etc."}
      </p>
      <p className="mt-4 rounded-lg bg-hex-f4f4f5 px-3.5 py-2.5 text-xs leading-5 text-body">UPI payouts are coming soon. Use a bank account to receive your earnings for now.</p>
    </div>
  );
}
