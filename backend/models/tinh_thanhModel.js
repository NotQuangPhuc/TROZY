const db = require("../common/db");

// Constructor đối tượng TinhThanh
const TinhThanh = function(data) {
  this.id = data.id;
  this.ten = data.ten;
  this.slug = data.slug;
  this.hien_thi = data.hien_thi;
};

// Lấy tất cả tỉnh/thành
TinhThanh.getAll = (callback) => {
  const sql = "SELECT * FROM tinh_thanh WHERE hien_thi = TRUE ORDER BY ten ASC";
  db.query(sql, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy danh sách tỉnh/thành:", err);
      return callback(err, null);
    }
    callback(null, result);
  });
};

// Lấy tất cả (bao gồm cả ẩn) - Dùng cho admin
TinhThanh.getAllAdmin = (callback) => {
  const sql = "SELECT * FROM tinh_thanh ORDER BY ten ASC";
  db.query(sql, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy danh sách tỉnh/thành (admin):", err);
      return callback(err, null);
    }
    callback(null, result);
  });
};

// Lấy tỉnh/thành theo ID
TinhThanh.getById = (id, callback) => {
  const sql = "SELECT * FROM tinh_thanh WHERE id = ?";
  db.query(sql, id, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy tỉnh/thành theo ID:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null);
  });
};

// Lấy tỉnh/thành theo slug
TinhThanh.getBySlug = (slug, callback) => {
  const sql = "SELECT * FROM tinh_thanh WHERE slug = ?";
  db.query(sql, slug, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy tỉnh/thành theo slug:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null);
  });
};

// Thêm mới tỉnh/thành
TinhThanh.insert = (data, callback) => {
  // Tự động tạo slug nếu chưa có
  if (!data.slug && data.ten) {
    data.slug = TinhThanh.generateSlug(data.ten);
  }

  const sql = "INSERT INTO tinh_thanh SET ?";
  db.query(sql, data, (err, res) => {
    if (err) {
      console.error("Lỗi khi thêm tỉnh/thành:", err);
      return callback(err, null);
    }
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật tỉnh/thành
TinhThanh.update = (data, id, callback) => {
  // Chỉ cho phép cập nhật các trường: ten, slug, hien_thi
  const allowedFields = ['ten', 'slug', 'hien_thi'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) {
      filteredData[field] = data[field];
    }
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE tinh_thanh SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) {
      console.error("Lỗi khi cập nhật tỉnh/thành:", err);
      return callback(err, null);
    }
    if (res.affectedRows === 0) {
      return callback({ message: "Không tìm thấy tỉnh/thành để cập nhật" }, null);
    }
    callback(null, { message: "Cập nhật thành công", id: id });
  });
};

// Xóa tỉnh/thành (Soft delete: cập nhật hien_thi = FALSE)
TinhThanh.delete = (id, callback) => {
  const sql = "UPDATE tinh_thanh SET hien_thi = FALSE WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) {
      console.error("Lỗi khi xóa tỉnh/thành:", err);
      return callback(err, null);
    }
    if (res.affectedRows === 0) {
      return callback({ message: "Không tìm thấy tỉnh/thành để xóa" }, null);
    }
    callback(null, { message: "Đã ẩn tỉnh/thành thành công", id: id });
  });
};

// Xóa vĩnh viễn (chỉ admin)
TinhThanh.hardDelete = (id, callback) => {
  const sql = "DELETE FROM tinh_thanh WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) {
      console.error("Lỗi khi xóa vĩnh viễn tỉnh/thành:", err);
      return callback(err, null);
    }
    if (res.affectedRows === 0) {
      return callback({ message: "Không tìm thấy tỉnh/thành để xóa" }, null);
    }
    callback(null, { message: "Xóa vĩnh viễn thành công", id: id });
  });
};

// Hàm tiện ích: Tạo slug từ tên tiếng Việt
TinhThanh.generateSlug = (text) => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Xóa dấu
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "") // Xóa ký tự đặc biệt
    .trim()
    .replace(/[\s-]+/g, "-"); // Thay khoảng trắng bằng dấu gạch ngang
};

module.exports = TinhThanh;