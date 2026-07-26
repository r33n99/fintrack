import bcrypt from "bcryptjs";
import { db, pool } from "./index.js";
import { users, accounts, categories, transactions } from "./schema.js";

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);
  const [user] = await db
    .insert(users)
    .values({ email: "demo@fintrack.dev", passwordHash, name: "Demo User" })
    .returning();

  const [cash, card] = await db
    .insert(accounts)
    .values([
      { userId: user.id, name: "Наличные", currency: "RUB", initialBalance: "5000" },
      { userId: user.id, name: "Карта", currency: "RUB", initialBalance: "20000" },
    ])
    .returning();

  const [salary, food, transport, fun] = await db
    .insert(categories)
    .values([
      { userId: user.id, name: "Зарплата", kind: "income", color: "#22c55e" },
      { userId: user.id, name: "Еда", kind: "expense", color: "#f97316" },
      { userId: user.id, name: "Транспорт", kind: "expense", color: "#3b82f6" },
      { userId: user.id, name: "Развлечения", kind: "expense", color: "#a855f7" },
    ])
    .returning();

  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  await db.insert(transactions).values([
    {
      userId: user.id,
      accountId: card.id,
      categoryId: salary.id,
      kind: "income",
      amount: "85000",
      note: "Зарплата за месяц",
      date: iso(new Date(today.getFullYear(), today.getMonth(), 5)),
    },
    {
      userId: user.id,
      accountId: cash.id,
      categoryId: food.id,
      kind: "expense",
      amount: "1200",
      note: "Продукты",
      date: iso(new Date(today.getFullYear(), today.getMonth(), 6)),
    },
    {
      userId: user.id,
      accountId: card.id,
      categoryId: transport.id,
      kind: "expense",
      amount: "450",
      note: "Такси",
      date: iso(new Date(today.getFullYear(), today.getMonth(), 8)),
    },
    {
      userId: user.id,
      accountId: card.id,
      categoryId: fun.id,
      kind: "expense",
      amount: "2500",
      note: "Кино и ужин",
      date: iso(new Date(today.getFullYear(), today.getMonth(), 12)),
    },
  ]);

  console.log("Seeded demo@fintrack.dev / password123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
