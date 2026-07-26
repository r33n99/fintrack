"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import Modal from "@/components/Modal";
import type { Category, TxKind } from "@/lib/types";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<TxKind>("expense");
  const [color, setColor] = useState("#6366f1");

  function load() {
    apiFetch<{ categories: Category[] }>("/categories")
      .then((d) => setCategories(d.categories))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/categories", {
      method: "POST",
      body: JSON.stringify({ name, kind, color }),
    });
    setName("");
    setModalOpen(false);
    load();
  }

  async function removeCategory(id: number) {
    if (!confirm("Удалить категорию?")) return;
    await apiFetch(`/categories/${id}`, { method: "DELETE" });
    load();
  }

  const income = categories.filter((c) => c.kind === "income");
  const expense = categories.filter((c) => c.kind === "expense");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Категории</h1>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2 transition-colors"
        >
          + Новая категория
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-black/50 dark:text-white/50">Загрузка...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <CategoryGroup title="Доходы" items={income} onRemove={removeCategory} />
          <CategoryGroup title="Расходы" items={expense} onRemove={removeCategory} />
        </div>
      )}

      {modalOpen && (
        <Modal title="Новая категория" onClose={() => setModalOpen(false)}>
          <form onSubmit={createCategory} className="space-y-3">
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
                <label className="text-sm font-medium">Тип</label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as TxKind)}
                  className="w-full rounded-md border border-black/10 dark:border-white/15 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="expense">Расход</option>
                  <option value="income">Доход</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Цвет</label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full h-9 rounded-md border border-black/10 dark:border-white/15 bg-transparent"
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

function CategoryGroup({
  title,
  items,
  onRemove,
}: {
  title: string;
  items: Category[];
  onRemove: (id: number) => void;
}) {
  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 p-4">
      <h2 className="text-sm font-semibold mb-3">{title}</h2>
      <div className="space-y-2">
        {items.map((c) => (
          <div key={c.id} className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: c.color }}
              />
              {c.name}
            </span>
            <button
              onClick={() => onRemove(c.id)}
              className="text-xs text-black/40 hover:text-red-500 dark:text-white/40 dark:hover:text-red-400"
            >
              Удалить
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-black/50 dark:text-white/50">Пусто</p>
        )}
      </div>
    </div>
  );
}
