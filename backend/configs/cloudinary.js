const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: 'di4higxxz',
  api_key: '618582766815968',
  api_secret: 'ZvLConBRaAMem7sad9AiMrS6YQw'
});

const avatarStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'user_avatars', // Tên thư mục trên Cloudinary
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'],
  },
});

const baiVietStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'bai_viet_images', // Ảnh bài viết sẽ vào đây
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'],
  },
});

const anhTinDangStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'anh_tin_dang_images', // Ảnh bài viết sẽ vào đây
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'],
  },
});

const uploadAvatar = multer({ storage: avatarStorage });
const uploadBaiViet = multer({ storage: baiVietStorage });
const uploadAnhTinDang = multer({ storage: anhTinDangStorage });

module.exports = {
  uploadAvatar,
  uploadBaiViet,
  uploadAnhTinDang
};