const db = require('../db');
const { ok } = require('../utils/response');
const { computeStatus: policyStatus } = require('./policy.controller');

function summary(req, res) {
  const data = db.data;
  const policiesWithStatus = data.policies.map((p) => ({ ...p, status: policyStatus(p) }));

  const activePolicies = policiesWithStatus.filter((p) => p.status === 'active').length;
  const expiredPolicies = policiesWithStatus.filter((p) => p.status === 'expired').length;
  const cancelledPolicies = policiesWithStatus.filter((p) => p.status === 'cancelled').length;

  const claimStats = {
    submitted: data.claims.filter((c) => c.status === 'submitted').length,
    under_review: data.claims.filter((c) => c.status === 'under_review').length,
    approved: data.claims.filter((c) => c.status === 'approved').length,
    rejected: data.claims.filter((c) => c.status === 'rejected').length,
    total: data.claims.length
  };

  const premiumCollected = data.payments
    .filter((p) => p.paymentStatus === 'paid')
    .reduce((sum, p) => sum + p.amount, 0);

  // customer growth by month (YYYY-MM) — based on customer id creation order proxy since we don't store createdAt;
  // we approximate using document/policy activity is unnecessary — customers array has no createdAt, so report total only.
  const customerGrowth = { totalCustomers: data.customers.length };

  const monthlyMap = {};
  data.payments
    .filter((p) => p.paymentStatus === 'paid' && p.paymentDate)
    .forEach((p) => {
      const month = p.paymentDate.slice(0, 7);
      monthlyMap[month] = (monthlyMap[month] || 0) + p.amount;
    });

  ok(res, {
    activePolicies,
    expiredPolicies,
    cancelledPolicies,
    totalPolicies: data.policies.length,
    claimStats,
    premiumCollected,
    customerGrowth,
    monthlyPremiumCollection: monthlyMap
  });
}

module.exports = { summary };
