@echo off
echo 🚀 Setting up ICASeek...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ Node.js detected
echo.

REM Install root dependencies
echo 📦 Installing root dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install root dependencies
    pause
    exit /b 1
)

REM Install client dependencies
echo 📦 Installing client dependencies...
cd client
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install client dependencies
    pause
    exit /b 1
)
cd ..

REM Install server dependencies
echo 📦 Installing server dependencies...
cd server
call npm install
if %errorlevel% neq 0 (
    echo ❌ Failed to install server dependencies
    pause
    exit /b 1
)
cd ..

REM Create environment files
echo ⚙️ Creating environment files...

REM Client environment
echo REACT_APP_API_URL=http://localhost:5000/api > client\.env
echo NODE_ENV=development >> client\.env

REM Server environment
echo NODE_ENV=development > server\.env
echo PORT=5000 >> server\.env
echo DB_HOST=localhost >> server\.env
echo DB_USER=root >> server\.env
echo DB_PASSWORD= >> server\.env
echo DB_NAME=icaseek >> server\.env
echo JWT_SECRET=your-jwt-secret-key-change-this-in-production >> server\.env
echo JWT_EXPIRES_IN=7d >> server\.env
echo MAX_FILE_SIZE=10485760 >> server\.env
echo UPLOAD_PATH=uploads >> server\.env

echo ✅ Environment files created

REM Create uploads directory
echo 📁 Creating uploads directory...
if not exist "server\uploads" mkdir server\uploads
if not exist "server\uploads\permits" mkdir server\uploads\permits
if not exist "server\uploads\profiles" mkdir server\uploads\profiles

echo ✅ Uploads directory created

echo.
echo 🗄️ Database Setup Instructions:
echo 1. Install MySQL if not already installed
echo 2. Create a database named 'icaseek'
echo 3. Import the database schema from database/icaseek.sql
echo 4. Update server/.env with your database credentials
echo.

echo 🚀 Development Server Instructions:
echo 1. Start the backend server:
echo    cd server ^&^& npm run dev
echo.
echo 2. Start the frontend client (in a new terminal):
echo    cd client ^&^& npm start
echo.
echo 3. Open http://localhost:3000 in your browser
echo.

echo 🌐 Production Deployment Instructions:
echo 1. Build the client: cd client ^&^& npm run build
echo 2. Set NODE_ENV=production in server/.env
echo 3. Update database credentials in server/.env
echo 4. Start the server: cd server ^&^& npm start
echo.

echo ✅ Setup complete! Happy coding! 🎉
pause
