import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, ScrollView, TextInput, TouchableOpacity, Image,
  Alert, Modal, FlatList, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { API_ENDPOINTS } from '../config/apiConfig';

const PostScreen = ({ 
  user, 
  onGoBack, 
  editData = null,
  onGoToBuyPackage // ✅ THÊM PROP ĐỂ CHUYỂN SANG TRANG MUA GÓI
}: {
  user: any, 
  onGoBack: () => void, 
  editData?: any | null,
  onGoToBuyPackage?: () => void
}) => {
  
  // --- STATE FORM DATA ---
  const [tieuDe, setTieuDe] = useState(editData?.tieu_de || '');
  const [moTa, setMoTa] = useState(editData?.mo_ta || '');
  const [gia, setGia] = useState(editData?.gia?.toString() || '');
  const [donViGia, setDonViGia] = useState(editData?.don_vi_gia || 'trieu');
  const [dienTich, setDienTich] = useState(editData?.dien_tich?.toString() || '');
  const [diaChiChiTiet, setDiaChiChiTiet] = useState(editData?.dia_chi_chi_tiet || '');
  
  // --- STATE ĐỊA CHỈ ---
  const [provinces, setProvinces] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<any>(
    editData?.tinh_id ? { id: editData.tinh_id, ten: editData.ten_tinh || '' } : null
  );
  const [selectedDistrict, setSelectedDistrict] = useState<any>(
    editData?.quan_huyen_id ? { id: editData.quan_huyen_id, ten: editData.ten_quan || '' } : null
  );
  const [showProvinceModal, setShowProvinceModal] = useState(false);
  const [showDistrictModal, setShowDistrictModal] = useState(false);

  // --- STATE ẢNH CŨ (khi edit) ---
  const [existingImages, setExistingImages] = useState<any[]>(editData?.danh_sach_anh || []);
  const [imagesToDelete, setImagesToDelete] = useState<number[]>([]);

  // --- STATE TIỆN ÍCH ---
  const [amenities, setAmenities] = useState({
    co_may_lanh: editData?.co_may_lanh || false,
    co_may_nong_lanh: editData?.co_may_nong_lanh || false,
    co_giuong: editData?.co_giuong || false,
    co_tu_quan_ao: editData?.co_tu_quan_ao || false,
    co_ban_ghe: editData?.co_ban_ghe || false,
    co_tu_lanh: editData?.co_tu_lanh || false,
    co_may_giat: editData?.co_may_giat || false,
    co_wifi: editData?.co_wifi ?? true,
    co_cho_de_xe: editData?.co_cho_de_xe ?? true,
    co_thang_may: editData?.co_thang_may || false,
    co_ban_cong: editData?.co_ban_cong || false,
    da_noi_that: editData?.da_noi_that || false,
    co_video: editData?.co_video || false,
  });

  // --- STATE ẢNH MỚI ---
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  // ✅ CHẶN NGAY TỪ ĐẦU NẾU KHÔNG PHẢI CHỦ NHÀ
  if (user && user.vai_tro === 'nguoi_thue') {
    return (
      <View style={styles.blockContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onGoBack}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
          <Text style={styles.headerTitle}>Đăng tin cho thuê</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.blockContent}>
          <Ionicons name="lock-closed" size={80} color="#e03c31" style={{ marginBottom: 20 }} />
          <Text style={styles.blockTitle}>Chức năng bị khóa</Text>
          <Text style={styles.blockText}>
            Bạn đang sử dụng tài khoản <Text style={{fontWeight: 'bold'}}>Người thuê</Text>. 
            Để đăng tin cho thuê phòng trọ, bạn cần nâng cấp lên tài khoản Chủ nhà bằng cách mua gói dịch vụ.
          </Text>
          
          <TouchableOpacity 
            style={styles.upgradeBtn} 
            onPress={() => {
              if (onGoToBuyPackage) {
                onGoToBuyPackage();
              } else {
                Alert.alert("Lỗi", "Chưa kết nối chức năng chuyển trang Mua Gói.");
              }
            }}
          >
            <Ionicons name="star" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.upgradeBtnText}>Mua gói dịch vụ ngay</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // --- NẾU LÀ CHỦ NHÀ, TIẾP TỤC RENDER FORM BÌNH THƯỜNG ---

  useEffect(() => { fetchProvinces(); }, []);
  useEffect(() => {
    if (editData?.tinh_id && selectedProvince?.id) fetchDistricts(selectedProvince.id);
  }, [selectedProvince?.id]);

  const fetchProvinces = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.PROVINCES);
      const result = await response.json();
      if (result.success) setProvinces(result.data);
    } catch (error) { console.error("Lỗi lấy tỉnh:", error); }
  };

  const fetchDistricts = async (provinceId: number) => {
    try {
      const response = await fetch(`${API_ENDPOINTS.DISTRICTS}?tinh_id=${provinceId}`);
      const result = await response.json();
      if (result.success) setDistricts(result.data);
    } catch (error) { console.error("Lỗi lấy quận:", error); }
  };

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Thông báo', 'Cần quyền truy cập thư viện ảnh!'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true, allowsEditing: false, quality: 0.8,
      selectionLimit: 10 - images.length,
    });
    if (!result.canceled && result.assets) {
      const newImages = result.assets.map((asset, idx) => ({
        uri: asset.uri, type: 'image/jpeg', name: `photo_${Date.now()}_${idx}.jpg`,
      }));
      setImages([...images, ...newImages]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Thông báo', 'Cần quyền truy cập camera!'); return; }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.8,
    });
    if (!result.canceled && result.assets) {
      const newImage = { uri: result.assets[0].uri, type: 'image/jpeg', name: `photo_${Date.now()}.jpg` };
      setImages([...images, newImage]);
    }
  };

  const removeImage = (index: number) => {
    Alert.alert("Xóa ảnh", "Bạn có chắc muốn xóa ảnh này?", [
      { text: "Hủy", style: "cancel" },
      { text: "Xóa", style: "destructive", onPress: () => setImages(images.filter((_, i) => i !== index)) }
    ]);
  };

  const removeExistingImage = (imageId: number, index: number) => {
    Alert.alert("Xóa ảnh", "Bạn có chắc muốn xóa ảnh này?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa", 
        style: "destructive",
        onPress: () => {
          setExistingImages(prev => prev.filter((_, i) => i !== index));
          setImagesToDelete(prev => [...prev, imageId]);
        }
      }
    ]);
  };

  const setAsRepresentative = (index: number) => {
    if (index === 0) { Alert.alert("Thông báo", "Ảnh này đã là ảnh đại diện"); return; }
    const selectedImage = images[index];
    const newImages = [selectedImage, ...images.filter((_, i) => i !== index)];
    setImages(newImages);
    Alert.alert("Thành công", "Đã đặt làm ảnh đại diện (ảnh đầu tiên)");
  };

  const uploadImagesViaBackend = async (tinDangId: number) => {
    if (images.length === 0) { Alert.alert("Lỗi", "Vui lòng chọn ít nhất 1 ảnh"); return null; }
    setUploadingImages(true);
    try {
      const formData = new FormData();
      images.forEach((image, index) => {
        // @ts-ignore
        formData.append('photos', { uri: image.uri, name: image.name || `photo_${index}.jpg`, type: image.type || 'image/jpeg' });
      });
      const uploadUrl = API_ENDPOINTS.UPLOAD_ANH_TIN_DANG(tinDangId);
      const response = await fetch(uploadUrl, { method: 'POST', body: formData, headers: { 'Content-Type': 'multipart/form-data' } });
      const result = await response.json();
      if (result.success) {
        const urls = result.data.map((img: any) => img.duong_dan_anh);
        return urls;
      } else { throw new Error(result.message || 'Upload thất bại'); }
    } catch (error: any) {
      console.error('❌ Lỗi upload:', error);
      Alert.alert("Lỗi", `Không thể upload ảnh: ${error.message}`);
      return null;
    } finally { setUploadingImages(false); }
  };

  const validateForm = () => {
    if (!tieuDe.trim()) { Alert.alert("Lỗi", "Vui lòng nhập tiêu đề"); return false; }
    if (!gia || parseFloat(gia) <= 0) { Alert.alert("Lỗi", "Vui lòng nhập giá hợp lệ"); return false; }
    if (!dienTich || parseFloat(dienTich) <= 0) { Alert.alert("Lỗi", "Vui lòng nhập diện tích hợp lệ"); return false; }
    if (!selectedProvince) { Alert.alert("Lỗi", "Vui lòng chọn tỉnh/thành phố"); return false; }
    if (!selectedDistrict) { Alert.alert("Lỗi", "Vui lòng chọn quận/huyện"); return false; }
    if (!diaChiChiTiet.trim()) { Alert.alert("Lỗi", "Vui lòng nhập địa chỉ chi tiết"); return false; }
    if (!editData && images.length === 0) { Alert.alert("Lỗi", "Vui lòng thêm ít nhất 1 ảnh"); return false; }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    if (!user) { Alert.alert("Lỗi", "Vui lòng đăng nhập để đăng tin"); return; }
    
    setLoading(true);
    try {
      const formatNumberInput = (value: string) => {
        if (!value) return 0;
        return parseFloat(value.replace(',', '.')); 
      };
      
      const postData = {
        nguoi_dung_id: user.id,
        tinh_id: selectedProvince?.id,
        quan_huyen_id: selectedDistrict?.id,
        tieu_de: tieuDe, 
        mo_ta: moTa,
        gia: formatNumberInput(gia), 
        don_vi_gia: donViGia,
        dien_tich: formatNumberInput(dienTich), 
        dia_chi_chi_tiet: diaChiChiTiet,
        ...amenities,
        ...(editData?.id && { id: editData.id }),
        images_to_delete: imagesToDelete || [], 
      };

      let result;
      if (editData?.id) {
        // 🔄 EDIT MODE
        const response = await fetch(`${API_ENDPOINTS.TIN_DANG}/${editData.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData),
        });
        result = await response.json();
        if (!result.success) throw new Error(result.message || 'Không thể cập nhật tin');
        if (images.length > 0) await uploadImagesViaBackend(editData.id);
        Alert.alert("Thành công ✏️", "Tin đã cập nhật và đang chờ admin duyệt lại.", [{ text: "OK", onPress: () => onGoBack() }]);
      } else {
        // ➕ CREATE MODE
        const response = await fetch(API_ENDPOINTS.TIN_DANG, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(postData),
        });
        result = await response.json();
        if (!result.success) throw new Error(result.message || 'Không thể tạo tin đăng');
        const tinDangId = result.data.id;
        if (images.length > 0) {
          const uploadedUrls = await uploadImagesViaBackend(tinDangId);
          if (!uploadedUrls) {
            Alert.alert("Cảnh báo", "Tin đã tạo nhưng upload ảnh thất bại.", [{ text: "OK", onPress: () => onGoBack() }]);
            return;
          }
        }
        Alert.alert("Thành công 🎉", "Tin đăng của bạn đang chờ admin duyệt.", [{ text: "OK", onPress: () => onGoBack() }]);
      }
    } catch (error: any) {
      console.error("❌ Lỗi submit:", error);
      Alert.alert("Lỗi", error.message || "Có lỗi xảy ra. Vui lòng thử lại");
    } finally { setLoading(false); }
  };

  const toggleAmenity = (key: string) => {
    setAmenities({ ...amenities, [key]: !amenities[key as keyof typeof amenities] });
  };

  const renderAmenityItem = (key: string, label: string, icon: string) => (
    <TouchableOpacity key={key} style={[styles.amenityItem, amenities[key as keyof typeof amenities] && styles.amenityActive]} onPress={() => toggleAmenity(key)}>
      <Ionicons name={icon as any} size={20} color={amenities[key as keyof typeof amenities] ? '#fff' : '#666'} />
      <Text style={[styles.amenityText, amenities[key as keyof typeof amenities] && styles.amenityTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onGoBack}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
        <Text style={styles.headerTitle}>{editData ? 'Chỉnh sửa tin' : 'Đăng tin cho thuê'}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        {/* THÔNG TIN CƠ BẢN */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin cơ bản</Text>
          <TextInput style={styles.input} placeholder="Tiêu đề tin đăng *" placeholderTextColor="#999" value={tieuDe} onChangeText={setTieuDe} />
          <TextInput style={[styles.input, styles.textArea]} placeholder="Mô tả chi tiết (tùy chọn)" placeholderTextColor="#999" value={moTa} onChangeText={setMoTa} multiline numberOfLines={4} />
          <View style={styles.row}>
            <View style={styles.halfInput}><TextInput style={styles.input} placeholder="Giá *" placeholderTextColor="#999" value={gia} onChangeText={setGia} keyboardType="numeric" /></View>
            <View style={styles.unitSelector}>
              <TouchableOpacity style={styles.unitButton} onPress={() => setDonViGia(donViGia === 'trieu' ? 'ty' : 'trieu')}>
                <Text style={styles.unitText}>{donViGia === 'trieu' ? 'Triệu' : 'Tỷ'}</Text>
                <Ionicons name="chevron-down" size={16} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.halfInput}><TextInput style={styles.input} placeholder="Diện tích (m²) *" placeholderTextColor="#999" value={dienTich} onChangeText={setDienTich} keyboardType="numeric" /></View>
          </View>
        </View>

        {/* ĐỊA CHỈ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Địa chỉ</Text>
          <TouchableOpacity style={styles.selectBox} onPress={() => setShowProvinceModal(true)}>
            <Ionicons name="location-outline" size={20} color="#666" />
            <Text style={styles.selectText}>{selectedProvince ? selectedProvince.ten : 'Chọn tỉnh/thành phố *'}</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.selectBox} onPress={() => selectedProvince && setShowDistrictModal(true)} disabled={!selectedProvince}>
            <Ionicons name="map-outline" size={20} color="#666" />
            <Text style={styles.selectText}>{selectedDistrict ? selectedDistrict.ten : 'Chọn quận/huyện *'}</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
          <TextInput style={styles.input} placeholder="Số nhà, tên đường *" placeholderTextColor="#999" value={diaChiChiTiet} onChangeText={setDiaChiChiTiet} />
        </View>

        {/* TIỆN ÍCH */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tiện ích</Text>
          <View style={styles.amenityGrid}>
            {renderAmenityItem('co_may_lanh', 'Máy lạnh', 'snow')}
            {renderAmenityItem('co_may_nong_lanh', 'Nóng lạnh', 'thermometer')}
            {renderAmenityItem('co_giuong', 'Giường', 'bed')}
            {renderAmenityItem('co_tu_quan_ao', 'Tủ quần áo', 'shirt')}
            {renderAmenityItem('co_ban_ghe', 'Bàn ghế', 'calendar')}
            {renderAmenityItem('co_tu_lanh', 'Tủ lạnh', 'flash')}
            {renderAmenityItem('co_may_giat', 'Máy giặt', 'sync')}
            {renderAmenityItem('co_wifi', 'Wifi', 'wifi')}
            {renderAmenityItem('co_cho_de_xe', 'Chỗ để xe', 'car')}
            {renderAmenityItem('co_thang_may', 'Thang máy', 'arrow-up')}
            {renderAmenityItem('co_ban_cong', 'Ban công', 'home')}
            {renderAmenityItem('da_noi_that', 'Full nội thất', 'cube')}
          </View>
        </View>

        {/* ẢNH */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ảnh phòng trọ</Text>
          <Text style={styles.hintText}>{editData ? 'Thêm ảnh mới (tối đa 10). Ảnh đầu tiên sẽ là ảnh đại diện.' : 'Tối đa 10 ảnh. Ảnh đầu tiên sẽ là ảnh đại diện.'}</Text>

          {/* ✅ HIỂN THỊ ẢNH CŨ KHI EDIT */}
          {editData && existingImages && existingImages.length > 0 && (
            <View style={styles.existingImagesSection}>
              <Text style={styles.existingImagesTitle}>Ảnh hiện tại:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {existingImages.map((img, idx) => (
                  <View key={img.id || idx} style={styles.existingImageWrapper}>
                    <Image 
                      source={{ 
                        uri: img.duong_dan_anh 
                          ? (img.duong_dan_anh.startsWith('http') 
                              ? img.duong_dan_anh 
                              : `${API_ENDPOINTS.BASE_URL}${img.duong_dan_anh}`)
                          : 'https://via.placeholder.com/80x60' 
                      }} 
                      style={styles.existingImage} 
                    />
                    {img.la_anh_dai_dien ? (
                      <View style={styles.representativeBadge}>
                        <Text style={styles.representativeText}>Đại diện</Text>
                      </View>
                    ) : null}
                    <TouchableOpacity 
                      style={styles.removeExistingButton} 
                      onPress={() => removeExistingImage(img.id, idx)}
                    >
                      <Ionicons name="close-circle" size={24} color="#f44336" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.imageGrid}>
            {images.map((img, index) => (
              <View key={index} style={styles.imageWrapper}>
                <Image source={{ uri: img.uri }} style={styles.previewImage} />
                {index === 0 ? (
                  <View style={styles.badgeRepresentative}>
                    <Ionicons name="star" size={12} color="#fff" />
                    <Text style={styles.badgeText}>Đại diện</Text>
                  </View>
                ) : null}
                <View style={styles.imageActions}>
                  {index !== 0 ? (
                    <TouchableOpacity 
                      style={styles.actionButton} 
                      onPress={() => setAsRepresentative(index)}
                    >
                      <Ionicons name="star-outline" size={18} color="#fff" />
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity 
                    style={styles.actionButton} 
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="trash-outline" size={18} color="#fff" />
                  </TouchableOpacity>
                </View>
                <View style={styles.imageNumber}>
                  <Text style={styles.numberText}>{String(index + 1)}</Text>
                </View>
              </View>
            ))}
            
            {images.length < 10 && (
              <>
                <TouchableOpacity style={styles.addButton} onPress={pickImages}>
                  <Ionicons name="images-outline" size={32} color="#ff6600" />
                  <Text style={styles.addButtonText}>Chọn ảnh</Text>
                  <Text style={styles.addSubText}>Từ thư viện</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.addButton} onPress={takePhoto}>
                  <Ionicons name="camera-outline" size={32} color="#ff6600" />
                  <Text style={styles.addButtonText}>Chụp ảnh</Text>
                  <Text style={styles.addSubText}>Từ camera</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          {uploadingImages && <View style={styles.uploadProgress}><ActivityIndicator size="large" color="#ff6600" /><Text style={styles.uploadText}>Đang upload {images.length} ảnh lên server...</Text></View>}
        </View>

        {/* NÚT ĐĂNG TIN */}
        <TouchableOpacity style={[styles.submitButton, (loading || uploadingImages) && styles.submitButtonDisabled]} onPress={handleSubmit} disabled={loading || uploadingImages}>
          {loading || uploadingImages ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>{editData ? 'Cập nhật tin' : 'Đăng tin ngay'}</Text>}
        </TouchableOpacity>
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* MODAL CHỌN TỈNH/QUẬN */}
      <Modal visible={showProvinceModal} animationType="slide" transparent={true} onRequestClose={() => setShowProvinceModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn tỉnh/thành phố</Text>
              <TouchableOpacity onPress={() => setShowProvinceModal(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>
            </View>
            <FlatList data={provinces} keyExtractor={(item) => item.id.toString()} renderItem={({ item }) => (
              <TouchableOpacity style={styles.modalItem} onPress={() => { setSelectedProvince(item); fetchDistricts(item.id); setShowProvinceModal(false); }}>
                <Text style={styles.modalItemText}>{item.ten}</Text><Ionicons name="chevron-forward" size={20} color="#ccc" />
              </TouchableOpacity>
            )} />
          </View>
        </View>
      </Modal>

      <Modal visible={showDistrictModal} animationType="slide" transparent={true} onRequestClose={() => setShowDistrictModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn quận/huyện</Text>
              <TouchableOpacity onPress={() => setShowDistrictModal(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>
            </View>
            <FlatList data={districts} keyExtractor={(item) => item.id.toString()} renderItem={({ item }) => (
              <TouchableOpacity style={styles.modalItem} onPress={() => { setSelectedDistrict(item); setShowDistrictModal(false); }}>
                <Text style={styles.modalItemText}>{item.ten}</Text><Ionicons name="chevron-forward" size={20} color="#ccc" />
              </TouchableOpacity>
            )} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  scrollView: { flex: 1 },
  
  // Các style mới chặn người thuê
  blockContainer: { flex: 1, backgroundColor: '#fff' },
  blockContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
  blockTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  blockText: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 30 },
  upgradeBtn: { flexDirection: 'row', backgroundColor: '#e67e22', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25, alignItems: 'center', elevation: 3 },
  upgradeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  section: { backgroundColor: '#fff', padding: 15, marginTop: 10 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, backgroundColor: '#fff', marginBottom: 12 },
  textArea: { height: 100, textAlignVertical: 'top' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInput: { width: '45%' },
  unitSelector: { width: '10%', justifyContent: 'center' },
  unitButton: { alignItems: 'center', paddingVertical: 10 },
  unitText: { fontSize: 12, color: '#333', fontWeight: '600' },
  selectBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 12, backgroundColor: '#fff' },
  selectText: { flex: 1, marginLeft: 10, color: '#333', fontSize: 14 },
  hintText: { fontSize: 12, color: '#999', marginBottom: 10 },
  
  // Existing images
  existingImagesSection: { marginBottom: 15, padding: 10, backgroundColor: '#f9f9f9', borderRadius: 8 },
  existingImagesTitle: { fontSize: 13, color: '#666', marginBottom: 8, fontWeight: '500' },
  existingImageWrapper: { width: 80, height: 60, borderRadius: 6, marginRight: 8, backgroundColor: '#eee', position: 'relative' },
  existingImage: { width: '100%', height: '100%', borderRadius: 6 },
  representativeBadge: { position: 'absolute', top: 4, left: 4, backgroundColor: '#ff6600', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 3 },
  representativeText: { color: '#fff', fontSize: 8, fontWeight: '600' },
  removeExistingButton: { position: 'absolute', top: -8, right: -8, backgroundColor: '#fff', borderRadius: 12, elevation: 3 },
  
  amenityGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  amenityItem: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8, width: '48%', backgroundColor: '#fff' },
  amenityActive: { backgroundColor: '#ff6600', borderColor: '#ff6600' },
  amenityText: { marginLeft: 8, fontSize: 13, color: '#666' },
  amenityTextActive: { color: '#fff', fontWeight: '600' },
  
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  imageWrapper: { width: '48%', height: 120, borderRadius: 8, overflow: 'hidden', marginBottom: 10, position: 'relative', backgroundColor: '#f0f0f0' },
  previewImage: { width: '100%', height: '100%' },
  badgeRepresentative: { position: 'absolute', top: 5, left: 5, backgroundColor: '#ff6600', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', marginLeft: 3 },
  imageActions: { position: 'absolute', top: 5, right: 5, flexDirection: 'row' },
  actionButton: { backgroundColor: 'rgba(0,0,0,0.6)', padding: 5, borderRadius: 4, marginLeft: 5 },
  imageNumber: { position: 'absolute', bottom: 5, left: 5, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  numberText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  addButton: { width: '48%', height: 120, borderWidth: 2, borderColor: '#ff6600', borderStyle: 'dashed', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 10, backgroundColor: '#fff5f0' },
  addButtonText: { color: '#ff6600', fontSize: 14, marginTop: 8, fontWeight: '600' },
  addSubText: { color: '#999', fontSize: 11, marginTop: 2 },
  uploadProgress: { alignItems: 'center', padding: 15, backgroundColor: '#f9f9f9', borderRadius: 8, marginTop: 10 },
  uploadText: { marginTop: 10, color: '#666', fontSize: 13 },
  
  submitButton: { backgroundColor: '#ff6600', marginHorizontal: 15, marginVertical: 20, paddingVertical: 15, borderRadius: 8, alignItems: 'center' },
  submitButtonDisabled: { backgroundColor: '#ccc' },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  modalItemText: { fontSize: 15, color: '#333' },
});

export default PostScreen;