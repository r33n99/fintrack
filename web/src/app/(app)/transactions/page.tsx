"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/components/MoneyText";
import Modal from "@/components/Modal";
import type { Account, Category, Pagination, Transaction, TxKind } from "@/lib/types";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [kindFilter, setKindFilter] = useState<TxKind | "">("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [kind, setKind] = useState<TxKind>("expense");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  function load() {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (kindFilter) params.set("kind", kindFilter);
    apiFetch<{ transactions: Transaction[]; pagination: Pagination }>(
      `/transactions?${params}`
    )
      .then((d) => {
        setTransactions(d.transactions);
        setPagination(d.pagination);
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, [page, kindFilter]);

  useEffect(() => {
    apiFetch<{ accounts: Account[] }>("/accounts").then((d) => {
      setAccounts(d.accounts);
      if (d.accounts[0]) setAccountId(String(d.accounts[0].id));
    });
    apiFetch<{ categories: Category[] }>("/categories").then((d) =>
      setCategories(d.categories)
    );
  }, []);

  async function createTransaction(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/transactions", {
      method: "POST",
      body: JSON.stringify({
        accountId: Number(accountId),
        categoryId: categoryId ? Number(categoryId) : null,
        kind,
        amount: Number(amount),
        note: note || undefined,
        date,
      }),
    });
    setAmount("");
    setNote("");
    setModalOpen(false);
    setPage(1);
    load();
  }

  async function removeTransaction(id: number) {
    if (!confirm("Удалить операцию?")) return;
    await apiFetch(`/transactions/${id}`, { method: "DELETE" });
    load();
  }

  const categoriesForKind = categories.filter((c) => c.kind === kind);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Операции</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2 transition-colors"
        >
          + Новая операция
        </button>
      </div>

      <div className="flex gap-2">
        {(["", "income", "expense"] as const).map((k) => (
          <button
            key={k}
            onClick={() => {
              setKindFilter(k);
              setPage(1);
            }}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              kindFilter === k
                ? "bg-emerald-600 text-white"
                : "border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            {k === "" ? "Все" : k === "income" ? "Доходы" : "Расходы"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-black/50 dark:text-white/50">Загрузка...</p>
      ) : (
        <div className="rounded-xl border border-black/10 dark:border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-black/[.03] dark:bg-white/[.05] text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Дата</th>
                <th className="px-4 py-2 font-medium">Категория</th>
                <th className="px-4 py-2 font-medium">Счёт</th>
                <th className="px-4 py-2 font-medium">Заметка</th>
                <th className="px-4 py-2 font-medium text-right">Сумма</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr
                  key={t.id}
                  className="border-t border-black/5 dark:border-white/5"
                >
                  <td className="px-4 py-2">{t.date}</td>
                  <td className="px-4 py-2">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: t.categoryColor ?? "#94a3b8" }}
                      />
                      {t.categoryName ?? "Без категории"}
                    </span>
                  </td>
                  <td className="px-4 py-2">{t.accountName}</td>
                  <td className="px-4 py-2 text-black/60 dark:text-white/60">
                    {t.note ?? "—"}
                  </td>
                  <td
                    className={`px-4 py-2 text-right font-medium ${
                      t.kind === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {t.kind === "income" ? "+" : "-"}
                    {formatMoney(t.amount)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => removeTransaction(t.id)}
                      className="text-xs text-black/40 hover:text-red-500 dark:text-white/40 dark:hover:text-red-400"
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center text-black/50 dark:text-white/50"
                  >
                    Нет операций
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-2 border-t border-black/5 dark:border-white/5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="text-sm disabled:opacity-40"
              >
                ← Назад
              </button>
              <span className="text-sm text-black/50 dark:text-white/50">
                {pagination.page} / {pagination.pages}
              </span>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="text-sm disabled:opacity-40"
              >
                Вперёд →
              </button>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <Modal title="Новая операция" onClose={() => setModalOpen(false)}>
          <form onSubmit={createTransaction} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Тип</label>
                <select
                  value={kind}
                  onChange={(e) => {
                    setKind(e.target.value as TxKind);
                    setCategoryId("");
                  }}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="expense">Расход</option>
                  <option value="income">Доход</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Сумма</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Счёт</label>
                <select
                  required
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Категория</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Без категории</option>
                  {categoriesForKind.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Дата</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Заметка</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium py-2 transition-colors"
            >
              Добавить
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
