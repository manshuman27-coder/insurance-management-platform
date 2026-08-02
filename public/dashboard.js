const API = '/api';
const token = localStorage.getItem('imp_token');
const user = JSON.parse(localStorage.getItem('imp_user') || 'null');

if (!token || !user) {
  window.location.href = '/index.html';
}

const isStaff = user.role === 'admin' || user.role === 'agent';
const isAdmin = user.role === 'admin';

function logout() {
  localStorage.removeItem('imp_token');
  localStorage.removeItem('imp_user');
  window.location.href = '/index.html';
}

async function api(path, options = {}) {
  const headers = options.headers || {};
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({ success: false, message: 'Invalid server response' }));
  if (res.status === 401) { logout(); throw new Error('Session expired'); }
  if (!res.ok || !json.success) throw new Error(json.message || 'Request failed');
  return json.data;
}

function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function badge(status) {
  return `<span class="badge ${esc(status)}">${esc(status)}</span>`;
}

function alertErr(err) {
  alert(err.message || String(err));
}

// ---------------- Nav & panel switching ----------------

document.getElementById('roleBadge').textContent = user.role;
if (isAdmin) document.getElementById('navStaff').style.display = 'block';
if (!isStaff) {
  // customers cannot create raw customer profiles or arbitrary policies
  document.getElementById('customerCreateCard').style.display = 'none';
  document.getElementById('policyCreateCard').style.display = 'none';
  document.getElementById('premiumCreateCard').style.display = 'none';
  document.getElementById('premiumScheduleCard').style.display = 'none';
}

const loaders = {
  overview: loadOverview,
  customers: loadCustomers,
  policies: loadPolicies,
  claims: loadClaims,
  premiums: loadPremiums,
  documents: loadDocuments,
  staff: () => {}
};

document.getElementById('navButtons').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-panel]');
  if (!btn) return;
  document.querySelectorAll('#navButtons button').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  const panel = btn.dataset.panel;
  document.getElementById(`panel-${panel}`).classList.add('active');
  loaders[panel] && loaders[panel]();
});

if (!isStaff) {
  // hide reports-only overview stats gracefully — customers get a lighter overview
}

// ---------------- Overview ----------------

async function loadOverview() {
  const el = document.getElementById('overviewContent');
  el.innerHTML = '<p class="empty">Loading…</p>';
  if (!isStaff) {
    try {
      const policies = await api('/policies');
      const claims = await api('/claims');
      el.innerHTML = `
        <div class="stat-grid">
          <div class="stat-box"><div class="num">${policies.length}</div><div class="label">My Policies</div></div>
          <div class="stat-box"><div class="num">${claims.length}</div><div class="label">My Claims</div></div>
        </div>
        <p class="empty">Use the sidebar to manage your policies, claims, premiums and documents.</p>`;
    } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
    return;
  }
  try {
    const s = await api('/reports/summary');
    el.innerHTML = `
      <div class="stat-grid">
        <div class="stat-box"><div class="num">${s.activePolicies}</div><div class="label">Active Policies</div></div>
        <div class="stat-box"><div class="num">${s.expiredPolicies}</div><div class="label">Expired Policies</div></div>
        <div class="stat-box"><div class="num">${s.cancelledPolicies}</div><div class="label">Cancelled Policies</div></div>
        <div class="stat-box"><div class="num">${s.claimStats.total}</div><div class="label">Total Claims</div></div>
        <div class="stat-box"><div class="num">${s.claimStats.approved}</div><div class="label">Claims Approved</div></div>
        <div class="stat-box"><div class="num">${s.claimStats.rejected}</div><div class="label">Claims Rejected</div></div>
        <div class="stat-box"><div class="num">₹${s.premiumCollected}</div><div class="label">Premium Collected</div></div>
        <div class="stat-box"><div class="num">${s.customerGrowth.totalCustomers}</div><div class="label">Total Customers</div></div>
      </div>
      <div class="card"><h3>Monthly Premium Collection</h3>
        ${Object.keys(s.monthlyPremiumCollection).length
          ? `<table><thead><tr><th>Month</th><th>Amount</th></tr></thead><tbody>
             ${Object.entries(s.monthlyPremiumCollection).map(([m, amt]) => `<tr><td>${esc(m)}</td><td>₹${esc(amt)}</td></tr>`).join('')}
             </tbody></table>`
          : '<p class="empty">No payments recorded yet.</p>'}
      </div>`;
  } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
}

// ---------------- Customers ----------------

async function submitCustomer(e) {
  e.preventDefault();
  try {
    await api('/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('custName').value,
        email: document.getElementById('custEmail').value,
        phone: document.getElementById('custPhone').value,
        dob: document.getElementById('custDob').value,
        address: document.getElementById('custAddress').value
      })
    });
    document.getElementById('customerForm').reset();
    loadCustomers();
  } catch (err) { alertErr(err); }
}

async function loadCustomers() {
  const el = document.getElementById('customersTable');
  el.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const q = document.getElementById('custSearch') ? document.getElementById('custSearch').value : '';
    const data = await api(`/customers${isStaff ? `?q=${encodeURIComponent(q)}&limit=50` : ''}`);
    const items = isStaff ? data.items : data;
    if (!items.length) return (el.innerHTML = '<p class="empty">No customers found.</p>');
    el.innerHTML = `<table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Address</th></tr></thead><tbody>
      ${items.map((c) => `<tr><td>${c.id}</td><td>${esc(c.name)}</td><td>${esc(c.email)}</td><td>${esc(c.phone) || '—'}</td><td>${esc(c.address) || '—'}</td></tr>`).join('')}
      </tbody></table>`;
  } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
}

// ---------------- Policies ----------------

async function submitPolicy(e) {
  e.preventDefault();
  try {
    await api('/policies', {
      method: 'POST',
      body: JSON.stringify({
        customerId: document.getElementById('polCustomerId').value,
        policyType: document.getElementById('polType').value,
        premiumAmount: document.getElementById('polPremium').value,
        startDate: document.getElementById('polStart').value,
        endDate: document.getElementById('polEnd').value
      })
    });
    loadPolicies();
  } catch (err) { alertErr(err); }
}

async function loadPolicies() {
  const el = document.getElementById('policiesTable');
  el.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const items = await api('/policies');
    if (!items.length) return (el.innerHTML = '<p class="empty">No policies yet.</p>');
    el.innerHTML = `<table><thead><tr><th>ID</th><th>Customer</th><th>Type</th><th>Number</th><th>Premium</th><th>Start</th><th>End</th><th>Status</th>${isStaff ? '<th>Actions</th>' : ''}</tr></thead><tbody>
      ${items.map((p) => `<tr>
        <td>${p.id}</td><td>${p.customerId}</td><td>${esc(p.policyType)}</td><td>${esc(p.policyNumber)}</td>
        <td>₹${esc(p.premiumAmount)}</td><td>${esc(p.startDate)}</td><td>${esc(p.endDate)}</td><td>${badge(p.status)}</td>
        ${isStaff ? `<td>
          <button class="btn secondary small" onclick="renewPolicy(${p.id})">Renew</button>
          <button class="btn danger small" onclick="cancelPolicy(${p.id})">Cancel</button>
        </td>` : ''}
      </tr>`).join('')}
      </tbody></table>`;
  } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
}

async function renewPolicy(id) {
  const newEndDate = prompt('New end date (YYYY-MM-DD):');
  if (!newEndDate) return;
  try {
    await api(`/policies/${id}/renew`, { method: 'PUT', body: JSON.stringify({ newEndDate }) });
    loadPolicies();
  } catch (err) { alertErr(err); }
}

async function cancelPolicy(id) {
  if (!confirm('Cancel this policy?')) return;
  try {
    await api(`/policies/${id}/cancel`, { method: 'PUT' });
    loadPolicies();
  } catch (err) { alertErr(err); }
}

// ---------------- Claims ----------------

async function submitClaim(e) {
  e.preventDefault();
  try {
    await api('/claims', {
      method: 'POST',
      body: JSON.stringify({
        policyId: document.getElementById('claimPolicyId').value,
        claimAmount: document.getElementById('claimAmount').value,
        reason: document.getElementById('claimReason').value
      })
    });
    loadClaims();
  } catch (err) { alertErr(err); }
}

async function loadClaims() {
  const el = document.getElementById('claimsTable');
  el.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const items = await api('/claims');
    if (!items.length) return (el.innerHTML = '<p class="empty">No claims yet.</p>');
    el.innerHTML = `<table><thead><tr><th>ID</th><th>Policy</th><th>Amount</th><th>Reason</th><th>Status</th><th>Submitted</th>${isStaff ? '<th>Actions</th>' : ''}</tr></thead><tbody>
      ${items.map((c) => `<tr>
        <td>${c.id}</td><td>${c.policyId}</td><td>₹${esc(c.claimAmount)}</td><td>${esc(c.reason)}</td>
        <td>${badge(c.status)}</td><td>${new Date(c.submissionDate).toLocaleDateString()}</td>
        ${isStaff ? `<td>
          ${c.status === 'submitted' ? `<button class="btn secondary small" onclick="verifyClaim(${c.id})">Verify</button>` : ''}
          ${c.status === 'under_review' || c.status === 'submitted' ? `
            <button class="btn small" style="background:#1e7e34" onclick="decideClaim(${c.id},'approved')">Approve</button>
            <button class="btn danger small" onclick="decideClaim(${c.id},'rejected')">Reject</button>` : ''}
        </td>` : ''}
      </tr>`).join('')}
      </tbody></table>`;
  } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
}

async function verifyClaim(id) {
  try { await api(`/claims/${id}/verify`, { method: 'PUT' }); loadClaims(); } catch (err) { alertErr(err); }
}

async function decideClaim(id, decision) {
  const reason = prompt(`Reason for ${decision}:`) || '';
  try {
    await api(`/claims/${id}/decision`, { method: 'PUT', body: JSON.stringify({ decision, reason }) });
    loadClaims();
  } catch (err) { alertErr(err); }
}

// ---------------- Premiums ----------------

async function submitPremium(e) {
  e.preventDefault();
  try {
    await api('/premiums', {
      method: 'POST',
      body: JSON.stringify({
        policyId: document.getElementById('premPolicyId').value,
        amount: document.getElementById('premAmount').value
      })
    });
    loadPremiums();
  } catch (err) { alertErr(err); }
}

async function submitSchedule(e) {
  e.preventDefault();
  try {
    await api('/premiums/schedule', {
      method: 'POST',
      body: JSON.stringify({
        policyId: document.getElementById('schedPolicyId').value,
        amount: document.getElementById('schedAmount').value,
        dueDate: document.getElementById('schedDue').value
      })
    });
    loadPremiums();
  } catch (err) { alertErr(err); }
}

async function loadPremiums() {
  const el = document.getElementById('premiumsTable');
  el.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const items = await api('/premiums');
    if (!items.length) return (el.innerHTML = '<p class="empty">No payments yet.</p>');
    el.innerHTML = `<table><thead><tr><th>ID</th><th>Policy</th><th>Amount</th><th>Due Date</th><th>Paid On</th><th>Status</th>${isStaff ? '<th>Actions</th>' : ''}</tr></thead><tbody>
      ${items.map((p) => `<tr>
        <td>${p.id}</td><td>${p.policyId}</td><td>₹${esc(p.amount)}</td><td>${esc(p.dueDate) || '—'}</td>
        <td>${p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : '—'}</td><td>${badge(p.paymentStatus)}</td>
        ${isStaff ? `<td>${p.paymentStatus !== 'paid' ? `<button class="btn secondary small" onclick="markPaid(${p.id})">Mark Paid</button>` : ''}</td>` : ''}
      </tr>`).join('')}
      </tbody></table>`;
  } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
}

async function markPaid(id) {
  try { await api(`/premiums/${id}/mark-paid`, { method: 'PUT' }); loadPremiums(); } catch (err) { alertErr(err); }
}

// ---------------- Documents ----------------

async function submitDocument(e) {
  e.preventDefault();
  const fileInput = document.getElementById('docFile');
  if (!fileInput.files.length) return alert('Choose a file first');
  const fd = new FormData();
  fd.append('customerId', document.getElementById('docCustomerId').value);
  fd.append('file', fileInput.files[0]);
  try {
    await api('/documents', { method: 'POST', body: fd });
    fileInput.value = '';
    loadDocuments();
  } catch (err) { alertErr(err); }
}

async function loadDocuments() {
  const el = document.getElementById('documentsTable');
  el.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const items = await api('/documents');
    if (!items.length) return (el.innerHTML = '<p class="empty">No documents uploaded yet.</p>');
    el.innerHTML = `<table><thead><tr><th>ID</th><th>Customer</th><th>File Name</th><th>Uploaded</th><th>Actions</th></tr></thead><tbody>
      ${items.map((d) => `<tr>
        <td>${d.id}</td><td>${d.customerId}</td><td>${esc(d.fileName)}</td><td>${new Date(d.uploadedAt).toLocaleString()}</td>
        <td><button class="btn secondary small" onclick="downloadDocument(${d.id})">Download</button></td>
      </tr>`).join('')}
      </tbody></table>`;
  } catch (err) { el.innerHTML = `<p class="empty">${esc(err.message)}</p>`; }
}

async function downloadDocument(id) {
  try {
    const res = await fetch(`${API}/documents/${id}/download`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="([^"]+)"/);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = match ? match[1] : `document-${id}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (err) { alertErr(err); }
}

// ---------------- Staff (admin) ----------------

async function submitStaff(e) {
  e.preventDefault();
  try {
    await api('/auth/staff', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('staffName').value,
        email: document.getElementById('staffEmail').value,
        password: document.getElementById('staffPassword').value,
        role: document.getElementById('staffRole').value
      })
    });
    alert('Staff account created.');
    document.getElementById('staffName').value = '';
    document.getElementById('staffEmail').value = '';
    document.getElementById('staffPassword').value = '';
  } catch (err) { alertErr(err); }
}

// ---------------- Init ----------------

loadOverview();
