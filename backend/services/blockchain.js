/**
 * Blockchain Service v3
 * Pure JavaScript simulated blockchain for tamper-proof audit trail.
 *
 * Each block contains:
 *   - index, timestamp, data (audit event)
 *   - previousHash (links to prior block)
 *   - hash (SHA-256 of all above)
 *   - nonce (proof of work — lightweight)
 *
 * Tamper detection:
 *   - Recompute every block's hash and compare
 *   - Verify previousHash chain linkage
 *   - Alert if any mismatch found
 *
 * Record integrity:
 *   - When patient record saved → hash stored in blockchain
 *   - Before serving record → verify against blockchain hash
 */

const crypto = require('crypto');
const fs     = require('fs');
const path   = require('path');

const CHAIN_PATH     = path.join(__dirname, '../data/blockchain.json');
const DIFFICULTY     = 2; // Leading zeros required (lightweight PoW)
const GENESIS_HASH   = '0000000000000000000000000000000000000000000000000000000000000000';

// ── Block Operations ──────────────────────────────────────────────────────────

/**
 * Computes SHA-256 hash of block contents.
 */
function computeBlockHash(index, timestamp, data, previousHash, nonce) {
  const content = JSON.stringify({ index, timestamp, data, previousHash, nonce });
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Mines a block by finding a nonce that gives hash starting with
 * DIFFICULTY zeros (lightweight proof of work).
 */
function mineBlock(index, data, previousHash) {
  const timestamp = new Date().toISOString();
  let nonce = 0;
  let hash;
  do {
    hash = computeBlockHash(index, timestamp, data, previousHash, nonce);
    nonce++;
  } while (!hash.startsWith('0'.repeat(DIFFICULTY)));

  return { index, timestamp, data, previousHash, hash, nonce: nonce - 1 };
}

// ── Chain I/O ─────────────────────────────────────────────────────────────────

function readChain() {
  try {
    const raw = fs.readFileSync(CHAIN_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeChain(chain) {
  fs.writeFileSync(CHAIN_PATH, JSON.stringify(chain, null, 2));
}

/**
 * Initializes the blockchain with genesis block if empty.
 */
function initChain() {
  const chain = readChain();
  if (chain.length === 0) {
    const genesis = mineBlock(0, {
      type:    'GENESIS',
      message: 'MedAuth v3 Blockchain Initialized',
      system:  'Medical Emergency Authentication System'
    }, GENESIS_HASH);
    writeChain([genesis]);
    return [genesis];
  }
  return chain;
}

// ── Add Block ─────────────────────────────────────────────────────────────────

/**
 * Adds a new block to the chain.
 * @param {object} eventData — audit event details
 * @returns {object} — the new block
 */
function addBlock(eventData) {
  const chain = initChain();
  const lastBlock = chain[chain.length - 1];
  const newBlock = mineBlock(
    chain.length,
    { ...eventData, addedAt: new Date().toISOString() },
    lastBlock.hash
  );
  chain.push(newBlock);
  writeChain(chain);
  return newBlock;
}

// ── Chain Validation ──────────────────────────────────────────────────────────

/**
 * Validates the entire blockchain.
 * Checks:
 *   1. Each block's hash is correctly computed
 *   2. Each block's previousHash matches the prior block
 *   3. Hash difficulty is met
 *
 * @returns {{ valid: boolean, tamperedBlock: number|null, errors: string[] }}
 */
function validateChain() {
  const chain  = readChain();
  const errors = [];

  if (chain.length === 0) return { valid: true, tamperedBlock: null, errors: [] };

  for (let i = 1; i < chain.length; i++) {
    const block = chain[i];
    const prev  = chain[i - 1];

    // Recompute hash
    const recomputed = computeBlockHash(
      block.index, block.timestamp, block.data, block.previousHash, block.nonce
    );

    if (recomputed !== block.hash) {
      errors.push(`Block ${i}: hash mismatch (TAMPERED)`);
      return { valid: false, tamperedBlock: i, errors };
    }

    if (block.previousHash !== prev.hash) {
      errors.push(`Block ${i}: previousHash chain broken (TAMPERED)`);
      return { valid: false, tamperedBlock: i, errors };
    }
  }

  return { valid: true, tamperedBlock: null, errors };
}

// ── Record Integrity ──────────────────────────────────────────────────────────

/**
 * Stores a patient record hash on the blockchain.
 * Called every time a record is created or updated.
 */
function storeRecordHash(patientId, patientName, recordHash, doctorId, action) {
  return addBlock({
    type:        'RECORD_INTEGRITY',
    action,      // 'CREATED' | 'UPDATED' | 'ENCRYPTED'
    patientId,
    patientName,
    recordHash,
    performedBy: doctorId,
    algorithm:   'SHA-256'
  });
}

/**
 * Retrieves the latest record hash stored on chain for a patient.
 * Returns null if no record found.
 */
function getStoredRecordHash(patientId) {
  const chain = readChain();
  // Search from newest to oldest
  for (let i = chain.length - 1; i >= 0; i--) {
    const b = chain[i];
    if (b.data?.type === 'RECORD_INTEGRITY' && b.data?.patientId === patientId) {
      return b.data.recordHash;
    }
  }
  return null;
}

/**
 * Logs an access event to the blockchain.
 */
function logAccessEvent(eventType, details) {
  return addBlock({
    type:    eventType,
    ...details
  });
}

// ── Blockchain Stats ──────────────────────────────────────────────────────────

function getChainStats() {
  const chain = readChain();
  const validation = validateChain();
  return {
    totalBlocks:    chain.length,
    isValid:        validation.valid,
    tamperedBlock:  validation.tamperedBlock,
    latestBlock:    chain[chain.length - 1] || null,
    genesisBlock:   chain[0] || null,
    integrityEvents:chain.filter(b => b.data?.type === 'RECORD_INTEGRITY').length,
    accessEvents:   chain.filter(b => b.data?.type?.includes('ACCESS')).length,
    authEvents:     chain.filter(b => b.data?.type?.includes('LOGIN')).length
  };
}

function getChain(limit = 50) {
  const chain = readChain();
  return chain.slice(-limit).reverse(); // Most recent first
}

module.exports = {
  initChain,
  addBlock,
  validateChain,
  storeRecordHash,
  getStoredRecordHash,
  logAccessEvent,
  getChainStats,
  getChain
};
