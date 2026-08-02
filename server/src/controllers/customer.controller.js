const db = require('../db');
const { ok, created, fail } = require('../utils/response');

function scopeToOwnCustomer(req) {
  // customers may only see their own record
  if (req.user.role !== 'customer') return null;
  return db.data.customers.find((c) => c.userId === req.user.id) || null;
}

function createCustomer(req, res) {
  const { name, dob, phone, address, email } = req.body || {};
  if (!name || !email) return fail(res, 400, 'name and email are required');
  const customer = {
    id: db.nextId('customers'),
    userId: null,
    name,
    dob: dob || null,
    phone: phone || null,
    address: address || null,
    email
  };
  db.data.customers.push(customer);
  db.save();
  created(res, customer);
}

function listCustomers(req, res) {
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    return ok(res, own ? [own] : []);
  }

  let results = db.data.customers;
  const { q, page = '1', limit = '10' } = req.query || {};
  if (q) {
    const needle = q.toLowerCase();
    results = results.filter(
      (c) =>
        c.name.toLowerCase().includes(needle) ||
        c.email.toLowerCase().includes(needle) ||
        (c.phone || '').includes(needle)
    );
  }
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, parseInt(limit, 10) || 10);
  const start = (pageNum - 1) * limitNum;
  const paginated = results.slice(start, start + limitNum);
  ok(res, { total: results.length, page: pageNum, limit: limitNum, items: paginated });
}

function getCustomer(req, res) {
  const id = Number(req.params.id);
  const customer = db.data.customers.find((c) => c.id === id);
  if (!customer) return fail(res, 404, 'Customer not found');
  if (req.user.role === 'customer' && customer.userId !== req.user.id) {
    return fail(res, 403, 'Forbidden');
  }
  ok(res, customer);
}

function updateCustomer(req, res) {
  const id = Number(req.params.id);
  const customer = db.data.customers.find((c) => c.id === id);
  if (!customer) return fail(res, 404, 'Customer not found');
  if (req.user.role === 'customer' && customer.userId !== req.user.id) {
    return fail(res, 403, 'Forbidden');
  }
  const { name, dob, phone, address, email } = req.body || {};
  if (name !== undefined) customer.name = name;
  if (dob !== undefined) customer.dob = dob;
  if (phone !== undefined) customer.phone = phone;
  if (address !== undefined) customer.address = address;
  if (email !== undefined) customer.email = email;
  db.save();
  ok(res, customer);
}

function customerHistory(req, res) {
  const id = Number(req.params.id);
  const customer = db.data.customers.find((c) => c.id === id);
  if (!customer) return fail(res, 404, 'Customer not found');
  if (req.user.role === 'customer' && customer.userId !== req.user.id) {
    return fail(res, 403, 'Forbidden');
  }
  const policies = db.data.policies.filter((p) => p.customerId === id);
  const policyIds = policies.map((p) => p.id);
  const claims = db.data.claims.filter((c) => policyIds.includes(c.policyId));
  const payments = db.data.payments.filter((p) => policyIds.includes(p.policyId));
  const documents = db.data.documents.filter((d) => d.customerId === id);
  ok(res, { customer, policies, claims, payments, documents });
}

module.exports = { createCustomer, listCustomers, getCustomer, updateCustomer, customerHistory, scopeToOwnCustomer };
