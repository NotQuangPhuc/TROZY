const db = require("../common/db");

const QuanHuyen = function(data) {
  this.id = data.id;
  this.tinh_id = data.tinh_id;
  this.ten = data.ten;
};

// Lấy danh sách quận/huyện theo tỉnh
QuanHuyen.getByTinhId = (tinhId, callback) => {
  const sql = "SELECT * FROM quan_huyen WHERE tinh_id = ? ORDER BY ten ASC";
  db.query(sql, tinhId, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Lấy tất cả (dùng cho admin, có join tên tỉnh)
QuanHuyen.getAll = (callback) => {
  const sql = `SELECT qh.*, tt.ten as ten_tinh 
               FROM quan_huyen qh 
               LEFT JOIN tinh_thanh tt ON qh.tinh_id = tt.id 
               ORDER BY tt.ten, qh.ten`;
  db.query(sql, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Lấy theo ID
QuanHuyen.getById = (id, callback) => {
  const sql = "SELECT * FROM quan_huyen WHERE id = ?";
  db.query(sql, id, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Thêm mới
QuanHuyen.insert = (data, callback) => {
  const sql = "INSERT INTO quan_huyen SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật
QuanHuyen.update = (data, id, callback) => {
  const allowedFields = ['tinh_id', 'ten'];
  const filteredData = {};
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE quan_huyen SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy quận/huyện" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Xóa
QuanHuyen.delete = (id, callback) => {
  const sql = "DELETE FROM quan_huyen WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy quận/huyện" }, null);
    callback(null, { message: "Xóa thành công" });
  });
};

module.exports = QuanHuyen;