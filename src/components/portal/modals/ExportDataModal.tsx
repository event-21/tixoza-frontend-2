"use client";

import React from "react";
import { toast } from "sonner";
import { ArrowDownToLine } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput } from "@/components/portal/ui/Modal";
import { downloadCsv } from "@/lib/csv";

interface ExportDataModalProps {
  filename: string;
  /** Header row followed by the data rows */
  rows: (string | number)[][];
  total: number;
  onClose: () => void;
}

/** CSV only: the backend has no export route, so this saves what's on screen. Excel and PDF would need one. */
export function ExportDataModal({ filename, rows, total, onClose }: ExportDataModalProps) {
  const columns = rows[0]!.join(", ");
  const dataRows = rows.length - 1;
  const scope = `Current filter (${total.toLocaleString("en-US")})`;

  const exportFile = () => {
    if (!dataRows) return toast("Nothing to export");
    downloadCsv(filename, rows);
    toast.success(`Exported ${dataRows} ${dataRows === 1 ? "row" : "rows"}`);
    onClose();
  };

  return (
    <Modal
      title="Export data"
      subtitle="Download the current filtered view as a CSV file."
      icon={ArrowDownToLine}
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={exportFile}>
            <ArrowDownToLine className="size-4" /> Export CSV
          </ModalButton>
        </>
      }
    >
      <Field label="Rows">
        <SelectInput value={scope} disabled options={[scope]} />
      </Field>
      <Field label="Columns">
        <SelectInput value={columns} disabled options={[columns]} />
      </Field>
    </Modal>
  );
}
