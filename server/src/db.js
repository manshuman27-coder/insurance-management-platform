const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

function defaultDB() {
  return {
    users: [],       // { id, name, email, password (salt:hash), role }
    customers: [],   // { id, userId, name, dob, phone, address, email }
    policies: [],    // { id, customerId, policyType, policyNumber, premiumAmount, startDate, endDate, status }
    claims: [],      // { id, policyId, claimAmount, reason, status, submissionDate, documentIds:[], verifiedBy, decisionReason }
    payments: [],    // { id, policyId, paymentDate, amount, paymentStatus, dueDate }
    documents: [],   // { id, customerId, fileName, filePath, uploadedAt }
    seq: { users: 0, customers: 0, policies: 0, claims: 0, payments: 0, documents: 0 }
  };
}

let db;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load() {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    db = defaultDB();
    save();
  } else {
    db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  }
  return db;
}

function save() {
  ensureDataDir();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function nextId(collection) {
  db.seq[collection] += 1;
  save();
  return db.seq[collection];
}

module.exports = {
  load,
  save,
  nextId,
  get data() {
    return db;
  }
};
