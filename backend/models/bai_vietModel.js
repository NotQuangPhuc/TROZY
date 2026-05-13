const db = require("../common/db");

const BaiViet = function(data) {
  this.id = data.id;
  this.tieu_de = data.tieu_de;
  this.slug = data.slug;
  this.tom_tat = data.tom_tat;
  this.noi_dung = data.noi_dung;
  this.anh_dai_dien = data.anh_dai_dien;
  this.luot_xem = data.luot_xem;
  this.trang_thai = data.trang_thai;
  this.ngay_dang = data.ngay_dang;
  this.ngay_cap_nhat = data.ngay_cap_nhat;
};

// Lấy danh sách bài viết (Hỗ trợ lọc, phân trang)
BaiViet.getAll = (filters, page, limit, callback) => {
  let sql = `SELECT * FROM bai_viet WHERE 1=1`;
  const params = [];

  // Mặc định chỉ hiện bài đã đăng (Public)
  if (filters.trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(filters.trang_thai);
  } else {
    sql += " AND trang_thai = 'da_dang'";
  }

  if (filters.keyword) {
    sql += " AND (tieu_de LIKE ? OR tom_tat LIKE ?)";
    const kw = `%${filters.keyword}%`;
    params.push(kw, kw);
  }

  sql += " ORDER BY ngay_dang DESC";
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số bài viết để tính phân trang
BaiViet.count = (filters, callback) => {
  let sql = `SELECT COUNT(*) as total FROM bai_viet WHERE 1=1`;
  const params = [];

  if (filters.trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(filters.trang_thai);
  } else {
    sql += " AND trang_thai = 'da_dang'";
  }

  if (filters.keyword) {
    const kw = `%${filters.keyword}%`;
    sql += " AND (tieu_de LIKE ? OR tom_tat LIKE ?)";
    params.push(kw, kw);
  }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

// Lấy bài viết theo ID
BaiViet.getById = (id, callback) => {
  const sql = `SELECT * FROM bai_viet WHERE id = ?`;
  db.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Lấy bài viết theo Slug
BaiViet.getBySlug = (slug, callback) => {
  const sql = `SELECT * FROM bai_viet WHERE slug = ?`;
  db.query(sql, [slug], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Thêm bài viết mới
BaiViet.create = (data, callback) => {
  const sql = "INSERT INTO bai_viet SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật bài viết
BaiViet.update = (data, id, callback) => {
  const allowedFields = ['tieu_de', 'slug', 'tom_tat', 'noi_dung', 'anh_dai_dien', 'trang_thai'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE bai_viet SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy bài viết" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Xóa bài viết (Hard delete)
BaiViet.delete = (id, callback) => {
  const sql = "DELETE FROM bai_viet WHERE id = ?";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy bài viết" }, null);
    callback(null, { message: "Đã xóa bài viết thành công" });
  });
};

// Tăng lượt xem
BaiViet.incrementView = (id, callback) => {
  // Sử dụng câu lệnh này để tăng view mà không làm nhảy cột ngay_cap_nhat nếu không cần thiết
  const sql = "UPDATE bai_viet SET luot_xem = luot_xem + 1, ngay_cap_nhat = ngay_cap_nhat WHERE id = ?";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    callback(null, { message: "Đã tăng lượt xem" });
  });
};

// Lấy TẤT CẢ danh sách bài viết cho ADMIN (Hỗ trợ lọc, phân trang)
BaiViet.getAllForAdmin = (filters, page, limit, callback) => {
  let sql = `SELECT * FROM bai_viet WHERE 1=1`;
  const params = [];

  // Nếu Admin có chọn lọc theo trạng thái thì mới filter, không thì lấy hết
  if (filters.trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(filters.trang_thai);
  }

  if (filters.keyword) {
    sql += " AND (tieu_de LIKE ? OR tom_tat LIKE ?)";
    const kw = `%${filters.keyword}%`;
    params.push(kw, kw);
  }

  // Admin thường muốn xem bài mới thao tác gần nhất lên đầu
  sql += " ORDER BY ngay_cap_nhat DESC"; 
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số bài viết cho ADMIN
BaiViet.countForAdmin = (filters, callback) => {
  let sql = `SELECT COUNT(*) as total FROM bai_viet WHERE 1=1`;
  const params = [];

  if (filters.trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(filters.trang_thai);
  }

  if (filters.keyword) {
    const kw = `%${filters.keyword}%`;
    sql += " AND (tieu_de LIKE ? OR tom_tat LIKE ?)";
    params.push(kw, kw);
  }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

module.exports = BaiViet;