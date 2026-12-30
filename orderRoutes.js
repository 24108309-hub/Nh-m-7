const express = require('express');
const pool = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_STATUS = ['cho_xac_nhan', 'dang_giao', 'hoan_thanh', 'da_huy'];

// GET /api/orders (Admin xem tất cả, Khách hàng xem đơn của mình)
router.get('/', authenticateToken, async (req, res) => {
  try {
    let ordersQuery = `
      SELECT o.*, u.ho_ten AS khach_hang, u.email AS email_khach
      FROM orders o
      JOIN users u ON o.user_id = u.id
    `;
    const params = [];

    if (req.user.vai_tro !== 'admin') {
      ordersQuery += ' WHERE o.user_id = ?';
      params.push(req.user.id);
    }
    ordersQuery += ' ORDER BY o.ngay_tao DESC';

    const [orders] = await pool.query(ordersQuery, params);
    if (orders.length === 0) return res.json([]);

    const orderIds = orders.map((o) => o.id);
    const [items] = await pool.query(
      `SELECT oi.*, p.ten_san_pham, p.hinh_anh
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id IN (?)`,
      [orderIds]
    );

    const itemsByOrder = {};
    for (const item of items) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push({
        ...item,
        so_luong: Number(item.so_luong),
        don_gia: Number(item.don_gia),
      });
    }

    const result = orders.map((o) => ({
      ...o,
      tong_tien: Number(o.tong_tien),
      items: itemsByOrder[o.id] || [],
    }));

    return res.json(result);
  } catch (err) {
    console.error('GET /orders error:', err);
    return res.status(500).json({ message: 'Không thể tải danh sách đơn hàng.' });
  }
});

// POST /api/orders (Khách hàng đặt hàng)
router.post('/', authenticateToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { items, dia_chi_giao } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      conn.release();
      return res.status(400).json({ message: 'Giỏ hàng đang trống.' });
    }
    if (!dia_chi_giao || !String(dia_chi_giao).trim()) {
      conn.release();
      return res.status(400).json({ message: 'Vui lòng nhập địa chỉ giao hàng.' });
    }

    await conn.beginTransaction();

    let total = 0;
    const verifiedItems = [];

    for (const it of items) {
      const productId = Number(it.product_id);
      const qty = Number(it.so_luong);
      if (!productId || qty <= 0) {
        throw { status: 400, message: 'Dữ liệu sản phẩm trong giỏ không hợp lệ.' };
      }
      const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]);
      if (rows.length === 0) {
        throw { status: 404, message: `Sản phẩm #${productId} không còn tồn tại.` };
      }
      const product = rows[0];
      if (product.so_luong_ton < qty) {
        throw { status: 400, message: `Sản phẩm "${product.ten_san_pham}" chỉ còn ${product.so_luong_ton} trong kho.` };
      }
      const unitPrice = Number(product.gia);
      total += unitPrice * qty;
      verifiedItems.push({ product_id: productId, so_luong: qty, don_gia: unitPrice });

      await conn.query('UPDATE products SET so_luong_ton = so_luong_ton - ? WHERE id = ?', [qty, productId]);
    }

    const [orderRes] = await conn.query(
      'INSERT INTO orders (user_id, tong_tien, dia_chi_giao, trang_thai) VALUES (?, ?, ?, ?)',
      [req.user.id, total, String(dia_chi_giao).trim(), 'cho_xac_nhan']
    );
    const orderId = orderRes.insertId;

    for (const vi of verifiedItems) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, so_luong, don_gia) VALUES (?, ?, ?, ?)',
        [orderId, vi.product_id, vi.so_luong, vi.don_gia]
      );
    }

    await conn.commit();
    conn.release();
    return res.status(201).json({
      id: orderId,
      user_id: req.user.id,
      tong_tien: total,
      dia_chi_giao: String(dia_chi_giao).trim(),
      trang_thai: 'cho_xac_nhan',
      message: 'Đặt hàng thành công!',
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    if (err.status) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error('POST /orders error:', err);
    return res.status(500).json({ message: 'Lỗi máy chủ khi đặt hàng.' });
  }
});

// PUT /api/orders/:id (Admin cập nhật trạng thái)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { trang_thai } = req.body || {};
    if (!ALLOWED_STATUS.includes(trang_thai)) {
      return res.status(400).json({ message: 'Trạng thái đơn hàng không hợp lệ.' });
    }
    const [result] = await pool.query('UPDATE orders SET trang_thai = ? WHERE id = ?', [trang_thai, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
    }
    return res.json({ id, trang_thai, message: 'Cập nhật trạng thái thành công.' });
  } catch (err) {
    console.error('PUT /orders/:id error:', err);
    return res.status(500).json({ message: 'Lỗi khi cập nhật trạng thái đơn hàng.' });
  }
});

module.exports = router;
