const db = require("../common/db");

const GoiDichVu = function(data) {
  this.id = data.id;
  this.ten_goi = data.ten_goi;
  this.mo_ta = data.mo_ta;
  this.gia = data.gia;
  this.so_ngay_su_dung = data.so_ngay_su_dung;
  this.so_tin_toi_da = data.so_tin_toi_da;
  this.la_tin_noi_bat = data.la_tin_noi_bat;
  this.hien_thi = data.hien_thi;
};

// Lấy danh sách gói dịch vụ (Hỗ trợ lọc, phân trang)
GoiDichVu.getAll = (filters, page, limit, callback) => {
  let sql = `SELECT * FROM goi_dich_vu WHERE 1=1`;
  const params = [];

  // Mặc định chỉ hiện các gói đang bật hiển thị (Public)
  if (filters.hien_thi !== undefined && filters.hien_thi !== 'all') {
    sql += " AND hien_thi = ?";
    params.push(filters.hien_thi ? 1 : 0);
  } else if (!filters.hien_thi) {
    sql += " AND hien_thi = TRUE";
  }

  if (filters.keyword) {
    sql += " AND ten_goi LIKE ?";
    params.push(`%${filters.keyword}%`);
  }

  sql += " ORDER BY gia ASC"; // Sắp xếp theo giá từ thấp đến cao

  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số gói để tính phân trang
GoiDichVu.count = (filters, callback) => {
  let sql = `SELECT COUNT(*) as total FROM goi_dich_vu WHERE 1=1`;
  const params = [];

  if (filters.hien_thi !== undefined && filters.hien_thi !== 'all') {
    sql += " AND hien_thi = ?";
    params.push(filters.hien_thi ? 1 : 0);
  } else if (!filters.hien_thi) {
    sql += " AND hien_thi = TRUE";
  }

  if (filters.keyword) {
    sql += " AND ten_goi LIKE ?";
    params.push(`%${filters.keyword}%`);
  }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

// Lấy gói dịch vụ theo ID
GoiDichVu.getById = (id, callback) => {
  const sql = `SELECT * FROM goi_dich_vu WHERE id = ?`;
  db.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Thêm gói dịch vụ mới
GoiDichVu.create = (data, callback) => {
  const sql = "INSERT INTO goi_dich_vu SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật gói dịch vụ
GoiDichVu.update = (data, id, callback) => {
  const allowedFields = ['ten_goi', 'mo_ta', 'gia', 'so_ngay_su_dung', 'so_tin_toi_da', 'la_tin_noi_bat', 'hien_thi'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE goi_dich_vu SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy gói dịch vụ" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Xóa/Ẩn gói dịch vụ (Soft delete: chuyển hien_thi = FALSE)
GoiDichVu.delete = (id, callback) => {
  const sql = "UPDATE goi_dich_vu SET hien_thi = FALSE WHERE id = ?";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy gói dịch vụ" }, null);
    callback(null, { message: "Đã ẩn gói dịch vụ thành công" });
  });
};

module.exports = GoiDichVu;