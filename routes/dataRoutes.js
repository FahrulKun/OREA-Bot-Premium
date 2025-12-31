const express = require('express');
const router = express.Router();
const db = require('../models/database');

router.get('/stats', async (req, res) => {
  try {
    const stats = await db.getDashboardStats();
    const allStats = await db.getAllStats();
    
    res.json({
      success: true,
      dashboard: stats,
      detailed: allStats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/messages', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const messages = await db.getMessages(limit);
    
    res.json({
      success: true,
      messages: messages
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/spam-logs', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const spamLogs = await db.getSpamLogs(limit);
    
    res.json({
      success: true,
      logs: spamLogs
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/broadcast-logs', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const broadcastLogs = await db.getBroadcastLogs(limit);
    
    res.json({
      success: true,
      logs: broadcastLogs
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/generated-cards', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const cards = await db.getGeneratedCards(limit);
    
    res.json({
      success: true,
      cards: cards
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/hacked-accounts', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const accounts = await db.getHackedAccounts(limit);
    
    res.json({
      success: true,
      accounts: accounts
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/users', async (req, res) => {
  try {
    const users = await new Promise((resolve, reject) => {
      db.db.all('SELECT * FROM users ORDER BY last_message DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
    
    res.json({
      success: true,
      users: users
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/users/block', async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number required' });
    }
    
    await db.blockUser(phoneNumber);
    
    res.json({
      success: true,
      message: `User ${phoneNumber} blocked`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/stats/update', async (req, res) => {
  try {
    const { statName, statValue } = req.body;
    
    if (!statName || statValue === undefined) {
      return res.status(400).json({ error: 'Stat name and value required' });
    }
    
    await db.updateStat(statName, statValue);
    
    res.json({
      success: true,
      message: `Stat ${statName} updated to ${statValue}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;