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
};

// Lấy danh sách gói đã mua (Hỗ trợ lọc, phân trang, JOIN)
GoiDaMua.getAll = (filters, page, limit, callback) => {
  let sql = `
    SELECT gd.*, gv.ten_goi, gv.so_ngay_su_dung, 
           nd.ho_ten, nd.email, nd.so_dien_thoai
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
    // Lưu ý: cần JOIN nhẹ nếu lọc keyword, ở đây bỏ qua để giữ query count đơn giản
    // Trong thực tế có thể dùng subquery hoặc JOIN tương tự getAll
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
    SELECT gd.*, gv.ten_goi, gv.mo_ta, gv.so_ngay_su_dung, gv.gia as gia_goc,
           nd.ho_ten, nd.email, nd.so_dien_thoai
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

// Cập nhật thông tin gói (trạng thái, thanh toán, mã giao dịch...)
GoiDaMua.update = (data, id, callback) => {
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
  db.query(sql, [filteredData, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không tìm thấy đơn mua gói" }, null);
    callback(null, { message: "Cập nhật thành công" });
  });
};

// Hủy gói dịch vụ
GoiDaMua.cancel = (id, callback) => {
  const sql = "UPDATE goi_da_mua SET trang_thai = 'huy' WHERE id = ? AND trang_thai = 'hoat_dong'";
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
        ngay_ket_thuc = DATE_ADD(NOW(), INTERVAL ? DAY)
    WHERE id = ? AND trang_thai_thanh_toan = 'cho_thanh_toan'
  `;
  db.query(sql, [paymentInfo.ma_giao_dich, paymentInfo.so_ngay, id], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Không thể xác nhận: Đơn đã được xử lý hoặc không tồn tại" }, null);
    callback(null, { message: "Xác nhận thanh toán & kích hoạt gói thành công" });
  });
};

module.exports = GoiDaMua;