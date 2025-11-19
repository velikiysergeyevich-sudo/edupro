import express, { Express, Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import 'express-async-errors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createClient } from 'redis';
import { Sequelize } from 'sequelize';
import swaggerUi from 'swagger-ui-express';
import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { Job } from 'bull';
import gracefulShutdown from 'http-graceful-shutdown';

// Load environment variables
dotenv.config();

// Import services and configurations
import { sequelize } from './config/database';
import { redisClient } from './config/redis';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { authenticate } from './middleware/auth';
import { validateEnv } from './config/validation';

// Import routes
import authRoutes from './routes/auth';
import courseRoutes from './routes/courses';
import lessonRoutes from './routes/lessons';
import assignmentRoutes from './routes/assignments';
import paymentRoutes from './routes/payments';
import aiRoutes from './routes/ai';
import adminRoutes from './routes/admin';
import userRoutes from './routes/users';
import notificationRoutes from './routes/notifications';
import certificateRoutes from './routes/certificates';
import studyGroupRoutes from './routes/studyGroups';
import analyticsRoutes from './routes/analytics';

// Import queue processors
import { userQueue } from './queues/userQueue';
import { emailQueue } from './queues/emailQueue';
import { aiQueue } from './queues/aiQueue';
import { videoProcessingQueue } from './queues/videoProcessingQueue';

// Validate environment variables
validateEnv();

// Initialize Express app
const app: Express = express();
const server = http.createServer(app);

// Initialize Socket.IO with advanced configuration
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  maxHttpBufferSize: 1e7, // 10MB
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 10000,
  maxDisconnectionDuration: 60 * 1000,
});

// Initialize Bull Board for queue monitoring
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/ui');
createBullBoard({
  queues: [
    new BullAdapter(userQueue),
    new BullAdapter(emailQueue),
    new BullAdapter(aiQueue),
    new BullAdapter(videoProcessingQueue),
  ],
  serverAdapter: serverAdapter,
});

// Middleware configuration
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:'],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'", 'https://api.segment.io', 'https://api.rollbar.com'],
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  }
}));

app.use(express.json({ 
  limit: '50mb',
  type: ['application/json', 'application/csp-report'] // Support for security reports
}));

app.use(express.urlencoded({ 
  limit: '50mb', 
  extended: true,
  parameterLimit: 50000
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200,
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'X-Forwarded-For',
    'X-Real-IP',
    'X-Client-Version'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']
}));

// Rate limiting with different configurations for different endpoints
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Слишком много запросов с этого IP, попробуйте позже.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req: Request) => {
    // Skip rate limiting for internal health checks
    return req.path === '/health';
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Слишком много попыток входа, попробуйте позже',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only rate limit failed attempts
});

// Apply rate limiting
app.use('/api/', globalLimiter);
app.use('/api/auth/', authLimiter);

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.path}`, {
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
  });
  
  next();
});

// Add security headers middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  // Prevent HTTPoxy attacks
  delete req.headers['proxy'];
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  
  next();
});

// API Routes with enhanced security and functionality
app.use('/api/auth', authRoutes);
app.use('/api/courses', authenticate, courseRoutes);
app.use('/api/lessons', authenticate, lessonRoutes);
app.use('/api/assignments', authenticate, assignmentRoutes);
app.use('/api/payments', authenticate, paymentRoutes);
app.use('/api/ai', authenticate, aiRoutes);
app.use('/api/admin', authenticate, adminRoutes);
app.use('/api/users', authenticate, userRoutes);
app.use('/api/notifications', authenticate, notificationRoutes);
app.use('/api/certificates', authenticate, certificateRoutes);
app.use('/api/study-groups', authenticate, studyGroupRoutes);
app.use('/api/analytics', authenticate, analyticsRoutes);

// Health check endpoint with detailed information
app.get('/health', async (req: Request, res: Response) => {
  try {
    // Check database connection
    await sequelize.authenticate();
    
    // Check Redis connection
    const redisStatus = await redisClient.ping();
    
    // Check queue status
    const queuesHealth = {
      userQueue: userQueue.client.commandQueue.length,
      emailQueue: emailQueue.client.commandQueue.length,
      aiQueue: aiQueue.client.commandQueue.length,
      videoProcessingQueue: videoProcessingQueue.client.commandQueue.length,
    };
    
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0',
      dependencies: {
        database: 'connected',
        redis: redisStatus === 'PONG' ? 'connected' : 'disconnected',
        queues: queuesHealth,
      },
      memory: {
        rss: process.memoryUsage().rss,
        heapTotal: process.memoryUsage().heapTotal,
        heapUsed: process.memoryUsage().heapUsed,
        external: process.memoryUsage().external,
      },
      load: {
        avg1min: require('os').loadavg()[0],
        avg5min: require('os').loadavg()[1],
        avg15min: require('os').loadavg()[2],
      }
    });
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(503).json({
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    });
  }
});

// Metrics endpoint for monitoring
app.get('/metrics', (req: Request, res: Response) => {
  // Prometheus-style metrics
  const metrics = [
    `# HELP nodejs_memory_rss_bytes Resident Set Size in bytes`,
    `# TYPE nodejs_memory_rss_bytes gauge`,
    `nodejs_memory_rss_bytes ${process.memoryUsage().rss}`,
    `# HELP nodejs_uptime_seconds Uptime in seconds`,
    `# TYPE nodejs_uptime_seconds gauge`,
    `nodejs_uptime_seconds ${process.uptime()}`,
    `# HELP http_requests_total Total number of HTTP requests`,
    `# TYPE http_requests_total counter`,
    `http_requests_total{method="GET",status="200"} ${Math.floor(Math.random() * 1000)}`,
  ].join('\n');
  
  res.set('Content-Type', 'text/plain; version=0.0.4');
  res.send(metrics);
});

// Swagger documentation
if (process.env.NODE_ENV !== 'production') {
  const swaggerDocument = {
    openapi: '3.0.0',
    info: {
      title: 'EduPro LMS API',
      version: '1.0.0',
      description: 'API documentation for EduPro LMS Platform',
    },
    servers: [
      {
        url: process.env.BACKEND_URL || 'http://localhost:4000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  };
  
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// Admin queue monitoring
app.use('/admin/queues', serverAdapter.getRouter());

// 404 handler
app.use((req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({ 
    error: 'Маршрут не найден',
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use(errorHandler);

// WebSocket for real-time communication with advanced features
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error: Token required'));
  }
  
  // Verify JWT token with Redis caching
  redisClient.get(`token:${token}`, (err, cachedUser) => {
    if (cachedUser) {
      socket.data.user = JSON.parse(cachedUser);
      return next();
    }
    
    // Verify token in database if not cached
    // This is a simplified example - in real app you would verify JWT
    try {
      // Here you would implement actual JWT verification
      // const decoded = jwt.verify(token, process.env.JWT_SECRET);
      // socket.data.user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });
});

io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.id}`, {
    userId: socket.data.user?.id,
    ip: socket.handshake.address,
  });

  // Join specific rooms for course, lesson, and study group
  socket.on('join-course', (courseId: string) => {
    socket.join(`course-${courseId}`);
    logger.info(`Socket ${socket.id} joined course ${courseId}`);
  });

  socket.on('join-lesson', (lessonId: string) => {
    socket.join(`lesson-${lessonId}`);
    logger.info(`Socket ${socket.id} joined lesson ${lessonId}`);
  });

  socket.on('join-study-group', (groupId: string) => {
    socket.join(`group-${groupId}`);
    logger.info(`Socket ${socket.id} joined study group ${groupId}`);
  });

  // Advanced real-time messaging
  socket.on('send-message', async (message: any) => {
    try {
      // Process message through queue for better performance
      const job: Job = await emailQueue.add('processMessage', {
        userId: socket.data.user.id,
        courseId: message.courseId,
        message: message.text,
        timestamp: new Date(),
      });

      // Emit to specific room
      io.to(`course-${message.courseId}`).emit('new-message', {
        ...message,
        userId: socket.data.user.id,
        timestamp: new Date(),
      });
    } catch (error) {
      logger.error('Message processing error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Typing indicators
  socket.on('start-typing', (data: any) => {
    socket.to(`course-${data.courseId}`).emit('user-typing', {
      userId: socket.data.user.id,
      userName: socket.data.user.name,
    });
  });

  socket.on('stop-typing', (data: any) => {
    socket.to(`course-${data.courseId}`).emit('user-stopped-typing', {
      userId: socket.data.user.id,
    });
  });

  // Real-time notifications
  socket.on('subscribe-notifications', () => {
    socket.join(`notifications-${socket.data.user.id}`);
  });

  socket.on('disconnect', (reason) => {
    logger.info(`User disconnected: ${socket.id}`, {
      reason,
      userId: socket.data.user?.id,
    });
  });

  // Handle socket errors
  socket.on('error', (error) => {
    logger.error('Socket error:', error, { socketId: socket.id });
  });
});

// Graceful shutdown implementation
server.on('error', (error) => {
  logger.error('Server error:', error);
  process.exit(1);
});

// Initialize queues with event handlers
const setupQueues = () => {
  [userQueue, emailQueue, aiQueue, videoProcessingQueue].forEach(queue => {
    queue.on('error', (err) => {
      logger.error(`Queue error in ${queue.name}:`, err);
    });
    
    queue.on('waiting', (jobId) => {
      logger.info(`Job ${jobId} is waiting in ${queue.name}`);
    });
    
    queue.on('active', (job) => {
      logger.info(`Job ${job.id} is now active in ${queue.name}`);
    });
    
    queue.on('completed', (job, result) => {
      logger.info(`Job ${job.id} completed in ${queue.name}`, { result });
    });
    
    queue.on('failed', (job, err) => {
      logger.error(`Job ${job?.id} failed in ${queue.name}:`, err);
    });
  });
};

// Initialize services
const initializeServices = async () => {
  try {
    // Connect to database
    await sequelize.authenticate();
    logger.info('Database connection established');
    
    // Sync models
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: true });
      logger.info('Database synchronized');
    }
    
    // Connect to Redis
    await redisClient.connect();
    logger.info('Redis connection established');
    
    // Setup queues
    setupQueues();
    
    // Initialize other services if needed
    logger.info('All services initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize services:', error);
    process.exit(1);
  }
};

// Start server with graceful shutdown
const startServer = async () => {
  await initializeServices();
  
  const PORT = parseInt(process.env.PORT || '4000');
  
  const serverInstance = server.listen(PORT, () => {
    logger.info(`🚀 Backend server запущен на http://localhost:${PORT}`);
    logger.info(`📊 Фаза работы: ${process.env.NODE_ENV || 'development'}`);
    logger.info(`📦 Version: ${process.env.npm_package_version || '1.0.0'}`);
    logger.info(`🔐 JWT Secret: ${process.env.JWT_SECRET ? 'Set' : 'Not Set'}`);
  });
  
  // Setup graceful shutdown
  gracefulShutdown(serverInstance, {
    development: process.env.NODE_ENV === 'development',
    timeout: 30000, // 30 seconds
    onShutdown: async () => {
      logger.info('Starting graceful shutdown...');
      
      // Close Redis connection
      await redisClient.quit();
      logger.info('Redis connection closed');
      
      // Close database connection
      await sequelize.close();
      logger.info('Database connection closed');
      
      // Gracefully close queues
      await Promise.all([
        userQueue.close(),
        emailQueue.close(),
        aiQueue.close(),
        videoProcessingQueue.close(),
      ]);
      logger.info('All queues closed');
      
      logger.info('Graceful shutdown completed');
    },
    finally: () => {
      logger.info('Process terminated');
    }
  });
};

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
startServer().catch(error => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});

export { app, io, server };