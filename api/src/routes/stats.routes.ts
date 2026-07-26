import { Router } from "express";
import { z } from "zod";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { transactions, categories } from "../db/schema.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

const monthSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/)
    .default(() => new Date().toISOString().slice(0, 7)),
});

function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(last).padStart(2, "0")}`,
  };
}

export const statsRouter = Router();
statsRouter.use(requireAuth);

statsRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const { month } = monthSchema.parse(req.query);
    const { from, to } = monthRange(month);
    const userId = req.user!.userId;
    const inMonth = and(
      eq(transactions.userId, userId),
      gte(transactions.date, from),
      lte(transactions.date, to)
    );

    const [totals, byCategory, byDay] = await Promise.all([
      db
        .select({
          kind: transactions.kind,
          total: sql<string>`sum(${transactions.amount})`,
        })
        .from(transactions)
        .where(inMonth)
        .groupBy(transactions.kind),
      db
        .select({
          categoryId: transactions.categoryId,
          name: sql<string>`coalesce(${categories.name}, 'Без категории')`,
          color: sql<string>`coalesce(${categories.color}, '#94a3b8')`,
          kind: transactions.kind,
          total: sql<string>`sum(${transactions.amount})`,
        })
        .from(transactions)
        .leftJoin(categories, eq(categories.id, transactions.categoryId))
        .where(inMonth)
        .groupBy(
          transactions.categoryId,
          categories.name,
          categories.color,
          transactions.kind
        ),
      db
        .select({
          date: transactions.date,
          kind: transactions.kind,
          total: sql<string>`sum(${transactions.amount})`,
        })
        .from(transactions)
        .where(inMonth)
        .groupBy(transactions.date, transactions.kind)
        .orderBy(transactions.date),
    ]);

    const income = Number(totals.find((t) => t.kind === "income")?.total ?? 0);
    const expense = Number(totals.find((t) => t.kind === "expense")?.total ?? 0);

    res.json({
      month,
      income,
      expense,
      net: income - expense,
      byCategory: byCategory.map((c) => ({ ...c, total: Number(c.total) })),
      byDay: byDay.map((d) => ({ ...d, total: Number(d.total) })),
    });
  })
);
