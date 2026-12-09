const express = require('express');
const router  = express.Router();
const fs      = require('fs');
const path    = require('path');
const { verifyToken } = require('../middleware/authMiddleware');
const { getChain, getChainStats, validateChain } = require('../services/blockchain');

const LOGS_PATH = path.join(__dirname, '../data/access_logs.json');

// Access logs
router.get('/', verifyToken, (req, res) => {
  try {
    const logs = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf-8'));
    res.json({ success: true, logs });
  } catch { res.json({ success: true, logs: [] }); }
});

// Blockchain chain
router.get('/blockchain', verifyToken, (req, res) => {
  const chain      = getChain(100);
  const stats      = getChainStats();
  const validation = validateChain();
  res.json({ success: true, chain, stats, validation });
});

module.exports = router;
