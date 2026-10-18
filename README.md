# CryptoDesk

Next.js + TypeScript застосунок.

## Запуск

```bash
npm install
cp .env.example .env.local
npm run dev
```

Відкрийте http://localhost:3000. Перевірка API: http://localhost:3000/api/health

## Скрипти

- `npm run dev` — dev-сервер
- `npm run build` — продакшн-збірка
- `npm run start` — запуск збірки
- `npm run lint` — ESLint
- `npm run typecheck` — перевірка типів

## Структура

```
src/
  app/          — App Router: сторінки, layout, API routes
    api/health/ — тестовий API endpoint
```
