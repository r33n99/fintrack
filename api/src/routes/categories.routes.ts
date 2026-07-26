import { Router } from "express";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { categories } from "../db/schema.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";

const categorySchema = z.object({
  name: z.string().min(1).max(100),
  kind: z.enum(["income", "expense"]),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#6366f1"),
});

export const categoriesRouter = Router();
categoriesRouter.use(requireAuth);

categoriesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const rows = await db.query.categories.findMany({
      where: eq(categories.userId, req.user!.userId),
      orderBy: categories.id,
    });
    res.json({ categories: rows });
  })
);

categoriesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = categorySchema.parse(req.body);
    const [category] = await db
      .insert(categories)
      .values({ userId: req.user!.userId, ...body })
      .returning();
    res.status(201).json({ category });
  })
);

categoriesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = z.coerce.number().int().parse(req.params.id);
    const body = categorySchema.partial().parse(req.body);
    const [category] = await db
      .update(categories)
      .set(body)
      .where(and(eq(categories.id, id), eq(categories.userId, req.user!.userId)))
      .returning();
    if (!category) throw new HttpError(404, "Category not found");
    res.json({ category });
  })
);

categoriesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = z.coerce.number().int().parse(req.params.id);
    const [deleted] = await db
      .delete(categories)
      .where(and(eq(categories.id, id), eq(categories.userId, req.user!.userId)))
      .returning();
    if (!deleted) throw new HttpError(404, "Category not found");
    res.json({ ok: true });
  })
);
