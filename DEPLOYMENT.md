# EduPro LMS - Deployment Guide

## 🚀 Overview

This guide provides comprehensive instructions for deploying EduPro LMS to production, staging, and development environments. The platform uses a microservices architecture with Docker containers orchestrated via Docker Compose.

## 📋 Prerequisites

### System Requirements
- **OS**: Ubuntu 20.04+ LTS, CentOS 8+, or equivalent
- **RAM**: Minimum 8GB (16GB+ recommended)
- **CPU**: 2+ cores (4+ cores for production)
- **Disk**: 50GB+ available space
- **Network**: Stable internet connection

### Software Requirements
- **Docker**: 20.10+ (with buildx plugin)
- **Docker Compose**: v2.0+
- **Node.js**: 18.17.0+ (matching `.nvmrc` version)
- **Git**: 2.25+
- **Nginx**: 1.20+ (for reverse proxy)
- **Certbot**: For SSL certificates

### DNS Configuration
- Point domain names to server IP
- Configure A records for:
  - `edupro.com` → fronted application
  - `api.edupro.com` → backend API
  - `admin.edupro.com` → admin panel (optional)

## 🏗️ Architecture Overview

```
Internet
    ↓
[Load Balancer/CDN] (Optional)
    ↓
[Nginx Reverse Proxy] (Handles SSL termination)
    ↓
[Backend API] ←→ [PostgreSQL] ←→ [Redis]
    ↓
[Frontend App] ←→ [AI Services] ←→ [Monitoring]
```

## 🔧 Environment Setup

### Clone Repository
```bash
git clone https://github.com/your-organization/edupro-lms.git
cd edupro-lms
```

### Create Environment Files

#### Backend Environment File
```bash
# Copy example file
cp backend/.env.example backend/.env

# Edit with your values
nano backend/.env
```

**Example `.env` values:**
```env
# General Config
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://edupro.com
BACKEND_URL=https://api.edupro.com

# Database
DB_HOST=postgres
DB_PORT=5432
DB_NAME=edupro_prod
DB_USER=edupro
DB_PASSWORD=your-secure-password

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password

# Security
JWT_SECRET=your-super-long-secret-key-at-least-32-chars
JWT_REFRESH_SECRET=your-super-long-refresh-secret-key
JWT_EXPIRE=24h
JWT_REFRESH_EXPIRE=7d

# Payment Gateways
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=no-reply@edupro.com

# AI Service
OLLAMA_BASE_URL=http://ollama:11434
# Or for OpenAI:
OPENAI_API_KEY=your-openai-api-key

# File Storage
AWS_S3_BUCKET=edupro-uploads
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_REGION=us-east-1

# Security
RECAPTCHA_SECRET_KEY=your-recaptcha-secret
SENTRY_DSN=https://your-sentry-dsn
```

#### Frontend Environment File
```bash
# Copy example file
cp frontend/.env.example frontend/.env

# Edit with your values
nano frontend/.env
```

**Example `.env` values:**
```env
# General
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://api.edupro.com
NEXT_PUBLIC_WS_URL=wss://api.edupro.com

# Security
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=your-recaptcha-site-key
NEXT_PUBLIC_STRIPE_PUBLIC_KEY=pk_live_...

# Analytics
NEXT_PUBLIC_SENTRY_DSN=https://your-sentry-dsn
```

## 🚀 Production Deployment

### 1. Server Preparation

#### Update System
```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# Install prerequisites
sudo apt install -y \
    curl \
    gnupg \
    ca-certificates \
    lsb-release \
    tzdata \
    apt-transport-https \
    software-properties-common \
    certbot \
    python3-certbot-nginx
```

#### Install Docker
```bash
# Add Docker's official GPG key
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Add Docker repository
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Update apt and install Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER

# Start and enable Docker
sudo systemctl start docker
sudo systemctl enable docker
```

### 2. SSL Certificate Setup

#### Obtain SSL Certificate
```bash
# Install certbot and obtain certificate
sudo certbot --nginx -d edupro.com -d api.edupro.com -d admin.edupro.com
```

### 3. Database Setup

#### Initialize Database
```bash
# Navigate to project directory
cd /path/to/edupro-lms

# Start only database and Redis first
docker-compose -f docker-compose.prod.yml up -d postgres redis

# Wait for them to be ready
sleep 60

# Run migrations
docker-compose -f docker-compose.prod.yml exec backend npm run migrate

# Run seeders to populate initial data
docker-compose -f docker-compose.prod.yml exec backend npm run seed
```

### 4. Build and Deploy

#### Build Docker Images
```bash
# Build the images
docker-compose -f docker-compose.prod.yml build

# Start all services
docker-compose -f docker-compose.prod.yml up -d
```

#### Verify Deployment
```bash
# Check service status
docker-compose -f docker-compose.prod.yml ps

# Check logs
docker-compose -f docker-compose.prod.yml logs -f

# Verify health endpoints
curl -I https://api.edupro.com/health
curl -I https://edupro.com/health
```

## 🔧 Configuration Options

### Nginx Configuration
Create `/etc/nginx/sites-available/edupro.conf`:

```nginx
upstream backend {
    server edupro-backend:4000;
}

upstream frontend {
    server edupro-frontend:3000;
}

# Main application
server {
    server_name edupro.com www.edupro.com;
    client_max_body_size 50M;

    # Frontend requests
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300;
        
        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "no-referrer-when-downgrade" always;
        add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    }

    # API requests
    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # WebSocket for real-time communications
        proxy_set_header Sec-WebSocket-Protocol $http_sec_websocket_protocol;
    }

    # AI API
    location /ai-api {
        proxy_pass http://ollama:11434;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;

    # SSL configuration
    listen 443 ssl http2;
    ssl_certificate /etc/letsencrypt/live/edupro.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/edupro.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

# API subdomain
server {
    server_name api.edupro.com;
    client_max_body_size 50M;

    location / {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    listen 443 ssl http2;
    ssl_certificate /etc/letsencrypt/live/edupro.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/edupro.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

# Redirect HTTP to HTTPS
server {
    if ($host = edupro.com) {
        return 301 https://$server_name$request_uri;
    }

    if ($host = www.edupro.com) {
        return 301 https://$server_name$request_uri;
    }

    listen 80;
    server_name edupro.com www.edupro.com;
    return 404;
}
```

Enable the configuration:
```bash
sudo ln -s /etc/nginx/sites-available/edupro.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 🧪 Health Checks and Monitoring

### Health Endpoints
- **Backend**: `https://api.edupro.com/health`
- **Frontend**: `https://edupro.com/health`
- **Database**: Check via application logs
- **Redis**: Check via application logs

### Monitoring Setup
```bash
# Start monitoring services
docker-compose -f docker-compose.prod.yml up -d grafana prometheus

# Access monitoring dashboard
# Grafana: https://monitor.edupro.com:3001
# Username: admin
# Password: admin (change immediately after first login)
```

## 🔒 Security Hardening

### Firewall Configuration
```bash
# Allow necessary ports
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
```

### Security Updates
```bash
# Enable unattended upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## 🔄 Deployment Strategies

### Blue-Green Deployment
```bash
# This approach allows zero-downtime deployments
# 1. Deploy to green environment
# 2. Test green environment
# 3. Switch traffic from blue to green
# 4. Maintain blue for rollback capability

# Example using Docker Swarm or Kubernetes would go here
```

### Rolling Deployment
```bash
# For Docker Compose with multiple replicas
docker-compose -f docker-compose.prod.yml up -d --scale backend=2 --scale frontend=3
```

## 📊 Backup Strategy

### Database Backup
```bash
# Create backup script
cat > backup-db.sh << 'EOF'
#!/bin/bash
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/opt/backups"

# Create backup directory if it doesn't exist
mkdir -p $BACK_UP_DIR

# Backup database
docker exec edupro-prod-postgres pg_dump -U edupro -d edupro_prod > $BACK_UP_DIR/edupro_$TIMESTAMP.sql

# Compress backup
gzip $BACK_UP_DIR/edupro_$TIMESTAMP.sql

# Remove backups older than 7 days
find $BACK_UP_DIR -name "edupro_*.sql.gz" -mtime +7 -delete

# Sync to remote storage if configured
# aws s3 sync $BACK_UP_DIR s3://your-backup-bucket/edupro-backups/
EOF

chmod +x backup-db.sh

# Add to cron for daily backups
echo "0 2 * * * /path/to/backup-db.sh" | crontab -
```

### File Uploads Backup
```bash
# Backup uploads directory
rsync -avz /path/to/uploads /backup/location/uploads_$(date +%Y%m%d)
```

## 🛠️ Troubleshooting

### Common Issues

#### Database Connection
```bash
# Check database connectivity
docker-compose -f docker-compose.prod.yml exec postgres psql -U edupro -l

# Check application logs
docker-compose -f docker-compose.prod.yml logs -f backend
```

#### SSL Certificate Renewal
```bash
# Auto-renewal via cron
sudo crontab -l | { cat; echo "0 12 * * * /usr/bin/certbot renew --quiet"; } | sudo crontab -
```

#### Memory Issues
```bash
# Check memory usage
docker stats

# Increase memory limits in docker-compose.prod.yml if needed
```

#### Performance Tuning
```bash
# PostgreSQL tuning (add to docker-compose.prod.yml)
postgres:
  command: >
    postgres
    -c shared_buffers=256MB
    -c effective_cache_size=1GB
    -c maintenance_work_mem=64MB
    -c checkpoint_completion_target=0.9
    -c wal_buffers=16MB
    -c default_statistics_target=100
    -c random_page_cost=1.1
    -c effective_io_concurrency=200
    -c work_mem=4MB
    -c min_wal_size=1GB
    -c max_wal_size=4GB
```

## 📈 Scaling Configuration

### Horizontal Scaling
```bash
# Scale services based on load
docker-compose -f docker-compose.prod.yml up -d --scale backend=3 --scale frontend=5

# Check current scale
docker-compose -f docker-compose.prod.yml ps
```

### Load Balancing
For high availability, consider using:
- **Docker Swarm** with built-in load balancing
- **Kubernetes** for advanced orchestration
- **External Load Balancer** (AWS ELB, Azure LB, etc.)

## ⚙️ Maintenance Tasks

### Daily Maintenance
```bash
# Clean up unused Docker objects
docker system prune -f

# Rotate logs
logrotate -f /etc/logrotate.conf
```

### Weekly Maintenance
```bash
# Run database maintenance
docker-compose -f docker-compose.prod.yml exec postgres vacuumdb --analyze --all

# Update Docker images (test first!)
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d --force-recreate
```

### Monthly Maintenance
```bash
# Security updates
sudo apt update && sudo apt upgrade -y

# Backup verification
# Manually restore a backup to a test environment
```

## 🚀 Post-Deployment Checklist

- [ ] Environment variables properly configured
- [ ] SSL certificates installed and working
- [ ] Health endpoints responding
- [ ] Database migrations applied
- [ ] Initial admin user created
- [ ] Payment gateways configured
- [ ] Email notifications working
- [ ] Security headers in place
- [ ] Monitoring and alerting configured
- [ ] Backup schedule established
- [ ] Firewall rules applied
- [ ] SSL certificate auto-renewal configured
- [ ] Performance monitoring in place
- [ ] Error tracking system operational

---

<div align="center">

**EduPro LMS** © 2025 | Deployment Guide

</div>