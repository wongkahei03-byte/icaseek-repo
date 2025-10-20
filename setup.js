#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Setting up ICASeek - School Portal with Chatbot Integration');
console.log('============================================================\n');

// Check if Node.js is installed
try {
  const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
  console.log(`✅ Node.js version: ${nodeVersion}`);
} catch (error) {
  console.error('❌ Node.js is not installed. Please install Node.js first.');
  process.exit(1);
}

// Check if MySQL is available
try {
  execSync('mysql --version', { encoding: 'utf8' });
  console.log('✅ MySQL is available');
} catch (error) {
  console.log('⚠️  MySQL not found. Please ensure MySQL is installed and running.');
}

// Create necessary directories
const directories = [
  'server/uploads',
  'server/uploads/permits',
  'client/public',
  'database'
];

console.log('\n📁 Creating necessary directories...');
directories.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  } else {
    console.log(`📁 Directory already exists: ${dir}`);
  }
});

// Install dependencies
console.log('\n📦 Installing dependencies...');

try {
  console.log('Installing root dependencies...');
  execSync('npm install', { stdio: 'inherit' });
  
  console.log('Installing server dependencies...');
  execSync('cd server && npm install', { stdio: 'inherit' });
  
  console.log('Installing client dependencies...');
  execSync('cd client && npm install --legacy-peer-deps', { stdio: 'inherit' });
  
  console.log('✅ All dependencies installed successfully');
} catch (error) {
  console.error('❌ Failed to install dependencies:', error.message);
  process.exit(1);
}

// Create .env file for server if it doesn't exist
const envPath = 'server/.env';
if (!fs.existsSync(envPath)) {
  console.log('\n⚙️  Creating server environment file...');
  const envContent = `# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=icaseek

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=10m

# Server Configuration
PORT=5000
NODE_ENV=development

# Email Configuration (for ICAS email generation)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Security Configuration
BCRYPT_ROUNDS=12
SESSION_TIMEOUT=600000

# File Upload Configuration
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# Chatbot Configuration
CHATBOT_ENABLED=true
CHATBOT_MAX_RESPONSES=5
`;
  
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created server/.env file');
  console.log('⚠️  Please update the database credentials and other settings in server/.env');
} else {
  console.log('📄 Server environment file already exists');
}

// Create .env file for client if it doesn't exist
const clientEnvPath = 'client/.env';
if (!fs.existsSync(clientEnvPath)) {
  console.log('\n⚙️  Creating client environment file...');
  const clientEnvContent = `REACT_APP_API_URL=http://localhost:5000/api
`;
  
  fs.writeFileSync(clientEnvPath, clientEnvContent);
  console.log('✅ Created client/.env file');
} else {
  console.log('📄 Client environment file already exists');
}

// Database setup instructions
console.log('\n🗄️  Database Setup Instructions:');
console.log('================================');
console.log('1. Start your MySQL server');
console.log('2. Create a database named "icaseek"');
console.log('3. Import the database schema:');
console.log('   mysql -u root -p icaseek < database/icaseek.sql');
console.log('4. Update database credentials in server/.env');

// Default credentials
console.log('\n🔐 Default Login Credentials:');
console.log('============================');
console.log('Admin:');
console.log('  Email: admin@icas.edu.ph');
console.log('  Password: admin123');
console.log('');
console.log('Teacher:');
console.log('  Email: teacher@icas.edu.ph');
console.log('  Password: admin123');
console.log('');
console.log('Student:');
console.log('  Email: student@icas.edu.ph');
console.log('  Password: admin123');
console.log('');
console.log('⚠️  Please change these default passwords in production!');

// Development commands
console.log('\n🚀 Development Commands:');
console.log('=======================');
console.log('Start both frontend and backend:');
console.log('  npm run dev');
console.log('');
console.log('Start only backend:');
console.log('  npm run server');
console.log('');
console.log('Start only frontend:');
console.log('  npm run client');
console.log('');
console.log('Build for production:');
console.log('  npm run build');

// Security reminders
console.log('\n🔒 Security Reminders:');
console.log('=====================');
console.log('1. Change default JWT secret in server/.env');
console.log('2. Update database passwords');
console.log('3. Configure proper email settings');
console.log('4. Set up SSL certificates for production');
console.log('5. Change default user passwords');
console.log('6. Configure firewall and access controls');

console.log('\n✅ Setup completed successfully!');
console.log('🎉 ICASeek is ready for development!');
console.log('\nNext steps:');
console.log('1. Set up the database as instructed above');
console.log('2. Update environment variables');
console.log('3. Run "npm run dev" to start development');
console.log('4. Open http://localhost:3000 in your browser');
