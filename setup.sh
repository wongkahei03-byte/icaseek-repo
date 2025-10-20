#!/bin/bash

# ICASeek Setup Script
echo "🚀 Setting up ICASeek..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16 or higher is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install client dependencies
echo "📦 Installing client dependencies..."
cd client
npm install
cd ..

# Install server dependencies
echo "📦 Installing server dependencies..."
cd server
npm install
cd ..

# Create environment files
echo "⚙️ Creating environment files..."

# Client environment
cat > client/.env << EOF
REACT_APP_API_URL=http://localhost:5000/api
NODE_ENV=development
EOF

# Server environment
cat > server/.env << EOF
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=icaseek
JWT_SECRET=your-jwt-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d
MAX_FILE_SIZE=10485760
UPLOAD_PATH=uploads
EOF

echo "✅ Environment files created"

# Create uploads directory
echo "📁 Creating uploads directory..."
mkdir -p server/uploads
mkdir -p server/uploads/permits
mkdir -p server/uploads/profiles

echo "✅ Uploads directory created"

# Database setup instructions
echo ""
echo "🗄️ Database Setup Instructions:"
echo "1. Install MySQL if not already installed"
echo "2. Create a database named 'icaseek'"
echo "3. Import the database schema from database/icaseek.sql"
echo "4. Update server/.env with your database credentials"
echo ""

# Development server instructions
echo "🚀 Development Server Instructions:"
echo "1. Start the backend server:"
echo "   cd server && npm run dev"
echo ""
echo "2. Start the frontend client (in a new terminal):"
echo "   cd client && npm start"
echo ""
echo "3. Open http://localhost:3000 in your browser"
echo ""

# Production deployment instructions
echo "🌐 Production Deployment Instructions:"
echo "1. Build the client: cd client && npm run build"
echo "2. Set NODE_ENV=production in server/.env"
echo "3. Update database credentials in server/.env"
echo "4. Start the server: cd server && npm start"
echo ""

echo "✅ Setup complete! Happy coding! 🎉"
