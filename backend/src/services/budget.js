// Existing stored bare numbers mean crores; explicit ₹ without a unit means rupees.
// Keep the stored string schema so old MongoDB documents need no migration.
export const MAX_BUDGET = 1_000_000_000_000;
export function readBudget(value) {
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
export function canonicalBudget(value) {
  const amount = readBudget(value);
  return amount === null ? null : '₹' + amount.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}
