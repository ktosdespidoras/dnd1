# 📦 AI Dungeon Master - Готово к деплою на Vercel

## ✅ Файлы для коммита в Git

### Корневые файлы:
```
.env.example          # Шаблон переменных окружения
.gitignore            # Игнорируемые файлы
index.html            # HTML шаблон
local-server.ts       # Локальный сервер для разработки
metadata.json         # Метаданные проекта
package.json          # Зависимости и скрипты
package-lock.json     # Заблокированные версии зависимостей
README.md             # Документация проекта
tsconfig.json         # Конфигурация TypeScript
vercel.json           # Конфигурация Vercel
vite.config.ts        # Конфигурация Vite
VERCEL_DEPLOYMENT.md  # Инструкция по деплою
VERCEL_FIXES.md       # Список исправлений для Vercel
```

### Папки:
```
api/                  # Backend API (Express + Pusher)
src/                  # Frontend код (React + TypeScript)
```

---

## ❌ НЕ коммитить (уже в .gitignore)

```
.env.local            # Локальные переменные с ключами
node_modules/         # Зависимости npm
dist/                 # Результат сборки
build/                # Альтернативная папка сборки
coverage/             # Отчеты тестов
*.log                 # Лог файлы
.DS_Store             # macOS метаданные
*.py                  # Временные Python скрипты
*.cjs                 # Временные CommonJS файлы
```

---

## 🚀 Коммит и деплой

### 1. Инициализация Git
```bash
git init
git add .
git commit -m "Initial commit: AI Dungeon Master - Dark Fantasy D&D 5e"
```

### 2. Push на GitHub
```bash
git remote add origin https://github.com/YOUR_USERNAME/ai-dungeon-master.git
git branch -M main
git push -u origin main
```

### 3. Деплой на Vercel

**Вариант A: Через GitHub (рекомендуется)**
1. Зайдите на [vercel.com/new](https://vercel.com/new)
2. Выберите "Import Git Repository"
3. Выберите ваш репозиторий
4. Добавьте environment variables (см. ниже)
5. Нажмите "Deploy"

**Вариант B: Через CLI**
```bash
npm i -g vercel
vercel login
vercel --prod
```

---

## 🔐 Environment Variables для Vercel

Добавьте в **Project Settings → Environment Variables**:

### Pusher (real-time):
```
VITE_PUSHER_KEY=ваш_ключ
VITE_PUSHER_CLUSTER=eu
PUSHER_APP_ID=ваш_app_id
PUSHER_SECRET=ваш_secret
```

### Database (Supabase PostgreSQL):
```
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require
```

---

## 📝 Changelog последних изменений

### ✨ Добавлено:
- Системный промпт для Dark Fantasy D&D 5e
- Механики Baldur's Gate 3 (проверки характеристик)
- Визуализация сцен через Pollinations AI
- Магические прогресс-бары в D&D стиле
- Поддержка русского и английского языков
- 5 тем оформления

### 🔧 Исправлено для Vercel:
- Убран прямой импорт dotenv в production
- Добавлен handler export для serverless функций
- Оптимизирована конфигурация vercel.json
- Добавлена память 512MB для API функций
- SSL для БД включается только в production

### 🧹 Очистка:
- Удалены все личные файлы (.env.local)
- Удалены временные файлы (*.py, *.cjs)
- Обновлен .gitignore
- Обновлен README с актуальной информацией

---

## 📊 Структура проекта

```
ai-dungeon-master/
├── api/
│   └── index.ts              # Express API + Pusher + Pollinations AI
├── src/
│   ├── components/
│   │   ├── CharacterCreation.tsx
│   │   ├── MagicalProgressBar.tsx  ✨ новый
│   │   └── ThemeSelector.tsx
│   ├── lib/
│   │   ├── db.ts             # PostgreSQL подключение
│   │   └── pusher.ts         # Pusher клиент
│   ├── pages/
│   │   ├── Home.tsx          # Главная с прогресс-баром
│   │   └── Room.tsx          # Игровая комната
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env.example
├── .gitignore
├── README.md
├── vercel.json
├── VERCEL_DEPLOYMENT.md      # Полная инструкция
├── VERCEL_FIXES.md           # Технические исправления
└── package.json
```

---

## 🎮 Как играть

1. Создайте новую кампанию
2. Выберите язык (русский/английский)
3. Создайте персонажа (имя, раса, класс, характеристики)
4. AI DM начнет игру в мрачном стиле Forgotten Realms
5. Перед важными действиями — проверки характеристик (КС)
6. Для важных сцен — предложит сгенерировать изображение

---

## 🛠 Технологии

- **Frontend:** React 19 + TypeScript + Vite
- **Backend:** Express (serverless) + Pusher WebSockets
- **Database:** PostgreSQL (Supabase)
- **AI:** Pollinations AI (текст + изображения)
- **Styling:** TailwindCSS v4
- **Deploy:** Vercel Serverless Functions

---

## 📞 Поддержка

- [Vercel Documentation](https://vercel.com/docs)
- [Pusher Docs](https://pusher.com/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Pollinations AI](https://pollinations.ai)

---

**Готово к коммиту и деплою! 🎉**
