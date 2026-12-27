import type { Expense } from "../types/workspace";
import type { Project } from "../types/project";
import { readBudget, portfolioBudget } from "./budget.ts";

export const ALL_PROJECTS = "all";
export const UNASSIGNED_PROJECT = "unassigned";

/** Calculate in integer paise rather than accumulating floating point drift. */
export function sumAmounts(rows: readonly { amount: number }[]): number {
  const total = rows.reduce((sum, row) => sum + BigInt(Math.round(row.amount * 100)), 0n);
  return Number(total) / 100;
}
export function expenseTotals(rows: readonly Expense[]) {
  const paid = sumAmounts(rows.filter(row => row.status === "Paid"));
  const pending = sumAmounts(rows.filter(row => row.status === "Pending"));
  return { paid, pending, committed: sumAmounts(rows) };
}
export function currency(amount: number) {
  return amount.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
}
export function utilizationLabel(percent: number | null) {
  if (percent === null) return "N/A";
  if (percent > 0 && percent < 0.01) return "<0.01%";
  return percent.toLocaleString("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + "%";
}
export function balance(budget: number, committed: number) {
  return Number(BigInt(Math.round(budget * 100)) - BigInt(Math.round(committed * 100))) / 100;
}
export function expenseProjectName(expense: Expense, names: ReadonlyMap<string, string>) {
  return expense.projectId ? names.get(expense.projectId) ?? "Unassigned" : "Unassigned";
}
export function budgetScope(projects: readonly Project[], expenses: readonly Expense[], requested: string) {
  const names = new Map(projects.map(project => [project.id, project.name]));
  const scope = requested === UNASSIGNED_PROJECT || names.has(requested) ? requested : ALL_PROJECTS;
  const unassigned = expenses.filter(row => !row.projectId || !names.has(row.projectId));
  const scoped = scope === ALL_PROJECTS ? [...expenses] : scope === UNASSIGNED_PROJECT
    ? unassigned : expenses.filter(row => row.projectId === scope);
  const selected = scope === ALL_PROJECTS ? [...projects] : projects.filter(p => p.id === scope);
  const {total, invalid} = portfolioBudget(selected);
  const complete = scope !== UNASSIGNED_PROJECT && total > 0 && invalid === 0;
  const totals = expenseTotals(scoped);
  return {
    scope, names, selected, expenses: scoped, unassigned, total, invalid, complete, ...totals,
    remaining: complete ? balance(total, totals.committed) : null,
    utilization: complete ? totals.committed / total * 100 : null,
  };
}
/** Lifetime amounts assigned to known project IDs, never inferred from names. */
export function projectFinancials(projects: readonly Project[], expenses: readonly Expense[]) {
  const grouped = new Map<string, Expense[]>();
  for (const expense of expenses) {
    if (expense.projectId) {
      const group = grouped.get(expense.projectId) ?? [];
      group.push(expense);
      grouped.set(expense.projectId, group);
    }
  }
  return new Map(projects.map(project => {
    const budget = readBudget(project.budget);
    const totals = expenseTotals(grouped.get(project.id) ?? []);
    return [project.id, { ...totals, budget, remaining: budget === null ? null : balance(budget, totals.committed), utilization: budget === null ? null : totals.committed / budget * 100 }];
  }));
}
