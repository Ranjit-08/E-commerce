
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

router.post('/signup', async (req, res) => {
  const { name, email, password, role, phone, storeName, upiId, bankAccount, ifsc } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'name, email, password and role are required' });
  }

  if (!['USER', 'VENDOR'].includes(role)) {
    return res.status(400).json({ message: 'role must be USER or VENDOR' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await conn.query(
      'INSERT INTO users(name,email,password_hash,role,phone) VALUES (?,?,?,?,?)',
      [name, email.toLowerCase(), passwordHash, role, phone || null]
    );

    if (role === 'VENDOR') {
      await conn.query(
        'INSERT INTO vendor_profiles(user_id,store_name,upi_id,bank_account,ifsc) VALUES (?,?,?,?,?)',
        [result.insertId, storeName || `${name} Store`, upiId || null, bankAccount || null, ifsc || null]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Signup successful' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already exists' });
    res.status(500).json({ message: 'Signup failed', error: err.message });
  } finally {
    conn.release();
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.query('SELECT * FROM users WHERE email=?', [email?.toLowerCase()]);
  const user = rows[0];
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

module.exports = router;
