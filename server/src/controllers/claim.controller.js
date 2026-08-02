const db = require('../db');
const { ok, created, fail } = require('../utils/response');
const { scopeToOwnCustomer } = require('./customer.controller');

function submitClaim(req, res) {
  const { policyId, claimAmount, reason } = req.body || {};
  if (!policyId || !claimAmount || !reason) return fail(res, 400, 'policyId, claimAmount and reason are required');

  const policy = db.data.policies.find((p) => p.id === Number(policyId));
  if (!policy) return fail(res, 404, 'Policy not found');

  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    if (!own || policy.customerId !== own.id) return fail(res, 403, 'You can only claim against your own policy');
  }

  const claim = {
    id: db.nextId('claims'),
    policyId: Number(policyId),
    claimAmount: Number(claimAmount),
    reason,
    status: 'submitted', // submitted -> under_review -> approved/rejected
    submissionDate: new Date().toISOString(),
    documentIds: [],
    verifiedBy: null,
    decisionReason: null
  };
  db.data.claims.push(claim);
  db.save();
  created(res, claim);
}

function listClaims(req, res) {
  let results = db.data.claims;
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    const myPolicyIds = own ? db.data.policies.filter((p) => p.customerId === own.id).map((p) => p.id) : [];
    results = results.filter((c) => myPolicyIds.includes(c.policyId));
  } else if (req.query && req.query.policyId) {
    results = results.filter((c) => c.policyId === Number(req.query.policyId));
  }
  if (req.query && req.query.status) {
    results = results.filter((c) => c.status === req.query.status);
  }
  ok(res, results);
}

function getClaim(req, res) {
  const id = Number(req.params.id);
  const claim = db.data.claims.find((c) => c.id === id);
  if (!claim) return fail(res, 404, 'Claim not found');
  if (req.user.role === 'customer') {
    const own = scopeToOwnCustomer(req);
    const policy = db.data.policies.find((p) => p.id === claim.policyId);
    if (!own || !policy || policy.customerId !== own.id) return fail(res, 403, 'Forbidden');
  }
  ok(res, claim);
}

function verifyClaim(req, res) {
  const id = Number(req.params.id);
  const claim = db.data.claims.find((c) => c.id === id);
  if (!claim) return fail(res, 404, 'Claim not found');
  if (claim.status !== 'submitted') return fail(res, 400, `Claim already ${claim.status}`);
  claim.status = 'under_review';
  claim.verifiedBy = req.user.id;
  db.save();
  ok(res, claim);
}

function decideClaim(req, res) {
  const id = Number(req.params.id);
  const claim = db.data.claims.find((c) => c.id === id);
  if (!claim) return fail(res, 404, 'Claim not found');
  const { decision, reason } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) return fail(res, 400, 'decision must be approved or rejected');
  if (!['submitted', 'under_review'].includes(claim.status)) {
    return fail(res, 400, `Claim already ${claim.status}`);
  }
  claim.status = decision;
  claim.decisionReason = reason || null;
  claim.verifiedBy = claim.verifiedBy || req.user.id;
  db.save();
  ok(res, claim);
}

module.exports = { submitClaim, listClaims, getClaim, verifyClaim, decideClaim };
