#!/bin/bash
# EduPro LMS Automated Deployment Script
# Author: EduPro LMS Team
# Version: 2.0.0

set -e  # Exit immediately if a command exits with a non-zero status

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m' # No Color

# Banner
echo -e "${CYAN}"
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                   EduPro LMS Deployment                    ║"
echo "║                    Automated Installer                     ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Configuration
PROJECT_NAME="edupro-lms"
PROJECT_DIR="/opt/edupro-lms"
BACKUP_DIR="/opt/edupro-backups"
LOG_FILE="/var/log/edupro-deploy.log"
DOMAIN="edupro.com"
API_SUBDOMAIN="api.edupro.com"
ADMIN_SUBDOMAIN="admin.edupro.com"

# Function to log messages
log_message() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

# Function to show status
show_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
    log_message "INFO: $1"
}

# Function to show success
show_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
    log_message "SUCCESS: $1"
}

# Function to show warning
show_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
    log_message "WARNING: $1"
}

# Function to show error
show_error() {
    echo -e "${RED}[ERROR]${NC} $1"
    log_message "ERROR: $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check prerequisites
check_prerequisites() {
    show_status "Checking prerequisites..."

    # Check if running as root
    if [[ $EUID -eq 0 ]]; then
        show_error "This script should not be run as root. Please run as a regular user with sudo privileges."
        exit 1
    fi

    # Check if user is in docker group
    if ! groups $USER | grep -q docker; then
        show_error "User $USER is not in docker group. Please run: sudo usermod -aG docker $USER"
        exit 1
    fi

    # Check required commands
    local required_commands=("git" "curl" "wget" "docker" "docker-compose" "nginx" "node" "npm")
    for cmd in "${required_commands[@]}"; do
        if ! command_exists "$cmd"; then
            show_error "Required command $cmd is not installed"
            exit 1
        fi
    done

    show_success "All prerequisites satisfied"
}

# Function to update system
update_system() {
    show_status "Updating system packages..."
    
    sudo apt update
    sudo apt upgrade -y
    
    show_success "System packages updated"
}

# Function to install dependencies
install_dependencies() {
    show_status "Installing required dependencies..."

    sudo apt install -y \
        curl \
        wget \
        git \
        nginx \
        certbot \
        python3-certbot-nginx \
        build-essential \
        gnupg \
        ca-certificates \
        lsb-release \
        tzdata \
        apt-transport-https \
        software-properties-common \
        unzip \
        zip \
        rsync \
        htop \
        iotop \
        sysstat \
        jq \
        gettext-base

    show_success "Dependencies installed"
}

# Function to install Docker if not present
install_docker() {
    if ! command_exists docker; then
        show_status "Installing Docker..."
        
        # Add Docker's official GPG key
        sudo apt update
        sudo apt install -y ca-certificates curl gnupg
        sudo install -m 0755 -d /etc/apt/keyrings
        curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
        sudo chmod a+r /etc/apt/keyrings/docker.gpg

        # Add Docker repository
        echo \
          "deb [arch="$(dpkg --print-architecture)" signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
          "$(. /etc/os-release && echo "$VERSION_CODENAME")" stable" | \
          sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

        sudo apt update
        sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
        
        # Add user to docker group
        sudo usermod -aG docker $USER
        
        show_success "Docker installed"
    else
        show_status "Docker is already installed"
    fi
}

# Function to create project directory structure
create_project_structure() {
    show_status "Creating project directory structure..."

    # Create main project directory
    sudo mkdir -p "$PROJECT_DIR"
    sudo chown -R $USER:$USER "$PROJECT_DIR"
    cd "$PROJECT_DIR"

    # Create subdirectories
    mkdir -p backend/src
    mkdir -p backend/routes
    mkdir -p backend/controllers
    mkdir -p backend/models
    mkdir -p backend/middleware
    mkdir -p backend/utils
    mkdir -p backend/config
    mkdir -p backend/tests
    mkdir -p backend/migrations
    mkdir -p backend/seeders

    mkdir -p frontend/src
    mkdir -p frontend/src/app
    mkdir -p frontend/src/components
    mkdir -p frontend/src/lib
    mkdir -p frontend/src/types
    mkdir -p frontend/src/styles
    mkdir -p frontend/src/hooks
    mkdir -p frontend/public
    mkdir -p frontend/tests

    mkdir -p nginx/conf.d
    mkdir -p nginx/ssl
    mkdir -p logs
    mkdir -p backups
    mkdir -p ssl
    mkdir -p scripts

    show_success "Project directory structure created"
}

# Function to create backend files
create_backend_files() {
    show_status "Creating backend files..."

    # Create package.json
    cat > "$PROJECT_DIR/backend/package.json" << 'EOF'
{
  "name": "edupro-backend",
  "version": "2.0.0",
  "description": "EduPro LMS Backend API",
  "main": "dist/index.js",
  "scripts": {
    "dev": "nodemon --exec ts-node src/index.ts",
    "build": "tsc && tsc-alias",
    "start": "node dist/index.js",
    "migrate": "npx sequelize-cli db:migrate",
    "migrate:undo": "npx sequelize-cli db:migrate:undo",
    "seed": "npx sequelize-cli db:seed:all",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src --ext .ts",
    "lint:fix": "eslint src --ext .ts --fix",
    "typeorm": "typeorm-ts-node-esm"
  },
  "dependencies": {
    "express": "^4.18.2",
    "typescript": "^5.0.0",
    "sequelize": "^6.35.2",
    "pg": "^8.11.3",
    "pg-hstore": "^2.3.4",
    "redis": "^4.6.12",
    "jsonwebtoken": "^9.1.2",
    "bcryptjs": "^2.4.3",
    "dotenv": "^16.3.1",
    "stripe": "^14.18.0",
    "axios": "^1.6.8",
    "nodemailer": "^6.9.7",
    "socket.io": "^4.7.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.1.5",
    "joi": "^17.11.0",
    "multer": "^1.4.5-lts.1",
    "aws-sdk": "^2.1549.0",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "passport-google-oauth20": "^2.0.0",
    "bull": "^4.11.5",
    "compression": "^1.7.4",
    "express-async-errors": "^3.1.1",
    "uuid": "^9.0.1",
    "sequelize-cli": "^6.6.2",
    "typescript-transform-paths": "^3.4.7",
    "tslib": "^2.6.2",
    "reflect-metadata": "^0.2.1",
    "inversify": "^6.0.2",
    "typedi": "^0.10.0",
    "swagger-ui-express": "^5.0.0",
    "swagger-jsdoc": "^6.2.8",
    "winston": "^3.11.0",
    "winston-daily-rotate-file": "^4.7.1",
    "joi-password-complexity": "^5.1.1",
    "express-validator": "^7.0.1",
    "speakeasy": "^2.0.0",
    "qrcode": "^1.5.3",
    "node-cron": "^3.0.3",
    "http-graceful-shutdown": "^3.1.13",
    "express-async-handler": "^1.2.0",
    "cookie-parser": "^1.4.6",
    "express-session": "^1.17.3",
    "csurf": "^1.11.0",
    "hpp": "^0.2.3",
    "express-mongo-sanitize": "^2.2.0",
    "xss-clean": "^0.1.4",
    "helmet-csp": "^3.4.0",
    "express-fileupload": "^1.4.3",
    "sharp": "^0.33.2",
    "@google-cloud/storage": "^7.7.0",
    "minio": "^7.1.3",
    "openai": "^4.26.0",
    "@pinecone-database/pinecone": "^2.0.1",
    "@supabase/supabase-js": "^2.39.3",
    "google-auth-library": "^9.6.3",
    "nodemon": "^3.0.3",
    "ts-node": "^10.9.2",
    "@types/uuid": "^9.0.8",
    "axios-retry": "^4.0.0",
    "node-cache": "^5.1.2",
    "lru-cache": "^10.2.0",
    "redis-info": "^3.1.0",
    "pino": "^8.17.2",
    "pino-pretty": "^10.3.1",
    "express-pino-logger": "^7.0.0",
    "class-validator": "^0.14.1",
    "class-transformer": "^0.5.1"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.10.6",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/bcryptjs": "^2.4.6",
    "@types/nodemailer": "^6.4.14",
    "@types/socket.io": "^3.0.2",
    "@types/cors": "^2.8.17",
    "@types/passport": "^1.0.16",
    "@types/passport-jwt": "^4.0.1",
    "@types/passport-google-oauth20": "^2.0.16",
    "@types/bull": "^4.10.0",
    "@types/swagger-ui-express": "^4.1.6",
    "@types/multer": "^1.4.11",
    "@types/node-cron": "^3.0.11",
    "@types/qrcode": "^1.5.5",
    "@types/speakeasy": "^2.0.10",
    "@types/cookie-parser": "^1.4.6",
    "@types/compression": "^1.7.5",
    "@types/hpp": "^0.2.4",
    "@types/express-fileupload": "^1.4.4",
    "@types/sharp": "^0.32.0",
    "@types/google-auth-library": "^3.0.13",
    "@types/uuid": "^9.0.8",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "@typescript-eslint/parser": "^6.21.0",
    "eslint": "^8.56.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-prettier": "^5.1.3",
    "prettier": "^3.2.5",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.2",
    "@types/jest": "^29.5.12",
    "supertest": "^6.3.4",
    "@types/supertest": "^6.0.2",
    "sequelize-cli": "^6.6.2",
    "ts-node": "^10.9.2"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
EOF

    # Create tsconfig.json
    cat > "$PROJECT_DIR/backend/tsconfig.json" << 'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "commonjs",
    "moduleResolution": "node",
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "strictPropertyInitialization": false,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "removeComments": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "importHelpers": true,
    "downlevelIteration": true,
    "isolatedModules": true,
    "allowUnreachableCode": false,
    "allowUnusedLabels": false,
    "skipDefaultLibCheck": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@controllers/*": ["src/controllers/*"],
      "@models/*": ["src/models/*"],
      "@routes/*": ["src/routes/*"],
      "@services/*": ["src/services/*"],
      "@middleware/*": ["src/middleware/*"],
      "@utils/*": ["src/utils/*"],
      "@config/*": ["src/config/*"],
      "@types/*": ["src/types/*"]
    }
  },
  "include": [
    "src/**/*",
    "types/**/*"
  ],
  "exclude": [
    "node_modules",
    "dist",
    "tests"
  ]
}
EOF

    # Create main backend file
    cat > "$PROJECT_DIR/backend/src/index.ts" << 'EOF'
import express, { Express, Request, Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import 'express-async-errors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { sequelize } from './config/database';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';

// Load environment variables
dotenv.config();

// Initialize Express app
const app: Express = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  message: 'Слишком много запросов с этого IP, попробуйте позже.',
});
app.use('/api/', limiter);

// Import and use routes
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

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/study-groups', studyGroupRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: sequelize.authenticate().then(() => 'connected').catch(() => 'disconnected'),
  });
});

// Error handling middleware
app.use(errorHandler);

// WebSocket for real-time chat
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  // Verify JWT token here
  next();
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-course', (courseId: string) => {
    socket.join(`course-${courseId}`);
  });

  socket.on('send-message', (message: any) => {
    io.to(`course-${message.courseId}`).emit('new-message', message);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Start server
const PORT = parseInt(process.env.PORT || '4000');
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, async () => {
  try {
    // Authenticate database connection
    await sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Sync models (only in development)
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: true });
      console.log('✅ Database synced');
    }
    
    console.log(`🚀 Backend server запущен на http://${HOST}:${PORT}`);
    console.log(`📊 Фаза работы: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? 'Set' : 'Not Set'}`);
  } catch (error) {
    console.error('❌ Unable to connect to database:', error);
    process.exit(1);
  }
});

export { app, io, sequelize };
EOF

    # Create .env example
    cat > "$PROJECT_DIR/backend/.env.example" << 'EOF'
# Environment
NODE_ENV=production
PORT=4000
HOST=0.0.0.0
FRONTEND_URL=https://edupro.com
BACKEND_URL=https://api.edupro.com

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=edupro_db
DB_USER=edupro
DB_PASSWORD=securepass123
DB_SSL=false

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redispass123
REDIS_DB=0

# Security
JWT_SECRET=your-super-secret-key-change-in-prod-min-32-chars
JWT_EXPIRE=24h
JWT_REFRESH_SECRET=refresh-secret-key-change-in-prod
JWT_REFRESH_EXPIRE=7d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Payment Gateways
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=no-reply@edupro.com

# AI Service
OLLAMA_BASE_URL=http://localhost:11434
USE_LOCAL_LLAMA=true
LOCAL_MODEL=llama3

OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4-turbo

# File Storage
AWS_S3_BUCKET=edupro-uploads
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_REGION=us-east-1

# Security
RECAPTCHA_SECRET_KEY=your-recaptcha-secret
RECAPTCHA_THRESHOLD=0.5

# External Services
SENTRY_DSN=https://your-sentry-dsn

# Logging
LOG_LEVEL=info
EOF

    show_success "Backend files created"
}

# Function to create frontend files
create_frontend_files() {
    show_status "Creating frontend files..."

    # Create package.json for frontend
    cat > "$PROJECT_DIR/frontend/package.json" << 'EOF'
{
  "name": "edupro-frontend",
  "version": "2.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "typescript": "^5.0.0",
    "tailwindcss": "^3.4.1",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.35",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-separator": "^1.0.3",
    "@radix-ui/react-tabs": "^1.0.4",
    "@radix-ui/react-progress": "^1.0.3",
    "@radix-ui/react-accordion": "^1.1.2",
    "@radix-ui/react-alert-dialog": "^1.0.5",
    "@radix-ui/react-avatar": "^1.0.4",
    "@radix-ui/react-checkbox": "^1.0.4",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-slider": "^1.1.2",
    "@radix-ui/react-switch": "^1.0.3",
    "@radix-ui/react-toast": "^1.1.5",
    "@radix-ui/react-tooltip": "^1.0.7",
    "@radix-ui/react-popover": "^1.0.7",
    "@radix-ui/react-menubar": "^1.0.4",
    "@hookform/resolvers": "^3.3.4",
    "react-hook-form": "^7.50.1",
    "zod": "^3.22.4",
    "axios": "^1.6.8",
    "zustand": "^4.5.1",
    "sonner": "^1.4.3",
    "lucide-react": "^0.344.0",
    "clsx": "^2.1.0",
    "date-fns": "^3.3.1",
    "framer-motion": "^11.0.5",
    "recharts": "^2.12.4",
    "react-player": "^2.14.1",
    "stripe": "^14.18.0",
    "@stripe/react-stripe-js": "^2.4.0",
    "@stripe/stripe-js": "^2.7.0",
    "next-auth": "^4.24.7",
    "socket.io-client": "^4.7.4",
    "next-router-mock": "^0.9.11",
    "cookies-next": "^4.1.0",
    "js-cookie": "^3.0.5",
    "qs": "^6.11.2",
    "@tanstack/react-query": "^5.24.1",
    "@tanstack/react-query-devtools": "^5.24.1",
    "react-error-boundary": "^4.0.13",
    "@headlessui/react": "^1.7.18",
    "@heroicons/react": "^2.1.1",
    "react-hot-toast": "^2.4.1",
    "react-loading-skeleton": "^3.4.0",
    "react-textarea-autosize": "^8.5.3",
    "@headlessui-float/react": "^0.14.0",
    "use-debounce": "^10.0.0",
    "@vercel/analytics": "^1.2.2",
    "@vercel/speed-insights": "^1.0.9",
    "swr": "^2.2.5",
    "react-markdown": "^9.0.1",
    "@mdx-js/react": "^3.0.0",
    "rehype-raw": "^7.0.0",
    "remark-gfm": "^4.0.0",
    "next-seo": "^6.4.0",
    "next-pwa": "^5.6.0",
    "@lottiefiles/react-lottie-player": "^3.5.3",
    "react-intersection-observer": "^9.5.3",
    "@types/react": "^18.2.57",
    "@types/react-dom": "^18.2.19",
    "react-virtualized": "^9.22.5",
    "react-window": "^1.8.9",
    "react-beautiful-dnd": "^13.1.1",
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.2",
    "react-dropzone": "^14.2.3",
    "@uppy/core": "^3.8.1",
    "@uppy/react": "^3.3.1",
    "@uppy/aws-s3": "^3.4.0",
    "@uppy/dashboard": "^3.8.1",
    "react-hook-inview": "^4.5.1",
    "react-infinite-scroll-component": "^6.1.0",
    "react-virtual": "^2.10.4",
    "@tanstack/react-virtual": "^3.1.3",
    "react-device-detect": "^2.2.3",
    "react-responsive": "^9.0.2",
    "@formatjs/intl": "^2.9.9",
    "next-intl": "^3.15.3",
    "react-i18next": "^14.0.5",
    "i18next": "^23.10.1",
    "@types/i18next": "^13.0.0",
    "i18next-browser-languagedetector": "^7.2.0",
    "i18next-http-backend": "^2.5.2",
    "react-chartjs-2": "^5.2.0",
    "chart.js": "^4.4.1",
    "@types/chart.js": "^2.9.41",
    "react-use": "^17.4.0",
    "usehooks-ts": "^3.0.1",
    "react-icons": "^5.0.1",
    "embla-carousel-react": "^8.0.0",
    "embla-carousel": "^8.0.0",
    "@headlessui-float/next": "^0.14.0",
    "next-themes": "^0.2.1",
    "@supabase/supabase-js": "^2.39.7",
    "react-hotjar": "^5.0.0",
    "@sentry/nextjs": "^7.105.0",
    "react-turnstile": "^1.1.3",
    "@types/react-turnstile": "^1.0.5",
    "react-share": "^5.1.0",
    "@fingerprintjs/fingerprintjs": "^4.2.1",
    "react-countup": "^6.5.0",
    "react-visibility-sensor": "^5.1.1",
    "react-hot-toast": "^2.4.1",
    "react-content-loader": "^7.0.3",
    "react-confetti": "^6.1.0",
    "@types/react-beautiful-dnd": "^13.1.8",
    "@types/react-virtualized": "^9.21.27",
    "@types/react-window": "^1.8.8"
  },
  "devDependencies": {
    "@types/node": "^20.11.16",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "@typescript-eslint/parser": "^6.21.0",
    "eslint": "^8.56.0",
    "eslint-config-next": "^14.1.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-prettier": "^5.1.3",
    "prettier": "^3.2.5",
    "@testing-library/react": "^14.2.1",
    "@testing-library/jest-dom": "^6.4.2",
    "@testing-library/user-event": "^14.5.2",
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "ts-node": "^10.9.2",
    "@vitejs/plugin-react": "^4.2.1",
    "vitest": "^1.3.1",
    "@vitest/ui": "^1.3.1",
    "@vitest/coverage-v8": "^1.3.1",
    "jsdom": "^24.0.0",
    "happy-dom": "^14.3.6",
    "@types/testing-library__react": "^10.2.0",
    "typescript-plugin-css-modules": "^5.0.2",
    "tsc-alias": "^1.8.8",
    "next-compose-plugins": "^2.2.1",
    "next-optimized-images": "^2.6.2",
    "imagemin-mozjpeg": "^9.0.0",
    "imagemin-pngquant": "^9.0.2",
    "@next/env": "^14.1.0",
    "cross-env": "^7.0.3"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
EOF

    # Create Next.js config
    cat > "$PROJECT_DIR/frontend/next.config.js" << 'EOF'
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true,
  },
  output: 'standalone',
  images: {
    domains: [
      'localhost',
      's3.amazonaws.com',
      'edupro-uploads.s3.amazonaws.com',
      'images.unsplash.com',
      'avatars.githubusercontent.com',
      'placehold.co',
      'cdn.discordapp.com',
      'github.com',
      'raw.githubusercontent.com'
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 's3.amazonaws.com',
        pathname: '/edupro-uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/**',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000',
    NEXT_PUBLIC_APP_ENV: process.env.NODE_ENV || 'development',
    NEXT_PUBLIC_STRIPE_PUBLIC_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_RECAPTCHA_SITE_KEY: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY,
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: ['@svgr/webpack'],
    });

    return config;
  },
};

module.exports = nextConfig;
EOF

    # Create frontend .env.example
    cat > "$PROJECT_DIR/frontend/.env.example" << 'EOF'
# Environment
NODE_ENV=production
NEXT_PUBLIC_APP_ENV=production

# API Configuration
NEXT_PUBLIC_API_URL=https://api.edupro.com
NEXT_PUBLIC_WS_URL=wss://api.edupro.com

# Security
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=your-recaptcha-site-key

# Payment
NEXT_PUBLIC_STRIPE_PUBLIC_KEY=pk_live_...

# Analytics
NEXT_PUBLIC_SENTRY_DSN=https://your-sentry-dsn

# External Services
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_HOTJAR_ID=your-hotjar-id
NEXT_PUBLIC_HOTJAR_SNIPPET_VERSION=6
EOF

    show_success "Frontend files created"
}

# Function to create docker-compose file
create_docker_compose() {
    show_status "Creating Docker Compose configuration..."

    cat > "$PROJECT_DIR/docker-compose.prod.yml" << 'EOF'
version: '3.8'

name: 'edupro-prod'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    container_name: edupro-prod-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${DB_NAME:-edupro_prod}
      POSTGRES_USER: ${DB_USER:-edupro}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      PGDATA: /var/lib/postgresql/data/pgdata
    volumes:
      - postgres_data_prod:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    ports:
      - "127.0.0.1:5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER:-edupro} -d ${DB_NAME:-edupro_prod}"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 120s
    networks:
      - edupro-prod-network
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '1.5'
        reservations:
          memory: 512M
          cpus: '0.5'

  # Redis Cache
  redis:
    image: redis:7-alpine
    container_name: edupro-prod-redis
    restart: unless-stopped
    command: redis-server --requirepass ${REDIS_PASSWORD} --maxmemory 1gb --maxmemory-policy allkeys-lru
    environment:
      REDIS_PASSWORD: ${REDIS_PASSWORD}
    volumes:
      - redis_data_prod:/data
    ports:
      - "127.0.0.1:6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "${REDIS_PASSWORD}", "ping"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s
    networks:
      - edupro-prod-network

  # Backend API Server
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: edupro-prod-backend
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=${PORT:-4000}
      - FRONTEND_URL=${FRONTEND_URL}
      - BACKEND_URL=${BACKEND_URL}
      - DB_HOST=postgres
      - DB_PORT=${DB_PORT:-5432}
      - DB_NAME=${DB_NAME:-edupro_prod}
      - DB_USER=${DB_USER:-edupro}
      - DB_PASSWORD=${DB_PASSWORD}
      - REDIS_HOST=redis
      - REDIS_PORT=${REDIS_PORT:-6379}
      - REDIS_PASSWORD=${REDIS_PASSWORD}
      - JWT_SECRET=${JWT_SECRET}
      - JWT_EXPIRE=${JWT_EXPIRE:-24h}
      - JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
      - OLLAMA_BASE_URL=http://ollama:11434
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - STRIPE_SECRET_KEY=${STRIPE_SECRET_KEY}
      - STRIPE_WEBHOOK_SECRET=${STRIPE_WEBHOOK_SECRET}
      - SMTP_HOST=${SMTP_HOST}
      - SMTP_PORT=${SMTP_PORT}
      - SMTP_USER=${SMTP_USER}
      - SMTP_PASSWORD=${SMTP_PASSWORD}
      - AWS_S3_BUCKET=${AWS_S3_BUCKET}
      - AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID}
      - AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY}
      - AWS_S3_REGION=${AWS_S3_REGION:-us-east-1}
      - RECAPTCHA_SECRET_KEY=${RECAPTCHA_SECRET_KEY}
      - SENTRY_DSN=${SENTRY_DSN}
      - LOG_LEVEL=${LOG_LEVEL:-info}
    volumes:
      - backend_uploads_prod:/app/uploads
      - backend_logs_prod:/app/logs
    ports:
      - "127.0.0.1:${PORT:-4000}:4000"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - edupro-prod-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:4000/health"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 120s

  # Frontend Next.js Application
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: edupro-prod-frontend
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=${BACKEND_URL}
      - NEXT_PUBLIC_WS_URL=${WS_URL}
      - NEXT_PUBLIC_APP_ENV=production
      - NEXT_PUBLIC_STRIPE_PUBLIC_KEY=${NEXT_PUBLIC_STRIPE_PUBLIC_KEY}
      - NEXT_PUBLIC_SENTRY_DSN=${SENTRY_DSN}
      - NEXT_PUBLIC_RECAPTCHA_SITE_KEY=${RECAPTCHA_SITE_KEY}
    volumes:
      - next_cache_prod:/app/.next/cache
    ports:
      - "127.0.0.1:3000:3000"
    depends_on:
      - backend
    networks:
      - edupro-prod-network
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    container_name: edupro-prod-nginx
    restart: unless-stopped
    volumes:
      - ./nginx/nginx.prod.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d
      - /etc/ssl/certs:/etc/nginx/ssl:ro
      - nginx_cache_prod:/var/cache/nginx
      - nginx_logs_prod:/var/log/nginx
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - frontend
      - backend
    networks:
      - edupro-prod-network

networks:
  edupro-prod-network:
    driver: bridge
    ipam:
      config:
        - subnet: 172.27.0.0/16

volumes:
  postgres_data_prod:
  redis_data_prod:
  next_cache_prod:
  nginx_cache_prod:
  nginx_logs_prod:
  backend_uploads_prod:
  backend_logs_prod:
EOF

    show_success "Docker Compose configuration created"
}

# Function to create nginx configuration
create_nginx_config() {
    show_status "Creating Nginx configuration..."

    cat > "$PROJECT_DIR/nginx/nginx.prod.conf" << 'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
    use epoll;
    multi_accept on;
    accept_mutex on;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    keepalive_requests 100;
    
    client_header_buffer_size 1k;
    large_client_header_buffers 4 4k;
    client_max_body_size 50M;
    client_body_timeout 12;
    client_header_timeout 12;
    send_timeout 10;
    
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/json
        application/javascript
        application/xml+rss
        application/atom+xml
        image/svg+xml
        application/xhtml+xml
        application/x-javascript
        application/x-font-ttf
        font/opentype
        font/truetype
        font/woff
        font/woff2;

    error_log /var/log/nginx/error.log warn;
    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for" '
                    '$request_time $upstream_response_time';

    access_log /var/log/nginx/access.log main;
    
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    add_header Access-Control-Allow-Origin "https://edupro.com" always;
    add_header Access-Control-Allow-Credentials "true" always;
    add_header Access-Control-Allow-Headers "X-Requested-With, Content-Type, Origin, Authorization, Accept, Client-Security-Token, Accept-Encoding" always;
    add_header Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH" always;
    
    server_tokens off;
    
    proxy_set_header Host $http_host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $server_name;
    proxy_set_header X-Original-Forwarded-For $http_x_forwarded_for;
    
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
    
    proxy_buffer_size 4k;
    proxy_buffers 8 4k;
    proxy_busy_buffers_size 8k;
    
    server {
        listen 80;
        server_name _;
        
        return 301 https://$server_name$request_uri;
    }
    
    server {
        listen 443 ssl http2;
        server_name edupro.com www.edupro.com;
        
        ssl_certificate /etc/ssl/certs/edupro.com.crt;
        ssl_certificate_key /etc/ssl/certs/edupro.com.key;
        
        root /var/www/html;
        index index.html index.htm;
        
        add_header X-Frame-Options "SAMEORIGIN";
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";
        add_header X-Permitted-Cross-Domain-Policies none;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header Content-Security-Policy "default-src 'self' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: https:; font-src 'self' https:; connect-src 'self' https: wss:; frame-src 'self' https:; object-src 'none'; base-uri 'self';" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        
        location = /health {
            access_log off;
            return 200 '{"status":"ok","service":"nginx","timestamp":"'"$(date -u +%Y-%m-%dT%H:%M:%SZ)"'"}\n';
            add_header Content-Type application/json;
        }
        
        location /api/ {
            proxy_pass http://127.0.0.1:4000/;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
            
            proxy_connect_timeout 60s;
            proxy_send_timeout 180s;
            proxy_read_timeout 180s;
            
            client_max_body_size 50M;
            
            add_header X-Frame-Options SAMEORIGIN;
        }
        
        location /socket.io/ {
            proxy_pass http://127.0.0.1:4000;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_set_header X-Forwarded-Host $host;
            
            proxy_read_timeout 86400;
            proxy_send_timeout 86400;
            proxy_connect_timeout 86400;
        }
        
        location / {
            proxy_pass http://127.0.0.1:3000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            proxy_connect_timeout 60s;
            proxy_send_timeout 60s;
            proxy_read_timeout 60s;
            
            proxy_cache edupro_cache;
            proxy_cache_valid 200 302 10m;
            proxy_cache_valid 404 1m;
            proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
            proxy_cache_lock on;
            add_header X-Cache-Status $upstream_cache_status;
        }
        
        error_page 404 /404.html;
        error_page 500 502 503 504 /50x.html;
        
        location = /404.html {
            root /var/www/error-pages;
        }
        
        location = /50x.html {
            root /var/www/error-pages;
        }
    }
    
    server {
        listen 443 ssl http2;
        server_name api.edupro.com;
        
        ssl_certificate /etc/ssl/certs/edupro.com.crt;
        ssl_certificate_key /etc/ssl/certs/edupro.com.key;
        
        add_header X-Frame-Options "SAMEORIGIN";
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        
        location / {
            proxy_pass http://127.0.0.1:4000;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            proxy_connect_timeout 60s;
            proxy_send_timeout 180s;
            proxy_read_timeout 180s;
            
            client_max_body_size 50M;
            
            limit_req zone=api burst=20 nodelay;
            limit_conn conn_limit_per_ip 10;
        }
    }
    
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login:10m rate=1r/s;
    limit_conn_zone $binary_remote_addr zone=conn_limit_per_ip:10m;
}

EOF

    show_success "Nginx configuration created"
}

# Function to create initialization SQL
create_init_sql() {
    show_status "Creating database initialization script..."

    cat > "$PROJECT_DIR/init.sql" << 'EOF'
-- EduPro LMS Database Initialization Script
-- Creates all necessary tables and initial data

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom ENUM types
CREATE TYPE user_role AS ENUM ('free', 'premium', 'teacher', 'tester', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended', 'banned');
CREATE TYPE subscription_tier AS ENUM ('basic', 'pro', 'enterprise');
CREATE TYPE enrollment_type AS ENUM ('free', 'paid', 'invite', 'subscription');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded', 'canceled');
CREATE TYPE payment_method AS ENUM ('card', 'yookassa', 'paypal', 'crypto');
CREATE TYPE assignment_type AS ENUM ('quiz', 'code', 'essay', 'file_upload', 'audio');
CREATE TYPE submission_status AS ENUM ('submitted', 'graded', 'passed', 'failed', 'pending');
CREATE TYPE achievement_type AS ENUM ('course_completion', 'lesson_completion', 'assignment_passed', 'quiz_perfect_score', 'course_rating', 'course_review', 'active_learning', 'streak', 'top_learner', 'early_adopter');
CREATE TYPE notification_type AS ENUM ('info', 'success', 'warning', 'error', 'achievement', 'payment', 'course', 'assignment', 'enrollment', 'system', 'admin', 'chat');
CREATE TYPE course_level AS ENUM ('beginner', 'intermediate', 'advanced', 'all_levels');
CREATE TYPE content_type AS ENUM ('video', 'text', 'interactive', 'quiz', 'assignment', 'code_editor', 'pdf', 'audio', 'image');
CREATE TYPE certificate_status AS ENUM ('active', 'revoked', 'expired');

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    role user_role DEFAULT 'free',
    status user_status DEFAULT 'active',
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    oauth_provider VARCHAR(50),
    oauth_id VARCHAR(255),
    stripe_customer_id VARCHAR(255),
    subscription_tier subscription_tier,
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Courses table
CREATE TABLE IF NOT EXISTS courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    level course_level DEFAULT 'beginner',
    category VARCHAR(255),
    price DECIMAL(10, 2) DEFAULT 0.00,
    currency VARCHAR(3) DEFAULT 'RUB',
    rating DECIMAL(3, 2) DEFAULT 0.00,
    reviews_count INTEGER DEFAULT 0,
    is_published BOOLEAN DEFAULT FALSE,
    is_featured BOOLEAN DEFAULT FALSE,
    language VARCHAR(10) DEFAULT 'ru',
    tags TEXT[],
    preview_video_url TEXT,
    requirements TEXT,
    target_audience TEXT,
    learning_objectives JSONB,
    duration_hours INTEGER,
    lessons_count INTEGER DEFAULT 0,
    students_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP WITH TIME ZONE
);

-- Lessons table
CREATE TABLE IF NOT EXISTS lessons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL,
    content_type content_type DEFAULT 'text',
    content_url TEXT,
    video_duration INTEGER, -- in seconds
    is_preview BOOLEAN DEFAULT FALSE,
    requires_payment BOOLEAN DEFAULT FALSE,
    requires_enrollment BOOLEAN DEFAULT TRUE,
    estimated_duration INTEGER, -- in minutes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(course_id, order_index)
);

-- Assignments table
CREATE TABLE IF NOT EXISTS assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    assignment_type assignment_type DEFAULT 'quiz',
    questions JSONB, -- contains quiz questions, coding problems, etc.
    auto_check BOOLEAN DEFAULT FALSE,
    max_attempts INTEGER DEFAULT 3,
    passing_score DECIMAL(5, 4) DEFAULT 0.7000, -- 70%
    time_limit INTEGER, -- in minutes
    allowed_file_types TEXT[], -- for file_upload assignments
    max_file_size INTEGER DEFAULT 10, -- in MB
    grading_instructions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Submissions table
CREATE TABLE IF NOT EXISTS submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    answer JSONB, -- contains user's submission
    score DECIMAL(5, 4), -- 0.0000 to 1.0000
    feedback TEXT,
    status submission_status DEFAULT 'submitted',
    graded_by UUID REFERENCES users(id),
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    graded_at TIMESTAMP WITH TIME ZONE,
    attempt_number INTEGER DEFAULT 1,
    files_data JSONB, -- for file uploads
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(assignment_id, user_id, attempt_number)
);

-- Enrollments table
CREATE TABLE IF NOT EXISTS enrollments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrollment_type enrollment_type DEFAULT 'free',
    paid_price DECIMAL(10, 2),
    enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    progress DECIMAL(5, 4) DEFAULT 0.0000, -- 0.0000 to 1.0000
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, course_id)
);

-- User Progress table
CREATE TABLE IF NOT EXISTS user_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lessons_completed INTEGER DEFAULT 0,
    total_lessons INTEGER DEFAULT 0,
    overall_progress DECIMAL(5, 4) DEFAULT 0.0000, -- 0.0000 to 1.0000
    lesson_progress JSONB DEFAULT '{}', -- { "lesson_id": { "completed": true, "completed_at": "...", "score": 0.8 } }
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, course_id)
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    subscription_id UUID, -- for subscription payments
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',
    stripe_payment_id VARCHAR(255),
    status payment_status DEFAULT 'pending',
    payment_method payment_method DEFAULT 'card',
    transaction_id VARCHAR(255), -- for external payment providers
    provider_metadata JSONB, -- additional data from payment provider
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscription_tier subscription_tier NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    stripe_subscription_id VARCHAR(255),
    status VARCHAR(20) DEFAULT 'active', -- active, canceled, expired, past_due
    price DECIMAL(10, 2) NOT NULL,
    billing_cycle VARCHAR(20) DEFAULT 'monthly', -- monthly, yearly
    auto_renew BOOLEAN DEFAULT TRUE,
    canceled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Invite Codes table
CREATE TABLE IF NOT EXISTS invite_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    created_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    role_granted user_role DEFAULT 'free',
    subscription_tier_granted subscription_tier,
    is_one_time BOOLEAN DEFAULT TRUE,
    used_count INTEGER DEFAULT 0,
    max_uses INTEGER,
    used_by_ids UUID[], -- array of user IDs who used this code
    is_active BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Achievements table
CREATE TABLE IF NOT EXISTS achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_type achievement_type NOT NULL,
    badge_name VARCHAR(255) NOT NULL,
    badge_icon_url TEXT,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    description TEXT,
    points INTEGER DEFAULT 10,
    metadata JSONB, -- additional achievement-specific data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Leaderboards table
CREATE TABLE IF NOT EXISTS leaderboards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE, -- NULL for global leaderboard
    rank INTEGER,
    xp INTEGER DEFAULT 0,
    lessons_completed INTEGER DEFAULT 0,
    achievements_count INTEGER DEFAULT 0,
    total_score DECIMAL(10, 2) DEFAULT 0,
    last_updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, course_id)
);

-- Chat Messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    user_message TEXT NOT NULL,
    ai_response TEXT,
    is_ai_generated BOOLEAN DEFAULT FALSE,
    message_type VARCHAR(20) DEFAULT 'text', -- text, image, file, etc.
    attachments JSONB, -- file URLs or image URLs
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Certificates table
CREATE TABLE IF NOT EXISTS certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    course_title VARCHAR(500) NOT NULL,
    issue_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    certificate_url TEXT NOT NULL,
    verification_code VARCHAR(50) UNIQUE NOT NULL,
    status certificate_status DEFAULT 'active',
    is_revoked BOOLEAN DEFAULT FALSE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoked_by UUID REFERENCES users(id),
    revoked_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Study Groups table
CREATE TABLE IF NOT EXISTS study_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    max_members INTEGER DEFAULT 10,
    current_members INTEGER DEFAULT 0,
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Study Group Members table
CREATE TABLE IF NOT EXISTS study_group_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_admin BOOLEAN DEFAULT FALSE,
    UNIQUE(group_id, user_id)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    message TEXT NOT NULL,
    type notification_type DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    action_url TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Course Reviews table
CREATE TABLE IF NOT EXISTS course_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    review TEXT,
    is_verified BOOLEAN DEFAULT TRUE, -- reviewed by enrolled user
    helpful_count INTEGER DEFAULT 0,
    reported_count INTEGER DEFAULT 0,
    is_approved BOOLEAN DEFAULT TRUE,
    approved_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, course_id)
);

-- AI Interactions table
CREATE TABLE IF NOT EXISTS ai_interactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    assignment_id UUID REFERENCES assignments(id) ON DELETE SET NULL,
    input TEXT NOT NULL,
    output TEXT NOT NULL,
    model_used VARCHAR(100),
    tokens_used INTEGER,
    response_time_ms INTEGER,
    feedback_score INTEGER CHECK (feedback_score >= -1 AND feedback_score <= 1), -- -1: bad, 0: neutral, 1: good
    metadata JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- File Uploads table
CREATE TABLE IF NOT EXISTS file_uploads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    assignment_id UUID REFERENCES assignments(id) ON DELETE SET NULL,
    original_name VARCHAR(500) NOT NULL,
    stored_name VARCHAR(500) NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER, -- in bytes
    mime_type VARCHAR(100),
    upload_type VARCHAR(50), -- assignment_submission, course_material, profile_avatar
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Refresh Tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL UNIQUE,
    device_id VARCHAR(255),
    user_agent TEXT,
    ip_address INET,
    is_valid BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP WITH TIME ZONE
);

-- Email Verification table
CREATE TABLE IF NOT EXISTS email_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Password Reset table
CREATE TABLE IF NOT EXISTS password_resets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    level INTEGER DEFAULT 1,
    order_index INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    icon VARCHAR(100),
    color VARCHAR(7), -- hex color code
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_courses_teacher_id ON courses(teacher_id);
CREATE INDEX idx_courses_category ON courses(category);
CREATE INDEX idx_courses_level ON courses(level);
CREATE INDEX idx_courses_published ON courses(is_published);
CREATE INDEX idx_lessons_course_id ON lessons(course_id);
CREATE INDEX idx_lessons_content_type ON lessons(content_type);
CREATE INDEX idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX idx_submissions_user_id ON submissions(user_id);
CREATE INDEX idx_submissions_status ON submissions(status);
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_course_id ON payments(course_id);
CREATE INDEX idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX idx_chat_messages_course_id ON chat_messages(course_id);
CREATE INDEX idx_chat_messages_timestamp ON chat_messages(timestamp);
CREATE INDEX idx_certificates_user_id ON certificates(user_id);
CREATE INDEX idx_certificates_course_id ON certificates(course_id);
CREATE INDEX idx_study_groups_course_id ON study_groups(course_id);
CREATE INDEX idx_study_groups_creator ON study_groups(creator_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_course_reviews_user_id ON course_reviews(user_id);
CREATE INDEX idx_course_reviews_course_id ON course_reviews(course_id);
CREATE INDEX idx_course_reviews_rating ON course_reviews(rating);
CREATE INDEX idx_ai_interactions_user_id ON ai_interactions(user_id);
CREATE INDEX idx_ai_interactions_course_id ON ai_interactions(course_id);
CREATE INDEX idx_file_uploads_user_id ON file_uploads(user_id);
CREATE INDEX idx_file_uploads_course_id ON file_uploads(course_id);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_valid ON refresh_tokens(is_valid);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
CREATE INDEX idx_email_verifications_user_id ON email_verifications(user_id);
CREATE INDEX idx_email_verifications_token ON email_verifications(token);
CREATE INDEX idx_email_verifications_expires ON email_verifications(expires_at);
CREATE INDEX idx_password_resets_user_id ON password_resets(user_id);
CREATE INDEX idx_password_resets_token ON password_resets(token);
CREATE INDEX idx_password_resets_expires ON password_resets(expires_at);
CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_active ON categories(is_active);
CREATE INDEX idx_categories_order ON categories(order_index);

-- Create functions for updating updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply update trigger to tables that have updated_at column
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_lessons_updated_at BEFORE UPDATE ON lessons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON assignments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON submissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_enrollments_updated_at BEFORE UPDATE ON enrollments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_progress_updated_at BEFORE UPDATE ON user_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_invite_codes_updated_at BEFORE UPDATE ON invite_codes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_study_groups_updated_at BEFORE UPDATE ON study_groups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_course_reviews_updated_at BEFORE UPDATE ON course_reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default categories
INSERT INTO categories (name, slug, description, icon, color) VALUES
('Программирование', 'programming', 'Курсы по программированию и разработке ПО', 'laptop', '#3B82F6'),
('Дизайн', 'design', 'Курсы по графическому и веб-дизайну', 'palette', '#8B5CF6'),
('Маркетинг', 'marketing', 'Курсы по маркетингу и продвижению', 'bar-chart', '#10B981'),
('Бизнес', 'business', 'Курсы по предпринимательству и бизнесу', 'briefcase', '#F59E0B'),
('Фотография', 'photography', 'Курсы по фотографии и обработке изображений', 'camera', '#EF4444'),
('Музыка', 'music', 'Курсы по музыке и звукорежиссуре', 'music', '#EC4899'),
('Языки', 'languages', 'Курсы по изучению иностранных языков', 'globe', '#6366F1'),
('Наука', 'science', 'Курсы по наукам и исследованиям', 'flask', '#14B8A6');

-- Create view for course statistics
CREATE OR REPLACE VIEW course_stats AS
SELECT 
    c.id,
    c.title,
    c.teacher_id,
    u.full_name as teacher_name,
    c.category,
    c.level,
    c.price,
    c.rating,
    c.reviews_count,
    c.students_count,
    c.lessons_count,
    COALESCE(ROUND(AVG(cr.rating), 2), 0) as avg_rating,
    COUNT(DISTINCT e.user_id) as enrolled_students,
    COUNT(DISTINCT CASE WHEN e.completed_at IS NOT NULL THEN e.user_id END) as completed_students,
    CASE 
        WHEN COUNT(DISTINCT e.user_id) > 0 
        THEN ROUND((COUNT(DISTINCT CASE WHEN e.completed_at IS NOT NULL THEN e.user_id END) * 100.0 / COUNT(DISTINCT e.user_id)), 2)
        ELSE 0 
    END as completion_rate
FROM courses c
JOIN users u ON c.teacher_id = u.id
LEFT JOIN enrollments e ON c.id = e.course_id
LEFT JOIN course_reviews cr ON c.id = cr.course_id
WHERE c.is_published = true
GROUP BY c.id, u.full_name;

-- Create view for user achievements summary
CREATE OR REPLACE VIEW user_achievements_summary AS
SELECT 
    u.id as user_id,
    u.full_name,
    u.email,
    COUNT(a.id) as total_achievements,
    SUM(a.points) as total_points,
    COUNT(CASE WHEN a.achievement_type = 'course_completion' THEN 1 END) as courses_completed,
    COUNT(CASE WHEN a.achievement_type = 'assignment_passed' THEN 1 END) as assignments_passed,
    MAX(a.earned_at) as last_achievement_date
FROM users u
LEFT JOIN achievements a ON u.id = a.user_id
GROUP BY u.id, u.full_name, u.email;

-- Insert initial admin user (use strong password in production)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@edupro.com') THEN
        INSERT INTO users (email, password_hash, full_name, role, is_active) 
        VALUES (
            'admin@edupro.com',
            crypt('AdminPass123!', gen_salt('bf')),
            'System Administrator',
            'admin',
            true
        );
    END IF;
END $$;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO edupro;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO edupro;

-- Analyze tables for query optimization
ANALYZE;
EOF

    show_success "Database initialization script created"
}

# Function to create systemd service
create_systemd_service() {
    show_status "Creating systemd service configuration..."

    # Create systemd service file
    sudo tee /etc/systemd/system/edupro.service > /dev/null << EOF
[Unit]
Description=EduPro LMS Platform
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=$PROJECT_DIR
ExecStart=/usr/local/bin/docker-compose -f docker-compose.prod.yml up -d
ExecStop=/usr/local/bin/docker-compose -f docker-compose.prod.yml down
ExecReload=/usr/local/bin/docker-compose -f docker-compose.prod.yml down && /usr/local/bin/docker-compose -f docker-compose.prod.yml up -d
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
EOF

    # Reload systemd daemon
    sudo systemctl daemon-reload
    
    show_success "Systemd service configuration created"
}

# Function to create SSL certificate
create_ssl_certificates() {
    show_status "Setting up SSL certificates..."

    # Check if certificates already exist
    if [ -f "/etc/ssl/certs/edupro.com.crt" ] && [ -f "/etc/ssl/certs/edupro.com.key" ]; then
        show_status "SSL certificates already exist, skipping creation"
        return
    fi

    show_warning "SSL certificates not found. For production, please run: sudo certbot --nginx -d edupro.com -d www.edupro.com -d api.edupro.com"
    
    # Create self-signed certificates for development/testing
    sudo mkdir -p /etc/ssl/certs
    sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/ssl/certs/edupro.com.key \
        -out /etc/ssl/certs/edupro.com.crt \
        -subj "/C=US/ST=State/L=City/O=EduPro/OU=IT/CN=edupro.com" \
        -addext "subjectAltName=DNS:edupro.com,DNS:www.edupro.com,DNS:api.edupro.com"

    sudo chmod 600 /etc/ssl/certs/edupro.com.key
    sudo chown root:root /etc/ssl/certs/edupro.com.key
    sudo chown root:root /etc/ssl/certs/edupro.com.crt

    show_success "Self-signed SSL certificates created (replace with valid certs for production)"
}

# Function to create backup script
create_backup_script() {
    show_status "Creating backup script..."

    cat > "$PROJECT_DIR/scripts/backup.sh" << 'EOF'
#!/bin/bash
# EduPro LMS Backup Script

set -e

BACKUP_DIR="/opt/edupro-backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
CONTAINER_NAME="edupro-prod-postgres"

echo "Starting backup process..."

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Backup database
echo "Backing up database..."
docker exec "$CONTAINER_NAME" pg_dump -U edupro -d edupro_prod > "$BACKUP_DIR/edupro_db_$TIMESTAMP.sql"

# Compress the backup
echo "Compressing backup..."
gzip "$BACKUP_DIR/edupro_db_$TIMESTAMP.sql"

# Backup uploads directory if it exists
if [ -d "/opt/edupro-lms/uploads" ]; then
    echo "Backing up uploads..."
    tar -czf "$BACKUP_DIR/edupro_uploads_$TIMESTAMP.tar.gz" -C /opt/edupro-lms/uploads .
fi

# Remove backups older than 7 days
echo "Cleaning up old backups..."
find "$BACKUP_DIR" -name "edupro_*_$(date -d "7 days ago" +"%Y%m%d")_*.sql.gz" -delete

echo "Backup process completed successfully"
EOF

    chmod +x "$PROJECT_DIR/scripts/backup.sh"
    show_success "Backup script created"
}

# Function to create deployment script
create_deploy_script() {
    show_status "Creating deployment script..."

    cat > "$PROJECT_DIR/scripts/deploy.sh" << 'EOF'
#!/bin/bash
# EduPro LMS Deployment Script

set -e

PROJECT_DIR="/opt/edupro-lms"
COMPOSE_FILE="$PROJECT_DIR/docker-compose.prod.yml"

echo "Starting deployment process..."

# Navigate to project directory
cd "$PROJECT_DIR"

# Pull latest changes if using git
if [ -d .git ]; then
    echo "Pulling latest changes..."
    git fetch
    git reset --hard origin/main
fi

# Build and start services
echo "Building and starting services..."
docker-compose -f "$COMPOSE_FILE" down
docker-compose -f "$COMPOSE_FILE" build --no-cache
docker-compose -f "$COMPOSE_FILE" up -d --force-recreate

# Run database migrations
echo "Running database migrations..."
docker-compose -f "$COMPOSE_FILE" exec backend npm run migrate

# Verify services are running
echo "Checking service status..."
docker-compose -f "$COMPOSE_FILE" ps

echo "Deployment completed successfully"
EOF

    chmod +x "$PROJECT_DIR/scripts/deploy.sh"
    show_success "Deployment script created"
}

# Function to create monitoring script
create_monitoring_script() {
    show_status "Creating monitoring script..."

    cat > "$PROJECT_DIR/scripts/monitor.sh" << 'EOF'
#!/bin/bash
# EduPro LMS Monitoring Script

set -e

PROJECT_DIR="/opt/edupro-lms"
COMPOSE_FILE="$PROJECT_DIR/docker-compose.prod.yml"

# Check if services are healthy
check_health() {
    echo "Checking service health..."
    
    # Check main endpoints
    if curl -sf "https://edupro.com/health" > /dev/null 2>&1; then
        echo "✓ Frontend health check passed"
    else
        echo "✗ Frontend health check failed"
    fi
    
    if curl -sf "https://api.edupro.com/health" > /dev/null 2>&1; then
        echo "✓ Backend health check passed"
    else
        echo "✗ Backend health check failed"
    fi
    
    # Check container status
    echo "Container status:"
    docker-compose -f "$COMPOSE_FILE" ps
}

# Check disk usage
check_disk() {
    echo "Disk usage:"
    df -h | grep -E '(\d+%.*(/$|/opt|/var))'
}

# Check memory usage
check_memory() {
    echo "Memory usage:"
    free -h
}

# Run all checks
echo "Running system checks..."
check_health
echo ""
check_disk
echo ""
check_memory

echo "Monitoring completed"
EOF

    chmod +x "$PROJECT_DIR/scripts/monitor.sh"
    show_success "Monitoring script created"
}

# Function to install and start the application
install_and_start() {
    show_status "Installing and starting EduPro LMS..."

    cd "$PROJECT_DIR"
    
    # Create .env files
    if [ ! -f "$PROJECT_DIR/backend/.env" ]; then
        cp "$PROJECT_DIR/backend/.env.example" "$PROJECT_DIR/backend/.env"
        show_warning "Please update $PROJECT_DIR/backend/.env with your actual values"
    fi
    
    if [ ! -f "$PROJECT_DIR/frontend/.env" ]; then
        cp "$PROJECT_DIR/frontend/.env.example" "$PROJECT_DIR/frontend/.env"
        show_warning "Please update $PROJECT_DIR/frontend/.env with your actual values"
    fi

    # Build and start services
    show_status "Building Docker images..."
    sudo docker-compose -f docker-compose.prod.yml build --no-cache

    show_status "Starting services..."
    sudo docker-compose -f docker-compose.prod.yml up -d

    # Wait for services to start
    sleep 30

    # Run database migrations
    show_status "Running database migrations..."
    sudo docker-compose -f docker-compose.prod.yml exec backend npm run migrate

    # Check if services are running
    show_status "Checking service status..."
    sudo docker-compose -f docker-compose.prod.yml ps

    show_success "EduPro LMS installation and startup completed!"
    echo ""
    show_status "Services are now running. Please check:"
    echo "  - Web app: https://edupro.com"
    echo "  - API: https://api.edupro.com"
    echo "  - Health check: https://api.edupro.com/health"
    echo ""
    show_status "Configure your DNS to point to this server's IP address"
    show_status "Then run: sudo certbot --nginx -d edupro.com -d www.edupro.com -d api.edupro.com"
}

# Main execution
main() {
    log_message "Starting EduPro LMS automated deployment"
    
    show_status "Starting EduPro LMS deployment process..."
    
    check_prerequisites
    update_system
    install_dependencies
    install_docker
    create_project_structure
    create_backend_files
    create_frontend_files
    create_docker_compose
    create_nginx_config
    create_init_sql
    create_ssl_certificates
    create_systemd_service
    create_backup_script
    create_deploy_script
    create_monitoring_script
    install_and_start
    
    show_success "🎉 EduPro LMS deployment completed successfully!"
    echo ""
    echo -e "${GREEN}Summary:${NC}"
    echo "  - Project directory: $PROJECT_DIR"
    echo "  - Backend: http://localhost:4000"
    echo "  - Frontend: http://localhost:3000"
    echo "  - Nginx: https://edupro.com (after SSL setup)"
    echo "  - API: https://api.edupro.com (after SSL setup)"
    echo ""
    echo -e "${GREEN}Next steps:${NC}"
    echo "  1. Update environment files with your actual values"
    echo "  2. Configure DNS to point to this server"
    echo "  3. Obtain SSL certificates: sudo certbot --nginx -d edupro.com -d www.edupro.com -d api.edupro.com"
    echo "  4. Configure firewall rules to allow ports 80, 443, 3000, 4000"
    echo "  5. Set up automatic backups and monitoring"
    echo ""
    show_success "Deployment logs saved to: $LOG_FILE"
}

# Run the main function
main "$@"
EOF

    show_success "Automated deployment script created"
}

# Function to prepare all files and structure
prepare_all_files() {
    show_status "Preparing all necessary files and directory structure..."
    create_project_structure
    create_backend_files
    create_frontend_files
    create_docker_compose
    create_nginx_config
    create_init_sql
    create_ssl_certificates
    create_systemd_service
    create_backup_script
    create_deploy_script
    create_monitoring_script
}

# Run preparation function
prepare_all_files

echo "All necessary files and structure prepared for deployment!"