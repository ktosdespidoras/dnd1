<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# AI Dungeon Master

**Dark Fantasy D&D 5e Solo Adventure** — атмосферный симулятор настольной ролевой игры в сеттинге Forgotten Realms с механиками Baldur's Gate 3.

## Особенности

🎲 **Соло-приключение** — мрачное реалистичное фэнтези, где ваш персонаж уязвим и должен полагаться на смекалку

🤖 **AI Dungeon Master** — следует правилам D&D 5e, показывает проверки характеристик (КС, бонусы, преимущества)

🖼️ **Визуализация сцен** — генерация изображений для важных моментов через Pollinations AI

⚔️ **Тактические бои** — использует ландшафт и окружение в описаниях

📜 **Живые NPC** — личности со своими целями, отношения строятся на диалогах

🌐 **Два языка** — русский и английский

🎨 **5 тем оформления** — Emerald, Crimson, Amethyst, Sapphire, Amber

## Быстрый старт

```bash
# Установка зависимостей
npm install

# Копирование .env.example в .env.local
cp .env.example .env.local

# Заполните .env.local своими ключами и запустите
npm run dev
```

Приложение доступно по адресу `http://localhost:3000`

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

See [VERCEL_DEPLOYMENT.md](VERCEL_DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deploy:

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

**Environment variables required in Vercel Dashboard:**
- `VITE_PUSHER_KEY`, `VITE_PUSHER_CLUSTER`
- `PUSHER_APP_ID`, `PUSHER_SECRET`
- `DATABASE_URL`
