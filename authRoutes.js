const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { ho_ten, email, mat_khau } = req.body || {};

    if (!ho_ten || !email || !mat_khau) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
    }
    if (String(mat_khau).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu cần tối thiểu 6 ký tự.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email này đã được đăng ký.' });
    }

    const hashedPassword = await bcrypt.hash(String(mat_khau), 10);
    const [result] = await pool.query(
      'INSERT INTO users (ho_ten, email, mat_khau, vai_tro) VALUES (?, ?, ?, ?)',
      [String(ho_ten).trim(), normalizedEmail, hashedPassword, 'khach_hang']
    );

    const user = {
      id: result.insertId,
      ho_ten: String(ho_ten).trim(),
      email: normalizedEmail,
      vai_tro: 'khach_hang',
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ message: 'Đăng ký thành công.', token, user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ khi đăng ký tài khoản.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, mat_khau } = req.body || {};
    if (!email || !mat_khau) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }

    const dbUser = rows[0];
    const isMatch = await bcrypt.compare(String(mat_khau), dbUser.mat_khau);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }

    const user = {
      id: dbUser.id,
      ho_ten: dbUser.ho_ten,
      email: dbUser.email,
      vai_tro: dbUser.vai_tro,
    };

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ message: 'Đăng nhập thành công.', token, user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ khi đăng nhập.' });
  }
});

module.exports = router;
