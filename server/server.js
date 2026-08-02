const { createServer } = require('./src/app');
const db = require('./src/db');
const { hashPassword } = require('./src/utils/auth');

const PORT = process.env.PORT || 4000;

function seedAdmin() {
  db.load();
  const data = db.data;
  if (!data.users.find((u) => u.role === 'admin')) {
    const admin = {
      id: db.nextId('users'),
      name: 'System Admin',
      email: 'admin@insure.com',
      password: hashPassword('admin123'),
      role: 'admin'
    };
    data.users.push(admin);
    db.save();
    console.log('Seeded default admin -> email: admin@insure.com  password: admin123');
  }
}

seedAdmin();
const server = createServer();
server.listen(PORT, () => {
  console.log(`Insurance Management Platform API running at http://localhost:${PORT}`);
});
