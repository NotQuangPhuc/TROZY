// controllers/goi_da_muaController.js
const GoiDaMua = require('../models/goi_da_muaModel');
const GoiDichVu = require('../models/goi_dich_vuModel');
const Users = require('../models/nguoi_dungModel');
const db = require('../common/db'); // ✅ Sửa path đúng: common/db

// 🎯 Helper: Lấy gói đang active của user
const getActivePackage = (userId, callback) => {
  const filters = {
    nguoi_dung_id: userId,
    trang_thai: 'hoat_dong'
  };
  
  GoiDaMua.getAll(filters, 1, 10, (err, data) => {
    if (err) return callback(err, null);
    
    const now = new Date();
    const active = data.find(item => {
      if (!item.ngay_ket_thuc) return false;
      return new Date(item.ngay_ket_thuc) >= now;
    });
    
    callback(null, active || null);
  });
};

// 🎯 Helper: Hủy/hết hạn gói cũ khi nâng cấp
const deactivateOldPackage = (userId, currentGoiId, newGoiId, connection, callback) => {
  const query = `
    UPDATE goi_da_mua 
    SET trang_thai = 'het_han'
    WHERE nguoi_dung_id = ? 
      AND goi_id = ? 
      AND trang_thai = 'hoat_dong'
      AND id != ?
  `;
  
  connection.query(query, [userId, currentGoiId, newGoiId], (err, result) => {
    callback(err, result);
  });
};

// Lấy danh sách gói đã mua (Admin)
exports.getAll = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  
  const filters = {
    nguoi_dung_id: req.query.nguoi_dung_id,
    trang_thai: req.query.trang_thai,
    trang_thai_thanh_toan: req.query.trang_thai_thanh_toan,
    goi_id: req.query.goi_id,
    keyword: req.query.keyword
  };

  GoiDaMua.count(filters, (errCount, total) => {
    if (errCount) total = 0;
    
    GoiDaMua.getAll(filters, page, limit, (err, data) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      
      res.status(200).json({
        success: true,
        data,
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    });
  });
};

// Lấy chi tiết đơn mua gói
exports.getById = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  GoiDaMua.getById(id, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    if (!result) return res.status(404).json({ success: false, message: "Không tìm thấy đơn mua gói" });
    res.status(200).json({ success: true, data: result });
  });
};

// Lấy danh sách gói đã mua của user hiện tại
exports.getMyPackages = (req, res) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  GoiDaMua.getByUser(userId, page, limit, (err, data) => {
    if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    res.status(200).json({ success: true, data });
  });
};

// ✅ SỬA: Tạo đơn mua gói mới - THÊM VALIDATION CHẶN DOWNGRADE
exports.create = async (req, res) => {
  const userId = req.user?.id || req.body.nguoi_dung_id; 
  if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });

  const { goi_id, phuong_thuc_thanh_toan, is_upgrade, goi_cu_id } = req.body;
  if (!goi_id || !phuong_thuc_thanh_toan) {
    return res.status(400).json({ success: false, message: "Thiếu goi_id hoặc phương thức thanh toán" });
  }

  try {
    const goiInfo = await new Promise((resolve, reject) => {
      GoiDichVu.getById(goi_id, (err, result) => err ? reject(err) : resolve(result));
    });

    if (!goiInfo || !goiInfo.hien_thi) {
      return res.status(404).json({ success: false, message: "Gói dịch vụ không tồn tại" });
    }

    // 🎯 VALIDATION: Nếu không phải upgrade, kiểm tra chặn downgrade
    if (!is_upgrade) {
      const activePackage = await new Promise((resolve) => {
        getActivePackage(userId, (err, pkg) => resolve(pkg));
      });

      if (activePackage) {
        const currentPrice = activePackage.don_gia || activePackage.gia || activePackage.tong_tien;
        const newPrice = goiInfo.gia;

        if (newPrice <= currentPrice) {
          return res.status(400).json({ 
            success: false, 
            message: `Không thể mua gói thấp hơn gói "${activePackage.ten_goi}" đang hoạt động. Vui lòng chọn gói cao hơn để nâng cấp.` 
          });
        }
      }
    }

    const newOrder = {
      nguoi_dung_id: userId,
      goi_id,
      ngay_bat_dau: null, 
      ngay_ket_thuc: null,
      trang_thai: 'cho_thanh_toan', 
      phuong_thuc_thanh_toan,
      trang_thai_thanh_toan: 'cho_thanh_toan',
      ma_giao_dich: null,
      tong_tien: goiInfo.gia,
      ngay_mua: new Date()
    };

    GoiDaMua.create(newOrder, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      res.status(201).json({ 
        success: true, 
        message: "Tạo đơn thành công.", 
        data: result,
        goi_info: {
          ten_goi: goiInfo.ten_goi,
          gia: goiInfo.gia,
          so_ngay_su_dung: goiInfo.so_ngay_su_dung
        }
      });
    });
  } catch (err) {
    console.error('Lỗi create order:', err);
    res.status(500).json({ success: false, message: "Lỗi xử lý đơn hàng", error: err.message });
  }
};

// Cập nhật thông tin đơn hàng
exports.update = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  GoiDaMua.update(req.body, id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không tìm thấy")) return res.status(404).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Hủy đơn mua gói
exports.cancel = (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ success: false, message: "ID không hợp lệ" });

  GoiDaMua.cancel(id, (err, result) => {
    if (err) {
      if (err.message?.includes("Không thể hủy")) return res.status(400).json({ success: false, message: err.message });
      return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// ✅ SỬA: Xác nhận thanh toán - THÊM LOGIC NÂNG CẤP VỚI TRANSACTION
exports.confirmPayment = (req, res) => {
  const id = parseInt(req.params.id);
  const { ma_giao_dich, so_ngay, is_upgrade, previous_package_id, so_tien_chenh_lech } = req.body;

  if (isNaN(id) || !ma_giao_dich || !so_ngay) {
    return res.status(400).json({ success: false, message: "Thiếu thông tin xác nhận" });
  }

  // ✅ Dùng db.getConnection() từ common/db
  db.getConnection((errConn, connection) => {
    if (errConn) {
      console.error('Lỗi kết nối DB:', errConn);
      return res.status(500).json({ success: false, message: "Lỗi kết nối database" });
    }

    connection.beginTransaction((errTx) => {
      if (errTx) {
        connection.release(); // ✅ Quan trọng: release connection khi lỗi
        return res.status(500).json({ success: false, message: "Lỗi transaction" });
      }

      GoiDaMua.getByIdWithConnection(id, connection, (err, orderInfo) => {
        if (err || !orderInfo) {
          connection.rollback(() => connection.release());
          return res.status(404).json({ success: false, message: "Không tìm thấy đơn" });
        }

        const userId = orderInfo.nguoi_dung_id;
        const newGoiId = orderInfo.goi_id;

        // 🎯 Nếu là nâng cấp: Hủy gói cũ trước
        const processUpgrade = (callback) => {
          if (!is_upgrade || !previous_package_id) {
            return callback(null);
          }

          deactivateOldPackage(userId, previous_package_id, newGoiId, connection, (errDeactivate) => {
            if (errDeactivate) {
              console.error('Lỗi hủy gói cũ:', errDeactivate);
            }
            callback(null);
          });
        };

        processUpgrade((err) => {
          if (err) {
            connection.rollback(() => connection.release());
            return res.status(500).json({ success: false, message: "Lỗi xử lý nâng cấp" });
          }

          // Cập nhật đơn hàng hiện tại
          const ngay_bat_dau = new Date();
          const ngay_ket_thuc = new Date(ngay_bat_dau);
          ngay_ket_thuc.setDate(ngay_bat_dau.getDate() + parseInt(so_ngay));

          const updateData = {
            ma_giao_dich,
            trang_thai: 'hoat_dong',
            trang_thai_thanh_toan: 'da_thanh_toan',
            ngay_bat_dau,
            ngay_ket_thuc,
          };

          if (so_tien_chenh_lech) {
            updateData.tong_tien = so_tien_chenh_lech;
          }

          GoiDaMua.updateWithConnection(updateData, id, connection, (errUpdate) => {
            if (errUpdate) {
              connection.rollback(() => connection.release());
              return res.status(500).json({ success: false, message: "Lỗi cập nhật đơn hàng", error: errUpdate.message });
            }

            // Cập nhật vai trò user thành chủ nhà
            const updateUserRole = (cb) => {
              if (orderInfo.vai_tro_nguoi_dung === 'chu_nha') {
                return cb(null);
              }
              
              Users.updateWithConnection({ vai_tro: 'chu_nha' }, userId, connection, (errUser) => {
                if (errUser) console.error("Lỗi update vai trò:", errUser);
                cb(null);
              });
            };

            updateUserRole((errRole) => {
              if (errRole) {
                connection.rollback(() => connection.release());
                return res.status(500).json({ success: false, message: "Lỗi cập nhật tài khoản" });
              }

              // Commit transaction
              connection.commit((errCommit) => {
                connection.release(); // ✅ Luôn release connection sau khi commit/rollback
                
                if (errCommit) {
                  console.error('Lỗi commit:', errCommit);
                  return res.status(500).json({ success: false, message: "Lỗi hoàn tất giao dịch" });
                }

                res.status(200).json({ 
                  success: true, 
                  message: is_upgrade 
                    ? "Nâng cấp thành công! Quyền lợi đã được cộng dồn." 
                    : "Thanh toán thành công. Tài khoản đã nâng cấp thành Chủ nhà!",
                  data: {
                    order_id: id,
                    ngay_ket_thuc: ngay_ket_thuc,
                    is_upgrade: !!is_upgrade
                  }
                });
              });
            });
          });
        });
      });
    });
  });
};