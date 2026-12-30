const bcrypt = require('bcryptjs');
const pool = require('./db');

async function seed() {
  try {
    const adminHash = await bcrypt.hash('123456', 10);
    const userHash = await bcrypt.hash('123456', 10);

    await pool.query(
      `INSERT INTO users (ho_ten, email, mat_khau, vai_tro)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE ho_ten = VALUES(ho_ten), vai_tro = VALUES(vai_tro)`,
      ['Quản trị viên', 'admin@toystore.vn', adminHash, 'admin']
    );

    await pool.query(
      `INSERT INTO users (ho_ten, email, mat_khau, vai_tro)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE ho_ten = VALUES(ho_ten)`,
      ['Trần Thị Thanh Huyền', 'huyen@toystore.vn', userHash, 'khach_hang']
    );

    const [[huyen]] = await pool.query('SELECT id FROM users WHERE email = ?', ['huyen@toystore.vn']);
    const [[orderCnt]] = await pool.query('SELECT COUNT(*) AS cnt FROM orders');

    if (huyen && Number(orderCnt.cnt) === 0) {
      const [ord] = await pool.query(
        'INSERT INTO orders (user_id, tong_tien, dia_chi_giao, trang_thai) VALUES (?, ?, ?, ?)',
        [huyen.id, 245000, 'Số 10 Yên Nghĩa, Hà Đông, Hà Nội', 'cho_xac_nhan']
      );
      await pool.query(
        'INSERT INTO order_items (order_id, product_id, so_luong, don_gia) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
        [ord.insertId, 1, 2, 10000, ord.insertId, 2, 1, 225000]
      );
    }

    console.log('✅ Seed dữ liệu mẫu thành công!');
    console.log('   Admin:      admin@toystore.vn / 123456');
    console.log('   Khách hàng: huyen@toystore.vn / 123456');
    process.exit(0);
  } catch (err) {
    console.error('❌ Lỗi seed dữ liệu:', err.message);
    process.exit(1);
  }
}

seed();
