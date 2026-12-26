// Existing BuildFlow budgets historically use crores for bare numbers.
// An explicit ₹ prefix without a unit indicates rupees.
export function parseProjectBudget(budget: string): number {
  const text = budget.trim().replace(/[,\s]/g, "");
  const match = text.match(/^(₹)?(\d+(?:\.\d+)?|\.\d+)(cr|crore[s]?|lakh[s]?|lac[s]?|l|k)?$/i);
  if (!match) return 0;
  const value = Number(match[2]);
  const unit = match[3]?.toLowerCase();
  const multiplier = unit?.startsWith("cr") ? 10_000_000 : unit === "k" ? 1_000 : unit ? 100_000 : match[1] ? 1 : 10_000_000;
  const result = value * multiplier;
  return Number.isFinite(result) ? result : 0;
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
