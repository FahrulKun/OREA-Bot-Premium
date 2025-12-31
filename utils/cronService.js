const cron = require('node-cron');
const db = require('../models/database');

class CronService {
  constructor() {
    this.init();
  }

  init() {
    // Update stats every minute
    cron.schedule('* * * * *', async () => {
      try {
        await this.updateBotStats();
      } catch (error) {
        console.error('Error updating bot stats:', error);
      }
    });

    // Clean old logs every hour
    cron.schedule('0 * * * *', async () => {
      try {
        await this.cleanOldLogs();
      } catch (error) {
        console.error('Error cleaning old logs:', error);
      }
    });

    // Backup database every day at midnight
    cron.schedule('0 0 * * *', async () => {
      try {
        await this.backupDatabase();
      } catch (error) {
        console.error('Error backing up database:', error);
      }
    });

    console.log('🕐 Cron jobs initialized');
  }

  async updateBotStats() {
    const stats = await db.getDashboardStats();
    
    await db.updateStat('total_users', stats.total_users);
    await db.updateStat('total_messages', stats.total_messages);
    await db.updateStat('total_spams', stats.total_spams);
    await db.updateStat('total_broadcasts', stats.total_broadcasts);
    await db.updateStat('total_cards', stats.total_cards);
    await db.updateStat('total_hacked', stats.total_hacked);
    await db.updateStat('uptime', Math.floor(process.uptime()));
    await db.updateStat('memory_usage', Math.round(process.memoryUsage().heapUsed / 1024 / 1024));
  }

  async cleanOldLogs() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    
    // Clean old spam logs
    await new Promise((resolve, reject) => {
      db.db.run('DELETE FROM spam_logs WHERE created_at < ?', [sevenDaysAgo], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Clean old broadcast logs
    await new Promise((resolve, reject) => {
      db.db.run('DELETE FROM broadcast_logs WHERE created_at < ?', [sevenDaysAgo], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Clean old messages (keep last 1000)
    await new Promise((resolve, reject) => {
      db.db.run('DELETE FROM messages WHERE id NOT IN (SELECT id FROM messages ORDER BY created_at DESC LIMIT 1000)', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    console.log('🧹 Old logs cleaned');
  }

  async backupDatabase() {
    const fs = require('fs-extra');
    const path = require('path');
    
    const backupDir = './backups';
    fs.ensureDirSync(backupDir);
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `bot-backup-${timestamp}.db`);
    
    fs.copySync('./database/bot.db', backupPath);
    
    // Keep only last 7 backups
    const backups = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('bot-backup-'))
      .sort()
      .reverse()
      .slice(7);
    
    backups.forEach(backup => {
      fs.removeSync(path.join(backupDir, backup));
    });
    
    console.log(`💾 Database backed up to ${backupPath}`);
  }
}

module.exports = new CronService();