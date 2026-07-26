import { Router } from "express";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { accounts, transactions } from "../db/schema.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";

const accountSchema = z.object({
  name: z.string().min(1).max(100),
  currency: z.string().length(3).default("RUB"),
  initialBalance: z.coerce.number().default(0),
});

export const accountsRouter = Router();
accountsRouter.use(requireAuth);

accountsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    // balance = initial_balance + sum(income) - sum(expense)
    const rows = await db
      .select({
        id: accounts.id,
        name: accounts.name,
        currency: accounts.currency,
        initialBalance: accounts.initialBalance,
        createdAt: accounts.createdAt,
        balance: sql<string>`
          ${accounts.initialBalance} + coalesce(sum(
            case when ${transactions.kind} = 'income' then ${transactions.amount}
                 else -${transactions.amount} end
          ), 0)`.as("balance"),
      })
      .from(accounts)
      .leftJoin(transactions, eq(transactions.accountId, accounts.id))
      .where(eq(accounts.userId, req.user!.userId))
      .groupBy(accounts.id)
      .orderBy(accounts.id);
    res.json({ accounts: rows });
  })
);

accountsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = accountSchema.parse(req.body);
    const [account] = await db
      .insert(accounts)
      .values({
        userId: req.user!.userId,
        name: body.name,
        currency: body.currency.toUpperCase(),
        initialBalance: body.initialBalance.toFixed(2),
      })
      .returning();
    res.status(201).json({ account });
  })
);

accountsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = z.coerce.number().int().parse(req.params.id);
    const body = accountSchema.partial().parse(req.body);
    const [account] = await db
      .update(accounts)
      .set({
        ...(body.name !== undefined && { name: body.name }),
        ...(body.currency !== undefined && {
          currency: body.currency.toUpperCase(),
        }),
        ...(body.initialBalance !== undefined && {
          initialBalance: body.initialBalance.toFixed(2),
        }),
      })
      .where(and(eq(accounts.id, id), eq(accounts.userId, req.user!.userId)))
      .returning();
    if (!account) throw new HttpError(404, "Account not found");
    res.json({ account });
  })
);

accountsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = z.coerce.number().int().parse(req.params.id);
    const [deleted] = await db
      .delete(accounts)
      .where(and(eq(accounts.id, id), eq(accounts.userId, req.user!.userId)))
      .returning();
    if (!deleted) throw new HttpError(404, "Account not found");
    res.json({ ok: true });
  })
);
