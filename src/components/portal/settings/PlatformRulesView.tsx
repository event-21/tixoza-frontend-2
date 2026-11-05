"use client";

import React, { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Percent, Plus } from "lucide-react";
import { ConfirmActionModal } from "@/components/portal/finance/ConfirmActionModal";
import { BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { Crumbs, OUTLINE, PAGE, Panel } from "@/components/portal/ui/DetailKit";
import { Field, Modal, ModalButton, StatTile, TextInput } from "@/components/portal/ui/Modal";
import { createPlatformRule, deletePlatformRule, updatePlatformRule } from "@/lib/api/admin";
import { apiFieldErrors } from "@/lib/api/client";
import { ORGANIZER_FINANCE } from "@/lib/organizer";
import { inr, parseMoney, toRuleRow, type RuleRow } from "@/lib/portal/moneyAdapters";
import { useMoneyRefresh, usePlatformRules } from "@/lib/portal/moneyQueries";
import { platformRuleSchema, validate } from "@/lib/validation";

const rangeLabel = (r: Pick<RuleRow, "min" | "max">) => (r.max === null ? `${inr(r.min)} and above` : `${inr(r.min)} to ${inr(r.max)}`);
const overlaps = (a: Pick<RuleRow, "min" | "max">, b: Pick<RuleRow, "min" | "max">) => (a.min ?? 0) <= (b.max ?? Infinity) && (b.min ?? 0) <= (a.max ?? Infinity);

function RuleModal({ rule, others, onClose }: { rule: RuleRow | null; others: RuleRow[]; onClose: () => void }) {
  const refresh = useMoneyRefresh();
  const [min, setMin] = useState(rule?.min?.toString() ?? "");
  const [max, setMax] = useState(rule?.max?.toString() ?? "");
  const [percentage, setPercentage] = useState(rule?.percentage?.toString() ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const lower = parseMoney(min);
  const upper = max.trim() ? parseMoney(max) : null;
  const clash = lower !== null && others.find((o) => overlaps({ min: lower, max: upper }, o));

  const save = useMutation({
    mutationFn: (input: { amount_range: [number, number | null]; percentage: number }) => (rule ? updatePlatformRule(rule.id, input) : createPlatformRule(input)),
    onSuccess: () => {
      toast.success(rule ? "Fee rule updated" : "Fee rule added");
      void refresh();
      onClose();
    },
    onError: (err) => {
      const fields = apiFieldErrors(err);
      if (Object.keys(fields).length) setErrors({ range: fields.amount_range ?? "", percentage: fields.percentage ?? "" });
      toast.error(err instanceof Error ? err.message : "The rule couldn't be saved");
    },
  });

  const submit = () => {
    if (lower === null) return setErrors({ range: "Enter the lower limit" });
    if (max.trim() && upper === null) return setErrors({ range: "Enter a valid upper limit, or leave it empty for no limit" });
    const checked = validate(platformRuleSchema, { amount_range: [lower, upper], percentage });
    if (!checked.ok) {
      const range = Object.entries(checked.errors).find(([key]) => key.startsWith("amount_range"))?.[1];
      return setErrors({ range: range ?? "", percentage: checked.errors.percentage ?? "" });
    }
    setErrors({});
    save.mutate(checked.data as { amount_range: [number, number | null]; percentage: number });
  };

  return (
    <Modal
      title={rule ? "Edit fee rule" : "Add fee rule"}
      subtitle="The percentage applies to tickets priced inside this range."
      icon={Percent}
      width={480}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose} disabled={save.isPending}>
            Cancel
          </ModalButton>
          <ModalButton variant="primary" onClick={submit} disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save Rule"}
          </ModalButton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="Lower limit (₹)" required>
          <TextInput inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} />
        </Field>
        <Field label="Upper limit (₹)" hint="Leave empty for no upper limit">
          <TextInput inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value)} placeholder="No limit" />
        </Field>
      </div>
      {errors.range && (
        <p role="alert" className="text-xs font-medium text-[#BA1A1A]">
          {errors.range}
        </p>
      )}
      <Field label="Percentage (%)" required>
        <TextInput inputMode="decimal" value={percentage} onChange={(e) => setPercentage(e.target.value)} />
      </Field>
      {errors.percentage && (
        <p role="alert" className="text-xs font-medium text-[#BA1A1A]">
          {errors.percentage}
        </p>
      )}
      {clash && <BackendNotice>This range overlaps {rangeLabel(clash)}. Which rule wins isn&apos;t documented, so fees for those prices could change unexpectedly.</BackendNotice>}
    </Modal>
  );
}

export function PlatformRulesView() {
  const query = usePlatformRules();
  const refresh = useMoneyRefresh();
  const rows = useMemo(() => (query.data ?? []).map(toRuleRow).sort((a, b) => (a.min ?? 0) - (b.min ?? 0)), [query.data]);
  const [editing, setEditing] = useState<RuleRow | "new" | null>(null);
  const [removing, setRemoving] = useState<RuleRow | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => deletePlatformRule(id),
    onSuccess: () => {
      toast.success("Fee rule deleted");
      void refresh();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "The rule couldn't be deleted"),
  });
  const current = editing === "new" ? null : editing;

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Finance", href: ORGANIZER_FINANCE }, { label: "Platform Fee Rules" }]} />
      <section className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-zinc-900">Platform Fee Rules</h1>
          <p className="mt-1 text-[13px] leading-5 text-[#6C6C6C]">Commission percentages by ticket price range.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className={OUTLINE}>
          <Plus className="size-4" /> Add Rule
        </button>
      </section>
      <div className="mt-4">
        <BackendNotice>Changing these rules changes the fees on tickets. Avoid overlapping ranges: how the backend picks between overlapping rules isn&apos;t documented.</BackendNotice>
      </div>
      <Panel title="Rules" className="mt-4">
        <DataState query={query} empty={!rows.length} emptyLabel="No fee rules yet">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-[13px]">
              <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                <tr>
                  <th className="px-5 py-2.5 text-left font-semibold">Ticket Price Range</th>
                  <th className="py-2.5 text-left font-semibold">Percentage</th>
                  <th className="py-2.5 pr-5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-zinc-100">
                    <td className="px-5 py-3 font-medium text-zinc-900">{rangeLabel(r)}</td>
                    <td className="font-semibold text-zinc-900">{r.percentage === null ? "—" : `${r.percentage}%`}</td>
                    <td className="py-2 pr-5">
                      <div className="flex justify-end gap-3 text-xs font-semibold">
                        <button type="button" onClick={() => setEditing(r)} aria-label={`Edit ${rangeLabel(r)}`} className="text-brand-accent hover:underline cursor-pointer">
                          Edit
                        </button>
                        <button type="button" onClick={() => setRemoving(r)} aria-label={`Delete ${rangeLabel(r)}`} className="text-[#BA1A1A] hover:underline cursor-pointer">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataState>
      </Panel>

      {editing && <RuleModal key={current?.id ?? "new"} rule={current} others={rows.filter((r) => r.id !== current?.id)} onClose={() => setEditing(null)} />}
      {removing && (
        <ConfirmActionModal title="Delete this fee rule?" subtitle="Tickets in this range lose this percentage. This can't be undone." confirmLabel="Delete Rule" danger pending={remove.isPending} onClose={() => setRemoving(null)} onConfirm={() => remove.mutateAsync(removing.id)}>
          <div className="grid grid-cols-2 gap-2.5">
            <StatTile label="Range" value={rangeLabel(removing)} />
            <StatTile label="Percentage" value={removing.percentage === null ? "—" : `${removing.percentage}%`} />
          </div>
        </ConfirmActionModal>
      )}
    </div>
  );
}
