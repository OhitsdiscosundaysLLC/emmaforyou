/** ROI calculator helpers (pure; tests in tests/tools/roi-export.spec.ts): typed-number parsing and CSV export. */
import type { RoiResult } from "./roi-model";
import { csvCell } from "./audit-pages";

/** What the visitor typed → the number to use (or null while incomplete) and a message when it's out of range. */
export function parseNumberInput(text: string, min = 0, max?: number): { value: number | null; message: string | null } {
  const s = text.trim().replace(/[,\s]/g, "");
  if (s === "" || s === "-" || s === ".") return { value: null, message: null };
  const n = Number(s);
  if (!Number.isFinite(n)) return { value: null, message: "Enter a number." };
  if (n < min) return { value: min, message: `The lowest value is ${min}.` };
  if (max !== undefined && n > max) return { value: max, message: `The highest value is ${max}; using ${max}.` };
  return { value: n, message: null };
}

export function roiMonthsCsv(r: RoiResult, currency: string): string {
  const rows: unknown[][] = [["Month", `Revenue today (${currency})`, `Projected revenue (${currency})`, `Extra revenue (${currency})`, `Cost (${currency})`, `Cumulative net (${currency})`]];
  for (const m of r.months) rows.push([m.month, Math.round(m.baselineRevenue), Math.round(m.projectedRevenue), Math.round(m.extraRevenue), Math.round(m.cost), Math.round(m.cumulativeNet)]);
  rows.push([], ["Estimates from your own inputs and the assumptions shown in the calculator. Not a promise of results."]);
  return "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
