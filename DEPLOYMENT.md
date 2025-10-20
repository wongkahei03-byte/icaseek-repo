# ICASeek Deployment Guide

This guide covers different deployment options for the ICASeek application.

## Prerequisites

- Node.js 16+ and npm
- MySQL 8.0+
- Git

## Quick Start (Development)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ICASeek
```

### 2. Run Setup Script
```bash
# For Linux/Mac
chmod +x setup.sh
./setup.sh

# For Windows
setup.bat
```

### 3. Database Setup
1. Install MySQL if not already installed
2. Create a database named `icaseek`
3. Import the schema: `mysql -u root -p icaseek < database/icaseek.sql`
4. Update database credentials in `server/.env`

### 4. Start Development Servers
```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm start
```

### 5. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api

## Production Deployment

### Option 1: Traditional Deployment

#### 1. Build the Application
```bash
# Build frontend
cd client
npm run build

# The build files will be in client/build/
```

#### 2. Configure Environment
Update `server/.env` for production:
```env
NODE_ENV=production
PORT=5000
DB_HOST=your-database-host
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_NAME=icaseek
JWT_SECRET=your-secure-jwt-secret
```

#### 3. Start the Server
```bash
cd server
npm start
```

#### 4. Serve Frontend
Use a web server (nginx, Apache) to serve the `client/build` directory.

### Option 2: Docker Deployment

#### 1. Using Docker Compose
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

#### 2. Manual Docker Build
```bash
# Build backend
cd server
docker build -t icaseek-backend .

# Build frontend
cd ../client
docker build -t icaseek-frontend .

# Run containers
docker run -d --name icaseek-mysql -e MYSQL_ROOT_PASSWORD=rootpassword -e MYSQL_DATABASE=icaseek -p 3306:3306 mysql:8.0
docker run -d --name icaseek-backend -p 5000:5000 --link icaseek-mysql:mysql icaseek-backend
docker run -d --name icaseek-frontend -p 3000:80 icaseek-frontend
```

## Environment Variables

### Client (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
NODE_ENV=development
```

### Server (.env)
```env
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=icaseek
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRES_IN=7d
MAX_FILE_SIZE=10485760
UPLOAD_PATH=uploads
```

## Database Configuration

### MySQL Setup
1. Install MySQL 8.0+
2. Create database: `CREATE DATABASE icaseek;`
3. Import schema: `mysql -u root -p icaseek < database/icaseek.sql`
4. Create user (optional):
   ```sql
   CREATE USER 'icaseek'@'localhost' IDENTIFIED BY 'password';
   GRANT ALL PRIVILEGES ON icaseek.* TO 'icaseek'@'localhost';
   FLUSH PRIVILEGES;
   ```

### Database Schema
The application uses the following main tables:
- `users` - User accounts
- `courses` - Course information
- `enrollments` - Student course enrollments
- `permits` - Permit requests
- `appointments` - Appointment bookings
- `announcements` - System announcements
- `chatbot_messages` - Chatbot conversation history
- `chatbot_responses` - Chatbot response templates
- `audit_logs` - System audit trail

## Security Considerations

### Production Security Checklist
- [ ] Change default JWT secret
- [ ] Use strong database passwords
- [ ] Enable HTTPS/SSL
- [ ] Configure firewall rules
- [ ] Set up proper file permissions
- [ ] Enable database encryption
- [ ] Configure CORS properly
- [ ] Set up rate limiting
- [ ] Enable audit logging

### File Upload Security
- Files are stored in `server/uploads/`
- Maximum file size: 10MB
- Allowed file types: PDF, DOC, DOCX, JPG, PNG
- Files are validated on upload

## Monitoring and Logging

### Application Logs
- Server logs: `server/logs/`
- Error logs: Check console output
- Database logs: MySQL error log

### Health Checks
- Backend health: `GET /api/health`
- Database connection: Check server logs
- File uploads: Verify `uploads/` directory permissions

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed
- Check MySQL is running
- Verify database credentials in `.env`
- Ensure database exists
- Check network connectivity

#### 2. File Upload Issues
- Verify `uploads/` directory exists
- Check file permissions
- Ensure sufficient disk space
- Verify file size limits

#### 3. CORS Errors
- Check API URL configuration
- Verify CORS settings in server
- Ensure proper headers

#### 4. Build Failures
- Clear node_modules: `rm -rf node_modules && npm install`
- Check Node.js version compatibility
- Verify all dependencies are installed

### Performance Optimization

#### Frontend
- Enable gzip compression
- Use CDN for static assets
- Implement lazy loading
- Optimize images

#### Backend
- Enable database indexing
- Implement caching
- Use connection pooling
- Monitor query performance

## Backup and Recovery

### Database Backup
```bash
# Create backup
mysqldump -u root -p icaseek > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore backup
mysql -u root -p icaseek < backup_file.sql
```

### File Backup
```bash
# Backup uploads
tar -czf uploads_backup_$(date +%Y%m%d_%H%M%S).tar.gz server/uploads/
```

## Scaling Considerations

### Horizontal Scaling
- Use load balancer for multiple server instances
- Implement session storage (Redis)
- Use CDN for static assets
- Database read replicas

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement caching strategies
- Monitor resource usage

## Support

For technical support or questions:
- Check the troubleshooting section
- Review application logs
- Verify environment configuration
- Test database connectivity

## License

This project is licensed under the MIT License.