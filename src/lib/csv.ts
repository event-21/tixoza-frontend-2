/**
 * Spreadsheet apps run cells starting with these as formulas, and exports contain text other people typed (names,
 * event titles). A leading apostrophe keeps such a cell as plain text.
 */
const neutralize = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);

/** Saves rows as a CSV in the browser. The BOM makes Excel read ₹ correctly. */
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => `"${(typeof v === "number" ? String(v) : neutralize(v)).replaceAll('"', '""')}"`;
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
