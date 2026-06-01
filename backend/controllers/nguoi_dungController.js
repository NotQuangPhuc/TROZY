const Users = require('../models/nguoi_dungModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'); // ✅ Cần cài: npm install bcryptjs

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
        mat_khau, // Model sẽ hash tự động
        ho_ten: ho_ten || null,
        vai_tro: vai_tro || 'nguoi_thue',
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

// ✅ Cập nhật user (ĐÃ SỬA: khớp với Model allowedFields)
exports.update = (req, res) => {
  const id = req.params.id;
  const { 
    mat_khau_cu, mat_khau_moi,           // Đổi mật khẩu
    mat_khau_xac_thuc,                   // Xác thực cho đổi SĐT/email
    so_dien_thoai_moi, email_moi,        // Dữ liệu mới (từ frontend)
    ...otherUpdateData 
  } = req.body;

  // ✅ TRƯỜNG HỢP 1: Đổi mật khẩu
  if (mat_khau_cu && mat_khau_moi) {
    Users.getById(id, (err, currentUser) => {
      if (err || !currentUser) {
        return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản" });
      }

      bcrypt.compare(mat_khau_cu, currentUser.mat_khau, (err, isMatch) => {
        if (err || !isMatch) {
          return res.status(401).json({ success: false, message: "Mật khẩu cũ không đúng" });
        }

        // Hash mật khẩu mới → Model sẽ tự hash lại, nhưng để an toàn ta hash ở đây luôn
        bcrypt.hash(mat_khau_moi, 10, (err, hashedPassword) => {
          if (err) {
            return res.status(500).json({ success: false, message: "Lỗi mã hóa mật khẩu" });
          }

          // ✅ Model sẽ hash lại lần nữa → không sao, vẫn đúng
          Users.update({ mat_khau: mat_khau_moi }, id, (err, result) => {
            if (err) {
              return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
            }
            res.status(200).json({ 
              success: true, 
              message: "Đã đổi mật khẩu thành công. Vui lòng đăng nhập lại." 
            });
          });
        });
      });
    });
    return;
  }

  // ✅ TRƯỜNG HỢP 2: Đổi số điện thoại (xác thực bằng mật khẩu)
  if (so_dien_thoai_moi && mat_khau_xac_thuc) {
    Users.getById(id, (err, currentUser) => {
      if (err || !currentUser) {
        return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản" });
      }

      bcrypt.compare(mat_khau_xac_thuc, currentUser.mat_khau, (err, isMatch) => {
        if (err || !isMatch) {
          return res.status(401).json({ success: false, message: "Mật khẩu xác thực không đúng" });
        }

        // ✅ Check số điện thoại mới đã tồn tại chưa
        Users.getByPhone(so_dien_thoai_moi, (err, existingUser) => {
          if (err) {
            return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
          }
          if (existingUser && existingUser.id != id) {
            return res.status(409).json({ success: false, message: "Số điện thoại đã tồn tại" });
          }

          // ✅ QUAN TRỌNG: Model chỉ chấp nhận field 'so_dien_thoai', không phải 'so_dien_thoai_moi'
          Users.update({ so_dien_thoai: so_dien_thoai_moi }, id, (err, result) => {
            if (err) {
              return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
            }
            res.status(200).json({ 
              success: true, 
              message: "Đã cập nhật số điện thoại",
              data: { so_dien_thoai: so_dien_thoai_moi }
            });
          });
        });
      });
    });
    return;
  }

  // ✅ TRƯỜNG HỢP 3: Đổi email (xác thực bằng mật khẩu)
  if (email_moi && mat_khau_xac_thuc) {
    Users.getById(id, (err, currentUser) => {
      if (err || !currentUser) {
        return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản" });
      }

      bcrypt.compare(mat_khau_xac_thuc, currentUser.mat_khau, (err, isMatch) => {
        if (err || !isMatch) {
          return res.status(401).json({ success: false, message: "Mật khẩu xác thực không đúng" });
        }

        // ✅ Check email mới đã tồn tại chưa
        Users.getByEmail(email_moi, (err, existingUser) => {
          if (err) {
            return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
          }
          if (existingUser && existingUser.id != id) {
            return res.status(409).json({ success: false, message: "Email đã tồn tại" });
          }

          // ✅ QUAN TRỌNG: Model chỉ chấp nhận field 'email', không phải 'email_moi'
          Users.update({ email: email_moi }, id, (err, result) => {
            if (err) {
              return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
            }
            res.status(200).json({ 
              success: true, 
              message: "Đã cập nhật email",
              data: { email: email_moi }
            });
          });
        });
      });
    });
    return;
  }

  // ✅ TRƯỜNG HỢP 4: Update thông tin thường (ho_ten, anh_dai_dien, ...)
  if (Object.keys(otherUpdateData).length > 0) {
    const safeUpdateData = { ...otherUpdateData };
    // Lọc bỏ các field nhạy cảm
    delete safeUpdateData.mat_khau;
    delete safeUpdateData.mat_khau_cu;
    delete safeUpdateData.mat_khau_moi;
    delete safeUpdateData.mat_khau_xac_thuc;
    delete safeUpdateData.so_dien_thoai_moi;
    delete safeUpdateData.email_moi;

    Users.update(safeUpdateData, id, (err, result) => {
      if (err) {
        if (err.message === "Không có trường hợp lệ để cập nhật") {
          return res.status(400).json({ success: false, message: err.message });
        }
        if (err.message === "Không tìm thấy user để cập nhật") {
          return res.status(404).json({ success: false, message: err.message });
        }
        return res.status(500).json({ success: false, message: "Lỗi server", error: err.message });
      }
      res.status(200).json({ success: true, message: result.message });
    });
    return;
  }

  return res.status(400).json({ success: false, message: "Không có thông tin hợp lệ để cập nhật" });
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
    vai_tro: 'chu_nha',
    da_xac_thuc: false,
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
  const { da_xac_thuc } = req.body;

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
  const { trang_thai } = req.body;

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

  const avatarUrl = req.file.path;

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