// models/goi_da_muaModel.js
const db = require("../common/db");

const GoiDaMua = function(data) {
  this.id = data.id;
  this.nguoi_dung_id = data.nguoi_dung_id;
  this.goi_id = data.goi_id;
  this.ngay_bat_dau = data.ngay_bat_dau;
  this.ngay_ket_thuc = data.ngay_ket_thuc;
  this.trang_thai = data.trang_thai;
  this.phuong_thuc_thanh_toan = data.phuong_thuc_thanh_toan;
  this.trang_thai_thanh_toan = data.trang_thai_thanh_toan;
  this.ma_giao_dich = data.ma_giao_dich;
  this.tong_tien = data.tong_tien;
  this.ngay_mua = data.ngay_mua;
  this.ghi_chu = data.ghi_chu;
  this.ngay_cap_nhat = data.ngay_cap_nhat;
};

// 🎯 Helper: Lấy connection từ db config (dùng cho transaction)
const getConnection = (callback) => {
  db.getConnection((err, connection) => {
    if (err) return callback(err, null);
    callback(null, connection);
  });
};

// Lấy danh sách gói đã mua (Hỗ trợ lọc, phân trang, JOIN)
GoiDaMua.getAll = (filters, page, limit, callback) => {
  let sql = `
    SELECT gd.*, gv.ten_goi, gv.so_ngay_su_dung, gv.gia as don_gia,
           nd.ho_ten, nd.email, nd.so_dien_thoai, nd.vai_tro as vai_tro_nguoi_dung
    FROM goi_da_mua gd
    LEFT JOIN goi_dich_vu gv ON gd.goi_id = gv.id
    LEFT JOIN nguoi_dung nd ON gd.nguoi_dung_id = nd.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.nguoi_dung_id) {
    sql += " AND gd.nguoi_dung_id = ?";
    params.push(filters.nguoi_dung_id);
  }
  if (filters.trang_thai) {
    sql += " AND gd.trang_thai = ?";
    params.push(filters.trang_thai);
  }
  if (filters.trang_thai_thanh_toan) {
    sql += " AND gd.trang_thai_thanh_toan = ?";
    params.push(filters.trang_thai_thanh_toan);
  }
  if (filters.goi_id) {
    sql += " AND gd.goi_id = ?";
    params.push(filters.goi_id);
  }
  if (filters.keyword) {
    sql += " AND (nd.ho_ten LIKE ? OR nd.email LIKE ? OR gv.ten_goi LIKE ? OR gd.ma_giao_dich LIKE ?)";
    const kw = `%${filters.keyword}%`;
    params.push(kw, kw, kw, kw);
  }

  sql += " ORDER BY gd.ngay_mua DESC";
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// 🎯 getAll với connection (cho transaction)
GoiDaMua.getAllWithConnection = (filters, page, limit, connection, callback) => {
  let sql = `
    SELECT gd.*, gv.ten_goi, gv.so_ngay_su_dung, gv.gia as don_gia,
           nd.ho_ten, nd.email, nd.so_dien_thoai, nd.vai_tro as vai_tro_nguoi_dung
    FROM goi_da_mua gd
    LEFT JOIN goi_dich_vu gv ON gd.goi_id = gv.id
    LEFT JOIN nguoi_dung nd ON gd.nguoi_dung_id = nd.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.nguoi_dung_id) {
    sql += " AND gd.nguoi_dung_id = ?";
    params.push(filters.nguoi_dung_id);
  }
  if (filters.trang_thai) {
    sql += " AND gd.trang_thai = ?";
    params.push(filters.trang_thai);
  }
  if (filters.trang_thai_thanh_toan) {
    sql += " AND gd.trang_thai_thanh_toan = ?";
    params.push(filters.trang_thai_thanh_toan);
  }
  if (filters.goi_id) {
    sql += " AND gd.goi_id = ?";
    params.push(filters.goi_id);
  }

  sql += " ORDER BY gd.ngay_mua DESC";
  const offset = (page - 1) * limit;
  sql += " LIMIT ? OFFSET ?";
  params.push(limit, offset);

  connection.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số để phân trang
GoiDaMua.count = (filters, callback) => {
  let sql = `SELECT COUNT(*) as total FROM goi_da_mua gd WHERE 1=1`;
  const params = [];

  if (filters.nguoi_dung_id) { sql += " AND gd.nguoi_dung_id = ?"; params.push(filters.nguoi_dung_id); }
  if (filters.trang_thai) { sql += " AND gd.trang_thai = ?"; params.push(filters.trang_thai); }
  if (filters.trang_thai_thanh_toan) { sql += " AND gd.trang_thai_thanh_toan = ?"; params.push(filters.trang_thai_thanh_toan); }
  if (filters.goi_id) { sql += " AND gd.goi_id = ?"; params.push(filters.goi_id); }
  if (filters.keyword) { 
    const kw = `%${filters.keyword}%`;
    sql += " AND (nd.ho_ten LIKE ? OR gv.ten_goi LIKE ?)"; 
    params.push(kw, kw); 
  }

  db.query(sql, params, (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

// Lấy gói đã mua theo ID
GoiDaMua.getById = (id, callback) => {
  const sql = `
    SELECT gd.*, gv.ten_goi, gv.mo_ta, gv.so_ngay_su_dung, gv.gia as gia_goc, gv.gia as don_gia,
           nd.ho_ten, nd.email, nd.so_dien_thoai, nd.vai_tro as vai_tro_nguoi_dung
    FROM goi_da_mua gd
    LEFT JOIN goi_dich_vu gv ON gd.goi_id = gv.id
    LEFT JOIN nguoi_dung nd ON gd.nguoi_dung_id = nd.id
    WHERE gd.id = ?
  `;
  db.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// 🎯 getById với connection (cho transaction)
GoiDaMua.getByIdWithConnection = (id, connection, callback) => {
  const sql = `
    SELECT gd.*, gv.ten_goi, gv.mo_ta, gv.so_ngay_su_dung, gv.gia as gia_goc, gv.gia as don_gia,
           nd.ho_ten, nd.email, nd.so_dien_thoai, nd.vai_tro as vai_tro_nguoi_dung
    FROM goi_da_mua gd
    LEFT JOIN goi_dich_vu gv ON gd.goi_id = gv.id
    LEFT JOIN nguoi_dung nd ON gd.nguoi_dung_id = nd.id
    WHERE gd.id = ?
  `;
  connection.query(sql, [id], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0] || null);
  });
};

// Lấy danh sách gói của người dùng cụ thể
GoiDaMua.getByUser = (userId, page, limit, callback) => {
  const filters = { nguoi_dung_id: userId };
  GoiDaMua.getAll(filters, page, limit, callback);
};

// Thêm gói đã mua mới
GoiDaMua.create = (data, callback) => {
  const sql = "INSERT INTO goi_da_mua SET ?";
  db.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// 🎯 create với connection (cho transaction)
GoiDaMua.createWithConnection = (data, connection, callback) => {
  const sql = "INSERT INTO goi_da_mua SET ?";
  connection.query(sql, data, (err, res) => {
    if (err) return callback(err, null);
    callback(null, { id: res.insertId, ...data });
  });
};

// Cập nhật thông tin gói (trạng thái, thanh toán, mã giao dịch...)
GoiDaMua.update = (data, id, callback) => {
  const allowedFields = [
    'ngay_bat_dau', 'ngay_ket_thuc', 'trang_thai', 
    'phuong_thuc_thanh_toan', 'trang_thai_thanh_toan', 
    'ma_giao_dich', 'tong_tien', 'ghi_chu', 'ngay_cap_nhat'
  ];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  // Auto update ngay_cap_nhat nếu có thay đổi
  // if (Object.keys(filteredData).length > 0) {
  //   filteredData.ngay_cap_nhat = new Date();
  // }

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE goi_da_mua SET ? WHERE id = ?";
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy đơn mua gói" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// 🎯 update với connection (cho transaction) - QUAN TRỌNG
GoiDaMua.updateWithConnection = (data, id, connection, callback) => {
  const allowedFields = [
    'ngay_bat_dau', 'ngay_ket_thuc', 'trang_thai', 
    'phuong_thuc_thanh_toan', 'trang_thai_thanh_toan', 
    'ma_giao_dich', 'tong_tien'
  ];
  const filteredData = {};
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) filteredData[field] = data[field];
  });

  if (Object.keys(filteredData).length === 0) {
    return callback(new Error("Không có trường hợp lệ để cập nhật"), null);
  }

  const sql = "UPDATE goi_da_mua SET ? WHERE id = ?";
  connection.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy đơn mua gói" }, null);
    callback(null, { message: "Cập nhật thành công", affectedRows: res.affectedRows });
  });
};

// 🎯 Hàm chuyên dụng: Hủy/hết hạn gói cũ khi nâng cấp (với transaction)
GoiDaMua.deactivatePackageForUpgrade = (userId, currentGoiId, newGoiId, connection, callback) => {
  const sql = `
    UPDATE goi_da_mua 
    SET trang_thai = 'het_han',
        ghi_chu = CONCAT(
          IFNULL(ghi_chu, ''), 
          ' | Đã nâng cấp lên gói #${newGoiId} vào ${new Date().toISOString().slice(0, 19).replace('T', ' ')}'
        ),
        ngay_cap_nhat = NOW()
    WHERE nguoi_dung_id = ? 
      AND goi_id = ? 
      AND trang_thai = 'hoat_dong'
      AND id != ?
  `;
  
  connection.query(sql, [userId, currentGoiId, newGoiId], (err, result) => {
    if (err) return callback(err, null);
    callback(null, { 
      message: `Đã hủy ${result.affectedRows} gói cũ để nâng cấp`, 
      affectedRows: result.affectedRows 
    });
  });
};

// Hủy gói dịch vụ
GoiDaMua.cancel = (id, callback) => {
  const sql = "UPDATE goi_da_mua SET trang_thai = 'huy', ngay_cap_nhat = NOW() WHERE id = ? AND trang_thai = 'hoat_dong'";
  db.query(sql, [id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không thể hủy: Gói không ở trạng thái hoạt động" }, null);
    callback(null, { message: "Đã hủy gói dịch vụ thành công" });
  });
};

// Xác nhận thanh toán & kích hoạt gói
GoiDaMua.confirmPayment = (id, paymentInfo, callback) => {
  const sql = `
    UPDATE goi_da_mua 
    SET trang_thai_thanh_toan = 'da_thanh_toan', 
        trang_thai = 'hoat_dong',
        ma_giao_dich = ?,
        ngay_bat_dau = NOW(),
        ngay_ket_thuc = DATE_ADD(NOW(), INTERVAL ? DAY),
        ngay_cap_nhat = NOW()
    WHERE id = ? AND trang_thai_thanh_toan = 'cho_thanh_toan'
  `;
  db.query(sql, [paymentInfo.ma_giao_dich, paymentInfo.so_ngay, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không thể xác nhận: Đơn đã được xử lý hoặc không tồn tại" }, null);
    callback(null, { message: "Xác nhận thanh toán & kích hoạt gói thành công" });
  });
};

// 🎯 confirmPayment với connection (cho transaction)
GoiDaMua.confirmPaymentWithConnection = (id, paymentInfo, connection, callback) => {
  const sql = `
    UPDATE goi_da_mua 
    SET trang_thai_thanh_toan = 'da_thanh_toan', 
        trang_thai = CASE 
          WHEN ? THEN 'hoat_dong' 
          ELSE trang_thai 
        END,
        ma_giao_dich = ?,
        ngay_bat_dau = CASE 
          WHEN ? THEN NOW() 
          ELSE ngay_bat_dau 
        END,
        ngay_ket_thuc = CASE 
          WHEN ? THEN DATE_ADD(NOW(), INTERVAL ? DAY) 
          ELSE ngay_ket_thuc 
        END,
        tong_tien = CASE
          WHEN ? IS NOT NULL THEN ?
          ELSE tong_tien
        END,
        ghi_chu = CASE
          WHEN ? THEN CONCAT(IFNULL(ghi_chu, ''), ' | Nâng cấp gói')
          ELSE ghi_chu
        END,
        ngay_cap_nhat = NOW()
    WHERE id = ? AND trang_thai_thanh_toan = 'cho_thanh_toan'
  `;
  
  const { ma_giao_dich, so_ngay, is_upgrade, so_tien_chenh_lech } = paymentInfo;
  
  connection.query(sql, [
    !!is_upgrade,           // cho trang_thai
    ma_giao_dich,
    !!is_upgrade,           // cho ngay_bat_dau
    !!is_upgrade, so_ngay,  // cho ngay_ket_thuc
    so_tien_chenh_lech, so_tien_chenh_lech,  // cho tong_tien
    !!is_upgrade,           // cho ghi_chu
    id
  ], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không thể xác nhận: Đơn đã được xử lý hoặc không tồn tại" }, null);
    callback(null, { message: "Xác nhận thanh toán & kích hoạt gói thành công" });
  });
};

module.exports = GoiDaMua;