# FinTrack

Трекер личных финансов: Express REST API + PostgreSQL (Drizzle ORM) в паре с Next.js фронтендом и графиками.

## Стек

- **Express** — REST API (`api/`), JWT access+refresh токены, ротация refresh-токенов в БД
- **Drizzle ORM** — типобезопасные запросы к PostgreSQL, миграции через `drizzle-kit`
- **PostgreSQL** — в докере, `docker-compose.yml`
- **Next.js 16** (`web/`) — App Router, клиентский рендеринг, токены в `localStorage` + Bearer-заголовок
- **Recharts** — графики расходов по категориям и по дням

## Функциональность

- Регистрация/вход, access-токен (15 мин) + refresh-токен (30 дней) с ротацией и хранением хэша в БД
- Счета с автоматическим расчётом баланса (начальный баланс + доходы − расходы)
- Категории доходов/расходов с цветовой меткой
- Операции: создание, удаление, фильтры (период, счёт, категория, тип), пагинация
- Дашборд: сводка за месяц, разбивка расходов по категориям (пирог), доходы/расходы по дням (бары)

## Запуск API

```bash
cd api
docker compose -f ../docker-compose.yml up -d
cp .env.example .env
npm install
npm run db:push      # применить схему к БД
npm run db:seed      # демо-пользователь demo@fintrack.dev / password123
npm run dev          # http://localhost:4000
```

## Запуск фронтенда

```bash
cd web
npm install
npm run dev           # http://localhost:3001
```

> Порт 3001 выбран специально, чтобы не конфликтовать с TaskFlow (порт 3000), если оба проекта запущены одновременно.

`web/.env.local` уже указывает на `http://localhost:4000/api`.

## Структура

```
api/
  src/
    db/           # schema.ts (Drizzle), seed.ts
    routes/       # auth, accounts, categories, transactions, stats
    middleware/    # auth (JWT), error handling
web/
  src/
    app/
      (app)/       # dashboard, transactions, accounts, categories
      login/, register/
    lib/           # api.ts (fetch + refresh), auth-context.tsx, types
```

## Заметка

Аутентификация между отдельными Express API и Next.js фронтендом сделана на JWT в `localStorage` (а не httpOnly cookie), так как это два независимых origin в dev-режиме. Для продакшена стоит вынести оба сервиса за один домен/reverse-proxy и перейти на httpOnly cookie.
