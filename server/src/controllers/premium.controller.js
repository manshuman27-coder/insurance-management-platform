const db = require('../db');
const { ok, created, fail } = require('../utils/response');
const { scopeToOwnCustomer } = require('./customer.controller');

function recordPayment(req, res) {
  const { policyId, amount, dueDate } = req.body || {};
  if (!policyId || !amount) return fail(res, 400, 'policyId and amount are required');
  const policy = db.data.policies.find((p) => p.id === Number(policyId));
  if (!policy) return fail(res, 404, 'Policy not found');

  const payment = {
    id: db.nextId('payments'),
    policyId: Number(policyId),
    paymentDate: new Date().toISOString(),
    amount: Number(amount),
    paymentStatus: 'paid',
    dueDate: dueDate || null
  };
  db.data.payments.push(payment);
  db.save();
  created(res, payment);
}

function schedulePayment(req, res) {
  // record a payment that is due but not yet paid (for overdue tracking demo)
  const { policyId, amount, dueDate } = req.body || {};
  if (!policyId || !amount || !dueDate) return fail(res, 400, 'policyId, amount and dueDate are required');
  const policy = db.data.policies.find((p) => p.id === Number(policyId));
  if (!policy) return fail(res, 404, 'Policy not found');

  const payment = {
    id: db.nextId('payments'),
    policyId: Number(policyId),
    paymentDate: null,
    amount: Number(amount),
    paymentStatus: 'pending',
    dueDate
  };
  db.data.payments.push(payment);
  db.save();
  created(res, payment);
}

function computeStatus(payment) {
  if (payment.paymentStatus === 'paid') return 'paid';
  const today = new Date().toISOString().slice(0, 10);
  if (payment.dueDate && payment.dueDate < today) return 'overdue';
  return 'pending';
}

function listPayments(req, res) {
  let results = db.data.payments;
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    const myPolicyIds = own ? db.data.policies.filter((p) => p.customerId === own.id).map((p) => p.id) : [];
    results = results.filter((p) => myPolicyIds.includes(p.policyId));
  } else if (req.query && req.query.policyId) {
    results = results.filter((p) => p.policyId === Number(req.query.policyId));
  }
  results = results.map((p) => ({ ...p, paymentStatus: computeStatus(p) }));
  ok(res, results);
}

function overduePayments(req, res) {
  const results = db.data.payments
    .map((p) => ({ ...p, paymentStatus: computeStatus(p) }))
    .filter((p) => p.paymentStatus === 'overdue');
  ok(res, results);
}

function markPaid(req, res) {
  const id = Number(req.params.id);
  const payment = db.data.payments.find((p) => p.id === id);
  if (!payment) return fail(res, 404, 'Payment not found');
  payment.paymentStatus = 'paid';
  payment.paymentDate = new Date().toISOString();
  db.save();
  ok(res, payment);
}

module.exports = { recordPayment, schedulePayment, listPayments, overduePayments, markPaid };
