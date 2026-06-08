import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
  FlatList,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

const { width } = Dimensions.get('window');

interface TinDangDetail {
  id: number;
  tieu_de: string;
  mo_ta: string;
  gia: number;
  don_vi_gia: string;
  dien_tich: number;
  dia_chi_chi_tiet: string;
  ten_tinh: string;
  ten_quan: string;
  anh_dai_dien: string | null;
  la_tin_noi_bat: boolean;
  co_video: boolean;
  ngay_dang: string;
  ngay_het_han: string;
  luot_xem: number;
  luot_luu: number;
  luot_lien_he: number;
  ho_ten: string;
  so_dien_thoai: string;
  email: string;
  avatar_nguoi_dung: string | null;
  da_xac_thuc: boolean;
  vai_tro: string;
  co_may_lanh: boolean;
  co_may_nong_lanh: boolean;
  co_giuong: boolean;
  co_tu_quan_ao: boolean;
  co_ban_ghe: boolean;
  co_tu_lanh: boolean;
  co_may_giat: boolean;
  co_wifi: boolean;
  co_cho_de_xe: boolean;
  co_thang_may: boolean;
  co_ban_cong: boolean;
  da_noi_that: boolean;
}

interface TinDangDetailScreenProps {
  route?: any;
  navigation?: any;
  post?: TinDangDetail | null;
  onGoBack?: () => void;
  user?: { id: number; ho_ten?: string; so_dien_thoai?: string; email?: string } | null; 
}

const TinDangDetailScreen: React.FC<TinDangDetailScreenProps> = ({ 
  route, 
  navigation, 
  post: postFromProps,
  onGoBack,
  user
}) => {
  const initialPost = postFromProps || route?.params?.tinDang;
  
  const [detail, setDetail] = useState<TinDangDetail | null>(initialPost || null);
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(!initialPost);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  // ✅ STATE CHO FORM LIÊN HỆ
  const [contactModalVisible, setContactModalVisible] = useState<boolean>(false);
  const [contactName, setContactName] = useState<string>(user?.ho_ten || '');
  const [contactPhone, setContactPhone] = useState<string>(user?.so_dien_thoai || '');
  const [contactEmail, setContactEmail] = useState<string>(user?.email || '');
  const [contactMessage, setContactMessage] = useState<string>('Chào bạn, tôi đang quan tâm đến phòng trọ này. Vui lòng tư vấn thêm cho tôi nhé!');
  const [sendingContact, setSendingContact] = useState<boolean>(false);
  
  const hasIncrementedView = useRef<boolean>(false);
  const hasCheckedSaved = useRef<boolean>(false); 

  const incrementViewCount = async (tinDangId: number) => {
    if (hasIncrementedView.current) return;
    hasIncrementedView.current = true;
    
    try {
      const response = await fetch(API_ENDPOINTS.INCREMENT_VIEW(tinDangId), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const result = await response.json();
      if (result.success && result.data?.newViewCount !== undefined && detail) {
        setDetail(prev => prev ? { ...prev, luot_xem: result.data.newViewCount } : prev);
      }
    } catch (error) {
      console.warn('⚠️ Lỗi tăng lượt xem:', error);
    }
  };

  const incrementContactCount = async (tinDangId: number) => {
    try {
      const response = await fetch(API_ENDPOINTS.INCREMENT_CONTACT(tinDangId), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const result = await response.json();
      
      if (result.success && detail) {
        // Cập nhật local state để hiển thị số mới ngay
        setDetail(prev => prev ? { ...prev, luot_lien_he: (prev.luot_lien_he || 0) + 1 } : prev);
      }
    } catch (error) {
      console.warn('⚠️ Lỗi tăng lượt liên hệ:', error);
      // Không alert lỗi để không làm phiền user, chỉ log để debug
    }
  };

  const checkSavedStatus = async (userId: number, tinDangId: number) => {
    try {
      const response = await fetch(
        `${API_ENDPOINTS.TIN_DA_LUU_CHECK(tinDangId)}?nguoi_dung_id=${userId}`,
        { method: 'GET' }
      );
      const result = await response.json();
      if (result.success && typeof result.isSaved === 'boolean') {
        setIsSaved(result.isSaved);
      }
    } catch (error) {
      console.warn('⚠️ Lỗi kiểm tra trạng thái lưu:', error);
    }
  };

  const handleSaveToggle = async () => {
    if (!user?.id) {
      Alert.alert('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để lưu tin vào danh sách yêu thích.', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đăng nhập', onPress: () => navigation?.navigate?.('Login') }
      ]);
      return;
    }

    if (saving || !detail?.id) return;
    setSaving(true);

    try {
      const userId = user.id;
      const tinDangId = detail.id;

      if (!isSaved) {
        const response = await fetch(API_ENDPOINTS.TIN_DA_LUU_SAVE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nguoi_dung_id: userId, tin_dang_id: tinDangId }),
        });
        const result = await response.json();
        
        if (result.success) {
          setIsSaved(true);
          Alert.alert('Thành công', 'Đã lưu tin vào danh sách yêu thích');
        } else {
          Alert.alert('Lỗi', result.message || 'Không thể lưu tin');
        }
      } else {
        const response = await fetch(API_ENDPOINTS.TIN_DA_LUU_UNSAVE(tinDangId), {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nguoi_dung_id: userId }),
        });
        const result = await response.json();
        
        if (result.success) {
          setIsSaved(false);
          Alert.alert('Thành công', 'Đã bỏ lưu tin');
        } else {
          Alert.alert('Lỗi', result.message || 'Không thể bỏ lưu tin');
        }
      }
    } catch (error) {
      console.error('Lỗi toggle save:', error);
      Alert.alert('Lỗi', 'Không thể kết nối đến server');
    } finally {
      setSaving(false);
    }
  };

  // ✅ HÀM GỬI LIÊN HỆ ĐẾN API
  const handleSendContact = async () => {
    if (!contactPhone.trim() && !contactEmail.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng cung cấp ít nhất Số điện thoại hoặc Email để chủ nhà có thể liên hệ lại.');
      return;
    }

    if (!detail?.id) {
      Alert.alert('Lỗi', 'Không tìm thấy thông tin tin đăng');
      return;
    }

    setSendingContact(true);
    try {
      // ✅ Gọi API POST /tin-dang/:tinDangId/lien-he
      const response = await fetch(`${API_ENDPOINTS.SEND_CONTACT(detail.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tin_dang_id: detail.id,
          ten_nguoi_lien_he: contactName || user?.ho_ten || 'Khách vãng lai',
          so_dien_thoai: contactPhone,
          email: contactEmail,
          noi_dung: contactMessage,
          // ✅ Tự động gửi nguoi_dung_id nếu đã đăng nhập
          ...(user?.id && { nguoi_dung_id: user.id }),
        }),
      });

      const result = await response.json();

      if (result.success) {
        // ✅ Tăng lượt liên hệ trong bảng tin_dang
        await incrementContactCount(detail.id);
        
        Alert.alert('Tuyệt vời!', 'Lời nhắn của bạn đã được gửi thành công đến chủ nhà. Họ sẽ liên hệ lại với bạn sớm nhất.');
        setContactModalVisible(false);
        setContactMessage('Chào bạn, tôi đang quan tâm đến phòng trọ này. Vui lòng tư vấn thêm cho tôi nhé!');
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể gửi lời nhắn lúc này.');
      }
    } catch (error) {
      console.error('Lỗi gửi liên hệ:', error);
      Alert.alert('Lỗi kết nối', 'Vui lòng kiểm tra lại mạng và thử lại.');
    } finally {
      setSendingContact(false);
    }
  };

  useEffect(() => {
    const postId = initialPost?.id;
    
    if (postId && !hasIncrementedView.current) {
      incrementViewCount(postId);
    }
    
    if (postId && user?.id && !hasCheckedSaved.current) {
      hasCheckedSaved.current = true;
      checkSavedStatus(user.id, postId);
    }
    
    if (initialPost) {
      if (postId && !initialPost.mo_ta) {
        fetchDetail(postId);
        fetchImages(postId);
      } else {
        fetchImages(postId);
        setLoading(false);
      }
    }
  }, [initialPost?.id, user?.id]);

  const fetchDetail = async (id: number) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_ENDPOINTS.TIN_DANG_BY_ID(id)}`);
      const result = await response.json();
      
      if (result.success) {
        const formattedDetail = {
          ...result.data,
          la_tin_noi_bat: Boolean(result.data.la_tin_noi_bat),
          co_video: Boolean(result.data.co_video),
          da_xac_thuc: Boolean(result.data.da_xac_thuc),
          co_may_lanh: Boolean(result.data.co_may_lanh),
          co_may_nong_lanh: Boolean(result.data.co_may_nong_lanh),
          co_giuong: Boolean(result.data.co_giuong),
          co_tu_quan_ao: Boolean(result.data.co_tu_quan_ao),
          co_ban_ghe: Boolean(result.data.co_ban_ghe),
          co_tu_lanh: Boolean(result.data.co_tu_lanh),
          co_may_giat: Boolean(result.data.co_may_giat),
          co_wifi: Boolean(result.data.co_wifi),
          co_cho_de_xe: Boolean(result.data.co_cho_de_xe),
          co_thang_may: Boolean(result.data.co_thang_may),
          co_ban_cong: Boolean(result.data.co_ban_cong),
          da_noi_that: Boolean(result.data.da_noi_that),
        };
        setDetail(formattedDetail);
      } else {
        Alert.alert('Lỗi', 'Không thể tải chi tiết tin đăng');
      }
    } catch (error) {
      console.error('Lỗi fetch detail:', error);
      Alert.alert('Lỗi', 'Không thể kết nối server');
    } finally {
      setLoading(false);
    }
  };

  const fetchImages = async (tinDangId: number) => {
    try {
      const response = await fetch(`${API_ENDPOINTS.ANH_TIN_DANG_BY_ID(tinDangId)}`);
      const result = await response.json();
      
      if (result.success) {
        setImages(result.data);
      }
    } catch (error) {
      console.error('Lỗi fetch images:', error);
    }
  };

  const formatPrice = (gia: number, donVi: string) => {
    const unit = donVi === 'trieu' ? 'Triệu' : donVi === 'ty' ? 'Tỷ' : '';
    return `${gia.toLocaleString()} ${unit}/tháng`;
  };

  const formatDate = (dateString: string | Date) => {
    if (!dateString) return '-';
    try {
      const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
      if (isNaN(date.getTime())) return String(dateString);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      });
    } catch (error) {
      return String(dateString);
    }
  };

  const handleCall = () => {
    if (detail?.so_dien_thoai) {
      Alert.alert('Gọi điện', `Bạn có muốn gọi ${detail.ho_ten}?`, [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Gọi', 
          onPress: () => {
            if (detail?.id) {
              incrementContactCount(detail.id);
            }
            Linking.openURL(`tel:${detail.so_dien_thoai}`);
          } 
        }
      ]);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${detail?.tieu_de}\nGiá: ${detail ? formatPrice(detail.gia, detail.don_vi_gia) : ''}\nĐịa chỉ: ${detail?.dia_chi_chi_tiet}, ${detail?.ten_quan}, ${detail?.ten_tinh}`,
      });
    } catch (error) {
      console.error('Lỗi share:', error);
    }
  };

  const handleBack = () => {
    if (onGoBack) {
      onGoBack();
    } else if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const getAmenities = () => {
    if (!detail) return [];
    const amenities = [];
    if (Boolean(detail.co_may_lanh)) amenities.push({ icon: 'snow', label: 'Máy lạnh' });
    if (Boolean(detail.co_may_nong_lanh)) amenities.push({ icon: 'thermometer', label: 'Nóng lạnh' });
    if (Boolean(detail.co_giuong)) amenities.push({ icon: 'bed', label: 'Giường' });
    if (Boolean(detail.co_tu_quan_ao)) amenities.push({ icon: 'shirt', label: 'Tủ quần áo' });
    if (Boolean(detail.co_ban_ghe)) amenities.push({ icon: 'calendar', label: 'Bàn ghế' });
    if (Boolean(detail.co_tu_lanh)) amenities.push({ icon: 'flash', label: 'Tủ lạnh' });
    if (Boolean(detail.co_may_giat)) amenities.push({ icon: 'sync', label: 'Máy giặt' });
    if (Boolean(detail.co_wifi)) amenities.push({ icon: 'wifi', label: 'Wifi' });
    if (Boolean(detail.co_cho_de_xe)) amenities.push({ icon: 'car', label: 'Chỗ để xe' });
    if (Boolean(detail.co_thang_may)) amenities.push({ icon: 'arrow-up', label: 'Thang máy' });
    if (Boolean(detail.co_ban_cong)) amenities.push({ icon: 'home', label: 'Ban công' });
    if (Boolean(detail.da_noi_that)) amenities.push({ icon: 'cube', label: 'Full nội thất' });
    return amenities;
  };

  const renderCarouselItem = ({ item }: any) => (
    <View style={styles.carouselItem}>
      <Image
        source={{
          uri: item.duong_dan_anh?.startsWith('http')
            ? item.duong_dan_anh
            : `${API_ENDPOINTS.TIN_DANG.replace('/tin-dang', '')}${item.duong_dan_anh}`,
        }}
        style={styles.carouselImage}
        resizeMode="cover"
      />
    </View>
  );

  if (Boolean(loading)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ff6600" />
        <Text style={styles.loadingText}>Đang tải chi tiết...</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#ccc" />
        <Text style={styles.errorText}>Không tìm thấy tin đăng</Text>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const amenities = getAmenities();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButtonHeader} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        
        <View style={styles.headerActions}>
          <TouchableOpacity 
            onPress={handleSaveToggle} 
            style={styles.headerAction}
            disabled={saving}
          >
            <Ionicons
              name={isSaved ? 'heart' : 'heart-outline'}
              size={24}
              color={isSaved ? '#e03c31' : '#333'}
            />
            {saving && (
              <ActivityIndicator size="small" color="#ff6600" style={{ position: 'absolute', top: -2, right: -2 }} />
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShare} style={styles.headerAction}>
            <Ionicons name="share-social-outline" size={24} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={styles.carouselContainer}>
          {images.length > 0 ? (
            <>
              <FlatList
                data={images}
                renderItem={renderCarouselItem}
                keyExtractor={(item) => item.id.toString()}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => {
                  const index = Math.round(e.nativeEvent.contentOffset.x / width);
                  setCurrentImageIndex(index);
                }}
                scrollEventThrottle={16}
                decelerationRate="fast"
              />
              {images.length > 1 && (
                <View style={styles.imageCounter}>
                  <Text style={styles.counterText}>
                    {currentImageIndex + 1}/{images.length}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.noImage}>
              <Ionicons name="image-outline" size={64} color="#ccc" />
              <Text style={styles.noImageText}>Chưa có ảnh</Text>
            </View>
          )}
        </View>

        {/* Main Info */}
        <View style={styles.mainInfo}>
          <Text style={styles.title}>{detail.tieu_de}</Text>
          
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(detail.gia, detail.don_vi_gia)}</Text>
            {Boolean(detail.la_tin_noi_bat) && (
              <View style={styles.featuredBadge}>
                <Ionicons name="star" size={14} color="#fff" />
                <Text style={styles.featuredBadgeText}>Nổi bật</Text>
              </View>
            )}
          </View>

          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={18} color="#666" />
            <Text style={styles.locationText}>
              {detail.dia_chi_chi_tiet}, {detail.ten_quan}, {detail.ten_tinh}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="resize-outline" size={18} color="#0056b3" />
              <Text style={styles.metaText}>{detail.dien_tich} m²</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="eye-outline" size={18} color="#666" />
              <Text style={styles.metaText}>{detail.luot_xem} lượt xem</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={18} color="#666" />
              <Text style={styles.metaText}>{formatDate(detail.ngay_dang)}</Text>
            </View>
          </View>
        </View>

        {/* Amenities */}
        {amenities.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tiện ích</Text>
            <View style={styles.amenitiesGrid}>
              {amenities.map((amenity, index) => (
                <View key={index} style={styles.amenityItem}>
                  <Ionicons name={amenity.icon as any} size={20} color="#ff6600" />
                  <Text style={styles.amenityText}>{amenity.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mô tả chi tiết</Text>
          <Text style={styles.description}>
            {detail.mo_ta || 'Chủ nhà chưa cập nhật mô tả chi tiết.'}
          </Text>
        </View>

        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin liên hệ</Text>
          <View style={styles.contactCard}>
            <View style={styles.contactHeader}>
              {Boolean(detail.avatar_nguoi_dung) ? (
                <Image
                  source={{
                    uri: detail.avatar_nguoi_dung?.startsWith('http')
                      ? detail.avatar_nguoi_dung
                      : `${API_ENDPOINTS.TIN_DANG.replace('/tin-dang', '')}${detail.avatar_nguoi_dung}`,
                  }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={32} color="#fff" />
                </View>
              )}
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{detail.ho_ten}</Text>
                <View style={styles.badgeRow}>
                  {Boolean(detail.da_xac_thuc) && (
                    <View style={styles.verifiedBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#fff" />
                      <Text style={styles.verifiedText}>Đã xác thực</Text>
                    </View>
                  )}
                  <Text style={styles.roleText}>
                    {detail.vai_tro === 'chu_nha' ? 'Chủ nhà' : 'Người đăng'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.contactDetails}>
              <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL(`tel:${detail.so_dien_thoai}`)}>
                <Ionicons name="call-outline" size={20} color="#0056b3" />
                <Text style={styles.contactText}>{detail.so_dien_thoai}</Text>
              </TouchableOpacity>
              
              {Boolean(detail.email) && (
                <TouchableOpacity style={styles.contactItem} onPress={() => Linking.openURL(`mailto:${detail.email}`)}>
                  <Ionicons name="mail-outline" size={20} color="#0056b3" />
                  <Text style={styles.contactText}>{detail.email}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Other Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin khác</Text>
          <View style={styles.infoTable}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Ngày đăng:</Text>
              <Text style={styles.infoValue}>{formatDate(detail.ngay_dang)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Hết hạn:</Text>
              <Text style={styles.infoValue}>{formatDate(detail.ngay_het_han)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Lượt xem:</Text>
              <Text style={styles.infoValue}>{detail.luot_xem}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Lượt lưu:</Text>
              <Text style={styles.infoValue}>{detail.luot_luu}</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        {/* ✅ ĐÃ SỬA: Bấm vào mở Form Liên Hệ thay vì SMS */}
        <TouchableOpacity style={styles.actionButtonSecondary} onPress={() => setContactModalVisible(true)}>
          <Ionicons name="chatbubble-outline" size={22} color="#ff6600" />
          <Text style={styles.actionButtonTextSecondary}>Lời nhắn</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButtonPrimary} onPress={handleCall}>
          <Ionicons name="call" size={22} color="#fff" />
          <Text style={styles.actionButtonTextPrimary}>Gọi ngay</Text>
        </TouchableOpacity>
      </View>

      {/* ==================================================== */}
      {/* ✅ MODAL GỬI LỜI NHẮN TƯ VẤN (Gửi API Liên Hệ)       */}
      {/* ==================================================== */}
      <Modal visible={contactModalVisible} animationType="slide" transparent={true} onRequestClose={() => setContactModalVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Gửi lời nhắn cho chủ nhà</Text>
              <TouchableOpacity onPress={() => setContactModalVisible(false)}>
                <Ionicons name="close" size={26} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 10 }}>
              <Text style={styles.modalSubTitle}>Bạn muốn hỏi thêm thông tin về phòng trọ này? Hãy để lại thông tin để chủ nhà liên hệ lại nhé.</Text>
              
              <Text style={styles.inputLabel}>Họ và tên</Text>
              <TextInput style={styles.textInput} placeholder="Nhập họ tên của bạn" value={contactName} onChangeText={setContactName} />

              <Text style={styles.inputLabel}>Số điện thoại *</Text>
              <TextInput style={styles.textInput} placeholder="Để chủ nhà có thể gọi cho bạn" keyboardType="phone-pad" value={contactPhone} onChangeText={setContactPhone} />

              <Text style={styles.inputLabel}>Email (Tùy chọn)</Text>
              <TextInput style={styles.textInput} placeholder="Nhập email nếu có" keyboardType="email-address" value={contactEmail} onChangeText={setContactEmail} />

              <Text style={styles.inputLabel}>Lời nhắn</Text>
              <TextInput style={[styles.textInput, styles.textArea]} multiline numberOfLines={4} placeholder="Nhập nội dung tin nhắn..." value={contactMessage} onChangeText={setContactMessage} textAlignVertical="top" />

              <TouchableOpacity style={[styles.submitContactBtn, sendingContact && { backgroundColor: '#ccc' }]} onPress={handleSendContact} disabled={sendingContact}>
                {sendingContact ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitContactBtnText}>Gửi yêu cầu ngay</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666', fontSize: 14 },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  errorText: { marginTop: 15, fontSize: 16, color: '#666' },
  backButton: { marginTop: 20, backgroundColor: '#ff6600', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  backButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 15, backgroundColor: '#fff', elevation: 2 },
  backButtonHeader: { padding: 5 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  headerAction: { marginLeft: 15, padding: 5 },

  carouselContainer: { backgroundColor: '#fff', height: 250 },
  carouselItem: { width: width, height: 250, backgroundColor: '#f0f0f0' },
  carouselImage: { width: '100%', height: '100%' },
  imageCounter: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15 },
  counterText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  noImage: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noImageText: { marginTop: 10, color: '#999', fontSize: 14 },

  mainInfo: { backgroundColor: '#fff', padding: 15, marginTop: 10 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 10, lineHeight: 24 },
  priceRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  price: { fontSize: 22, fontWeight: 'bold', color: '#e03c31' },
  featuredBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ff6600', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginLeft: 10 },
  featuredBadgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold', marginLeft: 3 },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  locationText: { flex: 1, fontSize: 14, color: '#666', marginLeft: 8, lineHeight: 20 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f0f0f0', paddingTop: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontSize: 13, color: '#666', marginLeft: 5 },

  section: { backgroundColor: '#fff', padding: 15, marginTop: 10 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },

  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  amenityItem: { flexDirection: 'row', alignItems: 'center', width: '50%', marginBottom: 12 },
  amenityText: { fontSize: 14, color: '#333', marginLeft: 8 },

  description: { fontSize: 14, color: '#666', lineHeight: 22 },

  contactCard: { backgroundColor: '#f9f9f9', borderRadius: 12, padding: 15 },
  contactHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  avatarPlaceholder: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#ff6600', justifyContent: 'center', alignItems: 'center' },
  contactInfo: { flex: 1, marginLeft: 12 },
  contactName: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  badgeRow: { flexDirection: 'row', alignItems: 'center' },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#27ae60', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginRight: 8 },
  verifiedText: { color: '#fff', fontSize: 11, marginLeft: 3 },
  roleText: { fontSize: 12, color: '#666' },
  contactDetails: { borderTopWidth: 1, borderTopColor: '#e0e0e0', paddingTop: 12 },
  contactItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  contactText: { fontSize: 14, color: '#0056b3', marginLeft: 10 },

  infoTable: { borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  infoLabel: { fontSize: 14, color: '#666' },
  infoValue: { fontSize: 14, color: '#333', fontWeight: '500' },

  bottomActions: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e0e0e0', position: 'absolute', bottom: 0, left: 0, right: 0 },
  actionButtonSecondary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff5f0', borderWidth: 1, borderColor: '#ff6600', borderRadius: 25, paddingVertical: 12, marginRight: 10 },
  actionButtonTextSecondary: { color: '#ff6600', fontWeight: 'bold', fontSize: 15, marginLeft: 8 },
  actionButtonPrimary: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ff6600', borderRadius: 25, paddingVertical: 12 },
  actionButtonTextPrimary: { color: '#fff', fontWeight: 'bold', fontSize: 15, marginLeft: 8 },

  // ✅ STYLE CHO MODAL LIÊN HỆ
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalSubTitle: { fontSize: 14, color: '#666', marginBottom: 20, lineHeight: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  textInput: { backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, marginBottom: 15, color: '#333' },
  textArea: { height: 100 },
  submitContactBtn: { backgroundColor: '#ff6600', paddingVertical: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 20 },
  submitContactBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});

export default TinDangDetailScreen;