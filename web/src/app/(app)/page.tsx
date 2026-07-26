"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/components/MoneyText";
import type { Account, MonthSummary } from "@/lib/types";

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [summary, setSummary] = useState<MonthSummary | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<MonthSummary>(`/stats/summary?month=${month}`),
      apiFetch<{ accounts: Account[] }>("/accounts"),
    ])
      .then(([s, a]) => {
        setSummary(s);
        setAccounts(a.accounts);
      })
      .finally(() => setLoading(false));
  }, [month]);

  const expenseByCategory =
    summary?.byCategory.filter((c) => c.kind === "expense") ?? [];

  const dailyChartData = (() => {
    if (!summary) return [];
    const byDate = new Map<string, { date: string; income: number; expense: number }>();
    for (const d of summary.byDay) {
      const entry = byDate.get(d.date) ?? { date: d.date, income: 0, expense: 0 };
      entry[d.kind] = d.total;
      byDate.set(d.date, entry);
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Обзор</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {loading || !summary ? (
        <p className="text-sm text-black/50 dark:text-white/50">Загрузка...</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Доходы" value={summary.income} tone="emerald" />
            <StatCard label="Расходы" value={summary.expense} tone="red" />
            <StatCard label="Баланс за месяц" value={summary.net} tone="indigo" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-black/10 dark:border-white/10 p-4">
              <h2 className="text-sm font-semibold mb-3">Расходы по категориям</h2>
              {expenseByCategory.length === 0 ? (
                <p className="text-sm text-black/50 dark:text-white/50">
                  Нет данных за месяц
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      dataKey="total"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={2}
                    >
                      {expenseByCategory.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatMoney(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="rounded-xl border border-black/10 dark:border-white/10 p-4">
              <h2 className="text-sm font-semibold mb-3">Доходы и расходы по дням</h2>
              {dailyChartData.length === 0 ? (
                <p className="text-sm text-black/50 dark:text-white/50">
                  Нет данных за месяц
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={dailyChartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatMoney(Number(v))} />
                    <Bar dataKey="income" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-black/10 dark:border-white/10 p-4">
            <h2 className="text-sm font-semibold mb-3">Счета</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-lg bg-black/[.03] dark:bg-white/[.05] p-3"
                >
                  <p className="text-sm text-black/60 dark:text-white/60">
                    {acc.name}
                  </p>
                  <p className="text-lg font-semibold">
                    {formatMoney(acc.balance, acc.currency)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "emerald" | "red" | "indigo";
}) {
  const toneClass = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    red: "text-red-600 dark:text-red-400",
    indigo: "text-indigo-600 dark:text-indigo-400",
  }[tone];

  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 p-4">
      <p className="text-sm text-black/60 dark:text-white/60">{label}</p>
      <p className={`text-2xl font-semibold ${toneClass}`}>{formatMoney(value)}</p>
    </div>
  );
}
