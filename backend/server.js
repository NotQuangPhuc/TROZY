require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron'); // ✅ THÊM DÒNG NÀY: Import thư viện node-cron
const db = require('./common/db'); // ✅ THÊM DÒNG NÀY: Import database (Sửa đường dẫn './common/db' nếu cần)

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware cơ bản
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Import & Mount route người dùng
const nguoiDungRoutes = require('./routes/nguoi_dungRoute');
const tinhThanhRoutes = require('./routes/tinh_thanhRoute');
const quanHuyenRoutes = require('./routes/quan_huyenRoute.js');
const tinDangRoutes = require('./routes/tin_dangRoute');
const anhTinDangRoutes = require('./routes/anh_tin_dangRoute.js');
const tienIchRoutes = require('./routes/tien_ichRoute.js');
const tinDaLuuRoutes = require('./routes/tin_da_luuRoute.js');
const lienHeRoutes = require('./routes/lien_heRoute.js');
const baiVietRoutes = require('./routes/bai_vietRoute.js');
const goiDichVuRoutes = require('./routes/goi_dich_vuRoute.js');
const goiDaMuaRoutes = require('./routes/goi_da_muaRoute.js');

app.use('/api/nguoi_dung', nguoiDungRoutes);
app.use('/api', tinhThanhRoutes);
app.use('/api', quanHuyenRoutes);
app.use('/api', tinDangRoutes);
app.use('/api', anhTinDangRoutes);
app.use('/api', tienIchRoutes);
app.use('/api', tinDaLuuRoutes);
app.use('/api', lienHeRoutes);
app.use('/api', baiVietRoutes);
app.use('/api', goiDichVuRoutes);
app.use('/api', goiDaMuaRoutes);

// Root endpoint - Kiểm tra server
app.get('/', (req, res) => {
  res.json({ 
    message: '✅ API Server đang chạy',
    endpoints: {
      login: 'POST /api/nguoi_dung/login',
      register: 'POST /api/nguoi_dung/register',
      getUsers: 'GET /api/nguoi_dung/users',
      getUser: 'GET /api/nguoi_dung/users/:id'
    }
  });
});

// ========================================================
// ✅ BOT QUÉT TIN HẾT HẠN (Chạy mỗi ngày lúc 00:00 Nửa đêm)
// ========================================================
cron.schedule('0 0 * * *', () => {
  console.log("⏳ Bắt đầu quét các tin đăng đã hết hạn...");

  // Tìm các tin có ngày_het_han < thời gian hiện tại và chuyển sang trạng thái ẩn
  const sql = `
    UPDATE tin_dang 
    SET trang_thai = 'tam_an' 
    WHERE ngay_het_han < NOW() 
      AND trang_thai = 'da_duyet'
  `;

  db.query(sql, (err, result) => {
    if (err) {
      console.error("❌ Lỗi khi tự động ẩn tin:", err);
    } else if (result.affectedRows > 0) {
      console.log(`✅ Đã tự động ẩn ${result.affectedRows} tin đăng quá hạn 30 ngày.`);
    } else {
      console.log("✅ Không có tin đăng nào hết hạn hôm nay.");
    }
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API không tồn tại' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({ 
    success: false, 
    message: err.message 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server chạy tại: http://localhost:${PORT}`);
  console.log(`🤖 Bot quét tin tự động đã được kích hoạt!`); // ✅ Báo cho bạn biết Bot đã chạy
});

module.exports = app;