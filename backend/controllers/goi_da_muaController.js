const GoiDaMua = require('../models/goi_da_muaModel');
const GoiDichVu = require('../models/goi_dich_vuModel');
const Users = require('../models/nguoi_dungModel');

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

// Tạo đơn mua gói mới
exports.create = async (req, res) => {
  // Nhận nguoi_dung_id từ React Native gửi lên
  const userId = req.user?.id || req.body.nguoi_dung_id; 
  if (!userId) return res.status(401).json({ success: false, message: "Chưa đăng nhập" });

  const { goi_id, phuong_thuc_thanh_toan } = req.body;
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
      res.status(201).json({ success: true, message: "Tạo đơn thành công.", data: result });
    });
  } catch (err) {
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

// Xác nhận thanh toán (Dành cho Admin hoặc Callback từ cổng thanh toán)
exports.confirmPayment = (req, res) => {
  const id = parseInt(req.params.id); // Đây là ID của đơn hàng (goi_da_mua)
  const { ma_giao_dich, so_ngay } = req.body;

  if (isNaN(id) || !ma_giao_dich || !so_ngay) {
    return res.status(400).json({ success: false, message: "Thiếu thông tin xác nhận" });
  }

  // 1. Lấy thông tin đơn hàng để biết ai là người mua
  GoiDaMua.getById(id, (err, orderInfo) => {
    if (err || !orderInfo) return res.status(404).json({ success: false, message: "Không tìm thấy đơn" });

    // 2. Cập nhật đơn hàng thành Đã thanh toán
    GoiDaMua.confirmPayment(id, { ma_giao_dich, so_ngay: parseInt(so_ngay) }, (err, result) => {
      if (err) return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      
      // 3. ĐỔI VAI TRÒ NGƯỜI DÙNG THÀNH CHỦ NHÀ
      Users.update({ vai_tro: 'chu_nha' }, orderInfo.nguoi_dung_id, (errUser) => {
        if (errUser) console.error("Lỗi khi update vai trò:", errUser);
        
        res.status(200).json({ 
          success: true, 
          message: "Thanh toán thành công. Tài khoản đã nâng cấp thành Chủ nhà!" 
        });
      });
    });
  });
};