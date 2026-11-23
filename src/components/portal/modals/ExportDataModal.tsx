"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { ArrowDownToLine } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput } from "@/components/portal/ui/Modal";
import { downloadCsv } from "@/lib/csv";
import { exportAdminList, type ExportKind } from "@/lib/api/admin";
import type { QueryValue } from "@/lib/api/client";
import { saveBlob } from "@/lib/portal/peopleQueries";

interface ExportDataModalProps {
  filename: string;
  /** Header row followed by the data rows */
  rows: (string | number)[][];
  total: number;
  onClose: () => void;
  /** Exports every matching row from the server (`admins/{kind}/export/`) with these list filters instead of the rows on screen. */
  server?: { kind: ExportKind; filters: Record<string, QueryValue> };
}

/** CSV: from the server's export route when `server` is given, otherwise the rows on screen. */
export function ExportDataModal({ filename, rows, total, onClose, server }: ExportDataModalProps) {
  const [busy, setBusy] = useState(false);
  const columns = rows[0]!.join(", ");
  const dataRows = rows.length - 1;
  const scope = `Current filter (${total.toLocaleString("en-US")})`;

  const exportFile = async () => {
    if (!dataRows) return toast("Nothing to export");
    if (server) {
      setBusy(true);
      try {
        saveBlob(await exportAdminList(server.kind, "csv", server.filters), filename);
      } catch (error) {
        setBusy(false);
        return void toast.error(error instanceof Error ? error.message : "Export failed. Please try again.");
      }
    } else {
      downloadCsv(filename, rows);
    }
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
          <ModalButton variant="primary" onClick={() => void exportFile()} disabled={busy}>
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
