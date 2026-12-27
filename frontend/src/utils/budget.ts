// Existing stored bare numbers mean crores; explicit ₹ without a unit means rupees.
// Keep the stored string schema so old MongoDB documents need no migration.
export const MAX_BUDGET = 1_000_000_000_000;
export function readBudget(value: unknown): number | null {
  if (typeof value !== 'string' || value.length > 200) return null;
  const match = value.trim().match(/^(₹)?\s*((?:\d+(?:,\d+)*(?:\.\d+)?|\.\d+))\s*(cr|crores?|lakhs?|lacs?|l|k)?$/i);
  if (!match) return null;
  const raw = match[2];
  if (raw.includes(',') && !/^(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d+)?$/.test(raw)) return null;
  const [whole, fraction = ''] = raw.replace(/,/g, '').split('.');
  const unit = match[3]?.toLowerCase();
  const factor = unit?.startsWith('cr') ? 10000000n : unit === 'k' ? 1000n : unit ? 100000n : match[1] ? 1n : 10000000n;
  const denominator = 10n ** BigInt(fraction.length);
  const numerator = BigInt((whole || '0') + fraction) * factor * 100n;
  if (numerator % denominator !== 0n) return null; // sub-paise values aren't valid currency
  const paise = numerator / denominator;
  return paise > 0n && paise <= BigInt(MAX_BUDGET) * 100n ? Number(paise) / 100 : null;
}
export function canonicalBudget(value: unknown): string | null {
  const amount = readBudget(value);
  return amount === null ? null : '₹' + amount.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

export type BudgetUnit = "1" | "100000" | "10000000";
export function budgetFromInput(amount: string, unit: BudgetUnit): string | null {
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(amount.trim())) return null;
  return canonicalBudget(unit === "1" ? "₹" + amount : amount + (unit === "100000" ? " L" : " Cr"));
}
export function budgetInput(value: string): { budget: string; budgetUnit: BudgetUnit } {
  const parsed = readBudget(value);
  if (parsed === null) return { budget: "", budgetUnit: "10000000" };
  // Choosing rupees for fractional unit values avoids silently rounding the original amount.
  const unit = parsed >= 1e7 && Number.isInteger(parsed / 1e5) ? "10000000" : parsed >= 1e5 && Number.isInteger(parsed / 1e3) ? "100000" : "1";
  return { budget: String(parsed / Number(unit)), budgetUnit: unit };
}
export function parseProjectBudget(value: string): number { return readBudget(value) ?? 0; }
export function portfolioBudget(projects: {budget: string}[]) {
  let paise = 0n, invalid = 0;
  for (const project of projects) {
    const amount = readBudget(project.budget);
    if (amount === null) invalid++;
    else paise += BigInt(Math.round(amount * 100));
  }
  return {total: Number(paise) / 100, invalid};
}
export function displayProjectBudget(value: string): string {
  const amount = readBudget(value);
  return amount === null ? value : formatCompactINR(amount);
}
// Concise KPI display; full currency values remain available in the budget
// detail, project table, reports and tooltip.
export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const format = (value: number) => value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return abs >= 10_000_000 ? `₹${format(amount / 10_000_000)} Cr`
    : abs >= 100_000 ? `₹${format(amount / 100_000)} L`
    : `₹${format(amount)}`;
}
