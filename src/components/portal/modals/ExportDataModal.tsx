"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { ArrowDownToLine } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput } from "@/components/portal/ui/Modal";
import { downloadCsv } from "@/lib/csv";

const FORMATS = ["CSV", "Excel (.xlsx)", "PDF report"];

interface ExportDataModalProps {
  filename: string;
  /** Header row followed by the data rows */
  rows: (string | number)[][];
  /** "Current filter" count; can exceed the sample rows when the list stands for a larger total */
  total: number;
  onClose: () => void;
}

export function ExportDataModal({ filename, rows, total, onClose }: ExportDataModalProps) {
  const [format, setFormat] = useState(FORMATS[0]!);
  const [range, setRange] = useState("Last 30 days");
  const scope = `Current filter (${total.toLocaleString("en-US")})`;
  const [rowScope, setRowScope] = useState(scope);
  const columns = rows[0]!.join(", ");
  const dataRows = rows.length - 1;

  const exportFile = () => {
    if (!dataRows) return toast("Nothing to export");
    downloadCsv(filename, rows);
    toast.success(`Exported ${dataRows} sample ${dataRows === 1 ? "row" : "rows"}`, {
      description: format === "CSV" ? undefined : `${format} needs a backend, so this is a CSV file.`,
    });
    onClose();
  };

  return (
    <Modal
      title="Export data"
      subtitle="Download the current filtered view as a file."
      icon={ArrowDownToLine}
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={exportFile}>
            <ArrowDownToLine className="size-4" /> Export
          </ModalButton>
        </>
      }
    >
      <fieldset>
        <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]">Format</legend>
        <div className="grid grid-cols-3 gap-2.5">
          {FORMATS.map((f) => (
            <label key={f} className={`grid h-10 place-items-center rounded-lg border text-[13px] cursor-pointer ${format === f ? "border-brand-accent bg-[#FFF1F2] font-medium text-brand-accent" : "border-zinc-200 text-zinc-800"}`}>
              <input type="radio" name="export-format" checked={format === f} onChange={() => setFormat(f)} className="sr-only" />
              {f}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date range">
          <SelectInput value={range} onChange={(e) => setRange(e.target.value)} options={["Last 7 days", "Last 30 days", "Last 90 days", "All time"]} />
        </Field>
        <Field label="Rows">
          <SelectInput value={rowScope} onChange={(e) => setRowScope(e.target.value)} options={[scope]} />
        </Field>
      </div>
      <Field label="Columns" hint="Large exports are emailed to ops.lead@tixoza.in when ready.">
        <SelectInput value={columns} disabled options={[columns]} />
      </Field>
    </Modal>
  );
}
