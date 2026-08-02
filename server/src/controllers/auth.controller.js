const db = require('../db');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { ok, created, fail } = require('../utils/response');

const VALID_ROLES = ['admin', 'agent', 'customer'];

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

// Public self-registration — always creates a CUSTOMER account.
function register(req, res) {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return fail(res, 400, 'name, email and password are required');
  if (password.length < 6) return fail(res, 400, 'password must be at least 6 characters');

  const data = db.data;
  if (data.users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return fail(res, 409, 'An account with this email already exists');
  }

  const user = {
    id: db.nextId('users'),
    name,
    email,
    password: hashPassword(password),
    role: 'customer'
  };
  data.users.push(user);

  // Auto-create the linked customer profile
  const customer = {
    id: db.nextId('customers'),
    userId: user.id,
    name,
    dob: null,
    phone: null,
    address: null,
    email
  };
  data.customers.push(customer);
  db.save();

  const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
  created(res, { token, user: publicUser(user), customer });
}

// Admin-only — creates staff accounts (agent or admin).
function createStaff(req, res) {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || !role) return fail(res, 400, 'name, email, password and role are required');
  if (!['admin', 'agent'].includes(role)) return fail(res, 400, 'role must be admin or agent');

  const data = db.data;
  if (data.users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return fail(res, 409, 'An account with this email already exists');
  }

  const user = {
    id: db.nextId('users'),
    name,
    email,
    password: hashPassword(password),
    role
  };
  data.users.push(user);
  db.save();
  created(res, { user: publicUser(user) });
}

function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 400, 'email and password are required');

  const user = db.data.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user || !verifyPassword(password, user.password)) {
    return fail(res, 401, 'Invalid email or password');
  }

  const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
  ok(res, { token, user: publicUser(user) });
}

function me(req, res) {
  const user = db.data.users.find((u) => u.id === req.user.id);
  if (!user) return fail(res, 404, 'User not found');
  ok(res, publicUser(user));
}

module.exports = { register, createStaff, login, me, VALID_ROLES };
