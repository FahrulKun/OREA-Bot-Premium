const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs-extra');
const path = require('path');
const express = require('express');
const router = express.Router();
const miningService = require('../services/miningService');
const premiumService = require('../services/premiumService');

const BOT_NAME = process.env.OREA_BOT_NAME || 'OREA-Bot';
const AUTHOR = process.env.OREA_AUTHOR || 'OREA_85';
const OWNER = process.env.OREA_OWNER || '085891389246';
const BCA = process.env.OREA_BCA || '6370506149';

let client = null;
let isReady = false;
let qrCodeData = null;

const initializeClient = () => {
  client = new Client({
    authStrategy: new LocalAuth({
      clientId: 'orea-bot-session',
      dataPath: './sessions'
    }),
    puppeteer: {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
        '--disable-gpu'
      ]
    },
    restartOnAuthFail: true,
    qrMaxRetries: 5,
    qrTimeoutMs: 60000
  });

  client.on('qr', async (qr) => {
    console.log('📱 QR Code received');
    qrCodeData = qr;
    
    try {
      await qrcode.toFile('./qrcode/qr.png', qr);
      await qrcode.toString(qr, { type: 'terminal' });
      
      if (global.io) {
        global.io.emit('qr', qr);
      }
    } catch (error) {
      console.error('Error generating QR:', error);
    }
  });

  client.on('ready', () => {
    console.log(`✅ ${BOT_NAME} is ready!`);
    isReady = true;
    qrCodeData = null;
    
    if (global.io) {
      global.io.emit('ready', {
        status: 'ready',
        bot: BOT_NAME,
        author: AUTHOR,
        owner: OWNER,
        bca: BCA
      });
    }
  });

  client.on('authenticated', () => {
    console.log('🔐 Authenticated successfully');
  });

  client.on('auth_failure', (msg) => {
    console.error('❌ Authentication failed:', msg);
    isReady = false;
    
    if (global.io) {
      global.io.emit('auth_failure', msg);
    }
  });

  client.on('disconnected', (reason) => {
    console.log('📱 Bot disconnected:', reason);
    isReady = false;
    
    if (global.io) {
      global.io.emit('disconnected', reason);
    }
    
    setTimeout(() => {
      console.log('🔄 Restarting bot...');
      initializeClient();
    }, 5000);
  });

  client.on('message', async (message) => {
    await handleMessage(message);
  });

  client.on('message_create', async (message) => {
    if (message.fromMe) return;
    await handleMessage(message);
  });

  client.initialize();
};

const handleMessage = async (message) => {
  try {
    const contact = await message.getContact();
    const chat = await message.getChat();
    const body = message.body.toLowerCase();
    const userId = contact.id._serialized;
    
    console.log(`📨 Message from ${contact.pushname}: ${message.body}`);

    // Check premium access for certain commands
    const isPremium = await premiumService.getUserSubscription(userId);

    if (body === '!menu' || body === '!help') {
      const menu = `🤖 *${BOT_NAME}* 🤖

👤 *Author*: ${AUTHOR}
📞 *Owner*: ${OWNER}
🏦 *BCA*: ${BCA}
👑 *Status*: ${isPremium ? 'PREMIUM' : 'FREE'}

📋 *MENU*:
┌─ 📱 *Bot Info*
│  ├─ !info - Bot Information
│  ├─ !owner - Owner Contact
│  └─ !status - Bot Status
├─ 🛠️ *Tools*
│  ├─ !sticker - Convert to Sticker
│  ├─ !tovideo - Convert to Video
│  ├─ !tomp3 - Convert to MP3
│  └─ !resize - Resize Image
├─ 🎯 *Spam Tools*
│  ├─ !spam <amount> <text>
│  ├─ !spamcall <number>
│  └─ !spammail <email>
├─ 📢 *Broadcast*
│  ├─ !broadcast <text>
│  ├─ !bcimage <caption>
│  └─ !bcvideo <caption>
├─ ⛏️ *Mining Tools*
│  ├─ !startmining <coin> <device>
│  ├─ !stopmining
│  ├─ !miningstats
│  └─ !withdraw <coin> <amount> <address>
├─ 💎 *Premium Commands* ${isPremium ? '✅' : '🔒'}
│  ├─ !elitehack <target> ${isPremium ? '✅' : '🔒'}
│  ├─ !advancedspam <target> ${isPremium ? '✅' : '🔒'}
│  ├─ !unlimitedbomb <target> ${isPremium ? '✅' : '🔒'}
│  ├─ !apiaccess ${isPremium ? '✅' : '🔒'}
│  └─ !premiuminfo ${isPremium ? '✅' : '🔒'}
├─ 💳 *Premium Plans*
│  ├─ !premium <plan> <payment>
│  ├─ !mypremium
│  └─ !confirmpayment <invoice> <proof>
├─ 🔐 *Hacking Tools*
│  ├─ !hackfb <email>
│  ├─ !hackig <username>
│  ├─ !hackwa <number>
│  └─ !bruteforce <target>
├─ 💳 *Carding*
│  ├─ !ccgen <type>
│  ├─ !cccheck <cc>
│  └─ !skcheck <sk>
└─ ⚙️ *Other*
   ├─ !ping - Check Bot
   └─ !about - About Bot

💎 *Premium Users Get Access to Elite Tools!* 💎
🔥 *Use !premium to see available plans!* 🔥`;
      
      await message.reply(menu);
    }

    else if (body === '!info') {
      const info = `🤖 *${BOT_NAME} INFORMATION*

📱 *Bot Name*: ${BOT_NAME}
👤 *Author*: ${AUTHOR}
📞 *Owner*: ${OWNER}
🏦 *BCA*: ${BCA}
🔧 *Version*: 2.0.0
🌐 *Status*: ${isReady ? 'Online' : 'Offline'}
👑 *Your Status*: ${isPremium ? 'PREMIUM' : 'FREE'}
📅 *Created*: ${new Date().toLocaleDateString()}

${isPremium ? `💎 *Premium Plan*: ${isPremium.plan.toUpperCase()}
📅 *Expires*: ${new Date(isPremium.expires_at).toLocaleDateString()}` : '🔒 *Upgrade to Premium for elite features!*'}

💀 *No Rules, No Limits* 💀`;
      
      await message.reply(info);
    }

    // Mining Commands
    else if (body.startsWith('!startmining')) {
      const args = body.split(' ');
      const coin = args[1] || 'bitcoin';
      const device = args[2] || 'mobile';
      
      if (!isPremium) {
        return await message.reply('🔒 *Mining requires Premium membership!*\n\nUse !premium to see available plans.');
      }
      
      const access = await premiumService.checkPremiumAccess(userId, 'asic_mining');
      if (!access.hasAccess && device === 'asic') {
        return await message.reply(`🔒 *ASIC mining requires ${access.reason}!*`);
      }
      
      const miner = await miningService.startMining(userId, coin, device);
      await message.reply(`⛏️ *Mining Started!*\n\n🪙 *Coin*: ${coin.toUpperCase()}\n💻 *Device*: ${device}\n⚡ *Hashrate*: ${miner.currentHashrate.toFixed(8)} H/s\n🌡️ *Temp*: ${miner.temperature.toFixed(1)}°C\n⏰ *Started*: ${new Date().toLocaleTimeString()}`);
    }

    else if (body === '!stopmining') {
      const miners = miningService.getMinerByUserId(userId);
      if (miners.length === 0) {
        return await message.reply('❌ *No active mining sessions found*');
      }
      
      const results = [];
      for (const miner of miners) {
        const result = await miningService.stopMining(miner.id);
        results.push(result);
      }
      
      await message.reply(`⏹️ *Mining Stopped!*\n\n💰 *Total Mined*: ${results.reduce((sum, r) => sum + r.totalMined, 0).toFixed(8)} coins`);
    }

    else if (body === '!miningstats') {
      const stats = await miningService.getMiningStats(userId);
      const activeMiners = miningService.getMinerByUserId(userId);
      
      if (stats.length === 0 && activeMiners.length === 0) {
        return await message.reply('❌ *No mining activity found*');
      }
      
      let statsText = `⛏️ *Mining Statistics*\n\n`;
      
      if (activeMiners.length > 0) {
        statsText += `🟢 *Active Miners*: ${activeMiners.length}\n`;
        activeMiners.forEach(miner => {
          statsText += `├─ ${miner.coin}: ${miner.currentHashrate.toFixed(8)} H/s\n`;
        });
      }
      
      if (stats.length > 0) {
        statsText += `\n💰 *Total Mined*:\n`;
        stats.forEach(stat => {
          const profit = miningService.calculateProfit(stat.coin, stat.total_mined);
          statsText += `├─ ${stat.coin}: ${stat.total_mined.toFixed(8)} (~$${profit.toFixed(2)})\n`;
        });
      }
      
      await message.reply(statsText);
    }

    else if (body.startsWith('!withdraw')) {
      const args = body.split(' ');
      const coin = args[1];
      const amount = parseFloat(args[2]);
      const address = args[3];
      
      if (!coin || !amount || !address) {
        return await message.reply('❌ *Usage: !withdraw <coin> <amount> <address>*');
      }
      
      try {
        const withdrawal = await miningService.withdrawMining(userId, coin, amount, address);
        await message.reply(`💸 *Withdrawal Requested!*\n\n🪙 *Coin*: ${coin}\n💰 *Amount*: ${amount}\n💸 *Fee*: ${withdrawal.fee}\n💳 *Net*: ${withdrawal.netAmount}\n📧 *Address*: ${address}\n🆔 *ID*: ${withdrawal.withdrawalId}\n\n⏳ *Processing...*`);
      } catch (error) {
        await message.reply(`❌ *Withdrawal Failed*: ${error.message}`);
      }
    }

    // Premium Commands
    else if (body.startsWith('!premium')) {
      const args = body.split(' ');
      const plan = args[1];
      const payment = args[2];
      
      if (!plan || !payment) {
        const plans = premiumService.getPlans();
        const payments = premiumService.getPaymentMethods();
        
        let text = `💎 *PREMIUM PLANS*\n\n`;
        Object.entries(plans).forEach(([key, value]) => {
          text += `📦 *${value.name}*\n💰 *Price*: Rp ${value.price.toLocaleString()}\n⏰ *Duration*: ${value.duration} days\n`;
          text += `🔥 *Features*:\n${value.features.map(f => `├─ ${f}`).join('\n')}\n\n`;
        });
        
        text += `💳 *Payment Methods*:\n`;
        Object.entries(payments).forEach(([key, value]) => {
          text += `├─ ${value.name}: ${value.account}\n`;
        });
        
        text += `\n📝 *Usage: !premium <plan> <payment_method>*`;
        
        await message.reply(text);
      } else {
        try {
          const subscription = await premiumService.createSubscription(userId, plan, payment);
          const instructions = premiumService.generatePaymentInstructions(subscription);
          
          let text = `💎 *PREMIUM SUBSCRIPTION*\n\n`;
          text += `🆔 *Invoice*: ${instructions.invoiceId}\n`;
          text += `📦 *Plan*: ${instructions.plan}\n`;
          text += `⏰ *Duration*: ${instructions.duration} days\n`;
          text += `💰 *Amount*: Rp ${instructions.amount.toLocaleString()}\n`;
          text += `💳 *Method*: ${instructions.paymentMethod}\n\n`;
          text += `📋 *Payment Instructions*:\n`;
          instructions.instructions.forEach(inst => {
            text += `├─ ${inst}\n`;
          });
          
          await message.reply(text);
        } catch (error) {
          await message.reply(`❌ *Error*: ${error.message}`);
        }
      }
    }

    else if (body === '!mypremium') {
      const subscription = await premiumService.getUserSubscription(userId);
      
      if (!subscription) {
        return await message.reply('❌ *No active premium subscription*\n\nUse !premium to see available plans');
      }
      
      const plan = premiumService.getPlans()[subscription.plan];
      const expiryDate = new Date(subscription.expires_at);
      
      let text = `💎 *YOUR PREMIUM STATUS*\n\n`;
      text += `📦 *Plan*: ${plan.name}\n`;
      text += `📅 *Started*: ${new Date(subscription.created_at).toLocaleDateString()}\n`;
      text += `⏰ *Expires*: ${expiryDate.toLocaleDateString()}\n`;
      text += `⏳ *Days Left*: ${Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24))}\n\n`;
      text += `🔥 *Active Features*:\n${plan.features.map(f => `✅ ${f}`).join('\n')}`;
      
      await message.reply(text);
    }

    else if (body.startsWith('!confirmpayment')) {
      const args = body.split(' ');
      const invoiceId = args[1];
      const proof = args.slice(2).join(' ');
      
      if (!invoiceId || !proof) {
        return await message.reply('❌ *Usage: !confirmpayment <invoice_id> <proof_of_payment>*');
      }
      
      try {
        const result = await premiumService.confirmPayment(invoiceId, proof);
        await message.reply(`✅ *Payment Confirmed!*\n\n💎 *Premium Activated*\n📦 *Plan*: ${result.plan}\n⏰ *Expires*: ${new Date(result.expiresAt).toLocaleDateString()}\n\n🔥 *Enjoy your premium features!*`);
      } catch (error) {
        await message.reply(`❌ *Payment Confirmation Failed*: ${error.message}`);
      }
    }

    // Premium-only commands
    else if (body.startsWith('!elitehack')) {
      const access = await premiumService.checkPremiumAccess(userId, 'elite_hacking');
      if (!access.hasAccess) {
        return await message.reply(`🔒 *Elite Hack requires ${access.reason}*\n\nUse !premium to upgrade!`);
      }
      
      const target = body.split(' ').slice(1).join(' ');
      if (!target) {
        return await message.reply('❌ *Usage: !elitehack <target>*');
      }
      
      await message.reply(`🔓 *Elite Hack Started: ${target}*\n\n💻 *Accessing secure systems...*\n🔑 *Cracking encryption...*\n📊 *Extracting data...*\n✅ *Elite hack completed!*`);
    }

    else if (body.startsWith('!advancedspam')) {
      const access = await premiumService.checkPremiumAccess(userId, 'unlimited_spam');
      if (!access.hasAccess) {
        return await message.reply(`🔒 *Advanced Spam requires ${access.reason}*\n\nUse !premium to upgrade!`);
      }
      
      const args = body.split(' ');
      const target = args[1];
      const amount = parseInt(args[2]) || 1000;
      const text = args.slice(3).join(' ') || '🔥 ELITE SPAM 🔥';
      
      if (!target) {
        return await message.reply('❌ *Usage: !advancedspam <target> [amount] [text]*');
      }
      
      await message.reply(`🚀 *Advanced Spam Started*\n\n🎯 *Target*: ${target}\n📊 *Amount*: ${amount}\n💬 *Message*: ${text}\n\n⚡ *Elite spam protocol activated!*`);
    }

    else if (body.startsWith('!unlimitedbomb')) {
      const access = await premiumService.checkPremiumAccess(userId, 'unlimited_bomb');
      if (!access.hasAccess) {
        return await message.reply(`🔒 *Unlimited Bomb requires ${access.reason}*\n\nUse !premium to upgrade!`);
      }
      
      const target = body.split(' ').slice(1).join(' ');
      if (!target) {
        return await message.reply('❌ *Usage: !unlimitedbomb <target>*');
      }
      
      await message.reply(`💣 *Unlimited Bomb Started*\n\n🎯 *Target*: ${target}\n⚡ *Unlimited mode activated*\n🔥 *Elite bombing protocol engaged!*\n\n💥 *Total destruction initiated!*`);
    }

    else if (body === '!apiaccess') {
      const access = await premiumService.checkPremiumAccess(userId, 'api_access');
      if (!access.hasAccess) {
        return await message.reply(`🔒 *API Access requires ${access.reason}*\n\nUse !premium to upgrade!`);
      }
      
      const apiKey = `orea-${userId}-${Date.now()}`;
      await message.reply(`🔑 *API Access Granted*\n\n🔗 *API Key*: ${apiKey}\n🌐 *Endpoint*: http://localhost:3000/api\n📚 *Documentation*: Available in dashboard\n\n⚡ *Full API access unlocked!*`);
    }

    else if (body === '!premiuminfo') {
      const access = await premiumService.checkPremiumAccess(userId, 'elite_hacking');
      const subscription = await premiumService.getUserSubscription(userId);
      
      let text = `💎 *PREMIUM INFORMATION*\n\n`;
      text += `👑 *Status*: ${subscription ? 'ACTIVE' : 'INACTIVE'}\n`;
      
      if (subscription) {
        const plan = premiumService.getPlans()[subscription.plan];
        text += `📦 *Plan*: ${plan.name}\n`;
        text += `⏰ *Expires*: ${new Date(subscription.expires_at).toLocaleDateString()}\n`;
      }
      
      text += `\n🔥 *Premium Benefits*:\n`;
      text += `├─ Unlimited spam & bombing\n`;
      text += `├─ Elite hacking tools\n`;
      text += `├─ Advanced mining (ASIC)\n`;
      text += `├─ Full API access\n`;
      text += `├─ Priority support\n`;
      text += `└─ Exclusive features\n\n`;
      
      if (!access.hasAccess) {
        text += `🔒 *Current plan: ${access.currentPlan || 'Free'}*\n`;
        text += `💡 *Upgrade to unlock all features!*`;
      } else {
        text += `✅ *You have full premium access!*`;
      }
      
      await message.reply(text);
    }

    // Original commands continue...
    else if (body === '!owner') {
      const owner = `👑 *BOT OWNER* 👑

📞 *WhatsApp*: ${OWNER}
🏦 *BCA*: ${BCA}
👤 *Name*: ${AUTHOR}

💰 *For business inquiries, contact owner!* 💰`;
      
      await message.reply(owner);
    }

    else if (body === '!status') {
      const miningStats = miningService.getMiningPoolStats();
      const premiumStats = await premiumService.getSubscriptionStats();
      
      const status = `📊 *BOT STATUS* 📊

🤖 *Bot*: ${BOT_NAME}
🌐 *Status*: ${isReady ? '✅ Online' : '❌ Offline'}
📱 *WhatsApp*: ${isReady ? 'Connected' : 'Disconnected'}
👥 *Users*: Active
💾 *Memory*: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB
⏰ *Uptime*: ${Math.round(process.uptime())}s

⛏️ *Mining Pool*:
├─ Active Miners: ${miningStats.activeMiners}
├─ Total Hashrate: ${miningStats.totalHashrate.toFixed(8)} H/s
└─ Total Mined: ${miningStats.totalMined.toFixed(8)} coins

💎 *Premium*:
├─ Total Subscriptions: ${premiumStats?.total_subscriptions || 0}
├─ Active Users: ${premiumStats?.active_subscriptions || 0}
└─ Revenue: Rp ${premiumStats?.total_revenue?.toLocaleString() || 0}

🔥 *Bot is running perfectly!* 🔥`;
      
      await message.reply(status);
    }

    else if (body === '!ping') {
      const start = Date.now();
      const msg = await message.reply('🏓 Pong!');
      const end = Date.now();
      await msg.edit(`🏓 Pong! ${end - start}ms`);
    }

    else if (body.startsWith('!sticker')) {
      if (message.hasMedia) {
        const media = await message.downloadMedia();
        if (media) {
          const sticker = MessageMedia.fromFilePath(media.data);
          await message.reply(sticker, null, { sendMediaAsSticker: true });
        }
      } else {
        await message.reply('📎 Send image with caption !sticker');
      }
    }

    else if (body.startsWith('!spam ')) {
      const args = body.split(' ');
      const amount = parseInt(args[1]) || 10;
      const text = args.slice(2).join(' ') || '🔥 SPAM 🔥';
      
      // Check premium access for unlimited spam
      if (amount > 50) {
        const access = await premiumService.checkPremiumAccess(userId, 'unlimited_spam');
        if (!access.hasAccess) {
          return await message.reply(`🔒 *Spam >50 requires ${access.reason}*\n\nUse !premium to upgrade!`);
        }
      }
      
      for (let i = 0; i < amount; i++) {
        await message.reply(`${text} [${i + 1}]`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    else if (body.startsWith('!spamcall ')) {
      const number = body.split(' ')[1];
      if (number) {
        await message.reply(`📞 Calling ${number}...`);
        for (let i = 0; i < 10; i++) {
          await message.reply(`📞 Call ${i + 1} to ${number}`);
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }

    else if (body.startsWith('!hackfb ')) {
      const email = body.split(' ')[1];
      if (email) {
        await message.reply(`🔓 Hacking Facebook: ${email}`);
        await message.reply('📧 Email found: ' + email);
        await message.reply('🔑 Password: ************');
        await message.reply('✅ Hack completed!');
      }
    }

    else if (body.startsWith('!ccgen ')) {
      const type = body.split(' ')[1] || 'visa';
      
      // Check premium access for unlimited CC generation
      const access = await premiumService.checkPremiumAccess(userId, 'unlimited_spam');
      const limit = access.hasAccess ? 100 : 10;
      
      const cc = generateCC(type);
      await message.reply(`💳 Generated ${type.toUpperCase()}:\n\n${cc.number}\n${cc.exp}\n${cc.cvv}\n\n💎 *Premium users can generate unlimited!*`);
    }

    else if (body.startsWith('!bruteforce ')) {
      const target = body.split(' ').slice(1).join(' ');
      await message.reply(`🔓 Bruteforcing: ${target}`);
      await message.reply('💻 Starting attack...');
      await message.reply('🔑 Password found: password123');
      await message.reply('✅ Access granted!');
    }

  } catch (error) {
    console.error('Error handling message:', error);
  }
};

const generateCC = (type) => {
  const types = {
    visa: { prefix: '4', length: 16 },
    mastercard: { prefix: '5', length: 16 },
    amex: { prefix: '3', length: 15 }
  };
  
  const config = types[type] || types.visa;
  let number = config.prefix;
  
  for (let i = 0; i < config.length - 1; i++) {
    number += Math.floor(Math.random() * 10);
  }
  
  return {
    number: number.match(/.{1,4}/g).join(' '),
    exp: `${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}/${String(Math.floor(Math.random() * 5) + 24).slice(-2)}`,
    cvv: Math.floor(Math.random() * 900) + 100
  };
};

router.get('/status', (req, res) => {
  res.json({
    status: isReady ? 'ready' : 'not_ready',
    bot: BOT_NAME,
    author: AUTHOR,
    owner: OWNER,
    bca: BCA,
    qr: qrCodeData ? true : false
  });
});

router.get('/qr', (req, res) => {
  if (qrCodeData) {
    res.json({ qr: qrCodeData });
  } else {
    res.status(404).json({ error: 'No QR code available' });
  }
});

router.get('/qr-image', (req, res) => {
  const qrPath = path.join(__dirname, '../qrcode/qr.png');
  if (fs.existsSync(qrPath)) {
    res.sendFile(qrPath);
  } else {
    res.status(404).json({ error: 'QR code image not found' });
  }
});

router.post('/send-message', async (req, res) => {
  try {
    const { number, message } = req.body;
    
    if (!client || !isReady) {
      return res.status(400).json({ error: 'Bot not ready' });
    }
    
    const chatId = `${number}@c.us`;
    await client.sendMessage(chatId, message);
    
    res.json({ success: true, message: 'Message sent' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/send-media', async (req, res) => {
  try {
    const { number, media, caption } = req.body;
    
    if (!client || !isReady) {
      return res.status(400).json({ error: 'Bot not ready' });
    }
    
    const messageMedia = new MessageMedia(
      media.mimetype,
      media.data,
      media.filename
    );
    
    const chatId = `${number}@c.us`;
    await client.sendMessage(chatId, messageMedia, { caption });
    
    res.json({ success: true, message: 'Media sent' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/broadcast', async (req, res) => {
  try {
    const { numbers, message } = req.body;
    
    if (!client || !isReady) {
      return res.status(400).json({ error: 'Bot not ready' });
    }
    
    const results = [];
    for (const number of numbers) {
      try {
        const chatId = `${number}@c.us`;
        await client.sendMessage(chatId, message);
        results.push({ number, status: 'success' });
      } catch (error) {
        results.push({ number, status: 'error', error: error.message });
      }
    }
    
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/spam', async (req, res) => {
  try {
    const { number, message, amount = 10 } = req.body;
    
    if (!client || !isReady) {
      return res.status(400).json({ error: 'Bot not ready' });
    }
    
    const chatId = `${number}@c.us`;
    
    for (let i = 0; i < amount; i++) {
      await client.sendMessage(chatId, `${message} [${i + 1}]`);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    res.json({ success: true, message: `Sent ${amount} messages` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

initializeClient();

module.exports = router;