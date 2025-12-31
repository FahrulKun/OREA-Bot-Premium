const sqlite3 = require('sqlite3').verbose();
const fs = require('fs-extra');
const path = require('path');

const dbPath = path.join(__dirname, '../database/bot.db');

class Database {
  constructor() {
    this.db = null;
    this.init();
  }

  init() {
    fs.ensureDirSync(path.dirname(dbPath));
    
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('Connected to SQLite database');
        this.createTables();
      }
    });
  }

  createTables() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone_number TEXT UNIQUE,
        name TEXT,
        is_blocked INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_message DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        from_number TEXT,
        to_number TEXT,
        message TEXT,
        message_type TEXT DEFAULT 'text',
        status TEXT DEFAULT 'sent',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS spam_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        target_number TEXT,
        message TEXT,
        amount INTEGER,
        status TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS broadcast_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message TEXT,
        total_numbers INTEGER,
        success_count INTEGER,
        failed_count INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS bot_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stat_name TEXT UNIQUE,
        stat_value INTEGER,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS generated_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        card_number TEXT,
        exp_date TEXT,
        cvv TEXT,
        card_type TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS hacked_accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        platform TEXT,
        email_username TEXT,
        password TEXT,
        status TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        plan TEXT,
        invoice_id TEXT UNIQUE,
        amount REAL,
        payment_method TEXT,
        status TEXT DEFAULT 'pending',
        payment_proof TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME
      )`,
      
      `CREATE TABLE IF NOT EXISTS mining_stats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        coin TEXT,
        total_mined REAL DEFAULT 0,
        hashrate REAL DEFAULT 0,
        device_type TEXT,
        last_update DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, coin)
      )`,
      
      `CREATE TABLE IF NOT EXISTS mining_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        action TEXT,
        coin TEXT,
        device_type TEXT,
        amount REAL DEFAULT 0,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS mining_withdrawals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        coin TEXT,
        amount REAL,
        fee REAL,
        address TEXT,
        withdrawal_id TEXT UNIQUE,
        status TEXT DEFAULT 'pending',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ];

    queries.forEach(query => {
      this.db.run(query, (err) => {
        if (err) {
          console.error('Error creating table:', err);
        }
      });
    });
  }

  // User operations
  addUser(phoneNumber, name = null) {
    return new Promise((resolve, reject) => {
      const query = `INSERT OR IGNORE INTO users (phone_number, name) VALUES (?, ?)`;
      this.db.run(query, [phoneNumber, name], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getUser(phoneNumber) {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM users WHERE phone_number = ?`;
      this.db.get(query, [phoneNumber], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  blockUser(phoneNumber) {
    return new Promise((resolve, reject) => {
      const query = `UPDATE users SET is_blocked = 1 WHERE phone_number = ?`;
      this.db.run(query, [phoneNumber], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes);
        }
      });
    });
  }

  // Message operations
  addMessage(fromNumber, toNumber, message, messageType = 'text') {
    return new Promise((resolve, reject) => {
      const query = `INSERT INTO messages (from_number, to_number, message, message_type) VALUES (?, ?, ?, ?)`;
      this.db.run(query, [fromNumber, toNumber, message, messageType], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getMessages(limit = 100) {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM messages ORDER BY created_at DESC LIMIT ?`;
      this.db.all(query, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Spam operations
  addSpamLog(targetNumber, message, amount, status) {
    return new Promise((resolve, reject) => {
      const query = `INSERT INTO spam_logs (target_number, message, amount, status) VALUES (?, ?, ?, ?)`;
      this.db.run(query, [targetNumber, message, amount, status], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getSpamLogs(limit = 50) {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM spam_logs ORDER BY created_at DESC LIMIT ?`;
      this.db.all(query, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Broadcast operations
  addBroadcastLog(message, totalNumbers, successCount, failedCount) {
    return new Promise((resolve, reject) => {
      const query = `INSERT INTO broadcast_logs (message, total_numbers, success_count, failed_count) VALUES (?, ?, ?, ?)`;
      this.db.run(query, [message, totalNumbers, successCount, failedCount], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getBroadcastLogs(limit = 50) {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM broadcast_logs ORDER BY created_at DESC LIMIT ?`;
      this.db.all(query, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Stats operations
  updateStat(statName, statValue) {
    return new Promise((resolve, reject) => {
      const query = `INSERT OR REPLACE INTO bot_stats (stat_name, stat_value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)`;
      this.db.run(query, [statName, statValue], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getStat(statName) {
    return new Promise((resolve, reject) => {
      const query = `SELECT stat_value FROM bot_stats WHERE stat_name = ?`;
      this.db.get(query, [statName], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row ? row.stat_value : 0);
        }
      });
    });
  }

  getAllStats() {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM bot_stats`;
      this.db.all(query, [], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Card operations
  addGeneratedCard(cardNumber, expDate, cvv, cardType) {
    return new Promise((resolve, reject) => {
      const query = `INSERT INTO generated_cards (card_number, exp_date, cvv, card_type) VALUES (?, ?, ?, ?)`;
      this.db.run(query, [cardNumber, expDate, cvv, cardType], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getGeneratedCards(limit = 100) {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM generated_cards ORDER BY created_at DESC LIMIT ?`;
      this.db.all(query, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Hacked accounts operations
  addHackedAccount(platform, emailUsername, password, status) {
    return new Promise((resolve, reject) => {
      const query = `INSERT INTO hacked_accounts (platform, email_username, password, status) VALUES (?, ?, ?, ?)`;
      this.db.run(query, [platform, emailUsername, password, status], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
    });
  }

  getHackedAccounts(limit = 100) {
    return new Promise((resolve, reject) => {
      const query = `SELECT * FROM hacked_accounts ORDER BY created_at DESC LIMIT ?`;
      this.db.all(query, [limit], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Utility operations
  getDashboardStats() {
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          (SELECT COUNT(*) FROM users) as total_users,
          (SELECT COUNT(*) FROM messages) as total_messages,
          (SELECT COUNT(*) FROM spam_logs) as total_spams,
          (SELECT COUNT(*) FROM broadcast_logs) as total_broadcasts,
          (SELECT COUNT(*) FROM generated_cards) as total_cards,
          (SELECT COUNT(*) FROM hacked_accounts) as total_hacked
      `;
      
      this.db.get(query, [], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  close() {
    if (this.db) {
      this.db.close((err) => {
        if (err) {
          console.error('Error closing database:', err);
        } else {
          console.log('Database connection closed');
        }
      });
    }
  }
}

module.exports = new Database();