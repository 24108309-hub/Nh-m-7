const express = require('express');
const pool = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toSlug(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.ten_danh_muc, c.slug, c.mo_ta,
             COUNT(p.id) AS so_san_pham
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.id ASC
    `);
    const data = rows.map((r) => ({
      ...r,
      slug: r.slug || toSlug(r.ten_danh_muc),
      so_san_pham: Number(r.so_san_pham || 0),
    }));
    return res.json(data);
  } catch (err) {
    console.error('GET /categories error:', err);
    return res.status(500).json({ message: 'Không thể tải danh sách danh mục.' });
  }
});

// POST /api/categories (Admin)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { ten_danh_muc, slug, mo_ta } = req.body || {};
    if (!ten_danh_muc || !String(ten_danh_muc).trim()) {
      return res.status(400).json({ message: 'Tên danh mục không được để trống.' });
    }
    const cleanName = String(ten_danh_muc).trim();
    const cleanSlug = slug && String(slug).trim() ? toSlug(slug) : toSlug(cleanName);

    const [result] = await pool.query(
      'INSERT INTO categories (ten_danh_muc, slug, mo_ta) VALUES (?, ?, ?)',
      [cleanName, cleanSlug, mo_ta || '']
    );
    return res.status(201).json({
      id: result.insertId,
      ten_danh_muc: cleanName,
      slug: cleanSlug,
      mo_ta: mo_ta || '',
      so_san_pham: 0,
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Tên danh mục đã tồn tại.' });
    }
    console.error('POST /categories error:', err);
    return res.status(500).json({ message: 'Lỗi khi thêm danh mục.' });
  }
});

// PUT /api/categories/:id (Admin)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { ten_danh_muc, slug, mo_ta } = req.body || {};
    if (!ten_danh_muc || !String(ten_danh_muc).trim()) {
      return res.status(400).json({ message: 'Tên danh mục không được để trống.' });
    }
    const cleanName = String(ten_danh_muc).trim();
    const cleanSlug = slug && String(slug).trim() ? toSlug(slug) : toSlug(cleanName);

    const [result] = await pool.query(
      'UPDATE categories SET ten_danh_muc = ?, slug = ?, mo_ta = ? WHERE id = ?',
      [cleanName, cleanSlug, mo_ta || '', id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục.' });
    }
    return res.json({ id, ten_danh_muc: cleanName, slug: cleanSlug, mo_ta: mo_ta || '' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Tên danh mục bị trùng.' });
    }
    console.error('PUT /categories error:', err);
    return res.status(500).json({ message: 'Lỗi khi cập nhật danh mục.' });
  }
});

// DELETE /api/categories/:id (Admin)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [products] = await pool.query('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?', [id]);
    if (Number(products[0].cnt) > 0) {
      return res.status(400).json({
        message: 'Không thể xóa danh mục đang có sản phẩm. Hãy xóa hoặc chuyển sản phẩm sang danh mục khác trước.',
      });
    }
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục.' });
    }
    return res.json({ message: 'Đã xóa danh mục thành công.' });
  } catch (err) {
    console.error('DELETE /categories error:', err);
    return res.status(500).json({ message: 'Lỗi khi xóa danh mục.' });
  }
});

module.exports = router;
