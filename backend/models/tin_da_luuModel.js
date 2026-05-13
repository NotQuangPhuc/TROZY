const db = require("../common/db");

const TinDaLuu = function(data) {
  this.id = data.id;
  this.nguoi_dung_id = data.nguoi_dung_id;
  this.tin_dang_id = data.tin_dang_id;
  this.ngay_luu = data.ngay_luu;
};

// Lưu tin đăng
TinDaLuu.save = (userId, tinDangId, callback) => {
  const sql = "INSERT INTO tin_da_luu (nguoi_dung_id, tin_dang_id) VALUES (?, ?)";
  db.query(sql, [userId, tinDangId], (err, res) => {
    if (err) return callback(err, null);
    callback(null, { message: "Đã lưu tin thành công" });
  });
};

// Bỏ lưu tin đăng
TinDaLuu.unsave = (userId, tinDangId, callback) => {
  const sql = "DELETE FROM tin_da_luu WHERE nguoi_dung_id = ? AND tin_dang_id = ?";
  db.query(sql, [userId, tinDangId], (err, res) => {
    if (err) return callback(err, null);
    if (res.affectedRows === 0) return callback({ message: "Tin chưa được lưu" }, null);
    callback(null, { message: "Đã bỏ lưu tin thành công" });
  });
};

// Lấy danh sách tin đã lưu (có phân trang & JOIN bảng tin_dang)
TinDaLuu.getByUser = (userId, page, limit, callback) => {
  const sql = `
    SELECT 
      td.id as tin_id, 
      td.nguoi_dung_id, 
      td.tinh_id, 
      td.quan_huyen_id,
      td.tieu_de, 
      td.mo_ta, 
      td.gia, 
      td.don_vi_gia, 
      td.dien_tich, 
      td.dia_chi_chi_tiet,
      td.trang_thai, 
      td.la_tin_noi_bat, 
      td.ngay_dang, 
      td.ngay_het_han,
      
      -- ✅ LẤY ẢNH ĐẠI DIỆN TỪ BẢNG anh_tin_dang
      atd.duong_dan_anh as anh_dai_dien,
      
      tt.ten as ten_tinh, 
      qh.ten as ten_quan,
      nd.ho_ten, 
      nd.so_dien_thoai, 
      nd.anh_dai_dien as avatar_nguoi_dung,
      tdl.ngay_luu
    FROM tin_da_luu tdl
    INNER JOIN tin_dang td ON tdl.tin_dang_id = td.id
    
    -- ✅ JOIN BẢNG ẢNH: Lấy ảnh có la_anh_dai_dien = 1
    LEFT JOIN anh_tin_dang atd ON td.id = atd.tin_dang_id AND atd.la_anh_dai_dien = 1
    
    LEFT JOIN tinh_thanh tt ON td.tinh_id = tt.id
    LEFT JOIN quan_huyen qh ON td.quan_huyen_id = qh.id
    LEFT JOIN nguoi_dung nd ON td.nguoi_dung_id = nd.id
    WHERE tdl.nguoi_dung_id = ? AND td.trang_thai = 'da_duyet'
    ORDER BY tdl.ngay_luu DESC
    LIMIT ? OFFSET ?
  `;
  db.query(sql, [userId, limit, (page - 1) * limit], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result);
  });
};

// Đếm tổng số tin đã lưu để phân trang
TinDaLuu.countByUser = (userId, callback) => {
  const sql = `
    SELECT COUNT(*) as total
    FROM tin_da_luu tdl
    INNER JOIN tin_dang td ON tdl.tin_dang_id = td.id
    WHERE tdl.nguoi_dung_id = ? AND td.trang_thai = 'da_duyet'
  `;
  db.query(sql, [userId], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result[0].total);
  });
};

// Kiểm tra nhanh trạng thái đã lưu của một tin
TinDaLuu.checkSaved = (userId, tinDangId, callback) => {
  const sql = "SELECT 1 FROM tin_da_luu WHERE nguoi_dung_id = ? AND tin_dang_id = ? LIMIT 1";
  db.query(sql, [userId, tinDangId], (err, result) => {
    if (err) return callback(err, null);
    callback(null, result.length > 0);
  });
};

module.exports = TinDaLuu;