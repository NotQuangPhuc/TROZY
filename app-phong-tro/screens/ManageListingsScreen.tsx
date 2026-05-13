import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Alert,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

interface ListingItem {
  id: number;
  tieu_de: string;
  gia: number;
  don_vi_gia: string;
  dien_tich: number;
  ten_tinh: string;
  ten_quan: string;
  anh_dai_dien: string | null;
  trang_thai: string;
  ngay_dang: string;
  ngay_het_han: string; // ✅ ĐÃ THÊM: Cần hiển thị ngày hết hạn
}

const ManageListingsScreen = ({ user, onGoBack, onEditListing }: any) => {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user?.id) fetchMyListings();
  }, [user?.id]);

  const fetchMyListings = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const response = await fetch(
        `${API_ENDPOINTS.TIN_DANG}/my-listings?nguoi_dung_id=${user.id}&page=1&limit=50`
      );
      const result = await response.json();
      
      if (result.success) {
        const formattedListings = result.data.map((item: any) => ({
          ...item,
          gia: parseFloat(item.gia),
          dien_tich: parseFloat(item.dien_tich),
        }));
        setListings(formattedListings);
      } else {
        Alert.alert("Lỗi", result.message || "Không thể tải danh sách tin");
      }
    } catch (error) {
      console.error("Lỗi:", error);
      Alert.alert("Lỗi", "Không thể kết nối đến server");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchMyListings();
  };

  const formatPrice = (gia: number, donVi: string) => {
    const unit = donVi === 'trieu' ? 'Tr' : donVi === 'ty' ? 'Tỷ' : '';
    return `${gia.toLocaleString()} ${unit}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Chưa có';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const getStatusConfig = (trang_thai: string) => {
    const config: Record<string, { label: string; color: string; bgColor: string; icon: string; description: string; }> = {
      'cho_duyet': { label: 'Chờ duyệt', color: '#f39c12', bgColor: '#fef3c7', icon: 'time-outline', description: 'Tin đang chờ admin kiểm duyệt' },
      'da_duyet': { label: 'Đã duyệt', color: '#27ae60', bgColor: '#d1fae5', icon: 'checkmark-circle-outline', description: 'Tin đang hiển thị công khai' },
      'tam_an': { label: 'Bị từ chối/Ẩn', color: '#e74c3c', bgColor: '#fee2e2', icon: 'close-circle-outline', description: 'Tin chưa đạt yêu cầu hoặc đã bị ẩn. Bạn có thể sửa và đăng lại!' },
      'tu_choi': { label: 'Bị từ chối', color: '#e74c3c', bgColor: '#fee2e2', icon: 'close-circle-outline', description: 'Tin chưa đạt yêu cầu. Bạn có thể sửa và đăng lại!' },
      'het_han': { label: 'Hết hạn', color: '#6b7280', bgColor: '#f3f4f6', icon: 'calendar-outline', description: 'Tin đã hết thời hạn 30 ngày. Vui lòng gia hạn!' },
    };
    return config[trang_thai] || { label: 'Không xác định', color: '#666', bgColor: '#f0f0f0', icon: 'help-circle-outline', description: 'Trạng thái không xác định' };
  };

  const renderStatusBadge = (trang_thai: string) => {
    const { label, color, bgColor, icon } = getStatusConfig(trang_thai);
    return (
      <View style={[styles.statusBadge, { backgroundColor: bgColor }]}>
        <Ionicons name={icon as any} size={14} color={color} />
        <Text style={[styles.statusText, { color }]}>{label}</Text>
      </View>
    );
  };

  const handleEdit = async (listing: ListingItem) => {
    try {
      const response = await fetch(`${API_ENDPOINTS.TIN_DANG}/${listing.id}/detail`);
      const result = await response.json();
      
      if (result.success) {
        onEditListing?.({
          ...result.data,
          _original_status: listing.trang_thai 
        });
      } else {
        Alert.alert("Lỗi", "Không thể tải thông tin tin đăng");
      }
    } catch (error) {
      console.error("Lỗi fetch listing detail:", error);
      Alert.alert("Lỗi", "Không thể kết nối đến server");
    }
  };

  const handleDelete = async (listing: ListingItem) => {
    Alert.alert(
      "Xóa vĩnh viễn",
      `Bạn có chắc muốn XÓA VĨNH VIỄN tin "${listing.tieu_de}"?\n\n⚠️ Hành động này không thể hoàn tác!`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(`${API_ENDPOINTS.TIN_DANG}/${listing.id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nguoi_dung_id: user.id }),
              });
              const result = await response.json();
              if (result.success) {
                Alert.alert("Thành công", "Đã xóa tin vĩnh viễn");
                fetchMyListings(); 
              } else {
                Alert.alert("Lỗi", result.message || "Không thể xóa tin");
              }
            } catch (error) {
              Alert.alert("Lỗi", "Không thể kết nối đến server");
            }
          }
        }
      ]
    );
  };

  const handleExtend = (listing: ListingItem) => {
    Alert.alert(
      "Gia hạn tin đăng",
      "Gia hạn thêm 30 ngày cho tin đăng này? (Hệ thống sẽ kiểm tra gói dịch vụ hiện tại của bạn).",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Gia hạn",
          onPress: async () => {
            try {
              setLoading(true);
              const response = await fetch(`${API_ENDPOINTS.TIN_DANG}/${listing.id}/extend`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nguoi_dung_id: user.id })
              });
              const result = await response.json();
              
              if (result.success) {
                Alert.alert("Thành công", result.message);
                fetchMyListings(); // ✅ Fetch lại để cập nhật ngày hết hạn trên UI
              } else {
                Alert.alert("Lỗi", result.message || "Không thể gia hạn.");
              }
            } catch (error) {
              Alert.alert("Lỗi", "Không thể kết nối đến máy chủ.");
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const getImageUrl = (imagePath: string | null) => {
    if (!imagePath) return 'https://via.placeholder.com/120x90?text=No+Image';
    if (imagePath.startsWith('http')) return imagePath;
    return `${API_ENDPOINTS.BASE_URL}${imagePath}`;
  };

  const renderListingCard = ({ item }: { item: ListingItem }) => {
    const statusConfig = getStatusConfig(item.trang_thai);
    
    return (
        <TouchableOpacity style={styles.card} activeOpacity={0.9}>
        <View style={styles.cardRow}>
            <View style={styles.cardImageContainer}>
            <Image 
                source={{ uri: getImageUrl(item.anh_dai_dien) }} 
                style={styles.cardImage}
                resizeMode="cover"
            />
            {renderStatusBadge(item.trang_thai)}
            </View>

            <View style={styles.cardBody}>
            <Text style={styles.cardTitle} numberOfLines={2}>{item.tieu_de}</Text>
            
            <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color="#999" />
                <Text style={styles.locationText} numberOfLines={1}>
                {item.ten_quan}, {item.ten_tinh}
                </Text>
            </View>

            <View style={styles.infoRow}>
                <Text style={styles.priceText}>{formatPrice(item.gia, item.don_vi_gia)}/tháng</Text>
                <Text style={styles.areaText}>{item.dien_tich} m²</Text>
            </View>

            {/* ✅ ĐÃ THÊM: Hiển thị Ngày Hết Hạn */}
            <View style={styles.dateRow}>
              <Text style={styles.dateText}>Đăng: {formatDate(item.ngay_dang)}</Text>
              <Text style={[styles.dateText, { color: '#e03c31', fontWeight: '500' }]}>
                Hết hạn: {formatDate(item.ngay_het_han)}
              </Text>
            </View>
            
            <Text style={styles.statusDescription} numberOfLines={2}>{statusConfig.description}</Text>
            </View>
        </View>

        <View style={styles.cardActions}>
            <TouchableOpacity style={styles.actionButtonEdit} onPress={() => handleEdit(item)}>
              <Ionicons name="create-outline" size={18} color="#2196F3" />
              <Text style={styles.actionButtonText}>Sửa</Text>
            </TouchableOpacity>
            
            <View style={styles.actionDivider} />
            
            <TouchableOpacity style={styles.actionButtonDelete} onPress={() => handleDelete(item)}>
              <Ionicons name="trash-outline" size={18} color="#f44336" />
              <Text style={styles.actionButtonText}>Xóa</Text>
            </TouchableOpacity>
            
            {(item.trang_thai === 'da_duyet' || item.trang_thai === 'het_han') && (
            <>
                <View style={styles.actionDivider} />
                <TouchableOpacity style={styles.actionButtonExtend} onPress={() => handleExtend(item)}>
                  <Ionicons name="refresh-outline" size={18} color="#27ae60" />
                  <Text style={styles.actionButtonText}>Gia hạn</Text>
                </TouchableOpacity>
            </>
            )}
        </View>
        </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="clipboard-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>Chưa có tin đăng nào</Text>
      <Text style={styles.emptySubText}>Hãy đăng tin phòng trọ đầu tiên của bạn!</Text>
      <TouchableOpacity style={styles.postButton} onPress={onGoBack}>
        <Text style={styles.postButtonText}>Đăng tin ngay</Text>
      </TouchableOpacity>
    </View>
  );

  if (!user) {
    return (
      <View style={styles.notLoggedIn}>
        <Ionicons name="log-in-outline" size={48} color="#ccc" />
        <Text style={styles.notLoggedInText}>Vui lòng đăng nhập để quản lý tin</Text>
        <TouchableOpacity style={styles.loginButton} onPress={onGoBack}>
          <Text style={styles.loginButtonText}>Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onGoBack}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tin của tôi</Text>
        <TouchableOpacity onPress={fetchMyListings}>
          <Ionicons name="refresh-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.legendContainer}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#fef3c7', borderColor: '#f39c12' }]} />
          <Text style={styles.legendText}>Chờ duyệt</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#d1fae5', borderColor: '#27ae60' }]} />
          <Text style={styles.legendText}>Đã duyệt</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#fee2e2', borderColor: '#e74c3c' }]} />
          <Text style={styles.legendText}>Từ chối/Ẩn</Text>
        </View>
      </View>

      <FlatList
        data={listings}
        renderItem={renderListingCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ff6600']} />}
        ListEmptyComponent={!loading ? renderEmptyState : null}
      />

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#ff6600" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  listContainer: { padding: 12, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
  legendContainer: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 15, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', gap: 15 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1 },
  legendText: { fontSize: 11, color: '#666' },
  card: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
  cardRow: { flexDirection: 'row', padding: 12 },
  cardImageContainer: { width: 120, height: 90, borderRadius: 8, overflow: 'hidden', position: 'relative', backgroundColor: '#f0f0f0', marginRight: 12 },
  cardImage: { width: '100%', height: '100%' },
  statusBadge: { position: 'absolute', top: 6, left: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, flexDirection: 'row', alignItems: 'center', gap: 3 },
  statusText: { fontSize: 10, fontWeight: '600' },
  cardBody: { flex: 1, justifyContent: 'space-between', paddingRight: 8 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6, lineHeight: 18 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  locationText: { fontSize: 12, color: '#666', marginLeft: 4, flex: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  priceText: { fontSize: 15, fontWeight: '700', color: '#ff6600' },
  areaText: { fontSize: 13, color: '#0056b3', fontWeight: '500' },
  
  // ✅ Style cho Hàng Ngày tháng
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  dateText: { fontSize: 11, color: '#999' },
  
  statusDescription: { fontSize: 10, color: '#999', marginTop: 4, fontStyle: 'italic' },
  cardActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f0f0f0', marginHorizontal: 12, marginBottom: 12, paddingBottom: 4 },
  actionButtonEdit: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6 },
  actionButtonDelete: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6 },
  actionButtonExtend: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6 },
  actionButtonText: { fontSize: 13, fontWeight: '600', color: '#333' },
  actionDivider: { width: 1, backgroundColor: '#f0f0f0' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  emptyContainer: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center' },
  emptyText: { marginTop: 16, fontSize: 16, fontWeight: '600', color: '#666', marginBottom: 8 },
  emptySubText: { fontSize: 13, color: '#999', textAlign: 'center', marginBottom: 24 },
  postButton: { backgroundColor: '#ff6600', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 24 },
  postButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  notLoggedIn: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5', padding: 30 },
  notLoggedInText: { marginTop: 16, fontSize: 15, color: '#666', textAlign: 'center', marginBottom: 24 },
  loginButton: { backgroundColor: '#ff6600', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 24 },
  loginButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

export default ManageListingsScreen;