const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');

class MiningService {
  constructor() {
    this.miningRates = {
      bitcoin: { hashrate: 0.00000001, difficulty: 1 },
      ethereum: { hashrate: 0.0000001, difficulty: 0.8 },
      monero: { hashrate: 0.000001, difficulty: 0.6 },
      dogecoin: { hashrate: 0.00001, difficulty: 0.3 }
    };
    
    this.activeMiners = new Map();
    this.startMiningSimulation();
  }

  async startMining(userId, coin = 'bitcoin', deviceType = 'mobile') {
    const minerId = `${userId}_${Date.now()}`;
    
    const miner = {
      id: minerId,
      userId: userId,
      coin: coin,
      deviceType: deviceType,
      startTime: Date.now(),
      lastUpdate: Date.now(),
      totalMined: 0,
      currentHashrate: this.calculateHashrate(coin, deviceType),
      status: 'active',
      temperature: Math.random() * 30 + 50,
      powerUsage: Math.random() * 100 + 50
    };

    this.activeMiners.set(minerId, miner);
    
    await this.logMiningActivity(userId, 'start', coin, deviceType);
    
    return miner;
  }

  async stopMining(minerId) {
    const miner = this.activeMiners.get(minerId);
    if (miner) {
      miner.status = 'stopped';
      miner.endTime = Date.now();
      
      await this.logMiningActivity(miner.userId, 'stop', miner.coin, miner.deviceType, miner.totalMined);
      
      this.activeMiners.delete(minerId);
      return miner;
    }
    return null;
  }

  calculateHashrate(coin, deviceType) {
    const baseRate = this.miningRates[coin].hashrate;
    const deviceMultiplier = {
      mobile: 0.1,
      desktop: 1,
      server: 5,
      asic: 50
    };
    
    return baseRate * (deviceMultiplier[deviceType] || 1) * (Math.random() * 0.5 + 0.75);
  }

  async simulateMining() {
    for (const [minerId, miner] of this.activeMiners.entries()) {
      if (miner.status === 'active') {
        const minedAmount = miner.currentHashrate * 60; // Per minute
        miner.totalMined += minedAmount;
        miner.lastUpdate = Date.now();
        miner.temperature = Math.min(95, Math.max(40, miner.temperature + (Math.random() - 0.5) * 5));
        miner.powerUsage = Math.min(200, Math.max(30, miner.powerUsage + (Math.random() - 0.5) * 10));
        
        // Update database every 5 minutes
        if (Math.random() < 0.2) {
          await this.updateMiningStats(miner);
        }
      }
    }
  }

  startMiningSimulation() {
    setInterval(() => {
      this.simulateMining();
    }, 60000); // Update every minute
  }

  async updateMiningStats(miner) {
    try {
      await db.db.run(`
        INSERT OR REPLACE INTO mining_stats 
        (user_id, coin, total_mined, hashrate, device_type, last_update)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        miner.userId,
        miner.coin,
        miner.totalMined,
        miner.currentHashrate,
        miner.deviceType,
        new Date().toISOString()
      ]);
    } catch (error) {
      console.error('Error updating mining stats:', error);
    }
  }

  async logMiningActivity(userId, action, coin, deviceType, amount = 0) {
    try {
      await db.db.run(`
        INSERT INTO mining_logs 
        (user_id, action, coin, device_type, amount, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        userId,
        action,
        coin,
        deviceType,
        amount,
        new Date().toISOString()
      ]);
    } catch (error) {
      console.error('Error logging mining activity:', error);
    }
  }

  getActiveMiners() {
    return Array.from(this.activeMiners.values());
  }

  getMinerByUserId(userId) {
    return Array.from(this.activeMiners.values()).filter(miner => miner.userId === userId);
  }

  async getMiningStats(userId = null) {
    try {
      let query = `
        SELECT 
          user_id,
          coin,
          SUM(total_mined) as total_mined,
          AVG(hashrate) as avg_hashrate,
          COUNT(*) as sessions
        FROM mining_stats
      `;
      
      const params = [];
      if (userId) {
        query += ' WHERE user_id = ?';
        params.push(userId);
      }
      
      query += ' GROUP BY user_id, coin';
      
      const stats = await new Promise((resolve, reject) => {
        db.db.all(query, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
      
      return stats;
    } catch (error) {
      console.error('Error getting mining stats:', error);
      return [];
    }
  }

  async getMiningHistory(userId = null, limit = 100) {
    try {
      let query = `
        SELECT * FROM mining_logs
      `;
      
      const params = [];
      if (userId) {
        query += ' WHERE user_id = ?';
        params.push(userId);
      }
      
      query += ' ORDER BY timestamp DESC LIMIT ?';
      params.push(limit);
      
      const history = await new Promise((resolve, reject) => {
        db.db.all(query, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
      
      return history;
    } catch (error) {
      console.error('Error getting mining history:', error);
      return [];
    }
  }

  calculateProfit(coin, amount) {
    const prices = {
      bitcoin: 45000,
      ethereum: 3000,
      monero: 200,
      dogecoin: 0.2
    };
    
    return amount * (prices[coin] || 0);
  }

  async withdrawMining(userId, coin, amount, address) {
    try {
      const stats = await this.getMiningStats(userId);
      const userStats = stats.find(stat => stat.coin === coin);
      
      if (!userStats || userStats.total_mined < amount) {
        throw new Error('Insufficient mining balance');
      }
      
      // Simulate withdrawal
      const withdrawalId = uuidv4();
      const fee = amount * 0.01; // 1% fee
      
      await db.db.run(`
        INSERT INTO mining_withdrawals 
        (user_id, coin, amount, fee, address, withdrawal_id, status, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        userId,
        coin,
        amount,
        fee,
        address,
        withdrawalId,
        'pending',
        new Date().toISOString()
      ]);
      
      // Update balance
      await db.db.run(`
        UPDATE mining_stats 
        SET total_mined = total_mined - ?
        WHERE user_id = ? AND coin = ?
      `, [amount, userId, coin]);
      
      return {
        withdrawalId,
        amount,
        fee,
        netAmount: amount - fee,
        status: 'pending'
      };
    } catch (error) {
      throw error;
    }
  }

  getMiningPoolStats() {
    const activeMiners = this.getActiveMiners();
    const totalHashrate = activeMiners.reduce((sum, miner) => sum + miner.currentHashrate, 0);
    const totalMined = activeMiners.reduce((sum, miner) => sum + miner.totalMined, 0);
    
    return {
      activeMiners: activeMiners.length,
      totalHashrate,
      totalMined,
      averageTemperature: activeMiners.reduce((sum, miner) => sum + miner.temperature, 0) / activeMiners.length || 0,
      totalPowerUsage: activeMiners.reduce((sum, miner) => sum + miner.powerUsage, 0)
    };
  }
}

module.exports = new MiningService();