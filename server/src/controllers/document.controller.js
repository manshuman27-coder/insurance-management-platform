const fs = require('fs');
const path = require('path');
const db = require('../db');
const { ok, created, fail } = require('../utils/response');
const { scopeToOwnCustomer } = require('./customer.controller');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const ALLOWED_EXT = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function uploadDocument(req, res) {
  const { customerId } = req.body || {};
  if (!customerId) return fail(res, 400, 'customerId is required');

  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    if (!own || own.id !== Number(customerId)) return fail(res, 403, 'You can only upload documents for your own profile');
  }

  const customer = db.data.customers.find((c) => c.id === Number(customerId));
  if (!customer) return fail(res, 404, 'Customer not found');

  if (!req.files || req.files.length === 0) return fail(res, 400, 'No file uploaded (field name: file)');
  const file = req.files[0];

  const ext = path.extname(file.fileName || '').toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) {
    return fail(res, 400, `Unsupported file type. Allowed: ${ALLOWED_EXT.join(', ')}`);
  }
  if (file.buffer.length > MAX_SIZE) {
    return fail(res, 400, 'File exceeds 10MB limit');
  }

  ensureUploadDir();
  const storedName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const storedPath = path.join(UPLOAD_DIR, storedName);
  fs.writeFileSync(storedPath, file.buffer);

  const document = {
    id: db.nextId('documents'),
    customerId: Number(customerId),
    fileName: file.fileName,
    filePath: storedName,
    uploadedAt: new Date().toISOString()
  };
  db.data.documents.push(document);
  db.save();
  created(res, document);
}

function listDocuments(req, res) {
  let results = db.data.documents;
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    results = own ? results.filter((d) => d.customerId === own.id) : [];
  } else if (req.query && req.query.customerId) {
    results = results.filter((d) => d.customerId === Number(req.query.customerId));
  }
  ok(res, results);
}

function downloadDocument(req, res) {
  const id = Number(req.params.id);
  const document = db.data.documents.find((d) => d.id === id);
  if (!document) return fail(res, 404, 'Document not found');

  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    if (!own || document.customerId !== own.id) return fail(res, 403, 'Forbidden');
  }

  const filePath = path.join(UPLOAD_DIR, document.filePath);
  if (!fs.existsSync(filePath)) return fail(res, 404, 'File missing on server');

  const stream = fs.createReadStream(filePath);
  res.writeHead(200, {
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': `attachment; filename="${document.fileName}"`
  });
  stream.pipe(res);
}

module.exports = { uploadDocument, listDocuments, downloadDocument };
