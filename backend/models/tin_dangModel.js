const db = require("../common/db");

const TinDang = function(data) {
  this.id = data.id;
  this.nguoi_dung_id = data.nguoi_dung_id;
  this.tinh_id = data.tinh_id;
  this.quan_huyen_id = data.quan_huyen_id;
  this.tieu_de = data.tieu_de;
  this.mo_ta = data.mo_ta;
  this.gia = data.gia;
  this.don_vi_gia = data.don_vi_gia;
  this.dien_tich = data.dien_tich;
  this.dia_chi_chi_tiet = data.dia_chi_chi_tiet;
  this.co_may_lanh = data.co_may_lanh;
  this.co_may_nong_lanh = data.co_may_nong_lanh;
  this.co_giuong = data.co_giuong;
  this.co_tu_quan_ao = data.co_tu_quan_ao;
  this.co_ban_ghe = data.co_ban_ghe;
  this.co_tu_lanh = data.co_tu_lanh;
  this.co_may_giat = data.co_may_giat;
  this.co_wifi = data.co_wifi;
  this.co_cho_de_xe = data.co_cho_de_xe;
  this.co_thang_may = data.co_thang_may;
  this.co_ban_cong = data.co_ban_cong;
  this.da_noi_that = data.da_noi_that;
  this.trang_thai = data.trang_thai;
  this.la_tin_noi_bat = data.la_tin_noi_bat;
  this.da_xac_thuc = data.da_xac_thuc;
  this.co_video = data.co_video;
  this.luot_xem = data.luot_xem;
  this.luot_luu = data.luot_luu;
  this.luot_lien_he = data.luot_lien_he;
  this.ngay_dang = data.ngay_dang;
  this.ngay_het_han = data.ngay_het_han;
};

// Lấy danh sách tin (Hỗ trợ lọc, phân trang, JOIN bảng liên quan)
TinDang.getAll = (filters, page, limit, callback) => {
  let sql = `
    SELECT t.*, tt.ten as ten_tinh, qh.ten as ten_quan, 
           nd.ho_ten, nd.so_dien_thoai, nd.anh_dai_dien,
           COALESCE((
               SELECT gdv.id 
               FROM goi_da_mua gdm
               JOIN goi_dich_vu gdv ON gdm.goi_id = gdv.id
               WHERE gdm.nguoi_dung_id = t.nguoi_dung_id
                 AND gdm.trang_thai = 'hoat_dong'
                 AND gdm.ngay_ket_thuc >= NOW()
                 AND gdv.hien_thi = TRUE
               ORDER BY gdv.gia DESC 
               LIMIT 1
           ), 0) as goi_id
    FROM tin_dang t
    LEFT JOIN tinh_thanh tt ON t.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON t.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON t.nguoi_dung_id = nd.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.trang_thai) {
    sql += " AND t.trang_thai = ?";
    params.push(filters.trang_thai);
  } else {
    sql += " AND t.trang_thai = 'da_duyet'";
  }
  if (filters.tinh_id) { sql += " AND t.tinh_id = ?"; params.push(filters.tinh_id); }
  if (filters.quan_huyen_id) { sql += " AND t.quan_huyen_id = ?"; params.push(filters.quan_huyen_id); }
  if (filters.min_gia) { sql += " AND t.gia >= ?"; params.push(filters.min_gia); }
  if (filters.max_gia) { sql += " AND t.gia <= ?"; params.push(filters.max_gia); }
  if (filters.min_dt) { sql += " AND t.dien_tich >= ?"; params.push(filters.min_dt); }
  if (filters.max_dt) { sql += " AND t.dien_tich <= ?"; params.push(filters.max_dt); }
  if (filters.keyword) {
    sql += " AND (t.tieu_de LIKE ? OR t.mo_ta LIKE ? OR t.dia_chi_chi_tiet LIKE ?)";
    const kw = `%${filters.keyword}%`;
    params.push(kw, kw, kw);
  }

  sql += " ORDER BY t.la_tin_noi_bat DESC, t.ngay_dang DESC";
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số tin để tính phân trang
TinDang.count = (filters, callback) => {
  let sql = `SELECT COUNT(*) as total FROM tin_dang WHERE 1=1`;
  const params = [];

  if (filters.trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(filters.trang_thai);
  } else {
    sql += " AND trang_thai = 'da_duyet'";
  }
  if (filters.tinh_id) { sql += " AND tinh_id = ?"; params.push(filters.tinh_id); }
  if (filters.quan_huyen_id) { sql += " AND quan_huyen_id = ?"; params.push(filters.quan_huyen_id); }
  if (filters.min_gia) { sql += " AND gia >= ?"; params.push(filters.min_gia); }
  if (filters.max_gia) { sql += " AND gia <= ?"; params.push(filters.max_gia); }
  if (filters.min_dt) { sql += " AND dien_tich >= ?"; params.push(filters.min_dt); }
  if (filters.max_dt) { sql += " AND dien_tich <= ?"; params.push(filters.max_dt); }
  if (filters.keyword) { 
    const kw = `%${filters.keyword}%`;
    sql += " AND (tieu_de LIKE ? OR mo_ta LIKE ?)"; 
    params.push(kw, kw); 
  }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

// Lấy tin theo ID (Đã thêm goi_id)
TinDang.getById = (id, callback) => {
  const sql = `
    SELECT t.*, tt.ten as ten_tinh, qh.ten as ten_quan, 
           nd.ho_ten, nd.so_dien_thoai, nd.email, 
           nd.anh_dai_dien as avatar_nguoi_dung,
           COALESCE((
               SELECT gdv.id 
               FROM goi_da_mua gdm
               JOIN goi_dich_vu gdv ON gdm.goi_id = gdv.id
               WHERE gdm.nguoi_dung_id = t.nguoi_dung_id
                 AND gdm.trang_thai = 'hoat_dong'
                 AND gdm.ngay_ket_thuc >= NOW()
                 AND gdv.hien_thi = TRUE
               ORDER BY gdv.gia DESC 
               LIMIT 1
           ), 0) as goi_id
    FROM tin_dang t
    LEFT JOIN tinh_thanh tt ON t.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON t.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON t.nguoi_dung_id = nd.id
    WHERE t.id = ?
  `;
  db.query(sql, id, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Lấy tin của người dùng cụ thể (Đã thêm goi_id)
TinDang.getByUser = (userId, page, limit, callback) => {
  const sql = `
    SELECT 
      t.*, 
      tt.ten as ten_tinh, 
      qh.ten as ten_quan,
      (SELECT duong_dan_anh FROM anh_tin_dang WHERE tin_dang_id = t.id AND la_anh_dai_dien = 1 LIMIT 1) as anh_dai_dien,
      (SELECT COUNT(*) FROM anh_tin_dang WHERE tin_dang_id = t.id) as so_luong_anh,
      
      -- ✅ THÊM: Lượt lưu (đếm từ bảng tin_da_luu)
      (SELECT COUNT(*) FROM tin_da_luu tdl WHERE tdl.tin_dang_id = t.id) as luot_luu,
      
      -- ✅ THÊM: Lượt liên hệ (lấy từ cột luot_lien_he)
      COALESCE(t.luot_lien_he, 0) as luot_lien_he,
      
      COALESCE((
          SELECT gdv.id 
          FROM goi_da_mua gdm
          JOIN goi_dich_vu gdv ON gdm.goi_id = gdv.id
          WHERE gdm.nguoi_dung_id = t.nguoi_dung_id
            AND gdm.trang_thai = 'hoat_dong'
            AND gdm.ngay_ket_thuc >= NOW()
            AND gdv.hien_thi = TRUE
          ORDER BY gdv.gia DESC 
          LIMIT 1
      ), 0) as goi_id
    FROM tin_dang t
    LEFT JOIN tinh_thanh tt ON t.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON t.quan_huyen_id = qh.id
    WHERE t.nguoi_dung_id = ?
    ORDER BY t.ngay_dang DESC
    LIMIT ? OFFSET ?
  `;
  
  db.query(sql, [userId, limit, (page - 1) * limit], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Thêm tin mới
TinDang.create = (data, callback) => {
  const sql = "INSERT INTO tin_dang SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật tin
TinDang.update = (data, id, callback) => {
  const allowedFields = [
    'tieu_de', 'mo_ta', 'gia', 'don_vi_gia', 'dien_tich', 'dia_chi_chi_tiet',
    'co_may_lanh', 'co_may_nong_lanh', 'co_giuong', 'co_tu_quan_ao', 'co_ban_ghe',
    'co_tu_lanh', 'co_may_giat', 'co_wifi', 'co_cho_de_xe', 'co_thang_may',
    'co_ban_cong', 'da_noi_that', 'trang_thai', 'la_tin_noi_bat', 'co_video', 'ngay_het_han'
  ];
  
  const filteredData = {};
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE tin_dang SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy tin" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

TinDang.delete = (id, callback) => {
  const db = require('../common/db');
  
  const deleteImagesSql = 'DELETE FROM anh_tin_dang WHERE tin_dang_id = ?';
  db.query(deleteImagesSql, [id], (errImg) => {
    if (errImg) console.error('Lỗi xóa ảnh:', errImg);
    
    const deleteTinSql = 'DELETE FROM tin_dang WHERE id = ?';
    db.query(deleteTinSql, [id], (err, result) => {
      if (err) return callback(err, null);
      if (result.affectedRows === 0) return callback({ message: "Không tìm thấy tin" }, null);
      callback(null, { message: "Đã xóa tin vĩnh viễn" });
    });
  });
};

// Tăng lượt xem
TinDang.incrementView = (id, callback) => {
  const sql = "UPDATE tin_dang SET luot_xem = luot_xem + 1 WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { message: "Đã tăng lượt xem" });
  });
};

// Lấy tin cho trang chủ (Đã thêm goi_id)
TinDang.getForHome = (limit = 20, callback) => {
  const sql = `
    SELECT 
        t.*, 
        tt.ten as ten_tinh, 
        qh.ten as ten_quan,
        nd.ho_ten, 
        nd.so_dien_thoai, 
        nd.email, 
        nd.anh_dai_dien as avatar_nguoi_dung,
        (SELECT duong_dan_anh FROM anh_tin_dang WHERE tin_dang_id = t.id AND la_anh_dai_dien = 1 LIMIT 1) as anh_dai_dien,
        COALESCE((
            SELECT gdv.id 
            FROM goi_da_mua gdm
            JOIN goi_dich_vu gdv ON gdm.goi_id = gdv.id
            WHERE gdm.nguoi_dung_id = t.nguoi_dung_id
              AND gdm.trang_thai = 'hoat_dong'
              AND gdm.ngay_ket_thuc >= NOW()
              AND gdv.hien_thi = TRUE
            ORDER BY gdv.gia DESC 
            LIMIT 1
        ), 0) as goi_id
    FROM tin_dang t
    LEFT JOIN tinh_thanh tt ON t.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON t.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON t.nguoi_dung_id = nd.id
    WHERE t.trang_thai IN ('da_duyet', 'cho_duyet', 'tam_an')
    ORDER BY t.la_tin_noi_bat DESC, t.ngay_dang DESC
    LIMIT ?
  `;
  
  db.query(sql, [limit], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// ✅ HÀM CHÍNH: Lấy danh sách tin đã duyệt (có phân cấp VIP theo gói dịch vụ)
TinDang.getApprovedListings = (filters = {}, page = 1, limit = 20, callback) => {
  let sql = `
    SELECT 
        t.*, 
        tt.ten as ten_tinh, 
        qh.ten as ten_quan,
        nd.ho_ten, 
        nd.so_dien_thoai, 
        nd.anh_dai_dien as avatar_nguoi_dung,
        
        -- ✅ Ảnh đại diện
        (SELECT duong_dan_anh FROM anh_tin_dang WHERE tin_dang_id = t.id AND la_anh_dai_dien = 1 LIMIT 1) as anh_dai_dien,
        
        -- ✅ LƯỢT LƯU: Đếm từ bảng tin_da_luu theo tin_dang_id
        (SELECT COUNT(*) FROM tin_da_luu tdl WHERE tdl.tin_dang_id = t.id) as luot_luu,
        
        -- ✅ goi_id cho phân cấp VIP
        COALESCE((
            SELECT gdv.id 
            FROM goi_da_mua gdm
            JOIN goi_dich_vu gdv ON gdm.goi_id = gdv.id
            WHERE gdm.nguoi_dung_id = t.nguoi_dung_id
              AND gdm.trang_thai = 'hoat_dong'
              AND gdm.ngay_ket_thuc >= NOW()
              AND gdv.hien_thi = TRUE
            ORDER BY gdv.gia DESC 
            LIMIT 1
        ), 0) as goi_id
        
    FROM tin_dang t
    LEFT JOIN tinh_thanh tt ON t.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON t.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON t.nguoi_dung_id = nd.id
    WHERE t.trang_thai = 'da_duyet'
  `;
  const params = [];

  // --- FILTERS ---
  if (filters.tinh_id) { sql += " AND t.tinh_id = ?"; params.push(filters.tinh_id); }
  if (filters.quan_huyen_id) { sql += " AND t.quan_huyen_id = ?"; params.push(filters.quan_huyen_id); }
  if (filters.min_gia) { sql += " AND t.gia >= ?"; params.push(filters.min_gia); }
  if (filters.max_gia) { sql += " AND t.gia <= ?"; params.push(filters.max_gia); }
  if (filters.min_dt) { sql += " AND t.dien_tich >= ?"; params.push(filters.min_dt); }
  if (filters.max_dt) { sql += " AND t.dien_tich <= ?"; params.push(filters.max_dt); }
  if (filters.keyword) {
    sql += " AND (t.tieu_de LIKE ? OR t.mo_ta LIKE ? OR t.dia_chi_chi_tiet LIKE ?)";
    const kw = `%${filters.keyword}%`;
    params.push(kw, kw, kw);
  }
  if (filters.da_noi_that === 'true') { sql += " AND t.da_noi_that = 1"; }
  if (filters.co_may_lanh === 'true') { sql += " AND t.co_may_lanh = 1"; }
  if (filters.co_may_giat === 'true') { sql += " AND t.co_may_giat = 1"; }
  if (filters.co_tu_lanh === 'true') { sql += " AND t.co_tu_lanh = 1"; }
  if (filters.co_thang_may === 'true') { sql += " AND t.co_thang_may = 1"; }
  if (filters.co_wifi === 'true') { sql += " AND t.co_wifi = 1"; }
  if (filters.co_cho_de_xe === 'true') { sql += " AND t.co_cho_de_xe = 1"; }
  if (filters.co_may_nong_lanh === 'true') { sql += " AND t.co_may_nong_lanh = 1"; }
  if (filters.co_giuong === 'true') { sql += " AND t.co_giuong = 1"; }
  if (filters.co_tu_quan_ao === 'true') { sql += " AND t.co_tu_quan_ao = 1"; }
  if (filters.co_ban_ghe === 'true') { sql += " AND t.co_ban_ghe = 1"; }
  if (filters.co_ban_cong === 'true') { sql += " AND t.co_ban_cong = 1"; }

  // --- ✅ SORTING: Phân cấp VIP tuyệt đối ---
  // goi_id DESC: 5 > 4 > 3 > 2 > 1 > 0 (thường)
  // ngay_dang DESC: Trong cùng cấp VIP, tin mới lên trước
  sql += " ORDER BY goi_id DESC, t.ngay_dang DESC";
  
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

/**
 * Đếm tổng số tin đã duyệt (dùng cho pagination)
 */
TinDang.countApproved = (filters = {}, callback) => {
  let sql = `SELECT COUNT(*) as total FROM tin_dang WHERE trang_thai = 'da_duyet'`;
  const params = [];

  if (filters.tinh_id) { sql += " AND tinh_id = ?"; params.push(filters.tinh_id); }
  if (filters.quan_huyen_id) { sql += " AND quan_huyen_id = ?"; params.push(filters.quan_huyen_id); }
  if (filters.min_gia) { sql += " AND gia >= ?"; params.push(filters.min_gia); }
  if (filters.max_gia) { sql += " AND gia <= ?"; params.push(filters.max_gia); }
  if (filters.min_dt) { sql += " AND dien_tich >= ?"; params.push(filters.min_dt); }
  if (filters.max_dt) { sql += " AND dien_tich <= ?"; params.push(filters.max_dt); }
  if (filters.keyword) {
    const kw = `%${filters.keyword}%`;
    sql += " AND (tieu_de LIKE ? OR mo_ta LIKE ? OR dia_chi_chi_tiet LIKE ?)";
    params.push(kw, kw, kw);
  }
  if (filters.da_noi_that === 'true') { sql += " AND da_noi_that = 1"; }
  if (filters.co_may_lanh === 'true') { sql += " AND co_may_lanh = 1"; }
  if (filters.co_may_giat === 'true') { sql += " AND co_may_giat = 1"; }
  if (filters.co_tu_lanh === 'true') { sql += " AND co_tu_lanh = 1"; }
  if (filters.co_thang_may === 'true') { sql += " AND co_thang_may = 1"; }
  if (filters.co_wifi === 'true') { sql += " AND co_wifi = 1"; }
  if (filters.co_cho_de_xe === 'true') { sql += " AND co_cho_de_xe = 1"; }
  if (filters.co_may_nong_lanh === 'true') { sql += " AND co_may_nong_lanh = 1"; }
  if (filters.co_giuong === 'true') { sql += " AND co_giuong = 1"; }
  if (filters.co_tu_quan_ao === 'true') { sql += " AND co_tu_quan_ao = 1"; }
  if (filters.co_ban_ghe === 'true') { sql += " AND co_ban_ghe = 1"; }
  if (filters.co_ban_cong === 'true') { sql += " AND co_ban_cong = 1"; }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

TinDang.incrementContact = (id, callback) => {
  const sql = "UPDATE tin_dang SET luot_lien_he = luot_lien_he + 1 WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { message: "Đã tăng lượt liên hệ", newCount: res.affectedRows });
  });
};

module.exports = TinDang;