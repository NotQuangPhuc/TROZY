create database TROZY
use TROZY

-- Bảng nguoi_dung --
CREATE TABLE nguoi_dung (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) UNIQUE NOT NULL,
    so_dien_thoai VARCHAR(15) UNIQUE NOT NULL,
    mat_khau VARCHAR(255) NOT NULL,
    ho_ten VARCHAR(100),
    anh_dai_dien VARCHAR(255),
    vai_tro ENUM('quan_tri', 'chu_nha', 'nguoi_thue') DEFAULT 'nguoi_thue',
    da_xac_thuc BOOLEAN DEFAULT FALSE,
    trang_thai ENUM('hoat_dong', 'ngung_hoat_dong', 'bi_khoa') DEFAULT 'hoat_dong',
    ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
-- dữ liệu mẫu --
-- 1. TÀI KHOẢN ADMIN (Quản trị viên)
INSERT INTO nguoi_dung (
    email, 
    so_dien_thoai, 
    mat_khau, 
    ho_ten, 
    vai_tro, 
    da_xac_thuc, 
    trang_thai
) VALUES (
    'admin@phongtro123.com', 
    '0900000001', 
    '$2b$10$8KJhPq.vZQZqZqZqZqZqZuO8wZqZqZqZqZqZqZqZqZqZqZqZqZq.', 
    'Nguyễn Văn Admin', 
    'quan_tri', 
    TRUE, 
    'hoat_dong'
);

-- 2. TÀI KHOẢN CHỦ NHÀ (Landlord) - Đã xác thực
INSERT INTO nguoi_dung (
    email, 
    so_dien_thoai, 
    mat_khau, 
    ho_ten, 
    anh_dai_dien,
    vai_tro, 
    da_xac_thuc, 
    trang_thai
) VALUES (
    'landlord@test.com', 
    '0900000002', 
    '$2b$10$8KJhPq.vZQZqZqZqZqZqZuO8wZqZqZqZqZqZqZqZqZqZqZqZqZq.', 
    'Trần Thị Chủ Nhà', 
    'https://via.placeholder.com/150?text=Landlord',
    'chu_nha', 
    TRUE, 
    'hoat_dong'
);

-- 3. TÀI KHOẢN NGƯỜI THUÊ (Renter) - Mặc định
INSERT INTO nguoi_dung (
    email, 
    so_dien_thoai, 
    mat_khau, 
    ho_ten, 
    vai_tro, 
    da_xac_thuc, 
    trang_thai
) VALUES (
    'user@test.com', 
    '0900000003', 
    '$2b$10$8KJhPq.vZQZqZqZqZqZqZuO8wZqZqZqZqZqZqZqZqZqZqZqZqZq.', 
    'Lê Văn Người Thuê', 
    'nguoi_thue', 
    FALSE, 
    'hoat_dong'
);

-- Bảng tinh_thanh --
CREATE TABLE tinh_thanh (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ten VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    hien_thi BOOLEAN DEFAULT TRUE
);

-- Bảng quan_huyen --
CREATE TABLE quan_huyen (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tinh_id INT NOT NULL,
    ten VARCHAR(100) NOT NULL,
    FOREIGN KEY (tinh_id) REFERENCES tinh_thanh(id)
);

-- Bảng tin_dang (Bảng chính - BĐS)--
CREATE TABLE tin_dang (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nguoi_dung_id INT NOT NULL,
    tinh_id INT NOT NULL,
    quan_huyen_id INT NOT NULL,
    
    tieu_de VARCHAR(255) NOT NULL,
    mo_ta TEXT,
    
    gia DECIMAL(15,2) NOT NULL,
    don_vi_gia ENUM('trieu', 'ty') DEFAULT 'trieu',
    
    dien_tich DECIMAL(10,2) NOT NULL,
    
    dia_chi_chi_tiet VARCHAR(255),
    
    -- Tiện ích cơ bản
    co_may_lanh BOOLEAN DEFAULT FALSE,
    co_may_nong_lanh BOOLEAN DEFAULT FALSE,
    co_giuong BOOLEAN DEFAULT FALSE,
    co_tu_quan_ao BOOLEAN DEFAULT FALSE,
    co_ban_ghe BOOLEAN DEFAULT FALSE,
    co_tu_lanh BOOLEAN DEFAULT FALSE,
    co_may_giat BOOLEAN DEFAULT FALSE,
    co_wifi BOOLEAN DEFAULT TRUE,
    co_cho_de_xe BOOLEAN DEFAULT TRUE,
    co_thang_may BOOLEAN DEFAULT FALSE,
    co_ban_cong BOOLEAN DEFAULT FALSE,
    da_noi_that BOOLEAN DEFAULT FALSE,
    
    -- Trạng thái
    trang_thai ENUM('cho_duyet', 'da_duyet', 'het_han', 'da_cho_thue', 'tam_an') DEFAULT 'cho_duyet',
    la_tin_noi_bat BOOLEAN DEFAULT FALSE,
    da_xac_thuc BOOLEAN DEFAULT FALSE,
    co_video BOOLEAN DEFAULT FALSE,
    
    -- Thống kê
    luot_xem INT DEFAULT 0,
    luot_luu INT DEFAULT 0,
    luot_lien_he INT DEFAULT 0,
    
    ngay_dang TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ngay_het_han DATETIME,
    ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id) ON DELETE CASCADE,
    FOREIGN KEY (tinh_id) REFERENCES tinh_thanh(id),
    FOREIGN KEY (quan_huyen_id) REFERENCES quan_huyen(id)
);

-- Bảng anh_tin_dang --
CREATE TABLE anh_tin_dang (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tin_dang_id INT NOT NULL,
    duong_dan_anh VARCHAR(255) NOT NULL,
    thu_tu INT DEFAULT 0,
    la_anh_dai_dien BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (tin_dang_id) REFERENCES tin_dang(id) ON DELETE CASCADE
);

-- Bảng tien_ich --
CREATE TABLE tien_ich (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ten VARCHAR(100) NOT NULL,
    icon VARCHAR(50)
);

-- Dữ liệu mẫu
INSERT INTO tien_ich (ten, icon) VALUES
('Máy lạnh', 'ac'),
('Máy nóng lạnh', 'water-heater'),
('Giường', 'bed'),
('Tủ quần áo', 'wardrobe'),
('Bàn ghế', 'desk'),
('Tủ lạnh', 'fridge'),
('Máy giặt', 'washer'),
('Wifi', 'wifi'),
('Chỗ để xe', 'parking'),
('Thang máy', 'elevator'),
('Ban công', 'balcony');

-- Bảng tin_da_luu --
CREATE TABLE tin_da_luu (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nguoi_dung_id INT NOT NULL,
    tin_dang_id INT NOT NULL,
    ngay_luu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id) ON DELETE CASCADE,
    FOREIGN KEY (tin_dang_id) REFERENCES tin_dang(id) ON DELETE CASCADE,
    UNIQUE KEY unique_luu (nguoi_dung_id, tin_dang_id)
);

-- bảng lien_he --
CREATE TABLE lien_he (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tin_dang_id INT NOT NULL,
    nguoi_dung_id INT,
    ten_nguoi_lien_he VARCHAR(100),
    so_dien_thoai VARCHAR(15),
    email VARCHAR(100),
    noi_dung TEXT,
    trang_thai ENUM('moi', 'da_lien_lac', 'hoan_thanh', 'huy') DEFAULT 'moi',
    ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tin_dang_id) REFERENCES tin_dang(id) ON DELETE CASCADE,
    FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id) ON DELETE SET NULL
);

--  Bảng bai_viet --
CREATE TABLE bai_viet (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tieu_de VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    tom_tat TEXT,
    noi_dung LONGTEXT,
    anh_dai_dien VARCHAR(255),
    luot_xem INT DEFAULT 0,
    trang_thai ENUM('nhap', 'da_dang', 'luu_tru') DEFAULT 'nhap',
    ngay_dang TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

--  Bảng goi_dich_vu --
CREATE TABLE goi_dich_vu (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ten_goi VARCHAR(100) NOT NULL,
    mo_ta TEXT,
    gia DECIMAL(15,2) NOT NULL,
    so_ngay_su_dung INT NOT NULL,
    so_tin_toi_da INT,
    la_tin_noi_bat BOOLEAN DEFAULT FALSE,
    hien_thi BOOLEAN DEFAULT TRUE
);

-- Bảng goi_da_mua  --
CREATE TABLE goi_da_mua (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nguoi_dung_id INT NOT NULL,
    goi_id INT NOT NULL,
    ngay_bat_dau DATETIME NOT NULL,
    ngay_ket_thuc DATETIME NOT NULL,
    trang_thai ENUM('hoat_dong', 'het_han', 'huy') DEFAULT 'hoat_dong',
    phuong_thuc_thanh_toan ENUM('chuyen_khoan', 'tien_mat', 'momo', 'zalopay') DEFAULT 'chuyen_khoan',
    trang_thai_thanh_toan ENUM('cho_thanh_toan', 'da_thanh_toan', 'that_bai') DEFAULT 'cho_thanh_toan',
    ma_giao_dich VARCHAR(100),
    tong_tien DECIMAL(15,2),
    ngay_mua TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nguoi_dung_id) REFERENCES nguoi_dung(id),
    FOREIGN KEY (goi_id) REFERENCES goi_dich_vu(id)
);

ALTER TABLE goi_da_mua 
MODIFY trang_thai ENUM('cho_thanh_toan', 'hoat_dong', 'het_han', 'huy') DEFAULT 'cho_thanh_toan',
MODIFY ngay_bat_dau DATETIME NULL,
MODIFY ngay_ket_thuc DATETIME NULL;