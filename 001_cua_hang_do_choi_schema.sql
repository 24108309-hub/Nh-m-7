-- Schema khoi tao cho he thong quan ly web ban hang do choi (MySQL 8+)

CREATE TABLE IF NOT EXISTS nguoi_dung (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ho_ten VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    so_dien_thoai VARCHAR(15) NULL,
    mat_khau_bam VARCHAR(255) NOT NULL,
    vai_tro ENUM('QUAN_TRI', 'NHAN_VIEN', 'KHACH_HANG') NOT NULL DEFAULT 'KHACH_HANG',
    dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ngay_cap_nhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_nguoi_dung_email (email),
    UNIQUE KEY uq_nguoi_dung_so_dien_thoai (so_dien_thoai),
    UNIQUE KEY uq_nguoi_dung_id_vai_tro (id, vai_tro),
    KEY idx_nguoi_dung_vai_tro_hoat_dong (vai_tro, dang_hoat_dong)
);

CREATE TABLE IF NOT EXISTS danh_muc (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    danh_muc_cha_id BIGINT UNSIGNED NULL,
    ten_danh_muc VARCHAR(100) NOT NULL,
    duong_dan VARCHAR(120) NOT NULL,
    -- NULL khi quan tri vien bo trong mo ta ngan cho danh muc
    mo_ta VARCHAR(255) NULL,
    dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ngay_cap_nhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_danh_muc_duong_dan (duong_dan),
    CONSTRAINT fk_danh_muc_cha
        FOREIGN KEY (danh_muc_cha_id) REFERENCES danh_muc(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    KEY idx_danh_muc_hoat_dong (dang_hoat_dong)
);

CREATE TABLE IF NOT EXISTS san_pham (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    danh_muc_id BIGINT UNSIGNED NOT NULL,
    ma_sku VARCHAR(64) NOT NULL,
    ten_san_pham VARCHAR(150) NOT NULL,
    -- NULL khi quan tri vien bo trong mo ta cho san pham do choi
    mo_ta VARCHAR(500) NULL,
    gia_ban BIGINT UNSIGNED NOT NULL,
    so_luong_ton INT UNSIGNED NOT NULL DEFAULT 0,
    do_tuoi_toi_thieu_thang SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    thuong_hieu VARCHAR(100) NULL,
    dang_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ngay_cap_nhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_san_pham_ma_sku (ma_sku),
    CONSTRAINT chk_san_pham_gia_duong CHECK (gia_ban > 0),
    CONSTRAINT fk_san_pham_danh_muc
        FOREIGN KEY (danh_muc_id) REFERENCES danh_muc(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    KEY idx_san_pham_danh_muc_hoat_dong (danh_muc_id, dang_hoat_dong),
    KEY idx_san_pham_ten (ten_san_pham)
);

CREATE TABLE IF NOT EXISTS cau_hinh_cua_hang (
    id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
    ten_cua_hang VARCHAR(120) NOT NULL DEFAULT 'ToyStore',
    gio_mo_cskh TIME NOT NULL,
    gio_dong_cskh TIME NOT NULL,
    ngay_lam_viec SET('T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN') NOT NULL,
    phi_van_chuyen BIGINT UNSIGNED NOT NULL DEFAULT 30000,
    nguong_mien_ship BIGINT UNSIGNED NOT NULL DEFAULT 500000,
    gioi_han_huy_don_phut INT UNSIGNED NOT NULL DEFAULT 60,
    ngay_cap_nhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_cau_hinh_cua_hang_singleton CHECK (id = 1),
    CONSTRAINT chk_cau_hinh_cua_hang_gio CHECK (gio_dong_cskh > gio_mo_cskh)
);

CREATE TABLE IF NOT EXISTS ngay_nghi_giao_hang (
    ngay_nghi DATE PRIMARY KEY,
    ly_do VARCHAR(255) NOT NULL,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS don_hang (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ma_don_hang VARCHAR(32) NOT NULL,
    -- NULL khi khach vang lai dat hang chua gan tai khoan
    khach_hang_id BIGINT UNSIGNED NULL,
    ten_nguoi_nhan VARCHAR(100) NOT NULL,
    sdt_nguoi_nhan VARCHAR(15) NOT NULL,
    dia_chi_giao VARCHAR(255) NOT NULL,
    -- NULL khi khach khong nhap ghi chu giao hang
    ghi_chu VARCHAR(255) NULL,
    nguoi_xu_ly_id BIGINT UNSIGNED NULL,
    vai_tro_nguoi_xu_ly ENUM('QUAN_TRI', 'NHAN_VIEN', 'KHACH_HANG') NULL,
    tam_tinh BIGINT UNSIGNED NOT NULL,
    phi_van_chuyen BIGINT UNSIGNED NOT NULL DEFAULT 0,
    tong_tien BIGINT UNSIGNED
        GENERATED ALWAYS AS (tam_tinh + phi_van_chuyen) STORED NOT NULL,
    phuong_thuc_thanh_toan ENUM('COD', 'CHUYEN_KHOAN', 'VI_DIEN_TU') NOT NULL DEFAULT 'COD',
    trang_thai ENUM('CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_DONG_GOI', 'DANG_GIAO', 'HOAN_TAT', 'DA_HUY') NOT NULL DEFAULT 'CHO_XAC_NHAN',
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ngay_cap_nhat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_don_hang_ma (ma_don_hang),
    CONSTRAINT chk_don_hang_vai_tro_xu_ly CHECK (
        vai_tro_nguoi_xu_ly IS NULL OR vai_tro_nguoi_xu_ly IN ('QUAN_TRI', 'NHAN_VIEN')
    ),
    CONSTRAINT fk_don_hang_khach_hang
        FOREIGN KEY (khach_hang_id) REFERENCES nguoi_dung(id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_don_hang_nguoi_xu_ly
        FOREIGN KEY (nguoi_xu_ly_id, vai_tro_nguoi_xu_ly) REFERENCES nguoi_dung(id, vai_tro)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    KEY idx_don_hang_trang_thai_ngay (trang_thai, ngay_tao),
    KEY idx_don_hang_sdt_trang_thai (sdt_nguoi_nhan, trang_thai),
    KEY idx_don_hang_khach_trang_thai (khach_hang_id, trang_thai)
);

CREATE TABLE IF NOT EXISTS chi_tiet_don_hang (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    don_hang_id BIGINT UNSIGNED NOT NULL,
    san_pham_id BIGINT UNSIGNED NOT NULL,
    -- Luu anh chup thong tin tai thoi diem dat de lich su don khong doi khi sua san pham
    ma_sku_san_pham VARCHAR(64) NOT NULL,
    ten_san_pham VARCHAR(150) NOT NULL,
    don_gia BIGINT UNSIGNED NOT NULL,
    so_luong SMALLINT UNSIGNED NOT NULL,
    thanh_tien BIGINT UNSIGNED
        GENERATED ALWAYS AS (don_gia * so_luong) STORED NOT NULL,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_chi_tiet_don_hang_so_luong_duong CHECK (so_luong > 0),
    CONSTRAINT fk_chi_tiet_don_hang_don
        FOREIGN KEY (don_hang_id) REFERENCES don_hang(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_chi_tiet_don_hang_san_pham
        FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    KEY idx_chi_tiet_don_hang_don (don_hang_id),
    KEY idx_chi_tiet_don_hang_san_pham (san_pham_id)
);

CREATE TABLE IF NOT EXISTS phien_dang_nhap (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ma_token_bam CHAR(64) NOT NULL,
    nguoi_dung_id BIGINT UNSIGNED NOT NULL,
    het_han_luc DATETIME NOT NULL,
    -- NULL khi phien con hieu luc; gan thoi diem khi dang xuat
    da_huy_luc DATETIME NULL,
    ngay_tao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_phien_dang_nhap_token (ma_token_bam),
    KEY idx_phien_dang_nhap_nguoi_dung (nguoi_dung_id),
    KEY idx_phien_dang_nhap_het_han (het_han_luc),
    CONSTRAINT fk_phien_dang_nhap_nguoi_dung
        FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id)
        ON DELETE CASCADE
);
