# Deployment Guide

## Production Deployment Checklist

### 1. Environment Setup

**Backend (.env)**
```env
NODE_ENV=production
PORT=5000

# Secure PostgreSQL connection
DB_HOST=your-production-db-host
DB_PORT=5432
DB_NAME=smritiyantra_prod
DB_USER=smritiyantra_user
DB_PASSWORD=strong_random_password

# Generate secure JWT secret
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
JWT_EXPIRES_IN=7d

# Production API keys
NVIDIA_API_KEY=nvapi-production-key
NVIDIA_MINIMAX_KEY=nvapi-production-key
YOUTUBE_API_KEY=your-youtube-api-key

# Production frontend URL
FRONTEND_URL=https://your-domain.com
```

### 2. Database Setup

```bash
# Create production database
createdb smritiyantra_prod

# Create dedicated database user
psql -c "CREATE USER smritiyantra_user WITH PASSWORD 'strong_password';"
psql -c "GRANT ALL PRIVILEGES ON DATABASE smritiyantra_prod TO smritiyantra_user;"

# Run migrations (auto-runs on first server start)
cd backend
npm start
```

### 3. Security Hardening

**PostgreSQL**
- Enable SSL connections
- Restrict access by IP
- Use strong passwords
- Regular backups

**Application**
- Set NODE_ENV=production
- Enable rate limiting
- Configure CORS properly
- Use HTTPS only
- Keep dependencies updated

### 4. Backend Deployment

**Option A: PM2 (Recommended)**
```bash
npm install -g pm2

cd backend
pm2 start server.js --name smritiyantra-api
pm2 startup
pm2 save
```

**Option B: Docker**
```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

```bash
docker build -t smritiyantra-backend .
docker run -d -p 5000:5000 --env-file .env smritiyantra-backend
```

**Option C: Systemd Service**
```ini
# /etc/systemd/system/smritiyantra.service
[Unit]
Description=SmritiYantra Backend
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/backend
ExecStart=/usr/bin/node server.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable smritiyantra
sudo systemctl start smritiyantra
```

### 5. Frontend Deployment

**Build production bundle**
```bash
cd frontend
npm run build
# Output in frontend/dist/
```

**Option A: Nginx**
```nginx
# /etc/nginx/sites-available/smritiyantra
server {
    listen 80;
    server_name your-domain.com;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    root /path/to/frontend/dist;
    index index.html;
    
    # Frontend SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # API proxy
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Option B: Vercel/Netlify**
```bash
# Build command
npm run build

# Publish directory
dist

# Redirects (_redirects for Netlify)
/*    /index.html   200

# Environment variables
VITE_API_URL=https://api.your-domain.com
```

### 6. SSL/TLS Setup

**Let's Encrypt (Free)**
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
sudo certbot renew --dry-run
```

### 7. Monitoring & Logging

**PM2 Monitoring**
```bash
pm2 logs smritiyantra-api
pm2 monit
pm2 status
```

**Log Rotation**
```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

**Database Monitoring**
```sql
-- Check active connections
SELECT count(*) FROM pg_stat_activity;

-- Monitor slow queries
SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;
```

### 8. Backup Strategy

**Database Backups**
```bash
# Daily backup cron job
0 2 * * * pg_dump smritiyantra_prod > /backups/smritiyantra_$(date +\%Y\%m\%d).sql

# Restore from backup
psql smritiyantra_prod < /backups/smritiyantra_20250419.sql
```

**Application Backups**
```bash
# Backup uploaded files (if any)
tar -czf uploads_backup.tar.gz /path/to/uploads

# Backup .env files
cp backend/.env /secure/location/.env.backup
```

### 9. Performance Optimization

**PostgreSQL Tuning**
```sql
-- Increase shared_buffers (postgresql.conf)
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
```

**Node.js Clustering**
```javascript
// server.js
const cluster = require('cluster');
const numCPUs = require('os').cpus().length;

if (cluster.isMaster) {
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
} else {
  // Start Express app
}
```

**Frontend Optimization**
- Enable gzip compression
- Set cache headers
- Use CDN for static assets
- Lazy load images

### 10. Health Checks

**Backend Health Endpoint**
```javascript
// Add to backend/server.js
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});
```

**Monitoring Script**
```bash
#!/bin/bash
# health-check.sh
STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health)
if [ $STATUS -ne 200 ]; then
  echo "Backend health check failed!"
  pm2 restart smritiyantra-api
fi
```

### 11. Scaling Considerations

**Horizontal Scaling**
- Use load balancer (Nginx, HAProxy)
- Run multiple backend instances
- Shared PostgreSQL instance
- Session storage in Redis

**Vertical Scaling**
- Increase server resources
- Optimize database queries
- Enable caching
- Use connection pooling

### 12. Admin User Setup

After deployment, create first admin:
```sql
-- Connect to production database
psql smritiyantra_prod

-- Create or update admin user
UPDATE users 
SET role = 'superadmin', status = 'active' 
WHERE email = 'admin@your-domain.com';

-- Verify
SELECT id, name, email, role, status FROM users WHERE role != 'student';
```

### 13. Post-Deployment Verification

- [ ] Backend API responding on /health
- [ ] Frontend loading correctly
- [ ] User registration working
- [ ] Login authentication working
- [ ] Plan generation functional
- [ ] Notes generation working
- [ ] Quiz system operational
- [ ] Admin panel accessible
- [ ] Admin CRUD operations working
- [ ] SSL certificate valid
- [ ] Database backups configured
- [ ] Monitoring in place
- [ ] Logs rotating properly

### 14. Maintenance Schedule

**Daily**
- Check error logs
- Monitor disk space
- Review active users

**Weekly**
- Update npm packages
- Check SSL certificate expiry
- Review performance metrics
- Clean old system logs

**Monthly**
- Database optimization (VACUUM, ANALYZE)
- Security audit
- Backup verification
- Update documentation

### Common Issues

**Port already in use**
```bash
sudo lsof -i :5000
kill -9 <PID>
```

**Database connection failed**
```bash
# Check PostgreSQL running
sudo systemctl status postgresql

# Check connection
psql -h localhost -U smritiyantra_user -d smritiyantra_prod
```

**Frontend not loading**
```bash
# Check Nginx config
sudo nginx -t
sudo systemctl reload nginx

# Check dist folder exists
ls -la frontend/dist/
```

**Admin panel 403 error**
```sql
-- Verify user role
SELECT role FROM users WHERE id = <user_id>;

-- Update if needed
UPDATE users SET role = 'admin' WHERE id = <user_id>;
```

---

## Quick Deploy Commands

```bash
# Complete production deployment
git pull origin main
cd backend && npm ci --only=production
cd ../frontend && npm ci && npm run build
pm2 restart smritiyantra-api
sudo systemctl reload nginx
```

## Rollback Procedure

```bash
# Rollback to previous version
git checkout <previous-commit>
cd backend && npm ci
pm2 restart smritiyantra-api

# Restore database if needed
psql smritiyantra_prod < /backups/latest.sql
```
