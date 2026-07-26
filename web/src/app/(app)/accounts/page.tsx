"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/components/MoneyText";
import Modal from "@/components/Modal";
import type { Account } from "@/lib/types";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("RUB");
  const [initialBalance, setInitialBalance] = useState("0");

  function load() {
    apiFetch<{ accounts: Account[] }>("/accounts")
      .then((d) => setAccounts(d.accounts))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function createAccount(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/accounts", {
      method: "POST",
      body: JSON.stringify({ name, currency, initialBalance: Number(initialBalance) }),
    });
    setName("");
    setInitialBalance("0");
    setModalOpen(false);
    load();
  }

  async function removeAccount(id: number) {
    if (!confirm("Удалить счёт вместе со всеми операциями?")) return;
    await apiFetch(`/accounts/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Счета</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2 transition-colors"
        >
          + Новый счёт
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-black/50 dark:text-white/50">Загрузка...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="rounded-xl border border-black/10 dark:border-white/10 p-4 space-y-1"
            >
              <div className="flex items-center justify-between">
                <p className="font-medium">{acc.name}</p>
                <button
                  onClick={() => removeAccount(acc.id)}
                  className="text-xs text-black/40 hover:text-red-500 dark:text-white/40 dark:hover:text-red-400"
                >
                  Удалить
                </button>
              </div>
              <p className="text-2xl font-semibold">
                {formatMoney(acc.balance, acc.currency)}
              </p>
              <p className="text-xs text-black/50 dark:text-white/50">
                {acc.currency}
              </p>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <Modal title="Новый счёт" onClose={() => setModalOpen(false)}>
          <form onSubmit={createAccount} className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Название</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Валюта</label>
                <input
                  required
                  maxLength={3}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Начальный баланс</label>
                <input
                  type="number"
                  step="0.01"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium py-2 transition-colors"
            >
              Создать
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
