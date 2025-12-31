@echo off
echo 🚀 Starting OREA-Bot Installation...
echo 🤖 Bot: OREA-Bot
echo 👤 Author: OREA_85
echo 📞 Owner: 085891389246
echo 🏦 BCA: 6370506149
echo.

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

echo ✅ Node.js and npm are installed

REM Install dependencies
echo 📦 Installing dependencies...
npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo ✅ Dependencies installed successfully

REM Create necessary directories
echo 📁 Creating directories...
if not exist sessions mkdir sessions
if not exist database mkdir database
if not exist logs mkdir logs
if not exist media mkdir media
if not exist media\uploads mkdir media\uploads
if not exist qrcode mkdir qrcode
if not exist backups mkdir backups

echo ✅ Directories created

REM Check if .env exists
if not exist .env (
    echo ⚠️ .env file not found. Creating from template...
    (
        echo OREA_BOT_NAME=OREA-Bot
        echo OREA_AUTHOR=OREA_85
        echo OREA_OWNER=085891389246
        echo OREA_BCA=6370506149
        echo PORT=3000
        echo NODE_ENV=production
        echo JWT_SECRET=orea-super-secret-key-jwt-2024
        echo SESSION_SECRET=orea-session-secret-2024
        echo DB_PATH=./database/bot.db
        echo QR_CODE_PATH=./qrcode
        echo MEDIA_PATH=./media
        echo LOG_LEVEL=info
    ) > .env
    echo ✅ .env file created
) else (
    echo ✅ .env file already exists
)

echo.
echo 🎉 Installation completed successfully!
echo.
echo 📋 Next Steps:
echo 1. Run: npm start
echo 2. Open: http://localhost:3000/dashboard
echo 3. Scan QR code with WhatsApp
echo 4. Start using the bot!
echo.
echo 💀 OREA-Bot is ready to use! 💀
echo 🔥 No Rules, No Limits, No Ethics 🔥
pause