const express = require('express');
const fs = require('fs');
const path = require('path');
const pool = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// Lưu ảnh base64 thành file thực trong /uploads để vừa cột VARCHAR(255)
function persistImageIfBase64(hinhAnh) {
  if (!hinhAnh || typeof hinhAnh !== 'string') return '';
  if (!hinhAnh.startsWith('data:image/')) return hinhAnh;

  const match = hinhAnh.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,(.+)$/i);
  if (!match) return '';

  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  const fileName = `toy-${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, fileName), buffer);
  return `/uploads/${fileName}`;
}

function normalizeProduct(row) {
  return {
    ...row,
    gia: Number(row.gia),
    so_luong_ton: Number(row.so_luong_ton),
    ban_chay: Boolean(row.ban_chay),
    moi: Boolean(row.moi),
  };
}

// GET /api/products?search=...&categoryId=...
router.get('/', async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(p.ten_san_pham LIKE ? OR p.mo_ta LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (categoryId) {
      conditions.push('p.category_id = ?');
      params.push(categoryId);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT p.*, c.ten_danh_muc
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}
       ORDER BY p.id DESC`,
      params
    );

    return res.json(rows.map(normalizeProduct));
  } catch (err) {
    console.error('GET /products error:', err);
    return res.status(500).json({ message: 'Không thể tải danh sách sản phẩm.' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT p.*, c.ten_danh_muc
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    }
    return res.json(normalizeProduct(rows[0]));
  } catch (err) {
    console.error('GET /products/:id error:', err);
    return res.status(500).json({ message: 'Không thể tải chi tiết sản phẩm.' });
  }
});

// POST /api/products (Admin)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { ten_san_pham, category_id, gia, so_luong_ton, hinh_anh, mo_ta, ban_chay, moi } = req.body || {};

    if (!ten_san_pham || !category_id || gia === undefined) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tên sản phẩm, danh mục và giá bán.' });
    }

    const storedImage = persistImageIfBase64(hinh_anh) || 'preset:blocks';
    const [result] = await pool.query(
      `INSERT INTO products (ten_san_pham, category_id, gia, so_luong_ton, hinh_anh, mo_ta, ban_chay, moi)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(ten_san_pham).trim(),
        Number(category_id),
        Number(gia),
        Number(so_luong_ton || 0),
        storedImage,
        mo_ta || '',
        ban_chay ? 1 : 0,
        moi === false ? 0 : 1,
      ]
    );

    const [rows] = await pool.query(
      `SELECT p.*, c.ten_danh_muc FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?`,
      [result.insertId]
    );
    return res.status(201).json(normalizeProduct(rows[0]));
  } catch (err) {
    console.error('POST /products error:', err);
    return res.status(500).json({ message: 'Lỗi khi thêm sản phẩm.' });
  }
});

// PUT /api/products/:id (Admin)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { ten_san_pham, category_id, gia, so_luong_ton, hinh_anh, mo_ta, ban_chay, moi } = req.body || {};

    const [exists] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (exists.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm cần sửa.' });
    }

    const storedImage = hinh_anh ? persistImageIfBase64(hinh_anh) : exists[0].hinh_anh;

    await pool.query(
      `UPDATE products
       SET ten_san_pham = ?, category_id = ?, gia = ?, so_luong_ton = ?,
           hinh_anh = ?, mo_ta = ?, ban_chay = ?, moi = ?
       WHERE id = ?`,
      [
        ten_san_pham ? String(ten_san_pham).trim() : exists[0].ten_san_pham,
        category_id ? Number(category_id) : exists[0].category_id,
        gia !== undefined ? Number(gia) : exists[0].gia,
        so_luong_ton !== undefined ? Number(so_luong_ton) : exists[0].so_luong_ton,
        storedImage,
        mo_ta !== undefined ? mo_ta : exists[0].mo_ta,
        ban_chay !== undefined ? (ban_chay ? 1 : 0) : exists[0].ban_chay,
        moi !== undefined ? (moi ? 1 : 0) : exists[0].moi,
        id,
      ]
    );

    const [rows] = await pool.query(
      `SELECT p.*, c.ten_danh_muc FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?`,
      [id]
    );
    return res.json(normalizeProduct(rows[0]));
  } catch (err) {
    console.error('PUT /products/:id error:', err);
    return res.status(500).json({ message: 'Lỗi khi cập nhật sản phẩm.' });
  }
});

// DELETE /api/products/:id (Admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm cần xóa.' });
    }
    return res.json({ message: 'Đã xóa sản phẩm thành công.' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ message: 'Không thể xóa sản phẩm đã có trong đơn hàng.' });
    }
    console.error('DELETE /products/:id error:', err);
    return res.status(500).json({ message: 'Lỗi khi xóa sản phẩm.' });
  }
});

module.exports = router;
