const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');

class PremiumService {
  constructor() {
    this.plans = {
      basic: {
        name: 'Basic',
        price: 50000,
        duration: 7, // days
        features: [
          'Unlimited spam messages',
          'Basic hacking tools',
          'Email bomb (100/hour)',
          'SMS bomb (50/hour)',
          'CC generator (10/day)',
          'Mining access (mobile only)'
        ]
      },
      pro: {
        name: 'Pro',
        price: 150000,
        duration: 30, // days
        features: [
          'Everything in Basic',
          'Advanced hacking tools',
          'Email bomb (500/hour)',
          'SMS bomb (200/hour)',
          'CC generator (100/day)',
          'Mining access (desktop)',
          'Premium commands',
          'Priority support'
        ]
      },
      elite: {
        name: 'Elite',
        price: 500000,
        duration: 30, // days
        features: [
          'Everything in Pro',
          'Elite hacking tools',
          'Unlimited email bomb',
          'Unlimited SMS bomb',
          'Unlimited CC generator',
          'Mining access (ASIC)',
          'API access',
          'Custom tools',
          'VIP support',
          'Private methods'
        ]
      },
      lifetime: {
        name: 'Lifetime',
        price: 5000000,
        duration: 36500, // 100 years
        features: [
          'Everything in Elite',
          'Lifetime updates',
          'Exclusive tools',
          'Source code access',
          'Reseller rights',
          'Private discord',
          'Direct contact owner'
        ]
      }
    };

    this.paymentMethods = {
      bca: {
        name: 'BCA Transfer',
        account: '6370506149',
        accountName: 'OREA_85',
        fee: 0
      },
      gopay: {
        name: 'GoPay',
        account: '085891389246',
        accountName: 'OREA_85',
        fee: 1000
      },
      ovo: {
        name: 'OVO',
        account: '085891389246',
        accountName: 'OREA_85',
        fee: 1000
      },
      dana: {
        name: 'DANA',
        account: '085891389246',
        accountName: 'OREA_85',
        fee: 1000
      }
    };
  }

  async createSubscription(userId, plan, paymentMethod) {
    const planInfo = this.plans[plan];
    const paymentInfo = this.paymentMethods[paymentMethod];
    
    if (!planInfo || !paymentInfo) {
      throw new Error('Invalid plan or payment method');
    }

    const subscriptionId = uuidv4();
    const invoiceId = `INV-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const totalAmount = planInfo.price + paymentInfo.fee;
    
    const subscription = {
      id: subscriptionId,
      userId: userId,
      plan: plan,
      invoiceId: invoiceId,
      amount: totalAmount,
      paymentMethod: paymentMethod,
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: null
    };

    // Save to database
    await this.saveSubscription(subscription);
    
    return subscription;
  }

  async saveSubscription(subscription) {
    try {
      await db.db.run(`
        INSERT INTO subscriptions 
        (id, user_id, plan, invoice_id, amount, payment_method, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        subscription.id,
        subscription.userId,
        subscription.plan,
        subscription.invoiceId,
        subscription.amount,
        subscription.paymentMethod,
        subscription.status,
        subscription.createdAt
      ]);
    } catch (error) {
      console.error('Error saving subscription:', error);
      throw error;
    }
  }

  async confirmPayment(invoiceId, proofOfPayment) {
    try {
      const subscription = await this.getSubscriptionByInvoice(invoiceId);
      
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      if (subscription.status !== 'pending') {
        throw new Error('Subscription already processed');
      }

      // Simulate payment verification
      const isValid = await this.verifyPayment(proofOfPayment);
      
      if (isValid) {
        const planInfo = this.plans[subscription.plan];
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + planInfo.duration);

        await db.db.run(`
          UPDATE subscriptions 
          SET status = 'active', expires_at = ?, payment_proof = ?
          WHERE invoice_id = ?
        `, [expiresAt.toISOString(), proofOfPayment, invoiceId]);

        return {
          success: true,
          subscriptionId: subscription.id,
          plan: subscription.plan,
          expiresAt: expiresAt.toISOString()
        };
      } else {
        throw new Error('Invalid payment proof');
      }
    } catch (error) {
      throw error;
    }
  }

  async verifyPayment(proofOfPayment) {
    // Simulate payment verification
    // In real implementation, this would check with payment gateway
    return Math.random() > 0.1; // 90% success rate
  }

  async getSubscriptionByInvoice(invoiceId) {
    try {
      const subscription = await new Promise((resolve, reject) => {
        db.db.get(
          'SELECT * FROM subscriptions WHERE invoice_id = ?',
          [invoiceId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });
      
      return subscription;
    } catch (error) {
      console.error('Error getting subscription:', error);
      return null;
    }
  }

  async getUserSubscription(userId) {
    try {
      const subscription = await new Promise((resolve, reject) => {
        db.db.get(
          'SELECT * FROM subscriptions WHERE user_id = ? AND status = "active" AND expires_at > datetime("now")',
          [userId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });
      
      return subscription;
    } catch (error) {
      console.error('Error getting user subscription:', error);
      return null;
    }
  }

  async checkPremiumAccess(userId, feature) {
    const subscription = await this.getUserSubscription(userId);
    
    if (!subscription) {
      return { hasAccess: false, reason: 'No active subscription' };
    }

    const planInfo = this.plans[subscription.plan];
    
    // Check if feature is available in user's plan
    const featureAccess = {
      'unlimited_spam': ['basic', 'pro', 'elite', 'lifetime'],
      'advanced_hacking': ['pro', 'elite', 'lifetime'],
      'elite_hacking': ['elite', 'lifetime'],
      'unlimited_bomb': ['elite', 'lifetime'],
      'api_access': ['elite', 'lifetime'],
      'asic_mining': ['elite', 'lifetime'],
      'source_code': ['lifetime'],
      'reseller_rights': ['lifetime']
    };

    const allowedPlans = featureAccess[feature] || [];
    
    if (allowedPlans.includes(subscription.plan)) {
      return { hasAccess: true, plan: subscription.plan };
    } else {
      return { 
        hasAccess: false, 
        reason: `Feature requires ${allowedPlans.join(' or ')} plan`,
        currentPlan: subscription.plan
      };
    }
  }

  async extendSubscription(subscriptionId, newPlan) {
    try {
      const subscription = await this.getSubscriptionById(subscriptionId);
      
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      const planInfo = this.plans[newPlan];
      const currentExpiry = new Date(subscription.expires_at);
      const newExpiry = new Date();
      
      if (currentExpiry > newExpiry) {
        newExpiry.setTime(currentExpiry.getTime());
      }
      
      newExpiry.setDate(newExpiry.getDate() + planInfo.duration);

      await db.db.run(`
        UPDATE subscriptions 
        SET plan = ?, expires_at = ?
        WHERE id = ?
      `, [newPlan, newExpiry.toISOString(), subscriptionId]);

      return {
        success: true,
        newPlan: newPlan,
        expiresAt: newExpiry.toISOString()
      };
    } catch (error) {
      throw error;
    }
  }

  async getSubscriptionById(subscriptionId) {
    try {
      const subscription = await new Promise((resolve, reject) => {
        db.db.get(
          'SELECT * FROM subscriptions WHERE id = ?',
          [subscriptionId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });
      
      return subscription;
    } catch (error) {
      console.error('Error getting subscription:', error);
      return null;
    }
  }

  async getAllSubscriptions(status = null) {
    try {
      let query = 'SELECT * FROM subscriptions';
      const params = [];
      
      if (status) {
        query += ' WHERE status = ?';
        params.push(status);
      }
      
      query += ' ORDER BY created_at DESC';
      
      const subscriptions = await new Promise((resolve, reject) => {
        db.db.all(query, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
      
      return subscriptions;
    } catch (error) {
      console.error('Error getting subscriptions:', error);
      return [];
    }
  }

  async getSubscriptionStats() {
    try {
      const stats = await new Promise((resolve, reject) => {
        db.db.get(`
          SELECT 
            COUNT(*) as total_subscriptions,
            COUNT(CASE WHEN status = 'active' THEN 1 END) as active_subscriptions,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_subscriptions,
            COUNT(CASE WHEN status = 'expired' THEN 1 END) as expired_subscriptions,
            SUM(amount) as total_revenue
          FROM subscriptions
        `, [], (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });
      
      return stats;
    } catch (error) {
      console.error('Error getting subscription stats:', error);
      return null;
    }
  }

  getPlans() {
    return this.plans;
  }

  getPaymentMethods() {
    return this.paymentMethods;
  }

  generatePaymentInstructions(subscription) {
    const planInfo = this.plans[subscription.plan];
    const paymentInfo = this.paymentMethods[subscription.paymentMethod];
    
    return {
      invoiceId: subscription.invoiceId,
      amount: subscription.amount,
      plan: planInfo.name,
      duration: planInfo.duration,
      paymentMethod: paymentInfo.name,
      accountNumber: paymentInfo.account,
      accountName: paymentInfo.accountName,
      fee: paymentInfo.fee,
      instructions: [
        `Transfer ${subscription.amount} to ${paymentInfo.name}`,
        `Account Number: ${paymentInfo.account}`,
        `Account Name: ${paymentInfo.accountName}`,
        `Include invoice ID: ${subscription.invoiceId} in the transfer notes`,
        `After transfer, send proof of payment to confirm',
        'Processing time: 5-10 minutes'
      ]
    };
  }
}

module.exports = new PremiumService();