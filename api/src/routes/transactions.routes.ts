import { Router } from "express";
import { z } from "zod";
import { and, eq, gte, lte, desc, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { transactions, accounts, categories } from "../db/schema.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";

const txSchema = z.object({
  accountId: z.coerce.number().int(),
  categoryId: z.coerce.number().int().nullable().optional(),
  kind: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive(),
  note: z.string().max(255).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
});

const listQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  accountId: z.coerce.number().int().optional(),
  categoryId: z.coerce.number().int().optional(),
  kind: z.enum(["income", "expense"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

async function assertOwnAccount(userId: number, accountId: number) {
  const account = await db.query.accounts.findFirst({
    where: and(eq(accounts.id, accountId), eq(accounts.userId, userId)),
  });
  if (!account) throw new HttpError(404, "Account not found");
}

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

transactionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = listQuerySchema.parse(req.query);
    const filters = [
      eq(transactions.userId, req.user!.userId),
      q.from ? gte(transactions.date, q.from) : undefined,
      q.to ? lte(transactions.date, q.to) : undefined,
      q.accountId ? eq(transactions.accountId, q.accountId) : undefined,
      q.categoryId ? eq(transactions.categoryId, q.categoryId) : undefined,
      q.kind ? eq(transactions.kind, q.kind) : undefined,
    ].filter((f) => f !== undefined);

    const where = and(...filters);

    const [rows, [{ count }]] = await Promise.all([
      db
        .select({
          id: transactions.id,
          kind: transactions.kind,
          amount: transactions.amount,
          note: transactions.note,
          date: transactions.date,
          accountId: transactions.accountId,
          accountName: accounts.name,
          categoryId: transactions.categoryId,
          categoryName: categories.name,
          categoryColor: categories.color,
        })
        .from(transactions)
        .innerJoin(accounts, eq(accounts.id, transactions.accountId))
        .leftJoin(categories, eq(categories.id, transactions.categoryId))
        .where(where)
        .orderBy(desc(transactions.date), desc(transactions.id))
        .limit(q.limit)
        .offset((q.page - 1) * q.limit),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(transactions)
        .where(where),
    ]);

    res.json({
      transactions: rows,
      pagination: {
        page: q.page,
        limit: q.limit,
        total: count,
        pages: Math.ceil(count / q.limit),
      },
    });
  })
);

transactionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = txSchema.parse(req.body);
    await assertOwnAccount(req.user!.userId, body.accountId);
    const [tx] = await db
      .insert(transactions)
      .values({
        userId: req.user!.userId,
        accountId: body.accountId,
        categoryId: body.categoryId ?? null,
        kind: body.kind,
        amount: body.amount.toFixed(2),
        note: body.note,
        date: body.date,
      })
      .returning();
    res.status(201).json({ transaction: tx });
  })
);

transactionsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = z.coerce.number().int().parse(req.params.id);
    const body = txSchema.partial().parse(req.body);
    if (body.accountId !== undefined) {
      await assertOwnAccount(req.user!.userId, body.accountId);
    }
    const [tx] = await db
      .update(transactions)
      .set({
        ...(body.accountId !== undefined && { accountId: body.accountId }),
        ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
        ...(body.kind !== undefined && { kind: body.kind }),
        ...(body.amount !== undefined && { amount: body.amount.toFixed(2) }),
        ...(body.note !== undefined && { note: body.note }),
        ...(body.date !== undefined && { date: body.date }),
      })
      .where(
        and(eq(transactions.id, id), eq(transactions.userId, req.user!.userId))
      )
      .returning();
    if (!tx) throw new HttpError(404, "Transaction not found");
    res.json({ transaction: tx });
  })
);

transactionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = z.coerce.number().int().parse(req.params.id);
    const [deleted] = await db
      .delete(transactions)
      .where(
        and(eq(transactions.id, id), eq(transactions.userId, req.user!.userId))
      )
      .returning();
    if (!deleted) throw new HttpError(404, "Transaction not found");
    res.json({ ok: true });
  })
);
