# EduPro LMS - Troubleshooting Guide

## 🚨 Emergency Procedures

### Immediate Response Steps
1. **Assess**: Determine scope and severity
2. **Isolate**: Stop further damage if possible
3. **Communicate**: Notify relevant teams
4. **Investigate**: Gather logs and evidence
5. **Resolve**: Implement appropriate fix
6. **Verify**: Confirm system functionality
7. **Document**: Record incident and resolution

## 🛠️ Common Issues

### 1. Application Startup Failures

#### Symptoms
- Application fails to start
- Port conflicts
- Database connection errors
- Missing environment variables

#### Diagnosis Commands
```bash
# Check service status
docker-compose ps

# Check logs for specific service
docker-compose logs <service-name>

# Check environment variables
docker-compose exec <service-name> env

# Check port availability
sudo netstat -tulpn | grep :4000  # or relevant port
```

#### Solutions
**Missing Environment Variables:**
```bash
# Ensure .env file exists and has all required variables
cp .env.example .env
# Edit with your actual values
nano .env
```

**Database Connection Errors:**
```bash
# Check if database is running
docker-compose exec postgres pg_isready

# Check database logs
docker-compose logs postgres

# Test connection manually
docker-compose exec backend bash
psql -h postgres -U edupro -d edupro_db
```

**Port Conflicts:**
```bash
# Change ports in docker-compose.yml or .env
sed -i 's/4000:4000/4001:4000/' docker-compose.yml
docker-compose up -d
```

### 2. Database Issues

#### Symptoms
- Slow queries
- Connection timeouts
- Migration failures
- Deadlocks

#### Diagnosis Commands
```bash
# Check database performance
docker-compose exec postgres psql -U edupro -d edupro_db -c "SELECT * FROM pg_stat_activity;"

# Check migration status
docker-compose exec backend npm run migrate:status

# Check database connections
docker-compose exec postgres psql -U edupro -d edupro_db -c "SHOW max_connections;"
docker-compose exec postgres psql -U edupro -d edupro_db -c "SELECT count(*) FROM pg_stat_activity;"
```

#### Solutions
**Migration Failures:**
```bash
# Run migrations manually
docker-compose exec backend npm run migrate

# If migration fails, rollback and retry
docker-compose exec backend npm run migrate:undo
docker-compose exec backend npm run migrate
```

**Performance Issues:**
```bash
# Add database indexes
docker-compose exec backend npm run db:optimize

# Check slow queries
docker-compose exec postgres psql -U edupro -d edupro_db -c "SELECT query, mean_time FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 5;"
```

### 3. Frontend Build Issues

#### Symptoms
- Build failures
- Module resolution errors
- Bundling problems
- Hot reload not working

#### Diagnosis Commands
```bash
# Check build logs
npm run build --verbose

# Check dependency tree
npm ls --depth=0

# Check module resolution
npx next telemetry status
```

#### Solutions
**Module Resolution:**
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check tsconfig paths
npx tsc --noEmit
```

**Build Timeouts:**
```bash
# Increase Node.js memory
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build
```

### 4. Authentication Problems

#### Symptoms
- JWT token errors
- Session timeouts
- OAuth failures
- Permission denied

#### Diagnosis Commands
```bash
# Decode JWT token
npm install -g jwt-decode
echo "your.jwt.token" | jwt-decode

# Check authentication service
curl -H "Authorization: Bearer <token>" http://localhost:4000/api/auth/me

# Check Redis session
docker-compose exec redis redis-cli
KEYS *
GET "session:<id>"
```

#### Solutions
**JWT Configuration:**
```bash
# Verify JWT secrets in environment
echo $JWT_SECRET
echo $JWT_REFRESH_SECRET

# Regenerate tokens
docker-compose exec backend node -e "
const jwt = require('jsonwebtoken');
console.log(jwt.sign({ id: 'test' }, process.env.JWT_SECRET));
"
```

**Session Issues:**
```bash
# Clear Redis session data
docker-compose exec redis redis-cli FLUSHALL
```

### 5. API Performance Issues

#### Symptoms
- Slow response times
- High memory usage
- Timeout errors
- Rate limiting triggered

#### Diagnosis Commands
```bash
# Profile application performance
docker stats

# Monitor API endpoints
ab -n 100 -c 10 http://localhost:4000/api/health

# Check process memory usage
docker-compose exec backend node -e "
console.log('Memory Usage:', process.memoryUsage());
"
```

#### Solutions
**Memory Leaks:**
```bash
# Enable heap dumps
docker-compose exec backend node --inspect --max-old-space-size=4096 app.js

# Check for circular dependencies
npx madge --circular src/
```

**Rate Limiting:**
```bash
# Adjust rate limiting in configuration
# In your rate limiter setup:
windowMs: 15 * 60 * 1000, // 15 minutes
max: 100, // limit each IP to 100 requests per windowMs
```

### 6. Docker Container Issues

#### Symptoms
- Containers not starting
- Volume mounting problems
- Network issues
- Resource exhaustion

#### Diagnosis Commands
```bash
# Check container status
docker ps -a

# Check container logs
docker logs <container-id>

# Check container resources
docker stats

# Check volumes
docker volume ls
docker volume inspect <volume-name>

# Check networks
docker network ls
docker network inspect <network-name>
```

#### Solutions
**Resource Limits:**
```bash
# Increase resource limits in docker-compose.yml
services:
  postgres:
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '1.0'
```

**Volume Issues:**
```bash
# Recreate volumes
docker-compose down -v
docker volume prune -f
docker-compose up -d
```

### 7. Payment Gateway Issues

#### Symptoms
- Payment processing failures
- Webhook delivery problems
- API errors
- Transaction failures

#### Diagnosis Commands
```bash
# Test payment API
curl -X POST http://localhost:4000/api/payments/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"courseId": "test-id", "paymentMethod": "card"}'

# Check webhook delivery
docker-compose logs backend | grep "webhook"
```

#### Solutions
**Webhook Issues:**
```bash
# Verify webhook signatures
docker-compose exec backend node -e "
const crypto = require('crypto');
// Verify your webhook signatures here
"
```

## 🔧 Debugging Tools

### 1. Log Analysis
```bash
# Follow logs in real-time
docker-compose logs -f

# Filter logs by service
docker-compose logs -f backend

# Search logs for specific error
docker-compose logs | grep -i error
```

### 2. Performance Profiling
```bash
# Node.js profiling
docker-compose exec backend node --prof app.js
docker-compose exec backend node --prof-process isolate-*.log

# Database query analysis
docker-compose exec postgres psql -U edupro -d edupro_db -c "EXPLAIN ANALYZE SELECT * FROM users;"
```

### 3. Health Checks
```bash
# Application health
curl -I http://localhost:4000/health

# Database connectivity
curl http://localhost:4000/api/health/database

# Redis connectivity
curl http://localhost:4000/api/health/redis
```

## 📊 Monitoring Commands

### System Resources
```bash
# Overall system stats
docker stats --all

# Specific service stats
docker stats edupro-backend edupro-frontend edupro-postgres

# Memory usage
docker exec edupro-postgres cat /proc/meminfo
docker exec edupro-backend cat /proc/meminfo

# CPU usage
docker exec edupro-postgres top -bn1 | head -20
```

### Application Metrics
```bash
# API request rate
docker-compose exec backend bash -c "
tail -f /app/logs/access.log | grep 'GET /api' | wc -l
"

# Error rate
docker-compose exec backend bash -c "
grep 'ERROR\|ERR' /app/logs/error.log | wc -l
"
```

## 🛡️ Security Troubleshooting

### Suspicious Activity
```bash
# Check for brute force attempts
docker-compose exec backend bash -c "
grep -i 'failed login' /app/logs/auth.log | sort | uniq -c | sort -nr
"

# Check for unusual API usage
docker-compose exec backend bash -c "
awk '{print $1}' /app/logs/access.log | sort | uniq -c | sort -nr | head -20
"
```

### SSL/TLS Issues
```bash
# Check SSL certificate
openssl s_client -connect edupro.com:443 -servername edupro.com

# Verify certificate chain
echo | openssl s_client -connect edupro.com:443 2>/dev/null | openssl x509 -text -noout
```

## 🧪 Testing Commands

### Health Checks
```bash
# Full system health check
curl -s http://localhost:4000/health | jq '.'

# Individual component checks
curl -s http://localhost:4000/api/health/database
curl -s http://localhost:4000/api/health/redis
curl -s http://localhost:4000/api/health/storage
```

### Functional Tests
```bash
# Run API tests
docker-compose exec backend npm test

# Run integration tests
docker-compose exec backend npm run test:integration

# Load test
ab -n 1000 -c 10 http://localhost:4000/api/courses
```

## 🚀 Recovery Procedures

### Database Recovery
```bash
# Restore from backup
docker cp backup.sql edupro-prod-postgres:/tmp/
docker-compose exec postgres psql -U edupro -d edupro_db -f /tmp/backup.sql

# Point-in-time recovery
docker-compose exec postgres bash
pg_waldump 000000010000000000000001  # specific WAL file
```

### Application Rollback
```bash
# Rollback to previous version
docker-compose exec backend git checkout HEAD~1
docker build -t edupro-backend:previous .
docker-compose down
docker-compose up -d
```

### Container Recovery
```bash
# Restart specific service
docker-compose restart backend

# Force recreate container
docker-compose up -d --force-recreate backend

# Remove and recreate all
docker-compose down -v
docker-compose up -d --build
```

## 📞 Support Resources

### Internal Support
- **Development Team**: dev-team@edupro.com
- **Operations Team**: ops@edupro.com
- **Security Team**: security@edupro.com
- **Emergency**: emergency@edupro.com (24/7)

### External Resources
- **Docker Documentation**: https://docs.docker.com
- **Next.js Documentation**: https://nextjs.org/docs
- **PostgreSQL Documentation**: https://www.postgresql.org/docs
- **Node.js Documentation**: https://nodejs.org/docs

## 📋 Quick Reference

### Common Commands
```bash
# Start all services
make docker-up

# Stop all services
make docker-down

# Recreate all services
make docker-restart

# View logs
make docker-logs

# Run migrations
docker-compose exec backend npm run migrate

# Run seeding
docker-compose exec backend npm run seed

# Health check
curl http://localhost:4000/health
```

### Environment Variables
```bash
# Critical environment variables to check
NODE_ENV
DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
REDIS_HOST, REDIS_PORT, REDIS_PASSWORD
JWT_SECRET, JWT_REFRESH_SECRET
STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY
AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD
```

---

<div align="center">

**EduPro LMS** © 2025 | Troubleshooting Guide

</div>