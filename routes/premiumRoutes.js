const express = require('express');
const router = express.Router();
const miningService = require('../services/miningService');
const premiumService = require('../services/premiumService');

// Mining Routes
router.get('/mining/stats', async (req, res) => {
  try {
    const userId = req.query.userId;
    const stats = await miningService.getMiningStats(userId);
    const poolStats = miningService.getMiningPoolStats();
    
    res.json({
      success: true,
      userStats: stats,
      poolStats: poolStats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/mining/active', async (req, res) => {
  try {
    const userId = req.query.userId;
    const miners = userId ? miningService.getMinerByUserId(userId) : miningService.getActiveMiners();
    
    res.json({
      success: true,
      miners: miners
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/mining/start', async (req, res) => {
  try {
    const { userId, coin = 'bitcoin', deviceType = 'mobile' } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }
    
    // Check premium access
    const access = await premiumService.checkPremiumAccess(userId, 'asic_mining');
    if (!access.hasAccess && deviceType === 'asic') {
      return res.status(403).json({ error: `ASIC mining requires ${access.reason}` });
    }
    
    const miner = await miningService.startMining(userId, coin, deviceType);
    
    res.json({
      success: true,
      miner: miner
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/mining/stop', async (req, res) => {
  try {
    const { minerId } = req.body;
    
    if (!minerId) {
      return res.status(400).json({ error: 'Miner ID required' });
    }
    
    const result = await miningService.stopMining(minerId);
    
    res.json({
      success: true,
      result: result
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/mining/withdraw', async (req, res) => {
  try {
    const { userId, coin, amount, address } = req.body;
    
    if (!userId || !coin || !amount || !address) {
      return res.status(400).json({ error: 'All fields required' });
    }
    
    const withdrawal = await miningService.withdrawMining(userId, coin, amount, address);
    
    res.json({
      success: true,
      withdrawal: withdrawal
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/mining/history', async (req, res) => {
  try {
    const userId = req.query.userId;
    const limit = parseInt(req.query.limit) || 100;
    
    const history = await miningService.getMiningHistory(userId, limit);
    
    res.json({
      success: true,
      history: history
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Premium Routes
router.get('/premium/plans', (req, res) => {
  try {
    const plans = premiumService.getPlans();
    
    res.json({
      success: true,
      plans: plans
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/premium/payments', (req, res) => {
  try {
    const payments = premiumService.getPaymentMethods();
    
    res.json({
      success: true,
      payments: payments
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/premium/subscribe', async (req, res) => {
  try {
    const { userId, plan, paymentMethod } = req.body;
    
    if (!userId || !plan || !paymentMethod) {
      return res.status(400).json({ error: 'All fields required' });
    }
    
    const subscription = await premiumService.createSubscription(userId, plan, paymentMethod);
    const instructions = premiumService.generatePaymentInstructions(subscription);
    
    res.json({
      success: true,
      subscription: subscription,
      instructions: instructions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/premium/confirm-payment', async (req, res) => {
  try {
    const { invoiceId, proofOfPayment } = req.body;
    
    if (!invoiceId || !proofOfPayment) {
      return res.status(400).json({ error: 'Invoice ID and proof required' });
    }
    
    const result = await premiumService.confirmPayment(invoiceId, proofOfPayment);
    
    res.json({
      success: true,
      result: result
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/premium/user/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const subscription = await premiumService.getUserSubscription(userId);
    
    res.json({
      success: true,
      subscription: subscription
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/premium/check-access', async (req, res) => {
  try {
    const { userId, feature } = req.body;
    
    if (!userId || !feature) {
      return res.status(400).json({ error: 'User ID and feature required' });
    }
    
    const access = await premiumService.checkPremiumAccess(userId, feature);
    
    res.json({
      success: true,
      access: access
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/premium/subscriptions', async (req, res) => {
  try {
    const status = req.query.status;
    const subscriptions = await premiumService.getAllSubscriptions(status);
    
    res.json({
      success: true,
      subscriptions: subscriptions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/premium/stats', async (req, res) => {
  try {
    const stats = await premiumService.getSubscriptionStats();
    
    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/premium/extend', async (req, res) => {
  try {
    const { subscriptionId, newPlan } = req.body;
    
    if (!subscriptionId || !newPlan) {
      return res.status(400).json({ error: 'Subscription ID and new plan required' });
    }
    
    const result = await premiumService.extendSubscription(subscriptionId, newPlan);
    
    res.json({
      success: true,
      result: result
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;