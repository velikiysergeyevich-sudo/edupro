import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { OAuth2Client } from 'google-auth-library';
import crypto from 'crypto';
import ms from 'ms';
import rateLimit from 'express-rate-limit';
import Redis from 'redis';

// Import models and services
import { User, InviteCode, RefreshToken, EmailVerification, PasswordReset } from '../models';
import { sendEmail } from '../services/emailService';
import { generateTokens, verifyToken } from '../utils/jwt';
import { validateInput } from '../utils/validation';
import { logger } from '../utils/logger';

// Initialize Redis client for session management
const redisClient = Redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));

// OAuth2 clients
const googleOAuth2Client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  `${process.env.BACKEND_URL}/api/auth/oauth/google/callback`
);

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Слишком много попыток входа, попробуйте позже',
  standardHeaders: true,
  legacyHeaders: false,
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // limit each IP to 3 registrations per windowMs
  message: 'Слишком много попыток регистрации, попробуйте позже',
  standardHeaders: true,
  legacyHeaders: false,
});

// Interface definitions
interface RegisterRequest extends Request {
  body: {
    email: string;
    password: string;
    fullName: string;
    inviteCode?: string;
    recaptchaToken?: string;
  };
}

interface LoginRequest extends Request {
  body: {
    email: string;
    password: string;
    recaptchaToken?: string;
  };
}

interface RefreshTokenRequest extends Request {
  body: {
    refreshToken: string;
    deviceId?: string;
  };
}

interface OAuthCallbackRequest extends Request {
  query: {
    code: string;
    state: string;
  };
}

// Enhanced Auth Controller
class AuthController {
  // Register with enhanced security and validation
  async register(req: RegisterRequest, res: Response) {
    try {
      const { email, password, fullName, inviteCode, recaptchaToken } = req.body;

      // Validate input with detailed error reporting
      const validationErrors = validateInput({
        email: { value: email, rules: ['required', 'email', 'maxLength:255'] },
        password: { value: password, rules: ['required', 'minLength:8', 'strongPassword'] },
        fullName: { value: fullName, rules: ['required', 'maxLength:100'] },
      });

      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: 'Валидация не пройдена',
          errors: validationErrors,
        });
      }

      // Check reCAPTCHA if enabled
      if (process.env.RECAPTCHA_ENABLED === 'true' && recaptchaToken) {
        const recaptchaValid = await this.verifyRecaptcha(recaptchaToken);
        if (!recaptchaValid) {
          return res.status(400).json({ error: 'reCAPTCHA проверка не пройдена' });
        }
      }

      // Check if user already exists
      const existingUser = await User.findOne({ where: { email }, include: ['refreshTokens'] });
      if (existingUser) {
        return res.status(409).json({ 
          error: 'Пользователь с таким email уже существует',
          requiresVerification: !existingUser.emailVerified,
        });
      }

      // Validate invite code if provided
      let roleGranted = 'free';
      let subscriptionTier: 'basic' | 'pro' | 'enterprise' | null = null;
      let subscriptionExpiresAt: Date | null = null;
      
      if (inviteCode) {
        const code = await InviteCode.findOne({
          where: {
            code: inviteCode,
            isActive: true,
            expiresAt: {
              [require('sequelize').Op.or]: [
                { [require('sequelize').Op.gt]: new Date() },
                { [require('sequelize').Op.is]: null }
              ]
            }
          }
        });

        if (!code) {
          return res.status(400).json({ error: 'Некорректный или истекший код приглашения' });
        }

        if (code.isOneTime && code.usedCount > 0) {
          return res.status(400).json({ error: 'Код приглашения уже использован' });
        }

        if (code.maxUses && code.usedCount >= code.maxUses) {
          return res.status(400).json({ error: 'Лимит использования кода превышен' });
        }

        roleGranted = code.roleGranted;
        
        // Apply subscription if applicable
        if (roleGranted.includes('premium')) {
          subscriptionTier = 'pro';
          subscriptionExpiresAt = new Date();
          subscriptionExpiresAt.setFullYear(subscriptionExpiresAt.getFullYear() + 1); // 1 year premium
        }

        // Update invite code usage
        await code.update({
          usedCount: code.usedCount + 1,
          usedByIds: [...code.usedByIds, uuidv4()],
        });
      } else if (process.env.INVITE_CODE_REQUIRED === 'true') {
        return res.status(400).json({ error: 'Требуется код приглашения' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 12);

      // Create user with enhanced security
      const newUser = await User.create({
        id: uuidv4(),
        email,
        passwordHash,
        fullName,
        role: roleGranted,
        avatarUrl: null,
        bio: '',
        isActive: true,
        emailVerified: false,
        subscriptionTier,
        subscriptionExpiresAt,
        lastLoginAt: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
        twoFactorEnabled: false,
        twoFactorSecret: null,
        preferences: {
          notifications: {
            email: true,
            push: true,
            marketing: false,
          },
          privacy: {
            profileVisible: true,
            showEmail: false,
          },
          accessibility: {
            highContrast: false,
            fontSize: 'normal',
          }
        }
      });

      // Generate email verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      await EmailVerification.create({
        userId: newUser.id,
        token: verificationToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      });

      // Send welcome email with verification link
      await sendEmail({
        to: newUser.email,
        subject: 'Добро пожаловать в EduPro! Подтвердите email',
        template: 'welcome-verification',
        data: {
          fullName: newUser.fullName,
          verifyLink: `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`,
          supportEmail: process.env.SUPPORT_EMAIL,
        }
      });

      // Generate tokens
      const tokens = generateTokens(newUser.id, newUser.role);

      // Store refresh token in database
      await RefreshToken.create({
        userId: newUser.id,
        token: tokens.refreshToken,
        deviceId: req.body.deviceId || 'web',
        userAgent: req.get('User-Agent'),
        expiresAt: new Date(Date.now() + ms('7d')),
        isValid: true,
      });

      // Log registration
      logger.info('New user registered', {
        userId: newUser.id,
        email: newUser.email,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      });

      res.status(201).json({
        user: {
          id: newUser.id,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role,
          avatarUrl: newUser.avatarUrl,
          bio: newUser.bio,
          emailVerified: newUser.emailVerified,
          subscriptionTier: newUser.subscriptionTier,
          twoFactorEnabled: newUser.twoFactorEnabled,
          preferences: newUser.preferences,
        },
        tokens,
        requiresEmailVerification: true,
      });
    } catch (error) {
      logger.error('Registration error:', error);
      res.status(500).json({ error: 'Ошибка при регистрации' });
    }
  }

  // Enhanced Login with security measures
  async login(req: LoginRequest, res: Response) {
    try {
      const { email, password, recaptchaToken } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email и пароль обязательны' });
      }

      // Find user with refresh tokens
      const user = await User.findOne({ 
        where: { email }, 
        include: ['refreshTokens'] 
      });
      
      if (!user) {
        return res.status(401).json({ error: 'Неправильный email или пароль' });
      }

      // Check if account is locked
      if (user.lockedUntil && new Date() < user.lockedUntil) {
        return res.status(423).json({ 
          error: 'Аккаунт заблокирован',
          lockedUntil: user.lockedUntil,
        });
      }

      // Check reCAPTCHA if multiple failed attempts
      if (user.failedLoginAttempts >= 3 && process.env.RECAPTCHA_ENABLED === 'true' && recaptchaToken) {
        const recaptchaValid = await this.verifyRecaptcha(recaptchaToken);
        if (!recaptchaValid) {
          return res.status(400).json({ error: 'reCAPTCHA проверка обязательна' });
        }
      }

      // Check password
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        // Increment failed attempts
        await user.update({
          failedLoginAttempts: user.failedLoginAttempts + 1,
          lockedUntil: user.failedLoginAttempts >= 4 ? new Date(Date.now() + 15 * 60 * 1000) : null, // Lock for 15 min after 5 failed attempts
        });
        
        return res.status(401).json({ 
          error: 'Неправильный email или пароль',
          failedAttempts: user.failedLoginAttempts + 1,
        });
      }

      // Reset failed attempts on successful login
      if (user.failedLoginAttempts > 0) {
        await user.update({
          failedLoginAttempts: 0,
          lockedUntil: null,
        });
      }

      // Update last login
      await user.update({ lastLoginAt: new Date() });

      // Check subscription status
      if (user.subscriptionExpiresAt && new Date() > user.subscriptionExpiresAt) {
        await user.update({ subscriptionTier: null });
      }

      // Generate tokens
      const tokens = generateTokens(user.id, user.role);

      // Create new refresh token
      await RefreshToken.create({
        userId: user.id,
        token: tokens.refreshToken,
        deviceId: req.body.deviceId || 'web',
        userAgent: req.get('User-Agent'),
        expiresAt: new Date(Date.now() + ms('7d')),
        isValid: true,
      });

      // Clear failed login attempts
      if (user.failedLoginAttempts > 0) {
        await user.update({ failedLoginAttempts: 0 });
      }

      // Log login
      logger.info('User logged in', {
        userId: user.id,
        email: user.email,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      });

      res.json({
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          avatarUrl: user.avatarUrl,
          bio: user.bio,
          emailVerified: user.emailVerified,
          subscriptionTier: user.subscriptionTier,
          twoFactorEnabled: user.twoFactorEnabled,
          preferences: user.preferences,
        },
        tokens,
        subscription: {
          tier: user.subscriptionTier,
          expiresAt: user.subscriptionExpiresAt,
        }
      });
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({ error: 'Ошибка при входе' });
    }
  }

  // Refresh token with enhanced security
  async refreshToken(req: RefreshTokenRequest, res: Response) {
    try {
      const { refreshToken, deviceId } = req.body;

      if (!refreshToken) {
        return res.status(400).json({ error: 'Refresh token обязателен' });
      }

      // Verify refresh token
      const tokenRecord = await RefreshToken.findOne({
        where: { 
          token: refreshToken,
          isValid: true,
          expiresAt: { [require('sequelize').Op.gt]: new Date() }
        },
        include: ['user']
      });

      if (!tokenRecord) {
        return res.status(401).json({ error: 'Недействительный или истекший refresh token' });
      }

      const user = tokenRecord.user;

      // Check if user is still active
      if (!user.isActive) {
        return res.status(401).json({ error: 'Аккаунт деактивирован' });
      }

      // Check if user has verified email (if required)
      if (process.env.EMAIL_VERIFICATION_REQUIRED === 'true' && !user.emailVerified) {
        return res.status(401).json({ error: 'Требуется подтверждение email' });
      }

      // Generate new tokens
      const newTokens = generateTokens(user.id, user.role);

      // Invalidate old refresh token
      await tokenRecord.update({ isValid: false });

      // Create new refresh token
      await RefreshToken.create({
        userId: user.id,
        token: newTokens.refreshToken,
        deviceId: deviceId || tokenRecord.deviceId,
        userAgent: req.get('User-Agent'),
        expiresAt: new Date(Date.now() + ms('7d')),
        isValid: true,
      });

      res.json({
        token: newTokens.token,
        refreshToken: newTokens.refreshToken,
      });
    } catch (error) {
      logger.error('Refresh token error:', error);
      res.status(500).json({ error: 'Ошибка при обновлении токена' });
    }
  }

  // Enhanced OAuth login
  async oauthLogin(req: Request, res: Response) {
    try {
      const { provider, oauthCode, deviceId } = req.body;

      if (!provider || !oauthCode) {
        return res.status(400).json({ error: 'Provider и код OAuth обязательны' });
      }

      let oauthUser: any;

      switch (provider.toLowerCase()) {
        case 'google':
          oauthUser = await this.handleGoogleOAuth(oauthCode);
          break;
        case 'github':
          oauthUser = await this.handleGithubOAuth(oauthCode);
          break;
        case 'facebook':
          oauthUser = await this.handleFacebookOAuth(oauthCode);
          break;
        default:
          return res.status(400).json({ error: 'Неподдерживаемый OAuth провайдер' });
      }

      if (!oauthUser) {
        return res.status(400).json({ error: 'Не удалось получить данные пользователя' });
      }

      // Find or create user based on OAuth provider
      let user = await User.findOne({
        where: {
          oauthProvider: provider,
          oauthId: oauthUser.id,
        }
      });

      if (!user) {
        // Check if email already exists
        if (oauthUser.email) {
          const existingUser = await User.findOne({ where: { email: oauthUser.email } });
          if (existingUser) {
            return res.status(409).json({ 
              error: 'Пользователь с таким email уже существует. Пожалуйста, войдите с помощью пароля.' 
            });
          }
        }

        // Create new user
        user = await User.create({
          id: uuidv4(),
          email: oauthUser.email,
          fullName: oauthUser.name || oauthUser.displayName,
          avatarUrl: oauthUser.picture || oauthUser.avatar_url,
          role: 'free',
          oauthProvider: provider,
          oauthId: oauthUser.id,
          emailVerified: true, // OAuth emails are typically verified
          isActive: true,
          twoFactorEnabled: false,
          preferences: {
            notifications: {
              email: true,
              push: true,
              marketing: false,
            },
            privacy: {
              profileVisible: true,
              showEmail: false,
            }
          }
        });
      } else {
        // Update user with new OAuth data
        await user.update({
          lastLoginAt: new Date(),
          avatarUrl: oauthUser.picture || oauthUser.avatar_url || user.avatarUrl,
          fullName: oauthUser.name || oauthUser.displayName || user.fullName,
        });
      }

      // Generate tokens
      const tokens = generateTokens(user.id, user.role);

      // Create refresh token
      await RefreshToken.create({
        userId: user.id,
        token: tokens.refreshToken,
        deviceId: deviceId || 'oauth',
        userAgent: req.get('User-Agent'),
        expiresAt: new Date(Date.now() + ms('7d')),
        isValid: true,
      });

      res.json({
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          avatarUrl: user.avatarUrl,
          emailVerified: user.emailVerified,
          subscriptionTier: user.subscriptionTier,
        },
        tokens,
      });
    } catch (error) {
      logger.error('OAuth login error:', error);
      res.status(500).json({ error: 'Ошибка OAuth аутентификации' });
    }
  }

  // OAuth callback handler
  async oauthCallback(req: OAuthCallbackRequest, res: Response) {
    try {
      const { code, state } = req.query;

      if (!code) {
        return res.status(400).json({ error: 'Authorization code is required' });
      }

      // Verify state parameter to prevent CSRF
      if (state !== req.session?.oauthState) {
        return res.status(400).json({ error: 'Invalid state parameter' });
      }

      // Exchange code for tokens and get user info
      const tokens = await googleOAuth2Client.getToken(code.toString());
      const ticket = await googleOAuth2Client.verifyIdToken({
        idToken: tokens.tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        return res.status(400).json({ error: 'Failed to verify Google token' });
      }

      // You can now use the user info to create or find a user in your system
      // For now, we'll just return the user info
      res.json({
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
        verified_email: payload.email_verified,
      });
    } catch (error) {
      logger.error('OAuth callback error:', error);
      res.status(500).json({ error: 'OAuth callback error' });
    }
  }

  // Logout with proper session invalidation
  async logout(req: Request, res: Response) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Токен авторизации отсутствует' });
      }

      const token = authHeader.substring(7);

      // Verify token to get user ID
      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({ error: 'Недействительный токен' });
      }

      // Invalidate refresh token associated with this session
      await RefreshToken.update(
        { isValid: false },
        { 
          where: { 
            userId: decoded.id,
            isValid: true,
          }
        }
      );

      // Log logout
      logger.info('User logged out', {
        userId: decoded.id,
        ip: req.ip,
      });

      res.json({ success: true, message: 'Успешно вышли из системы' });
    } catch (error) {
      logger.error('Logout error:', error);
      res.status(500).json({ error: 'Ошибка при выходе' });
    }
  }

  // Email verification
  async verifyEmail(req: Request, res: Response) {
    try {
      const { token } = req.params;

      const verification = await EmailVerification.findOne({
        where: { token, expiresAt: { [require('sequelize').Op.gt]: new Date() } },
        include: ['user']
      });

      if (!verification) {
        return res.status(400).json({ error: 'Неверный или истекший токен подтверждения' });
      }

      await verification.user.update({ emailVerified: true });
      await verification.destroy();

      res.json({ success: true, message: 'Email успешно подтвержден' });
    } catch (error) {
      logger.error('Email verification error:', error);
      res.status(500).json({ error: 'Ошибка при подтверждении email' });
    }
  }

  // Send email verification
  async sendVerificationEmail(req: Request, res: Response) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) {
        return res.status(401).json({ error: 'Токен авторизации отсутствует' });
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({ error: 'Недействительный токен' });
      }

      const user = await User.findByPk(decoded.id);
      if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }

      if (user.emailVerified) {
        return res.status(400).json({ error: 'Email уже подтвержден' });
      }

      // Generate new verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      await EmailVerification.create({
        userId: user.id,
        token: verificationToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      // Send verification email
      await sendEmail({
        to: user.email,
        subject: 'Подтвердите ваш email',
        template: 'email-verification',
        data: {
          fullName: user.fullName,
          verifyLink: `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`,
        }
      });

      res.json({ success: true, message: 'Письмо с подтверждением отправлено' });
    } catch (error) {
      logger.error('Send verification email error:', error);
      res.status(500).json({ error: 'Ошибка при отправке письма подтверждения' });
    }
  }

  // Password reset request
  async requestPasswordReset(req: Request, res: Response) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ error: 'Email обязателен' });
      }

      const user = await User.findOne({ where: { email } });
      if (!user) {
        // Don't reveal if user exists or not for security
        return res.json({ success: true, message: 'Если email существует, письмо с инструкциями отправлено' });
      }

      // Generate password reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      await PasswordReset.create({
        userId: user.id,
        token: resetToken,
        expiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour
      });

      // Send password reset email
      await sendEmail({
        to: user.email,
        subject: 'Сброс пароля',
        template: 'password-reset',
        data: {
          fullName: user.fullName,
          resetLink: `${process.env.FRONTEND_URL}/reset-password/${resetToken}`,
        }
      });

      res.json({ success: true, message: 'Письмо с инструкциями по сбросу пароля отправлено' });
    } catch (error) {
      logger.error('Password reset request error:', error);
      res.status(500).json({ error: 'Ошибка при запросе сброса пароля' });
    }
  }

  // Reset password
  async resetPassword(req: Request, res: Response) {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({ error: 'Токен и новый пароль обязательны' });
      }

      const resetRequest = await PasswordReset.findOne({
        where: {
          token,
          expiresAt: { [require('sequelize').Op.gt]: new Date() },
          used: false,
        }
      });

      if (!resetRequest) {
        return res.status(400).json({ error: 'Неверный или истекший токен сброса' });
      }

      // Validate new password
      const validationErrors = validateInput({
        password: { value: newPassword, rules: ['required', 'minLength:8', 'strongPassword'] },
      });

      if (validationErrors.length > 0) {
        return res.status(400).json({
          error: 'Новый пароль не соответствует требованиям',
          errors: validationErrors,
        });
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, 12);

      // Update user password
      const user = await User.findByPk(resetRequest.userId);
      await user?.update({ passwordHash });

      // Mark reset request as used
      await resetRequest.update({ used: true });

      // Invalidate all refresh tokens for security
      await RefreshToken.update(
        { isValid: false },
        { where: { userId: resetRequest.userId } }
      );

      res.json({ success: true, message: 'Пароль успешно изменен' });
    } catch (error) {
      logger.error('Password reset error:', error);
      res.status(500).json({ error: 'Ошибка при сбросе пароля' });
    }
  }

  // Enable 2FA
  async enableTwoFactor(req: Request, res: Response) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) {
        return res.status(401).json({ error: 'Токен авторизации отсутствует' });
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({ error: 'Недействительный токен' });
      }

      const user = await User.findByPk(decoded.id);
      if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден' });
      }

      // Generate 2FA secret
      const speakeasy = require('speakeasy');
      const QRCode = require('qrcode');

      const secret = speakeasy.generateSecret({
        name: `EduPro:${user.email}`,
        issuer: 'EduPro LMS',
      });

      // Generate QR code
      const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

      // Store secret temporarily (should be verified in next step)
      await user.update({ twoFactorSecret: secret.base32 });

      res.json({
        secret: secret.base32,
        qrCodeUrl,
        manualEntry: secret.otpauth_url,
      });
    } catch (error) {
      logger.error('Enable 2FA error:', error);
      res.status(500).json({ error: 'Ошибка при настройке двухфакторной аутентификации' });
    }
  }

  // Verify 2FA
  async verifyTwoFactor(req: Request, res: Response) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      const { code } = req.body;

      if (!token || !code) {
        return res.status(400).json({ error: 'Токен и код 2FA обязательны' });
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return res.status(401).json({ error: 'Недействительный токен' });
      }

      const user = await User.findByPk(decoded.id);
      if (!user || !user.twoFactorSecret) {
        return res.status(400).json({ error: 'Двухфакторная аутентификация не настроена' });
      }

      const speakeasy = require('speakeasy');
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: code,
        window: 2, // Allow 2 steps before or after
      });

      if (!verified) {
        return res.status(400).json({ error: 'Неверный код 2FA' });
      }

      // Enable 2FA
      await user.update({ twoFactorEnabled: true });

      res.json({ success: true, message: 'Двухфакторная аутентификация включена' });
    } catch (error) {
      logger.error('Verify 2FA error:', error);
      res.status(500).json({ error: 'Ошибка при проверке кода 2FA' });
    }
  }

  // Private helper methods
  private async verifyRecaptcha(token: string): Promise<boolean> {
    try {
      const response = await axios.post(
        `https://www.google.com/recaptcha/api/siteverify`,
        null,
        {
          params: {
            secret: process.env.RECAPTCHA_SECRET_KEY,
            response: token,
          }
        }
      );

      return response.data.success && response.data.score >= 0.5;
    } catch (error) {
      logger.error('reCAPTCHA verification error:', error);
      return false;
    }
  }

  private async handleGoogleOAuth(code: string) {
    const tokens = await googleOAuth2Client.getToken(code);
    const ticket = await googleOAuth2Client.verifyIdToken({
      idToken: tokens.tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    return {
      id: payload?.sub,
      email: payload?.email,
      name: payload?.name,
      picture: payload?.picture,
      verified_email: payload?.email_verified,
    };
  }

  private async handleGithubOAuth(code: string) {
    // Implementation for GitHub OAuth
    // This would exchange the code for access token and fetch user info
    const response = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
    }, {
      headers: {
        Accept: 'application/json',
      }
    });

    const accessToken = response.data.access_token;

    const userResponse = await axios.get('https://api.github.com/user', {
      headers: {
        Authorization: `token ${accessToken}`,
      }
    });

    return {
      id: userResponse.data.id.toString(),
      email: userResponse.data.email,
      name: userResponse.data.name || userResponse.data.login,
      avatar_url: userResponse.data.avatar_url,
    };
  }

  private async handleFacebookOAuth(code: string) {
    // Implementation for Facebook OAuth
    // This would exchange the code for access token and fetch user info
    const tokenResponse = await axios.get('https://graph.facebook.com/v18.0/oauth/access_token', {
      params: {
        client_id: process.env.FACEBOOK_CLIENT_ID,
        client_secret: process.env.FACEBOOK_CLIENT_SECRET,
        redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
        code,
      }
    });

    const accessToken = tokenResponse.data.access_token;

    const userResponse = await axios.get('https://graph.facebook.com/me', {
      params: {
        access_token: accessToken,
        fields: 'id,name,email,picture',
      }
    });

    return {
      id: userResponse.data.id,
      email: userResponse.data.email,
      name: userResponse.data.name,
      picture: userResponse.data.picture?.data?.url,
    };
  }
}

// Create controller instance
const authController = new AuthController();

// Export methods for routes
export const register = authController.register.bind(authController);
export const login = authController.login.bind(authController);
export const refreshToken = authController.refreshToken.bind(authController);
export const oauthLogin = authController.oauthLogin.bind(authController);
export const oauthCallback = authController.oauthCallback.bind(authController);
export const logout = authController.logout.bind(authController);
export const verifyEmail = authController.verifyEmail.bind(authController);
export const sendVerificationEmail = authController.sendVerificationEmail.bind(authController);
export const requestPasswordReset = authController.requestPasswordReset.bind(authController);
export const resetPassword = authController.resetPassword.bind(authController);
export const enableTwoFactor = authController.enableTwoFactor.bind(authController);
export const verifyTwoFactor = authController.verifyTwoFactor.bind(authController);

// Export rate limiters
export { authLimiter, registerLimiter };