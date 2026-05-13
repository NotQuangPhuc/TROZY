const Users = require('../models/nguoi_dungModel');
const jwt = require('jsonwebtoken');

// Lấy danh sách user (có phân trang & lọc)
exports.getAll = (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const filters = {
    vai_tro: req.query.vai_tro,
    trang_thai: req.query.trang_thai,
    keyword: req.query.keyword
  };

  Users.getAll(page, limit, filters, (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ 
      success: true, 
      data: result,
      pagination: { page, limit }
    });
  });
};

// Lấy user theo ID
exports.getById = (req, res) => {
  const id = req.params.id;
  Users.getById(id, (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    if (!result) {
      return res.status(404).json({ message: "Không tìm thấy user" });
    }
    // Không trả về mat_khau
    const { mat_khau, ...safeUser } = result;
    res.status(200).json({ success: true, data: safeUser });
  });
};

// Tạo user mới (Đăng ký)
exports.create = (req, res) => {
  const { email, so_dien_thoai, mat_khau, ho_ten, vai_tro } = req.body;

  // Validate bắt buộc
  if (!email || !so_dien_thoai || !mat_khau) {
    return res.status(400).json({ message: "Email, số điện thoại và mật khẩu là bắt buộc" });
  }

  // Kiểm tra email/SĐT đã tồn tại
  Users.getByEmail(email, (err, existingEmail) => {
    if (err) return res.status(500).json({ message: "Lỗi server", error: err.message });
    if (existingEmail) {
      return res.status(409).json({ message: "Email đã tồn tại" });
    }

    Users.getByPhone(so_dien_thoai, (err, existingPhone) => {
      if (err) return res.status(500).json({ message: "Lỗi server", error: err.message });
      if (existingPhone) {
        return res.status(409).json({ message: "Số điện thoại đã tồn tại" });
      }

      // Chuẩn bị dữ liệu insert
      const newUser = {
        email,
        so_dien_thoai,
        mat_khau,
        ho_ten: ho_ten || null,
        vai_tro: vai_tro || 'nguoi_thue', // Mặc định là người thuê
        da_xac_thuc: false,
        trang_thai: 'hoat_dong'
      };

      Users.insert(newUser, (err, result) => {
        if (err) {
          if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: "Email hoặc số điện thoại đã tồn tại" });
          }
          return res.status(500).json({ message: "Lỗi server", error: err.message });
        }
        const { mat_khau, ...safeUser } = result;
        res.status(201).json({ 
          message: "Đăng ký thành công", 
          data: safeUser 
        });
      });
    });
  });
};

// Cập nhật user
exports.update = (req, res) => {
  const id = req.params.id;
  const updateData = req.body;

  Users.update(updateData, id, (err, result) => {
    if (err) {
      if (err.message === "Không có trường hợp lệ để cập nhật") {
        return res.status(400).json({ message: err.message });
      }
      if (err.message === "Không tìm thấy user để cập nhật") {
        return res.status(404).json({ message: err.message });
      }
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Xóa user (Soft delete)
exports.delete = (req, res) => {
  const id = req.params.id;
  Users.delete(id, (err, result) => {
    if (err) {
      if (err.message === "Không tìm thấy user để xóa") {
        return res.status(404).json({ message: err.message });
      }
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    res.status(200).json({ success: true, message: result.message });
  });
};

// Đăng nhập chung (tự động nhận diện vai_tro)
exports.login = (req, res) => {
  const { email, mat_khau } = req.body;

  if (!email || !mat_khau) {
    return res.status(400).json({ message: "Email và mật khẩu là bắt buộc" });
  }

  Users.login(email, mat_khau, (err, user) => {
    if (err) {
      const statusCode = err.message.includes("không tồn tại") || err.message.includes("không đúng") ? 401 : 403;
      return res.status(statusCode).json({ message: err.message });
    }

    // Tạo JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, vai_tro: user.vai_tro },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(200).json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        user,
        token
      }
    });
  });
};

// Đăng ký riêng cho chủ nhà (vai_tro = 'chu_nha')
exports.registerLandlord = (req, res) => {
  const { email, so_dien_thoai, mat_khau, ho_ten } = req.body;

  if (!email || !so_dien_thoai || !mat_khau) {
    return res.status(400).json({ message: "Email, số điện thoại và mật khẩu là bắt buộc" });
  }

  const newLandlord = {
    email,
    so_dien_thoai,
    mat_khau,
    ho_ten: ho_ten || null,
    vai_tro: 'chu_nha', // Bắt buộc là chủ nhà
    da_xac_thuc: false, // Chưa xác thực, cần admin duyệt
    trang_thai: 'hoat_dong'
  };

  Users.insert(newLandlord, (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: "Email hoặc số điện thoại đã tồn tại" });
      }
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    const { mat_khau, ...safeUser } = result;
    res.status(201).json({
      message: "Đăng ký chủ nhà thành công. Vui lòng chờ admin xác thực tài khoản.",
      data: safeUser
    });
  });
};

// Admin: Duyệt/Xác thực chủ nhà
exports.verifyLandlord = (req, res) => {
  const id = req.params.id;
  const { da_xac_thuc } = req.body; // true = đã xác thực

  Users.update({ da_xac_thuc: da_xac_thuc !== undefined ? da_xac_thuc : true }, id, (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    res.status(200).json({
      success: true,
      message: da_xac_thuc ? "Đã xác thực chủ nhà" : "Đã hủy xác thực",
      data: result
    });
  });
};

// Admin: Khóa/Mở khóa user
exports.toggleStatus = (req, res) => {
  const id = req.params.id;
  const { trang_thai } = req.body; // 'hoat_dong' | 'bi_khoa' | 'ngung_hoat_dong'

  const validStatus = ['hoat_dong', 'bi_khoa', 'ngung_hoat_dong'];
  if (!validStatus.includes(trang_thai)) {
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });
  }

  Users.update({ trang_thai }, id, (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err.message });
    }
    res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái user thành: ${trang_thai}`,
      data: result
    });
  });
};

exports.updateAvatar = (req, res) => {
  const id = req.params.id;
  
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Không có file nào được tải lên" });
  }

  const avatarUrl = req.file.path; // Đây là link ảnh từ Cloudinary trả về

  // Gọi Model Update trường anh_dai_dien vào DB
  Users.update({ anh_dai_dien: avatarUrl }, id, (err, result) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Lỗi DB", error: err.message });
    }
    res.status(200).json({ 
      success: true, 
      message: "Cập nhật ảnh đại diện thành công", 
      data: { anh_dai_dien: avatarUrl } 
    });
  });
};