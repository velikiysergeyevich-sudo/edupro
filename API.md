# EduPro LMS - API Документация

## 📖 Обзор

EduPro LMS предоставляет полное RESTful API для всех функций платформы обучения. Все эндпоинты защищены с использованием JWT токенов.

### Базовый URL
- **Production**: `https://api.edupro.com`
- **Staging**: `https://staging-api.edupro.com`
- **Development**: `http://localhost:4000`

### Аутентификация
Все защищенные эндпоинты требуют JWT токен в заголовке:
```
Authorization: Bearer <your-jwt-token>
```

## 🔐 Аутентификация

### Регистрация
```
POST /api/auth/register
```

**Тело запроса:**
```json
{
  "email": "user@example.com",
  "password": "strongpassword123",
  "fullName": "John Doe",
  "inviteCode": "optional-code",
  "recaptchaToken": "optional-recaptcha-token"
}
```

**Ответ:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "role": "free",
    "emailVerified": false
  },
  "tokens": {
    "token": "jwt-token",
    "refreshToken": "refresh-token"
  },
  "requiresEmailVerification": true
}
```

### Вход
```
POST /api/auth/login
```

**Тело запроса:**
```json
{
  "email": "user@example.com",
  "password": "strongpassword123",
  "recaptchaToken": "optional-recaptcha-token"
}
```

**Ответ:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "role": "free",
    "subscriptionTier": "basic"
  },
  "tokens": {
    "token": "jwt-token",
    "refreshToken": "refresh-token"
  }
}
```

### Обновление токена
```
POST /api/auth/refresh
```

**Тело запроса:**
```json
{
  "refreshToken": "refresh-token"
}
```

**Ответ:**
```json
{
  "token": "new-jwt-token",
  "refreshToken": "new-refresh-token"
}
```

### Выход
```
POST /api/auth/logout
```

**Заголовки:**
- `Authorization: Bearer <token>`

## 👥 Пользователи

### Получить текущего пользователя
```
GET /api/users/me
```

**Заголовки:**
- `Authorization: Bearer <token>`

### Обновить профиль
```
PUT /api/users/me
```

**Заголовки:**
- `Authorization: Bearer <token>`

**Тело запроса:**
```json
{
  "fullName": "New Name",
  "bio": "User biography",
  "preferences": {
    "notifications": {
      "email": true,
      "push": false
    }
  }
}
```

## 📚 Курсы

### Получить список курсов
```
GET /api/courses
```

**Параметры запроса:**
- `page` (integer) - страница (по умолчанию 1)
- `limit` (integer) - количество на странице (по умолчанию 10, макс 50)
- `category` (string) - категория курса
- `level` (string) - уровень сложности (beginner, intermediate, advanced)
- `search` (string) - текст для поиска
- `sortBy` (string) - поле сортировки (rating, price, createdAt, title)
- `sortOrder` (string) - направление сортировки (asc, desc)

**Пример:**
```
GET /api/courses?page=1&limit=10&category=programming&level=beginner
```

### Получить курс по ID
```
GET /api/courses/{id}
```

**Ответ:**
```json
{
  "id": "uuid",
  "title": "JavaScript Fundamentals",
  "description": "Learn JavaScript basics...",
  "coverImageUrl": "https://example.com/image.jpg",
  "level": "beginner",
  "category": "programming",
  "price": 990,
  "currency": "RUB",
  "rating": 4.8,
  "reviewsCount": 120,
  "isPublished": true,
  "isFeatured": false,
  "lessons": [
    {
      "id": "uuid",
      "title": "Introduction",
      "orderIndex": 1,
      "contentType": "video",
      "duration": 600
    }
  ],
  "userProgress": {
    "lessonsCompleted": 5,
    "totalLessons": 10,
    "overallProgress": 0.5
  }
}
```

### Создать курс
```
POST /api/courses
```

**Заголовки:**
- `Authorization: Bearer <token>`

**Тело запроса:**
```json
{
  "title": "New Course Title",
  "description": "Course description",
  "category": "programming",
  "level": "intermediate",
  "price": 1990,
  "tags": ["javascript", "react", "web"],
  "requirements": "Basic programming knowledge",
  "targetAudience": "Web developers"
}
```

### Записаться на курс
```
POST /api/courses/{id}/enroll
```

**Заголовки:**
- `Authorization: Bearer <token>`

**Ответ:**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "courseId": "uuid",
  "enrollmentType": "paid",
  "enrolledAt": "2023-01-01T00:00:00Z"
}
```

## 📖 Уроки

### Получить уроки курса
```
GET /api/courses/{courseId}/lessons
```

### Получить урок по ID
```
GET /api/lessons/{id}
```

### Создать урок
```
POST /api/courses/{courseId}/lessons
```

**Заголовки:**
- `Authorization: Bearer <token>`

```json
{
  "title": "Lesson Title",
  "description": "Lesson Description",
  "orderIndex": 1,
  "contentType": "video",
  "contentUrl": "https://example.com/video.mp4",
  "videoDuration": 1200
}
```

## 📝 Задания

### Создать задание
```
POST /api/lessons/{lessonId}/assignments
```

**Тело запроса:**
```json
{
  "title": "Quiz Assignment",
  "description": "Complete the quiz",
  "assignmentType": "quiz",
  "questions": [
    {
      "question": "What is JavaScript?",
      "type": "multiple_choice",
      "options": ["A programming language", "A database", "A framework"],
      "correctAnswer": 0
    }
  ],
  "autoCheck": true,
  "maxAttempts": 3,
  "passingScore": 0.7
}
```

### Отправить решение
```
POST /api/assignments/{assignmentId}/submit
```

```json
{
  "answer": {
    "question1": 0,
    "question2": 1
  }
}
```

## 💳 Платежи

### Создать платеж
```
POST /api/payments/create
```

**Заголовки:**
- `Authorization: Bearer <token>`

```json
{
  "courseId": "uuid",
  "paymentMethod": "card",
  "currency": "RUB"
}
```

### Получить историю платежей
```
GET /api/payments/history
```

**Заголовки:**
- `Authorization: Bearer <token>`

## 🤖 AI Сервисы

### Отправить сообщение в AI чат
```
POST /api/ai/chat/send
```

**Заголовки:**
- `Authorization: Bearer <token>`

```json
{
  "courseId": "uuid",
  "lessonId": "uuid",
  "message": "Explain this concept to me"
}
```

### Получить историю чата
```
GET /api/ai/chat/history/{courseId}
```

### Сгенерировать подсказку
```
POST /api/ai/generate-hint/{assignmentId}
```

### Сгенерировать практическую задачу
```
POST /api/ai/generate-practice
```

```json
{
  "topic": "JavaScript Variables",
  "difficulty": "intermediate"
}
```

## 📜 Сертификаты

### Получить сертификаты пользователя
```
GET /api/certificates
```

**Заголовки:**
- `Authorization: Bearer <token>`

### Сгенерировать сертификат
```
POST /api/certificates/generate/{courseId}
```

**Заголовки:**
- `Authorization: Bearer <token>`

## 🔔 Уведомления

### Получить уведомления
```
GET /api/notifications
```

**Заголовки:**
- `Authorization: Bearer <token>`

**Параметры:**
- `page` (integer)
- `limit` (integer)
- `type` (string) - тип уведомления

### Пометить как прочитанное
```
PUT /api/notifications/{id}/read
```

**Заголовки:**
- `Authorization: Bearer <token>`

## 📊 Аналитика

### Получить аналитику курса
```
GET /api/analytics/course/{courseId}
```

**Заголовки:**
- `Authorization: Bearer <token>` (для преподавателей курса)

### Получить аналитику платформы
```
GET /api/analytics/platform
```

**Заголовки:**
- `Authorization: Bearer <token>` (только администраторы)

## 🔧 Административные эндпоинты

### Получить всех пользователей
```
GET /api/admin/users
```

### Получить все курсы
```
GET /api/admin/courses
```

### Создать инвайт-код
```
POST /api/admin/invite-codes
```

```json
{
  "roleGranted": "premium",
  "subscriptionTierGranted": "pro",
  "maxUses": 10,
  "isOneTime": true
}
```

## 🏷️ Общие ответы API

### Успешный ответ
```json
{
  "success": true,
  "data": { ... }
}
```

### Ошибка валидации
```json
{
  "success": false,
  "error": "Validation error",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

### Ошибка аутентификации
```json
{
  "success": false,
  "error": "Unauthorized"
}
```

## 🕐 Временные ограничения

- **Rate limiting**: 100 запросов в 15 минут
- **JWT токен**: срок действия 24 часа
- **Refresh токен**: срок действия 7 дней

## 🔢 Числовые форматы

- **Цены**: DECIMAL(10, 2) в копейках/центах
- **Рейтинги**: DECIMAL(3, 2) с шагом 0.1
- **Прогресс**: DECIMAL(5, 4) от 0.0000 до 1.0000 (0% - 100%)

---

<div align="center">

**EduPro LMS** © 2025 | API Documentation

</div>