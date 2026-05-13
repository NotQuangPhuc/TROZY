const db = require("../common/db");

const LienHe = function(data) {
  this.id = data.id;
  this.tin_dang_id = data.tin_dang_id;
  this.nguoi_dung_id = data.nguoi_dung_id;
  this.ten_nguoi_lien_he = data.ten_nguoi_lien_he;
  this.so_dien_thoai = data.so_dien_thoai;
  this.email = data.email;
  this.noi_dung = data.noi_dung;
  this.trang_thai = data.trang_thai;
  this.ngay_tao = data.ngay_tao;
};

// Gửi liên hệ mới (Hỗ trợ khách vãng lai hoặc người đã đăng nhập)
LienHe.create = (data, callback) => {
  const sql = "INSERT INTO lien_he SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Lấy danh sách liên hệ (Hỗ trợ lọc, phân trang, JOIN)
LienHe.getAll = (filters, page, limit, callback) => {
  let sql = `
    SELECT lh.*, td.tieu_de, td.gia, tt.ten as ten_tinh, qh.ten as ten_quan,
           nd.ho_ten as ten_nguoi_gui, nd.so_dien_thoai as sdt_nguoi_gui
    FROM lien_he lh
    LEFT JOIN tin_dang td ON lh.tin_dang_id = td.id
    LEFT JOIN tinh_thanh tt ON td.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON td.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON lh.nguoi_dung_id = nd.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.trang_thai) {
    sql += " AND lh.trang_thai = ?";
    params.push(filters.trang_thai);
  }
  if (filters.tin_dang_id) {
    sql += " AND lh.tin_dang_id = ?";
    params.push(filters.tin_dang_id);
  }
  if (filters.nguoi_dung_id) {
    sql += " AND lh.nguoi_dung_id = ?";
    params.push(filters.nguoi_dung_id);
  }
  if (filters.keyword) {
    sql += " AND (lh.ten_nguoi_lien_he LIKE ? OR lh.so_dien_thoai LIKE ? OR lh.email LIKE ? OR lh.noi_dung LIKE ?)";
    const kw = `%${filters.keyword}%`;
    params.push(kw, kw, kw, kw);
  }

  sql += " ORDER BY lh.ngay_tao DESC";
  
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số liên hệ để phân trang
LienHe.count = (filters, callback) => {
  let sql = `SELECT COUNT(*) as total FROM lien_he WHERE 1=1`;
  const params = [];

  if (filters.trang_thai) { sql += " AND trang_thai = ?"; params.push(filters.trang_thai); }
  if (filters.tin_dang_id) { sql += " AND tin_dang_id = ?"; params.push(filters.tin_dang_id); }
  if (filters.nguoi_dung_id) { sql += " AND nguoi_dung_id = ?"; params.push(filters.nguoi_dung_id); }
  if (filters.keyword) { 
    const kw = `%${filters.keyword}%`;
    sql += " AND (ten_nguoi_lien_he LIKE ? OR noi_dung LIKE ?)"; 
    params.push(kw, kw); 
  }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

// Lấy danh sách liên hệ của một tin cụ thể
LienHe.getByTinDangId = (tinDangId, page, limit, callback) => {
  const filters = { tin_dang_id: tinDangId };
  LienHe.getAll(filters, page, limit, callback);
};

// Lấy danh sách liên hệ của người dùng hiện tại
LienHe.getByUser = (userId, page, limit, callback) => {
  const filters = { nguoi_dung_id: userId };
  LienHe.getAll(filters, page, limit, callback);
};

// Lấy chi tiết liên hệ theo ID
LienHe.getById = (id, callback) => {
  const sql = `
    SELECT lh.*, td.tieu_de, td.gia, tt.ten as ten_tinh, qh.ten as ten_quan,
           nd.ho_ten as ten_nguoi_gui
    FROM lien_he lh
    LEFT JOIN tin_dang td ON lh.tin_dang_id = td.id
    LEFT JOIN tinh_thanh tt ON td.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON td.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON lh.nguoi_dung_id = nd.id
    WHERE lh.id = ?
  `;
  db.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Cập nhật liên hệ (thường dùng để đổi trạng thái)
LienHe.update = (data, id, callback) => {
  const allowedFields = ['ten_nguoi_lien_he', 'so_dien_thoai', 'email', 'noi_dung', 'trang_thai'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE lien_he SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy liên hệ" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Xóa liên hệ
LienHe.delete = (id, callback) => {
  const sql = "DELETE FROM lien_he WHERE id = ?";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy liên hệ" }, null);
    callback(null, { message: "Đã xóa liên hệ thành công" });
  });
};

module.exports = LienHe;