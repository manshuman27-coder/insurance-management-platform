const db = require('../db');
const { ok, created, fail } = require('../utils/response');
const { scopeToOwnCustomer } = require('./customer.controller');

function genPolicyNumber() {
  return 'POL-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 1000);
}

function computeStatus(policy) {
  if (policy.status === 'cancelled') return 'cancelled';
  const today = new Date().toISOString().slice(0, 10);
  return policy.endDate < today ? 'expired' : 'active';
}

function createPolicy(req, res) {
  const { customerId, policyType, premiumAmount, startDate, endDate } = req.body || {};
  if (!customerId || !policyType || !premiumAmount || !startDate || !endDate) {
    return fail(res, 400, 'customerId, policyType, premiumAmount, startDate and endDate are required');
  }
  const customer = db.data.customers.find((c) => c.id === Number(customerId));
  if (!customer) return fail(res, 404, 'Customer not found');

  const policy = {
    id: db.nextId('policies'),
    customerId: Number(customerId),
    policyType,
    policyNumber: genPolicyNumber(),
    premiumAmount: Number(premiumAmount),
    startDate,
    endDate,
    status: 'active'
  };
  db.data.policies.push(policy);
  db.save();
  created(res, policy);
}

function listPolicies(req, res) {
  let results = db.data.policies;
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    results = own ? results.filter((p) => p.customerId === own.id) : [];
  } else if (req.query && req.query.customerId) {
    results = results.filter((p) => p.customerId === Number(req.query.customerId));
  }
  results = results.map((p) => ({ ...p, status: computeStatus(p) }));
  if (req.query && req.query.status) {
    results = results.filter((p) => p.status === req.query.status);
  }
  ok(res, results);
}

function getPolicy(req, res) {
  const id = Number(req.params.id);
  const policy = db.data.policies.find((p) => p.id === id);
  if (!policy) return fail(res, 404, 'Policy not found');
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    if (!own || policy.customerId !== own.id) return fail(res, 403, 'Forbidden');
  }
  ok(res, { ...policy, status: computeStatus(policy) });
}

function renewPolicy(req, res) {
  const id = Number(req.params.id);
  const policy = db.data.policies.find((p) => p.id === id);
  if (!policy) return fail(res, 404, 'Policy not found');
  const { newEndDate } = req.body || {};
  if (!newEndDate) return fail(res, 400, 'newEndDate is required');
  policy.endDate = newEndDate;
  policy.status = 'active';
  db.save();
  ok(res, policy);
}

function cancelPolicy(req, res) {
  const id = Number(req.params.id);
  const policy = db.data.policies.find((p) => p.id === id);
  if (!policy) return fail(res, 404, 'Policy not found');
  policy.status = 'cancelled';
  db.save();
  ok(res, policy);
}

module.exports = { createPolicy, listPolicies, getPolicy, renewPolicy, cancelPolicy, computeStatus };
