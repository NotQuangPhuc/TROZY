//const IP_ADDRESS = '192.168.31.121';//wifi
const IP_ADDRESS = '172.20.10.5';
const PORT = '3000';
const BASE_URL = `http://${IP_ADDRESS}:${PORT}/api`;

export const API_ENDPOINTS = {
  BASE_URL: BASE_URL,
  
// === NGƯỜI DÙNG ===
  LOGIN: `${BASE_URL}/nguoi_dung/login`,
  REGISTER: `${BASE_URL}/nguoi_dung/register`,
  GET_ALL_USERS: `${BASE_URL}/nguoi_dung/users`,
  USER: `${BASE_URL}/nguoi_dung/users`,
  UPDATE_AVATAR: (id: number) => `${BASE_URL}/nguoi_dung/update-avatar/${id}`,

// === ĐỊA CHỈ ===
  PROVINCES: `${BASE_URL}/tinh-thanh`,
  DISTRICTS: `${BASE_URL}/quan-huyen`,

// === TIN ĐĂNG ===
  TIN_DANG: `${BASE_URL}/tin-dang`,
  TIN_DANG_BY_ID: (id: number) => `${BASE_URL}/tin-dang/${id}`,
  TIN_DANG_APPROVED: `${BASE_URL}/tin-dang/approved`,  // ✅ MỚI
  TIN_DANG_MY_LISTINGS: (userId: number) => `${BASE_URL}/tin-dang/my-listings?nguoi_dung_id=${userId}`,
  TIN_DANG_HOME: `${BASE_URL}/listings/home`,
  INCREMENT_VIEW: (id: number) => `${BASE_URL}/tin-dang/${id}/increment-view`,
  INCREMENT_CONTACT: (id: number) => `${BASE_URL}/tin-dang/${id}/increment-contact`,

// === ẢNH TIN ĐĂNG ===
  ANH_TIN_DANG: `${BASE_URL}/anh-tin-dang`,
  ANH_TIN_DANG_BY_ID: (tinDangId: number) => `${BASE_URL}/anh-tin-dang/${tinDangId}/anh`,
  UPLOAD_ANH_TIN_DANG: (tinDangId: number) => `${BASE_URL}/anh-tin-dang/${tinDangId}/upload`,
  SET_REPRESENTATIVE: (tinDangId: number, imageId: number) => 
    `${BASE_URL}/tin-dang/${tinDangId}/anh/${imageId}/set-representative`,
  DELETE_ANH: (imageId: number) => `${BASE_URL}/anh-tin-dang/${imageId}`,

// === TIN ĐÃ LƯU ✨ ===
  TIN_DA_LUU_SAVE: `${BASE_URL}/tin-da-luu`,
  TIN_DA_LUU_UNSAVE: (tinDangId: number) => `${BASE_URL}/tin-da-luu/${tinDangId}`,
  TIN_DA_LUU_CHECK: (tinDangId: number) => `${BASE_URL}/tin-da-luu/check/${tinDangId}`,
  TIN_DA_LUU_MY_SAVED: `${BASE_URL}/tin-da-luu`,

// === BÀI VIẾT (BLOG) ===
  BAI_VIET: `${BASE_URL}/bai-viet`,
  BAI_VIET_BY_ID: (id: number) => `${BASE_URL}/bai-viet/${id}`,
  BAI_VIET_BY_SLUG: (slug: string) => `${BASE_URL}/bai-viet/slug/${slug}`,

// === TIỆN ÍCH (nếu có) ===
  TIEN_ICH: `${BASE_URL}/tien-ich`,

// === GÓI DỊCH VỤ ===
  GOI_DICH_VU: `${BASE_URL}/goi-dich-vu`,
  GOI_DICH_VU_BY_ID: (id: number) => `${BASE_URL}/goi-dich-vu/${id}`,

// === GÓI ĐÃ MUA ===
  GOI_DA_MUA: `${BASE_URL}/goi-da-mua`,
  CONFIRM_PAYMENT: (orderId: number) => `${BASE_URL}/goi-da-mua/${orderId}/confirm-payment`,

// === LIÊN HỆ ===
  LIEN_HE: `${BASE_URL}/lien-he`, 
  LIEN_HE_BY_TIN_DANG: (tinDangId: number) => `${BASE_URL}/tin-dang/${tinDangId}/lien-he`,
  SEND_CONTACT: (tinDangId: number) => `${BASE_URL}/tin-dang/${tinDangId}/lien-he`,

};

export default BASE_URL;