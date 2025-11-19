# EduPro LMS Platform

**Платформа электронного обучения нового поколения с интеграцией ИИ, платежами, сертификатами и аналитикой**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14%2B-blue)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-blueviolet)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-0db7ed)](https://www.docker.com/)

## 🚀 Особенности

### 🧠 Умный AI-обучение
- **Интеграция с OpenAI и локальными моделями (Ollama)**
- **Персонализированные рекомендации**
- **Контекстное обучение с историей**
- **Генерация практических задач**
- **AI-помощник в чате**

### 👥 Гибкая система ролей
- **Студенты** - проходят курсы, выполняют задания
- **Преподаватели** - создают и управляют курсами
- **Тестеры** - получают ранний доступ к контенту
- **Администраторы** - управляют всей платформой

### 📚 Богатые образовательные возможности
- **Разные типы уроков** (видео, текст, интерактив, квизы)
- **Многоформатные задания** (код, эссе, файлы, аудио)
- **Система сертификации** с верифицируемыми сертификатами
- **Прогресс-трекинг** с подробной аналитикой
- **Социальное обучение** (учебные группы, обсуждения)

### 💳 Современная платежная система
- **Stripe и YooKassa интеграция**
- **Подписки и членство**
- **Инвайт-коды**
- **Скидки и купоны**
- **Возвраты и отмены**

### 🎮 Система достижений
- **Геймификация** с очками и бейджами
- **Таблица лидеров**
- **Система рейтинга**
- **Награды за активность**
- **Персонализированные треки**

### 🛡️ Безопасность и масштабируемость
- **Современная аутентификация** (JWT, OAuth, 2FA)
- **Защита от атак** ( рейт-лимитинг, XSS, CSRF)
- **Микросервисная архитектура** с Docker
- **Готовность к продакшену** с мониторингом

## 🏗️ Архитектура

### Технологический стек

#### Backend
- **Node.js** (v18+) - runtime
- **Express.js** - веб-фреймворк
- **TypeScript** - строгая типизация
- **PostgreSQL** - основная БД
- **Redis** - кэш и сессии
- **Sequelize** - ORM
- **JWT** - аутентификация
- **Socket.IO** - WebSocket
- **Bull** - очереди
- **Stripe/OpenAI** - платежи и AI

#### Frontend
- **Next.js 14** (App Router) - фреймворк
- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Tailwind CSS** - стилизация
- **Radix UI** - доступные компоненты
- **Zustand** - управление состоянием
- **React Hook Form** - формы
- **Recharts** - графики
- **Socket.IO Client** - реал-тайм

#### Инфраструктура
- **Docker** - контейнеризация
- **Docker Compose** - оркестрация
- **Nginx** - reverse proxy
- **Prometheus** - мониторинг
- **Grafana** - визуализация
- **Redis** - кэш и сессии

```
┌─────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│   Frontend      │    │     Backend      │    │   Infrastructure │
│   (Next.js)     │◄──►│   (Express.js)   │◄──►│   (PostgreSQL,   │
│                 │    │                  │    │    Redis, etc.)  │
└─────────────────┘    └──────────────────┘    └──────────────────┘
        │                       │
        │              ┌──────────────────┐
        └─────────────►│      AI API      │
                       │   (OpenAI/Ollama)│
                       └──────────────────┘
                               │
                               │
                       ┌──────────────────┐
                       │   Socket.IO      │
                       │  (Real-time Comm)│
                       └──────────────────┘
```

## 🚀 Быстрый старт

### Предварительные требования

- [Node.js](https://nodejs.org/) (v18.17.0+)
- [Docker](https://www.docker.com/) и [Docker Compose](https://docs.docker.com/compose/)
- [PostgreSQL](https://www.postgresql.org/) (если не используете Docker)
- [Redis](https://redis.io/) (если не используете Docker)

### Установка

1. **Клонирование репозитория**
```bash
git clone https://github.com/your-org/edupro-lms.git
cd edupro-lms
```

2. **Установка зависимостей**
```bash
# Установка зависимостей для бэкенда
cd backend
npm install

# Установка зависимостей для фронтенда
cd ../frontend
npm install
```

3. **Конфигурация переменных окружения**
```bash
# Backend .env файл
cd backend
cp .env.example .env
# Отредактируйте .env с вашими настройками

# Frontend .env файл
cd ../frontend
cp .env.example .env
# Отредактируйте .env с вашими настройками
```

4. **Запуск с Docker Compose**
```bash
# Запуск всех сервисов
docker-compose up -d

# Запуск в режиме разработки
docker-compose -f docker-compose.dev.yml up --build
```

5. **Запуск вручную**
```bash
# В одном терминале запустите бэкенд
cd backend
npm run dev

# В другом терминале запустите фронтенд
cd frontend
npm run dev
```

### 📝 Основные команды

```bash
# Запуск в development режиме
npm run dev

# Сборка проекта
npm run build

# Запуск тестов
npm run test

# Запуск с покрытием
npm run test:coverage

# Линтинг кода
npm run lint

# Форматирование кода
npm run format

# Запуск миграций
npm run migrate

# Запуск сидов
npm run seed
```

## 📚 Использование

### Аутентификация

Платформа поддерживает несколько методов аутентификации:
- **Email/Password** - стандартная регистрация
- **OAuth** - Google, GitHub, Facebook
- **2FA** - двухфакторная аутентификация
- **Инвайт-коды** - для тестеров и премиум пользователей

### Курсы и уроки

- **Создание курсов** - преподаватели могут создавать курсы с различными типами контента
- **Управление уроками** - видео, текст, интерактивные элементы
- **Задания и квизы** - автоматическая проверка
- **Прогресс-трекинг** - отслеживание успеваемости

### Платежи и подписки

- **Stripe интеграция** - безопасные платежи
- **Подписки** - различные тарифы
- **Инвайт-коды** - для премиум-доступа
- **Возвраты** - автоматизированные возвраты

## 🔧 Настройка

### Environment Variables

#### Backend `.env`:
```env
# Environment
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://edupro.com
BACKEND_URL=https://api.edupro.com

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=edupro_db
DB_USER=edupro
DB_PASSWORD=securepass123

# Security
JWT_SECRET=your-super-secret-key-at-least-32-chars
JWT_EXPIRE=24h
JWT_REFRESH_SECRET=refresh-secret-key
JWT_REFRESH_EXPIRE=7d

# Payment
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# AI Service
OLLAMA_BASE_URL=http://localhost:11434
OPENAI_API_KEY=your-openai-key

# File Storage
AWS_S3_BUCKET=edupro-uploads
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
```

#### Frontend `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=ws://localhost:4000
NEXT_PUBLIC_STRIPE_PUBLIC_KEY=pk_live_...
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=your-site-key
```

## 🧪 Тестирование

Проект использует комплексную систему тестирования:

- **Unit тесты** - с Jest и TypeScript
- **Integration тесты** - для API эндпоинтов
- **E2E тесты** - с Cypress для пользовательских сценариев
- **Автотесты** - покрытие 90%+

## 🚀 Деплоймент

### Production

1. **Настройка сервера**:
   - Ubuntu 20.04+
   - Docker и Docker Compose
   - Nginx
   - SSL сертификаты

2. **Конфигурация**:
   - Обновление .env файлов
   - Настройка доменов
   - SSL терминация

3. **Запуск**:
```bash
# Production запуск
docker-compose -f docker-compose.prod.yml up -d --build

# Запуск миграций
docker-compose -f docker-compose.prod.yml exec backend npm run migrate
```

## 📊 Мониторинг

### Метрики
- **API Performance** - время ответа, ошибки, частота
- **User Engagement** - активность, регистрация, завершение курсов
- **System Health** - CPU, RAM, диск, сеть
- **Payment Metrics** - успешные/неудачные платежи

### Инструменты
- **Prometheus** - сбор метрик
- **Grafana** - визуализация
- **Sentry** - отслеживание ошибок
- **LogRocket** - отладка клиентских проблем

## 🔒 Безопасность

- **JWT аутентификация** - безопасные токены
- **Rate Limiting** - защита от DoS атак
- **Input Validation** - валидация всех входных данных
- **SQL Injection Protection** - ORM и подготовленные выражения
- **XSS Protection** - очистка пользовательского контента
- **CORS Configuration** - безопасные кросс-доменные запросы

## 💻 Для разработчиков

### Структура проекта
```
├── backend/                 # Бэкенд приложения (Express.js, TypeScript)
│   ├── src/
│   │   ├── controllers/     # Бизнес-логика
│   │   ├── models/          # Модели БД
│   │   ├── routes/          # API маршруты
│   │   ├── services/        # Бизнес-сервисы
│   │   ├── middleware/      # Middleware
│   │   ├── utils/           # Утилиты
│   │   └── types/           # TypeScript типы
│   ├── migrations/          # Миграции БД
│   ├── tests/               # Тесты
│   └── Dockerfile           # Docker образ
├── frontend/                # Фронтенд приложения (Next.js 14)
│   ├── src/
│   │   ├── app/             # Next.js app router
│   │   ├── components/      # React компоненты
│   │   ├── lib/             # Библиотеки
│   │   ├── types/           # TypeScript типы
│   │   └── hooks/           # Кастомные хуки
│   ├── public/              # Статические файлы
│   └── Dockerfile           # Docker образ
├── docker/                  # Docker конфигурации
├── nginx/                   # Nginx конфигурации
└── docs/                    # Документация
```

### Contributing

1. **Форк проекта**
2. **Создание feature branch** (`git checkout -b feature/AmazingFeature`)
3. **Коммит изменений** (`git commit -m 'Add some AmazingFeature'`)
4. **Пуш в branch** (`git push origin feature/AmazingFeature`)
5. **Открытие Pull Request**

## 📄 Лицензия

MIT License - смотрите файл [LICENSE](LICENSE) для подробностей.

## 🙏 Благодарности

- [Next.js](https://nextjs.org/) - замечательный фреймворк для React
- [Tailwind CSS](https://tailwindcss.com/) - отличная утилита для стилей
- [PostgreSQL](https://www.postgresql.org/) - мощная и надежная БД
- [Redis](https://redis.io/) - быстрое хранилище данных
- [OpenAI](https://openai.com/) - платформа для AI
- [Stripe](https://stripe.com/) - платежная инфраструктура

## 📞 Контакты

- **Email**: support@edupro.com
- **Website**: https://edupro.com
- **Documentation**: https://docs.edupro.com
- **Issue Tracker**: [GitHub Issues](https://github.com/your-org/edupro-lms/issues)

---

<div align="center">

**EduPro LMS** © 2025 | Built with ❤️ for better education

[🏠 Home](.) | [📖 Docs](./docs/) | [🐛 Issues](./issues) | [💬 Community](./community)

</div>