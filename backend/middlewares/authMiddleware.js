const jwt = require('jsonwebtoken');
require('dotenv').config();

// Middleware xác thực token
const authenticate = (req, res, next) => {
  // Lấy token từ header Authorization
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ 
      success: false, 
      message: "Token không được cung cấp" 
    });
  }

  // Kiểm tra format "Bearer <token>"
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ 
      success: false, 
      message: "Token không hợp lệ. Format: Bearer <token>" 
    });
  }

  const token = authHeader.substring(7); // Lấy phần token sau "Bearer "
  
  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Gắn thông tin user vào request (id, email, vai_tro)
    next(); // Tiếp tục middleware/route tiếp theo
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: "Token đã hết hạn. Vui lòng đăng nhập lại" 
      });
    }
    return res.status(401).json({ 
      success: false, 
      message: "Token không hợp lệ" 
    });
  }
};

// Middleware kiểm tra quyền (role-based)
const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: "Chưa đăng nhập" 
      });
    }

    if (!allowedRoles.includes(req.user.vai_tro)) {
      return res.status(403).json({ 
        success: false, 
        message: "Bạn không có quyền truy cập tài nguyên này" 
      });
    }

    next();
  };
};

// Middleware kiểm tra admin
const isAdmin = (req, res, next) => {
  if (!req.user || req.user.vai_tro !== 'quan_tri') {
    return res.status(403).json({ 
      success: false, 
      message: "Yêu cầu quyền quản trị viên" 
    });
  }
  next();
};

// Middleware kiểm tra chủ nhà
const isLandlord = (req, res, next) => {
  if (!req.user || (req.user.vai_tro !== 'chu_nha' && req.user.vai_tro !== 'quan_tri')) {
    return res.status(403).json({ 
      success: false, 
      message: "Yêu cầu quyền chủ nhà" 
    });
  }
  next();
};

module.exports = {
  authenticate,
  checkRole,
  isAdmin,
  isLandlord
};