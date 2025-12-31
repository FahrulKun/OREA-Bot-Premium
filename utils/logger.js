const fs = require('fs-extra');
const path = require('path');

class Logger {
  constructor() {
    this.logDir = './logs';
    this.init();
  }

  init() {
    fs.ensureDirSync(this.logDir);
  }

  log(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      meta
    };

    const logFile = path.join(this.logDir, `bot-${new Date().toISOString().split('T')[0]}.log`);
    const logLine = JSON.stringify(logEntry) + '\n';

    fs.appendFileSync(logFile, logLine);
    
    // Also log to console
    console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`);
  }

  info(message, meta = {}) {
    this.log('info', message, meta);
  }

  warn(message, meta = {}) {
    this.log('warn', message, meta);
  }

  error(message, meta = {}) {
    this.log('error', message, meta);
  }

  debug(message, meta = {}) {
    this.log('debug', message, meta);
  }

  async getLogs(date = null, level = null) {
    try {
      const logFile = date 
        ? path.join(this.logDir, `bot-${date}.log`)
        : path.join(this.logDir, `bot-${new Date().toISOString().split('T')[0]}.log`);

      if (!fs.existsSync(logFile)) {
        return [];
      }

      const logs = await fs.readFile(logFile, 'utf8');
      const logLines = logs.trim().split('\n').filter(line => line);
      
      let parsedLogs = logLines.map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      }).filter(log => log !== null);

      if (level) {
        parsedLogs = parsedLogs.filter(log => log.level === level);
      }

      return parsedLogs.reverse();
    } catch (error) {
      this.error('Error reading logs', { error: error.message });
      return [];
    }
  }

  async clearOldLogs(daysToKeep = 7) {
    try {
      const files = fs.readdirSync(this.logDir);
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);

      for (const file of files) {
        if (file.startsWith('bot-') && file.endsWith('.log')) {
          const filePath = path.join(this.logDir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.mtime < cutoffDate) {
            fs.removeSync(filePath);
            this.info(`Deleted old log file: ${file}`);
          }
        }
      }
    } catch (error) {
      this.error('Error clearing old logs', { error: error.message });
    }
  }
}

module.exports = new Logger();