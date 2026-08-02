const { Router } = require('../router');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

const authController = require('../controllers/auth.controller');
const customerController = require('../controllers/customer.controller');
const policyController = require('../controllers/policy.controller');
const claimController = require('../controllers/claim.controller');
const premiumController = require('../controllers/premium.controller');
const documentController = require('../controllers/document.controller');
const reportController = require('../controllers/report.controller');

const router = new Router();

// ---- Health ----
router.get('/api/health', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ success: true, message: 'API is running' }));
});

// ---- Auth ----
router.post('/api/auth/register', authController.register);
router.post('/api/auth/login', authController.login);
router.get('/api/auth/me', requireAuth, authController.me);
router.post('/api/auth/staff', requireAuth, requireRole('admin'), authController.createStaff);

// ---- Customers ----
router.post('/api/customers', requireAuth, requireRole('admin', 'agent'), customerController.createCustomer);
router.get('/api/customers', requireAuth, customerController.listCustomers);
router.get('/api/customers/:id', requireAuth, customerController.getCustomer);
router.put('/api/customers/:id', requireAuth, requireRole('admin', 'agent', 'customer'), customerController.updateCustomer);
router.get('/api/customers/:id/history', requireAuth, customerController.customerHistory);

// ---- Policies ----
router.post('/api/policies', requireAuth, requireRole('admin', 'agent'), policyController.createPolicy);
router.get('/api/policies', requireAuth, policyController.listPolicies);
router.get('/api/policies/:id', requireAuth, policyController.getPolicy);
router.put('/api/policies/:id/renew', requireAuth, requireRole('admin', 'agent'), policyController.renewPolicy);
router.put('/api/policies/:id/cancel', requireAuth, requireRole('admin', 'agent', 'customer'), policyController.cancelPolicy);

// ---- Claims ----
router.post('/api/claims', requireAuth, requireRole('customer', 'admin', 'agent'), claimController.submitClaim);
router.get('/api/claims', requireAuth, claimController.listClaims);
router.get('/api/claims/:id', requireAuth, claimController.getClaim);
router.put('/api/claims/:id/verify', requireAuth, requireRole('admin', 'agent'), claimController.verifyClaim);
router.put('/api/claims/:id/decision', requireAuth, requireRole('admin', 'agent'), claimController.decideClaim);

// ---- Premiums ----
router.post('/api/premiums', requireAuth, requireRole('admin', 'agent'), premiumController.recordPayment);
router.post('/api/premiums/schedule', requireAuth, requireRole('admin', 'agent'), premiumController.schedulePayment);
router.get('/api/premiums', requireAuth, premiumController.listPayments);
router.get('/api/premiums/overdue', requireAuth, requireRole('admin', 'agent'), premiumController.overduePayments);
router.put('/api/premiums/:id/mark-paid', requireAuth, requireRole('admin', 'agent'), premiumController.markPaid);

// ---- Documents ----
router.post('/api/documents', requireAuth, documentController.uploadDocument);
router.get('/api/documents', requireAuth, documentController.listDocuments);
router.get('/api/documents/:id/download', requireAuth, documentController.downloadDocument);

// ---- Reports (admin) ----
router.get('/api/reports/summary', requireAuth, requireRole('admin', 'agent'), reportController.summary);

module.exports = router;
