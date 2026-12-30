CREATE DATABASE IF NOT EXISTS toystore_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE toystore_db;

-- Bảng 2.10: users
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ho_ten VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  mat_khau VARCHAR(255) NOT NULL,
  vai_tro VARCHAR(20) NOT NULL DEFAULT 'khach_hang'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng 2.11: categories (bổ sung slug để khớp Figma Hình 2.2)
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten_danh_muc VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) DEFAULT NULL,
  mo_ta TEXT DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng 2.12: products (bổ sung ban_chay & moi để khớp Figma Hình 2.4 & 2.5)
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten_san_pham VARCHAR(150) NOT NULL,
  category_id INT NOT NULL,
  gia DECIMAL(12,0) NOT NULL,
  so_luong_ton INT NOT NULL DEFAULT 0,
  hinh_anh VARCHAR(255) DEFAULT NULL,
  mo_ta TEXT DEFAULT NULL,
  ban_chay TINYINT(1) NOT NULL DEFAULT 0,
  moi TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng 2.13: orders
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tong_tien DECIMAL(12,0) NOT NULL,
  dia_chi_giao VARCHAR(255) NOT NULL,
  trang_thai VARCHAR(30) NOT NULL DEFAULT 'cho_xac_nhan',
  ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng 2.14: order_items
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  so_luong INT NOT NULL,
  don_gia DECIMAL(12,0) NOT NULL,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- Dữ liệu mẫu danh mục (khớp Hình 2.2)
-- Lưu ý: Chạy lệnh `npm run seed` trong thư mục backend/
-- để tự động chèn tài khoản admin & khách hàng với mật khẩu
-- đã băm thật bằng bcryptjs (123456) và danh sách đồ chơi mẫu.
-- ==========================================================
INSERT IGNORE INTO categories (id, ten_danh_muc, slug, mo_ta) VALUES
  (1, 'Gấu bông', 'gau-bong', 'Gấu bông siêu mịn màng, an toàn cho bé'),
  (2, 'Ô Tô Điều khiển', 'o-to-dieu-khien', 'Ô tô điều khiển từ xa siêu tốc độ'),
  (3, 'Đồ chơi lắp ráp', 'do-choi-lap-rap', 'Xếp hình sáng tạo giúp phát triển tư duy'),
  (4, 'Đồ chơi trí tuệ', 'do-choi-tri-tue', 'Rubik, ghép hình, rèn luyện logic');

INSERT IGNORE INTO products (id, ten_san_pham, category_id, gia, so_luong_ton, hinh_anh, mo_ta, ban_chay, moi) VALUES
  (1, 'Ô tô điều khiển', 2, 10000, 6, 'preset:yellow-car', 'Mẫu ô tô vàng bánh xanh lá đáng yêu, dễ điều khiển, chất liệu nhựa ABS an toàn không góc cạnh dành cho bé từ 2 tuổi.', 1, 1),
  (2, 'Gấu bông Teddy Kem', 1, 225000, 14, 'preset:teddy-bear', 'Gấu bông Teddy lông xoắn siêu mềm mịn, nhồi bông gòn PP đàn hồi tốt, không xù lông khi giặt.', 1, 0),
  (3, 'Xe đua RC Turbo Đỏ', 2, 420000, 8, 'preset:rc-racer', 'Xe đua điều khiển sóng 2.4GHz tầm xa 40m, pin sạc USB dùng liên tục 45 phút, vượt địa hình mượt mà.', 1, 1),
  (4, 'Bộ lắp ráp Thành phố 320 mảnh', 3, 560000, 10, 'preset:blocks', 'Bộ khối lắp ráp đa màu sắc tương thích tiêu chuẩn quốc tế, kèm sách hướng dẫn 5 mô hình sáng tạo.', 0, 1),
  (5, 'Thỏ bông tai dài pastel', 1, 165000, 18, 'preset:bunny', 'Thỏ nhồi bông tai dài phong cách Hàn Quốc, màu hồng phấn dễ thương, thích hợp làm quà sinh nhật.', 0, 1),
  (6, 'Rubik 3x3 tốc độ', 4, 89000, 30, 'preset:rubik', 'Rubik xoay trơn mượt, chống kẹt góc, tích hợp nam châm nhẹ hỗ trợ luyện tốc độ và tăng khả năng tập trung.', 1, 0),
  (7, 'Robot lập trình Mini Bot', 4, 650000, 5, 'preset:robot', 'Robot thông minh có đèn LED, cảm biến tránh vật cản và chế độ nhảy theo nhạc vui nhộn.', 1, 1),
  (8, 'Xe tải công trình mô hình', 2, 290000, 12, 'preset:truck', 'Mô hình xe ben công trình tỷ lệ 1:24 có thùng nâng hạ linh hoạt, đèn còi sống động.', 0, 0);
