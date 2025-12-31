const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

router.get('/tools/iplookup', async (req, res) => {
  try {
    const { ip } = req.query;
    if (!ip) {
      return res.status(400).json({ error: 'IP address required' });
    }
    
    const response = await axios.get(`http://ip-api.com/json/${ip}`);
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/tools/numlookup', async (req, res) => {
  try {
    const { number } = req.query;
    if (!number) {
      return res.status(400).json({ error: 'Phone number required' });
    }
    
    const info = {
      number: number,
      country: 'Unknown',
      operator: 'Unknown',
      isValid: /^\d+$/.test(number)
    };
    
    res.json(info);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/emailbomb', async (req, res) => {
  try {
    const { email, amount = 10 } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email required' });
    }
    
    const results = [];
    for (let i = 0; i < amount; i++) {
      results.push({
        id: uuidv4(),
        email: email,
        status: 'sent',
        timestamp: new Date().toISOString()
      });
    }
    
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/smsbomb', async (req, res) => {
  try {
    const { number, amount = 10 } = req.body;
    
    if (!number) {
      return res.status(400).json({ error: 'Phone number required' });
    }
    
    const results = [];
    for (let i = 0; i < amount; i++) {
      results.push({
        id: uuidv4(),
        number: number,
        status: 'sent',
        timestamp: new Date().toISOString()
      });
    }
    
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/ccchecker', async (req, res) => {
  try {
    const { cc, month, year, cvv } = req.body;
    
    if (!cc || !month || !year || !cvv) {
      return res.status(400).json({ error: 'All card details required' });
    }
    
    const result = {
      cc: cc,
      month: month,
      year: year,
      cvv: cvv,
      status: Math.random() > 0.5 ? 'Live' : 'Die',
      brand: cc.startsWith('4') ? 'Visa' : cc.startsWith('5') ? 'Mastercard' : 'Unknown',
      bank: 'Unknown Bank',
      country: 'US',
      response: Math.random() > 0.5 ? 'Approved' : 'Declined'
    };
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/skchecker', async (req, res) => {
  try {
    const { sk } = req.body;
    
    if (!sk) {
      return res.status(400).json({ error: 'Stripe Key required' });
    }
    
    const result = {
      sk: sk,
      status: Math.random() > 0.5 ? 'Live' : 'Die',
      type: sk.startsWith('sk_live') ? 'Live Key' : 'Test Key',
      balance: `$${Math.floor(Math.random() * 10000)}`,
      currency: 'USD',
      country: 'US'
    };
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/generator/cc', (req, res) => {
  try {
    const { type = 'visa', amount = 1 } = req.body;
    
    const cards = [];
    for (let i = 0; i < amount; i++) {
      const card = generateCreditCard(type);
      cards.push(card);
    }
    
    res.json({ success: true, cards });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/generator/ssn', (req, res) => {
  try {
    const { amount = 1 } = req.body;
    
    const ssns = [];
    for (let i = 0; i < amount; i++) {
      const ssn = generateSSN();
      ssns.push(ssn);
    }
    
    res.json({ success: true, ssns });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/account/fb', (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    
    const result = {
      email: email,
      password: password,
      status: 'Cracked',
      name: 'Facebook User',
      id: Math.floor(Math.random() * 1000000000000),
      token: generateRandomString(32)
    };
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tools/account/ig', (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    
    const result = {
      username: username,
      password: password,
      status: 'Cracked',
      name: 'Instagram User',
      id: Math.floor(Math.random() * 100000000),
      followers: Math.floor(Math.random() * 10000),
      token: generateRandomString(32)
    };
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/exploits/sql', (req, res) => {
  const exploits = [
    {
      name: 'SQL Injection Cheat Sheet',
      payload: "' OR '1'='1",
      description: 'Basic SQL injection payload'
    },
    {
      name: 'Union Based SQLi',
      payload: "' UNION SELECT 1,2,3,4,5--",
      description: 'Union based SQL injection'
    },
    {
      name: 'Blind SQLi',
      payload: "' AND 1=1--",
      description: 'Blind SQL injection'
    }
  ];
  
  res.json(exploits);
});

router.get('/exploits/xss', (req, res) => {
  const exploits = [
    {
      name: 'Basic XSS',
      payload: '<script>alert("XSS")</script>',
      description: 'Basic cross-site scripting'
    },
    {
      name: 'Image XSS',
      payload: '<img src=x onerror=alert("XSS")>',
      description: 'Image based XSS'
    },
    {
      name: 'URL XSS',
      payload: 'javascript:alert("XSS")',
      description: 'JavaScript URL XSS'
    }
  ];
  
  res.json(exploits);
});

router.get('/wordlists', (req, res) => {
  const wordlists = [
    {
      name: 'Common Passwords',
      count: 10000,
      type: 'password'
    },
    {
      name: 'Usernames',
      count: 5000,
      type: 'username'
    },
    {
      name: 'Directory List',
      count: 20000,
      type: 'directory'
    }
  ];
  
  res.json(wordlists);
});

const generateCreditCard = (type) => {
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
    cvv: Math.floor(Math.random() * 900) + 100,
    type: type.toUpperCase()
  };
};

const generateSSN = () => {
  const area = Math.floor(Math.random() * 900) + 100;
  const group = Math.floor(Math.random() * 90) + 10;
  const serial = Math.floor(Math.random() * 9000) + 1000;
  
  return `${area}-${group}-${serial}`;
};

const generateRandomString = (length) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

module.exports = router;