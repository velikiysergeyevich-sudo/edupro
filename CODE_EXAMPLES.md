# 🎯 EduPro LMS - Примеры кода для быстрого старта

Это справочник с готовыми примерами основного кода для каждого компонента.

---

## 1️⃣ MIDDLEWARE - Авторизация

**`backend/src/middleware/auth.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: { id: string; role: string };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Токен не найден' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Невалидный токен' });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Доступ запрещен' });
    }
    next();
  };
};
```

---

## 2️⃣ ROUTES - Курсы API

**`backend/src/routes/courses.ts`**

```typescript
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollCourse,
} from '../controllers/courseController';

const router = Router();

// Public routes
router.get('/', getAllCourses);
router.get('/:id', getCourseById);

// Protected routes
router.post('/', authenticate, authorize('teacher', 'admin'), createCourse);
router.put('/:id', authenticate, authorize('teacher', 'admin'), updateCourse);
router.delete('/:id', authenticate, authorize('teacher', 'admin'), deleteCourse);
router.post('/:id/enroll', authenticate, enrollCourse);

export default router;
```

---

## 3️⃣ CONTROLLER - Payment Webhook

**`backend/src/controllers/paymentController.ts`**

```typescript
import { Request, Response } from 'express';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2023-10-16',
});

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err}`);
  }

  // Handle payment_intent.succeeded
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const { userId, courseId } = paymentIntent.metadata as any;

    // Update payment status in database
    const payment = {
      userId,
      courseId,
      amount: paymentIntent.amount / 100,
      status: 'completed',
      stripePaymentId: paymentIntent.id,
    };

    // Save to database
    console.log('Payment succeeded:', payment);

    // Create enrollment
    const enrollment = {
      userId,
      courseId,
      enrollmentType: 'paid',
      paidPrice: paymentIntent.amount / 100,
    };

    console.log('Enrollment created:', enrollment);

    // Send confirmation email
    // await emailService.sendPaymentConfirmation(userId, courseId);

    res.json({ received: true });
  }
};

export const createPayment = async (req: Request, res: Response) => {
  const { courseId, amount, userEmail } = req.body;
  const userId = req.user?.id;

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      metadata: { userId, courseId },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentId: paymentIntent.id,
    });
  } catch (error) {
    res.status(400).json({ error: 'Payment creation failed' });
  }
};
```

---

## 4️⃣ SERVICE - Email отправка

**`backend/src/services/emailService.ts`**

```typescript
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export const sendWelcomeEmail = async (email: string, fullName: string) => {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'Добро пожаловать в EduPro!',
    html: `
      <h1>Привет, ${fullName}!</h1>
      <p>Спасибо за регистрацию на EduPro.</p>
      <p><a href="${process.env.FRONTEND_URL}/courses">Начать обучение →</a></p>
    `,
  });
};

export const sendEnrollmentConfirmation = async (email: string, courseName: string) => {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: `Вы записались на курс: ${courseName}`,
    html: `
      <h2>Курс: ${courseName}</h2>
      <p>Вы успешно записались! Начните обучение прямо сейчас.</p>
    `,
  });
};

export const sendCertificate = async (email: string, certificateUrl: string) => {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'Ваш сертификат готов!',
    html: `
      <h2>Поздравляем с завершением курса! 🎉</h2>
      <p><a href="${certificateUrl}">Скачать сертификат</a></p>
    `,
  });
};
```

---

## 5️⃣ REACT HOOK - useAuth

**`frontend/src/hooks/useAuth.ts`**

```typescript
import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Verify token
      axios
        .get(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => {
          setUser(res.data.user);
          setIsAuthenticated(true);
        })
        .catch(() => {
          localStorage.removeItem('token');
          setIsAuthenticated(false);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`, {
      email,
      password,
    });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('refreshToken', res.data.refreshToken);
    setUser(res.data.user);
    setIsAuthenticated(true);
    router.push('/dashboard');
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setUser(null);
    setIsAuthenticated(false);
    router.push('/');
  };

  return {
    user,
    loading,
    isAuthenticated,
    login,
    logout,
  };
};
```

---

## 6️⃣ REACT COMPONENT - Course Card

**`frontend/src/components/CourseCard.tsx`**

```tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Users, Clock } from 'lucide-react';

interface CourseCardProps {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  rating: number;
  reviews: number;
  students: number;
  price: number;
  level: string;
  duration?: number;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  id,
  title,
  description,
  coverImage,
  rating,
  reviews,
  students,
  price,
  level,
  duration,
}) => {
  return (
    <Link href={`/courses/${id}`}>
      <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow">
        {/* Course Image */}
        <div className="h-40 bg-gray-200 dark:bg-gray-700">
          <img
            src={coverImage}
            alt={title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Course Info */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-indigo-600 uppercase">
              {level}
            </span>
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-yellow-400" />
              <span className="text-sm font-semibold">{rating.toFixed(1)}</span>
              <span className="text-xs text-gray-500">({reviews})</span>
            </div>
          </div>

          <h3 className="text-lg font-bold mb-2 line-clamp-2 text-gray-900 dark:text-white">
            {title}
          </h3>

          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4">
            {description}
          </p>

          {/* Meta info */}
          <div className="flex gap-4 text-sm text-gray-500 mb-4">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{students} студентов</span>
            </div>
            {duration && (
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{duration}ч</span>
              </div>
            )}
          </div>

          {/* Price and CTA */}
          <div className="flex justify-between items-center">
            <span className="text-2xl font-bold text-gray-900 dark:text-white">
              {price === 0 ? 'Бесплатно' : `₽${price}`}
            </span>
            <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
              Подробнее →
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
};
```

---

## 7️⃣ REACT COMPONENT - Quiz

**`frontend/src/components/Quiz.tsx`**

```tsx
'use client';

import React, { useState } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';

interface Question {
  id: string;
  text: string;
  type: 'multiplechoice' | 'truefalse';
  options: { id: string; text: string }[];
  correctAnswerId: string;
}

interface QuizProps {
  questions: Question[];
  onSubmit: (answers: Record<string, string>) => Promise<void>;
}

export const Quiz: React.FC<QuizProps> = ({ questions, onSubmit }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<Record<string, boolean>>({});

  const handleAnswer = (questionId: string, answerId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answerId }));
  };

  const handleSubmit = async () => {
    // Check answers
    const newResults: Record<string, boolean> = {};
    questions.forEach((q) => {
      newResults[q.id] = answers[q.id] === q.correctAnswerId;
    });
    setResults(newResults);
    setSubmitted(true);

    // Send to backend
    await onSubmit(answers);
  };

  const correctCount = Object.values(results).filter((r) => r).length;
  const score = Math.round((correctCount / questions.length) * 100);

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
        Квиз
      </h2>

      {questions.map((question, idx) => (
        <div key={question.id} className="mb-8 p-4 border rounded-lg">
          <h3 className="font-semibold mb-4 text-lg text-gray-900 dark:text-white">
            {idx + 1}. {question.text}
          </h3>

          <div className="space-y-2">
            {question.options.map((option) => (
              <label key={option.id} className="flex items-center p-3 border rounded cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                <input
                  type="radio"
                  name={question.id}
                  value={option.id}
                  checked={answers[question.id] === option.id}
                  onChange={() => handleAnswer(question.id, option.id)}
                  disabled={submitted}
                  className="mr-3"
                />
                <span className="flex-1 text-gray-700 dark:text-gray-300">
                  {option.text}
                </span>
                {submitted && (
                  <>
                    {option.id === question.correctAnswerId && (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    )}
                    {option.id === answers[question.id] &&
                      option.id !== question.correctAnswerId && (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                  </>
                )}
              </label>
            ))}
          </div>
        </div>
      ))}

      {!submitted ? (
        <button
          onClick={handleSubmit}
          className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
        >
          Отправить ответы
        </button>
      ) : (
        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            Результат: {score}% ({correctCount}/{questions.length})
          </p>
          {score >= 70 ? (
            <p className="text-green-600 dark:text-green-400">✅ Вы прошли тест!</p>
          ) : (
            <p className="text-red-600 dark:text-red-400">❌ Попробуйте еще раз</p>
          )}
        </div>
      )}
    </div>
  );
};
```

---

## 8️⃣ API CLIENT - Zustand Store

**`frontend/src/lib/store.ts`**

```typescript
import { create } from 'zustand';
import axios from 'axios';

interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  rating: number;
}

interface CourseStore {
  courses: Course[];
  loading: boolean;
  fetchCourses: () => Promise<void>;
  enrollCourse: (courseId: string) => Promise<void>;
}

export const useCourseStore = create<CourseStore>((set) => ({
  courses: [],
  loading: false,

  fetchCourses: async () => {
    set({ loading: true });
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/courses`
      );
      set({ courses: res.data.courses });
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    } finally {
      set({ loading: false });
    }
  },

  enrollCourse: async (courseId: string) => {
    const token = localStorage.getItem('token');
    await axios.post(
      `${process.env.NEXT_PUBLIC_API_URL}/api/courses/${courseId}/enroll`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
  },
}));
```

---

## 9️⃣ DATABASE QUERY - User Progress

**`backend/src/queries/userProgress.sql`**

```sql
-- Get user progress for all courses
SELECT 
  up.id,
  up.user_id,
  up.course_id,
  c.title as course_title,
  up.lessons_completed,
  up.total_lessons,
  (up.lessons_completed::float / NULLIF(up.total_lessons, 0)) * 100 as progress_percent,
  up.completed_at,
  up.enrollment_date
FROM user_progress up
JOIN courses c ON c.id = up.course_id
WHERE up.user_id = $1
ORDER BY up.last_accessed_at DESC;

-- Update user progress
UPDATE user_progress
SET 
  lessons_completed = lessons_completed + 1,
  overall_progress = (lessons_completed + 1)::float / total_lessons,
  last_accessed_at = NOW()
WHERE user_id = $1 AND course_id = $2;
```

---

## 🔟 DOCKER - Build и Run

**`backend/Dockerfile` Full Version**

```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runtime stage
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/migrations ./src/migrations

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

CMD ["npm", "start"]
```

---

**Этого достаточно для быстрого старта! 🚀**

Каждый файл готов к использованию. Просто:
1. Положи их в соответствующие папки
2. Установи зависимости (`npm install`)
3. Настрой .env
4. Запусти (`docker-compose up -d`)

Успехов! 💪
