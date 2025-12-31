const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs-extra');
const { Server } = require('socket.io');
const http = require('http');
require('dotenv').config();

require('./utils/errorHandler');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(helmet());
app.use(compression());
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many requests from this IP'
});
app.use('/api/', limiter);

app.use(express.static(path.join(__dirname, 'public')));
app.use('/qrcode', express.static(path.join(__dirname, 'qrcode')));
app.use('/media', express.static(path.join(__dirname, 'media')));

fs.ensureDirSync('./qrcode');
fs.ensureDirSync('./media');
fs.ensureDirSync('./database');

const botController = require('./controllers/botController');
const apiController = require('./controllers/apiController');
const dataRoutes = require('./routes/dataRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const premiumRoutes = require('./routes/premiumRoutes');

app.get('/', (req, res) => {
  res.json({
    status: 'active',
    bot: process.env.OREA_BOT_NAME,
    author: process.env.OREA_AUTHOR,
    owner: process.env.OREA_OWNER,
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/bot', botController);
app.use('/api', apiController);
app.use('/api/data', dataRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/premium', premiumRoutes);

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

global.io = io;

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 OREA-Bot Server running on port ${PORT}`);
  console.log(`📱 Bot: ${process.env.OREA_BOT_NAME}`);
  console.log(`👤 Author: ${process.env.OREA_AUTHOR}`);
  console.log(`📞 Owner: ${process.env.OREA_OWNER}`);
  console.log(`🏦 BCA: ${process.env.OREA_BCA}`);
});

module.exports = { app, server, io };