const db = require("../common/db");
const bcrypt = require("bcrypt");

// Constructor đối tượng User
const Users = function(data) {
  this.id = data.id;
  this.email = data.email;
  this.so_dien_thoai = data.so_dien_thoai;
  this.mat_khau = data.mat_khau;
  this.ho_ten = data.ho_ten;
  this.anh_dai_dien = data.anh_dai_dien;
  this.vai_tro = data.vai_tro;
  this.da_xac_thuc = data.da_xac_thuc;
  this.trang_thai = data.trang_thai;
  this.ngay_tao = data.ngay_tao;
  this.ngay_cap_nhat = data.ngay_cap_nhat;
};

// Lấy user theo ID
Users.getById = (id, callback) => {
  const sql = "SELECT * FROM nguoi_dung WHERE id = ?";
  db.query(sql, id, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy user theo ID:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null);
  });
};

// Lấy tất cả user (có phân trang & lọc)
Users.getAll = (page = 1, limit = 20, filters = {}, callback) => {
  let sql = "SELECT id, email, so_dien_thoai, ho_ten, anh_dai_dien, vai_tro, da_xac_thuc, trang_thai, ngay_tao, ngay_cap_nhat FROM nguoi_dung WHERE 1=1";
  const params = [];

  // Lọc theo vai_tro
  if (filters.vai_tro) {
    sql += " AND vai_tro = ?";
    params.push(filters.vai_tro);
  }

  // Lọc theo trang_thai
  if (filters.trang_thai) {
    sql += " AND trang_thai = ?";
    params.push(filters.trang_thai);
  }

  // Tìm kiếm theo email hoặc số điện thoại
  if (filters.keyword) {
    sql += " AND (email LIKE ? OR so_dien_thoai LIKE ? OR ho_ten LIKE ?)";
    const keyword = `%${filters.keyword}%`;
    params.push(keyword, keyword, keyword);
  }

  sql += " ORDER BY ngay_tao DESC LIMIT ? OFFSET ?";
  params.push(limit, (page - 1) * limit);

  db.query(sql, params, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy danh sách user:", err);
      return callback(err, null);
    }
    callback(null, result);
  });
};

// Lấy user theo email (dùng cho đăng nhập/đăng ký)
Users.getByEmail = (email, callback) => {
  const sql = "SELECT * FROM nguoi_dung WHERE email = ?";
  db.query(sql, email, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy user theo email:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null);
  });
};

// Lấy user theo số điện thoại
Users.getByPhone = (phone, callback) => {
  const sql = "SELECT * FROM nguoi_dung WHERE so_dien_thoai = ?";
  db.query(sql, phone, (err, result) => {
    if (err) {
      console.error("Lỗi khi lấy user theo SĐT:", err);
      return callback(err, null);
    }
    callback(null, result[0] || null);
  });
};

// Thêm user mới (có mã hóa mật khẩu)
Users.insert = (data, callback) => {
  // Mã hóa mật khẩu trước khi lưu
  if (data.mat_khau) {
    bcrypt.hash(data.mat_khau, 10, (err, hash) => {
      if (err) {
        console.error("Lỗi khi mã hóa mật khẩu:", err);
        return callback(err, null);
      }
      data.mat_khau = hash;
      
      // Chỉ insert các trường cho phép
      const safeData = {
        email: data.email,
        so_dien_thoai: data.so_dien_thoai,
        mat_khau: data.mat_khau,
        ho_ten: data.ho_ten || null,
        anh_dai_dien: data.anh_dai_dien || null,
        vai_tro: data.vai_tro || 'nguoi_thue',
        da_xac_thuc: data.da_xac_thuc || false,
        trang_thai: data.trang_thai || 'hoat_dong'
      };

      const sql = "INSERT INTO nguoi_dung SET ?";
      db.query(sql, safeData, (err, res) => {
        if (err) {
          console.error("Lỗi khi thêm user mới:", err);
          return callback(err, null);
        }
        callback(null, { id: res.insertId, ...safeData });
      });
    });
  } else {
    callback(new Error("Mật khẩu là bắt buộc"), null);
  }
};

// Cập nhật user (chỉ cho phép cập nhật một số trường)
Users.update = (data, id, callback) => {
  // Whitelist các trường được phép cập nhật
  const allowedFields = ['ho_ten', 'anh_dai_dien', 'so_dien_thoai', 'vai_tro', 'da_xac_thuc', 'trang_thai'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) {
      filteredData[field] = data[field];
    }
  });

  // Nếu có cập nhật mật khẩu, phải mã hóa
  if (data.mat_khau) {
    bcrypt.hash(data.mat_khau, 10, (err, hash) => {
      if (err) {
        console.error("Lỗi khi mã hóa mật khẩu:", err);
        return callback(err, null);
      }
      filteredData.mat_khau = hash;
      executeUpdate(filteredData, id, callback);
    });
  } else {
    executeUpdate(filteredData, id, callback);
  }
};

// Hàm hỗ trợ thực thi UPDATE
const executeUpdate = (data, id, callback) => {
  if (Object.keys(data).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE nguoi_dung SET ? WHERE id = ?";
  db.query(sql, [data, id], (err, res) => {
    if (err) {
      console.error("Lỗi khi cập nhật user:", err);
      return callback(err, null);
    }
    if (res.affectedRows === 0) {
      return callback({ message: "Không tìm thấy user để cập nhật" }, null);
    }
    callback(null, { message: "Cập nhật user thành công", id: id });
  });
};

// Xóa user (Soft delete: cập nhật trang_thai = 'ngung_hoat_dong')
Users.delete = (id, callback) => {
  const sql = "UPDATE nguoi_dung SET trang_thai = 'ngung_hoat_dong' WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) {
      console.error("Lỗi khi xóa user:", err);
      return callback(err, null);
    }
    if (res.affectedRows === 0) {
      return callback({ message: "Không tìm thấy user để xóa" }, null);
    }
    callback(null, { message: "Vô hiệu hóa user thành công", id: id });
  });
};

// Xóa vĩnh viễn (chỉ dùng cho admin, cẩn thận!)
Users.hardDelete = (id, callback) => {
  const sql = "DELETE FROM nguoi_dung WHERE id = ?";
  db.query(sql, id, (err, res) => {
    if (err) {
      console.error("Lỗi khi xóa vĩnh viễn user:", err);
      return callback(err, null);
    }
    if (res.affectedRows === 0) {
      return callback({ message: "Không tìm thấy user để xóa" }, null);
    }
    callback(null, { message: "Xóa vĩnh viễn user thành công", id: id });
  });
};

// Đăng nhập: kiểm tra email + mật khẩu
Users.login = (email, password, callback) => {
  Users.getByEmail(email, (err, user) => {
    if (err) return callback(err, null);
    if (!user) return callback({ message: "Email không tồn tại" }, null);
    if (user.trang_thai !== 'hoat_dong') {
      return callback({ message: "Tài khoản đã bị khóa hoặc ngưng hoạt động" }, null);
    }

    // So sánh mật khẩu (đã hash với bcrypt)
    bcrypt.compare(password, user.mat_khau, (err, isMatch) => {
      if (err) return callback(err, null);
      if (!isMatch) return callback({ message: "Mật khẩu không đúng" }, null);
      
      // Trả về user an toàn (không có mat_khau)
      const { mat_khau, ...safeUser } = user;
      callback(null, safeUser);
    });
  });
};

Users.updateWithConnection = (data, id, connection, callback) => {
  const allowedFields = ['vai_tro', 'ho_ten', 'email', 'so_dien_thoai', 'trang_thai'];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE nguoi_dung SET ? WHERE id = ?";
  connection.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy user" }, null);
    callback(null, { message: "Cập nhật user thành công" });
  });
};

module.exports = Users;