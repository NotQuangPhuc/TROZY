const db = require("../common/db");

const TienIch = function(data) {
  this.id = data.id;
  this.ten = data.ten;
  this.icon = data.icon;
};

// Lấy danh sách tiện ích (Hỗ trợ tìm kiếm)
TienIch.getAll = (search, callback) => {
  let sql = "SELECT * FROM tien_ich WHERE 1=1";
  const params = [];

  if (search && search.trim()) {
    sql += " AND ten LIKE ?";
    params.push(`%${search}%`);
  }

  sql += " ORDER BY ten ASC";

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Lấy tiện ích theo ID
TienIch.getById = (id, callback) => {
  const sql = "SELECT * FROM tien_ich WHERE id = ?";
  db.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Lấy danh sách ID các tiện ích (dùng cho filter)
TienIch.getIdsOnly = (callback) => {
  const sql = "SELECT id, ten FROM tien_ich ORDER BY ten ASC";
  db.query(sql, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Thêm tiện ích mới
TienIch.create = (data, callback) => {
  const sql = "INSERT INTO tien_ich SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật tiện ích
TienIch.update = (data, id, callback) => {
  const allowedFields = ['ten', 'icon'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE tien_ich SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy tiện ích" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Xóa tiện ích (Hard delete - vì là bảng master data)
TienIch.delete = (id, callback) => {
  // Lưu ý: Nếu có foreign key từ bảng khác, cần xử lý ON DELETE hoặc check trước khi xóa
  const sql = "DELETE FROM tien_ich WHERE id = ?";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy tiện ích" }, null);
    callback(null, { message: "Đã xóa tiện ích thành công" });
  });
};

module.exports = TienIch;