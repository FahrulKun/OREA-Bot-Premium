#!/bin/bash

echo "🚀 Starting OREA-Bot Installation..."
echo "🤖 Bot: OREA-Bot"
echo "👤 Author: OREA_85"
echo "📞 Owner: 085891389246"
echo "🏦 BCA: 6370506149"
echo ""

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

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Create necessary directories
echo "📁 Creating directories..."
mkdir -p sessions
mkdir -p database
mkdir -p logs
mkdir -p media/uploads
mkdir -p qrcode
mkdir -p backups

echo "✅ Directories created"

# Set permissions
echo "🔐 Setting permissions..."
chmod +x install.sh
chmod -R 755 sessions/
chmod -R 755 database/
chmod -R 755 logs/
chmod -R 755 media/
chmod -R 755 qrcode/
chmod -R 755 backups/

echo "✅ Permissions set"

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️ .env file not found. Creating from template..."
    cat > .env << EOF
OREA_BOT_NAME=OREA-Bot
OREA_AUTHOR=OREA_85
OREA_OWNER=085891389246
OREA_BCA=6370506149
PORT=3000
NODE_ENV=production
JWT_SECRET=orea-super-secret-key-jwt-2024
SESSION_SECRET=orea-session-secret-2024
DB_PATH=./database/bot.db
QR_CODE_PATH=./qrcode
MEDIA_PATH=./media
LOG_LEVEL=info
EOF
    echo "✅ .env file created"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "🎉 Installation completed successfully!"
echo ""
echo "📋 Next Steps:"
echo "1. Run: npm start"
echo "2. Open: http://localhost:3000/dashboard"
echo "3. Scan QR code with WhatsApp"
echo "4. Start using the bot!"
echo ""
echo "💀 OREA-Bot is ready to use! 💀"
echo "🔥 No Rules, No Limits, No Ethics 🔥"