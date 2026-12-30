ToyStore_Nhom7/
├── database.sql               # Script tạo CSDL MySQL (XAMPP / phpMyAdmin)
├── backend/                   # API Node.js + Express.js + MySQL
│   ├── package.json
│   ├── .env                   # Cấu hình DB_HOST, DB_USER, DB_NAME, PORT=3000, JWT_SECRET
│   ├── db.js                  # Pool kết nối mysql2
│   ├── seed.js                # Tạo tài khoản mẫu mã hóa bcryptjs + dữ liệu mẫu
│   ├── server.js              # Entry point máy chủ Express (cổng 3000)
│   ├── middleware/auth.js     # Xác thực JWT và phân quyền admin
│   └── routes/                # auth, categories, products, orders
└── frontend/                  # Giao diện ReactJS + Vite + CSS (cổng 5173)
    ├── package.json
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/apiClient.js   # Hỗ trợ song song chế độ Demo (localStorage) & API thật
        ├── data/mockData.js   # Dữ liệu đồ chơi mẫu bám sát Figma báo cáo
        ├── components/        # Logo, Header, Icons, ToyIllustration, Toast
        └── pages/             # Trang chủ, Chi tiết SP, Đăng nhập, Đăng ký, Giỏ hàng, Đơn hàng, Yêu thích & Admin
```

## Cách chạy nhanh trong VS Code 

Mở thư mục `ToyStore_Nhom7` bằng **VS Code**, mở Terminal (`Ctrl + ~`), gõ:

```bash
cd frontend
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.


## Cách chạy đầy đủ Frontend + Backend + MySQL (XAMPP)

### Bước 1: Tạo cơ sở dữ liệu
1. Mở **XAMPP Control Panel** -> nhấn **Start** ở dòng **MySQL** (và Apache để mở phpMyAdmin).
2. Truy cập `http://localhost/phpmyadmin`, tạo cơ sở dữ liệu tên **`toystore_db`** (bảng mã `utf8mb4_unicode_ci`).
3. Chọn tab **Import** -> chọn file `database.sql` trong thư mục dự án -> nhấn **Go**.

### Bước 2: Chạy Backend
Mở một Terminal mới trong VS Code:

```bash
cd backend
npm install
npm run seed
npm start
```

Backend sẽ chạy tại `http://localhost:3000`. Kiểm tra nhanh: `http://localhost:3000/api/health`.

### Bước 3: Chuyển Frontend sang gọi API thật
Có 2 cách:
- **Cách 1 (trên giao diện):** Đăng nhập Admin -> vào mục **Cài đặt** -> chọn **Chế độ Backend API (`http://localhost:3000`)** -> nhấn **Lưu cấu hình**.
- **Cách 2 (trong code):** Mở `frontend/src/api/apiClient.js`, đổi `DEFAULT_USE_MOCK = false`.

## Tài khoản dùng thử

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị viên (Admin) | `admin@toystore.vn` | `123456` |
| Khách hàng | `huyen@toystore.vn` | `123456` |

## Phân công chức năng (Nhóm 7)
1. **Nguyễn Văn Đạt (23010519):** Đăng ký, đăng nhập và phân quyền (`POST /api/auth/register`, `POST /api/auth/login`).
2. **Vũ Minh Quang (23010202):** Xem danh sách, tìm kiếm và lọc sản phẩm (`GET /api/products`, `GET /api/products/:id`).
3. **Đàm Tuấn Vũ (23010609):** Thêm danh mục và sản phẩm đồ chơi (`POST /api/categories`, `POST /api/products`).
4. **Vũ Văn Dũng (24108309):** Sửa, xóa sản phẩm đồ chơi (`PUT /api/products/:id`, `DELETE /api/products/:id`).
5. **Trần Thị Thanh Huyền (24100447):** Giỏ hàng, đặt hàng và theo dõi/cập nhật đơn hàng (`POST /api/orders`, `GET /api/orders`, `PUT /api/orders/:id`).
