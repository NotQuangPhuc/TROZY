import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

const { width } = Dimensions.get('window');

interface SavedPost {
  tin_id: number;
  tieu_de: string;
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
  ngay_luu: string;
  ho_ten: string;
  so_dien_thoai: string;
  avatar_nguoi_dung: string | null;
}

interface SavedScreenProps {
  user: { id: number } | null;
  onGoToDetail: (post: any) => void;
  onGoToLogin: () => void;
}

const SavedScreen: React.FC<SavedScreenProps> = ({ user, onGoToDetail, onGoToLogin }) => {
  const [savedPosts, setSavedPosts] = useState<SavedPost[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
  });

  useEffect(() => {
    if (user?.id) {
      fetchSavedPosts();
    }
  }, [user?.id, pagination.page]);

  const fetchSavedPosts = async () => {
    if (!user?.id) return;
    try {
      if (pagination.page === 1) setLoading(true);

      const params = new URLSearchParams();
      params.append('nguoi_dung_id', user.id.toString());
      params.append('page', pagination.page.toString());
      params.append('limit', pagination.limit.toString());

      const url = `${API_ENDPOINTS.TIN_DA_LUU_MY_SAVED}?${params.toString()}`;
      const response = await fetch(url);
      const result = await response.json();

      if (result.success) {
        const formattedPosts = result.data.map((item: any) => ({
          ...item,
          gia: parseFloat(item.gia),
          dien_tich: parseFloat(item.dien_tich),
          la_tin_noi_bat: Boolean(item.la_tin_noi_bat),
          co_video: Boolean(item.co_video),
        }));

        if (pagination.page === 1) {
          setSavedPosts(formattedPosts);
        } else {
          setSavedPosts(prev => [...prev, ...formattedPosts]);
        }

        if (result.pagination) {
          setPagination(result.pagination);
        }
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể tải danh sách tin đã lưu');
      }
    } catch (error) {
      console.error('Lỗi fetch saved posts:', error);
      Alert.alert('Lỗi', 'Không thể kết nối đến server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const loadMore = () => {
    if (pagination.hasNextPage && !loading) {
      setPagination(prev => ({ ...prev, page: prev.page + 1 }));
    }
  };

  const formatPrice = (gia: number, donVi: string) => {
    const unit = donVi === 'trieu' ? 'Triệu' : donVi === 'ty' ? 'Tỷ' : '';
    return `${gia.toLocaleString()} ${unit}/tháng`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      });
    } catch {
      return '-';
    }
  };

  // ✅ Hàm xử lý lưu/bỏ lưu ngay trong SavedScreen
  const handleSaveToggle = async (e: any, tinDangId: number) => {
    e.stopPropagation();
    if (!user?.id) {
      Alert.alert('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để thao tác.', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đăng nhập', onPress: onGoToLogin }
      ]);
      return;
    }

    try {
      // Bỏ lưu tin (vì đang ở màn hình "đã lưu")
      const response = await fetch(
        `${API_ENDPOINTS.TIN_DA_LUU_UNSAVE(tinDangId)}?nguoi_dung_id=${user.id}`,
        { method: 'DELETE' }
      );
      const result = await response.json();
      
      if (result.success) {
        // Xóa tin khỏi danh sách hiển thị
        setSavedPosts(prev => prev.filter(post => post.tin_id !== tinDangId));
        setPagination(prev => ({ ...prev, total: prev.total - 1 }));
        Alert.alert('Thành công', 'Đã bỏ lưu tin');
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể bỏ lưu tin');
      }
    } catch (error) {
      console.error('Lỗi unsave:', error);
      Alert.alert('Lỗi', 'Không thể kết nối đến server');
    }
  };

  const handlePostPress = (post: SavedPost) => {
    onGoToDetail({
      id: post.tin_id,
      tieu_de: post.tieu_de,
      gia: post.gia,
      don_vi_gia: post.don_vi_gia,
      dien_tich: post.dien_tich,
      dia_chi_chi_tiet: post.dia_chi_chi_tiet,
      ten_tinh: post.ten_tinh,
      ten_quan: post.ten_quan,
      anh_dai_dien: post.anh_dai_dien,
      la_tin_noi_bat: post.la_tin_noi_bat,
      co_video: post.co_video,
      ngay_dang: post.ngay_dang,
      ho_ten: post.ho_ten,
      so_dien_thoai: post.so_dien_thoai,
      avatar_nguoi_dung: post.avatar_nguoi_dung,
    });
  };

  // ✅ Render card giống hệt HomeScreen
  const renderSavedPost = ({ item }: { item: SavedPost }) => (
    <TouchableOpacity
      style={styles.listingCard}
      onPress={() => handlePostPress(item)}
      activeOpacity={0.9}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{
            uri: item.anh_dai_dien
              ? item.anh_dai_dien.startsWith('http')
                ? item.anh_dai_dien
                : `${API_ENDPOINTS.TIN_DANG.replace('/tin-dang', '')}${item.anh_dai_dien}`
              : 'https://via.placeholder.com/400x250?text=No+Image',
          }}
          style={styles.listingImage}
          resizeMode="cover"
        />
        
        {/* ✅ Nút bỏ lưu - icon heart filled */}
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={(e) => handleSaveToggle(e, item.tin_id)}
          activeOpacity={0.7}
        >
          <Ionicons name="heart" size={20} color="#e03c31" />
        </TouchableOpacity>
        
        {item.la_tin_noi_bat && (
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={12} color="#fff" />
            <Text style={styles.featuredBadgeText}>Nổi bật</Text>
          </View>
        )}
        
        {item.co_video && (
          <View style={styles.videoBadgeSmall}>
            <Ionicons name="play" size={12} color="#fff" />
          </View>
        )}
      </View>

      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.tieu_de}</Text>
        
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color="#666" />
          <Text style={styles.locationText} numberOfLines={1}>
            {item.ten_quan}, {item.ten_tinh}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="cash-outline" size={16} color="#27ae60" />
            <Text style={styles.priceText}>{formatPrice(item.gia, item.don_vi_gia)}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="resize-outline" size={16} color="#0056b3" />
            <Text style={styles.areaText}>{item.dien_tich} m²</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.postedDate}>Đăng: {formatDate(item.ngay_dang)}</Text>
          {item.avatar_nguoi_dung && (
            <Image source={{ uri: item.avatar_nguoi_dung }} style={styles.avatarSmall} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!pagination.hasNextPage) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color="#ff6600" />
        <Text style={styles.loadingMoreText}>Đang tải thêm...</Text>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="heart-dislike-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>Chưa có tin nào được lưu</Text>
      <Text style={styles.emptySubText}>
        Bấm icon ❤️ trên các tin đăng để lưu lại xem sau
      </Text>
    </View>
  );

  if (!user) {
    return (
      <View style={styles.loginRequired}>
        <Ionicons name="lock-closed-outline" size={64} color="#ccc" />
        <Text style={styles.loginText}>Vui lòng đăng nhập để xem tin đã lưu</Text>
        <TouchableOpacity style={styles.loginButton} onPress={onGoToLogin}>
          <Text style={styles.loginButtonText}>Đăng nhập ngay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tin đã lưu</Text>
        <Text style={styles.headerSubtitle}>
          {pagination.total} tin đã lưu
        </Text>
      </View>

      {loading && pagination.page === 1 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ff6600" />
          <Text style={styles.loadingText}>Đang tải danh sách tin đã lưu...</Text>
        </View>
      ) : (
        <FlatList
          data={savedPosts}
          renderItem={renderSavedPost}
          keyExtractor={(item) => `${item.tin_id}-${item.ngay_luu}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#ff6600']}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={!refreshing ? renderEmptyState : null}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

// ✅ Styles giống HomeScreen
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  headerSubtitle: { fontSize: 13, color: '#666', marginTop: 3 },
  listContent: { padding: 12 },
  
  // === CARD STYLES (giống HomeScreen) ===
  listingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  imageContainer: {
    width: '100%',
    height: 180,
    position: 'relative',
  },
  listingImage: {
    width: '100%',
    height: '100%',
  },
  saveButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  featuredBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#ff6600',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  featuredBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 3,
  },
  videoBadgeSmall: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: { padding: 12 },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
    lineHeight: 20,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
    marginLeft: 4,
  },
  areaText: {
    fontSize: 14,
    color: '#0056b3',
    marginLeft: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  postedDate: {
    fontSize: 12,
    color: '#999',
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  
  // Loading & Empty
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  loadingMore: {
    padding: 20,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  loadingMoreText: {
    marginLeft: 10,
    color: '#666',
    fontSize: 13,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  emptySubText: {
    marginTop: 5,
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
  },
  loginRequired: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#f5f5f5',
  },
  loginText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  loginButton: {
    marginTop: 20,
    backgroundColor: '#ff6600',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  loginButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default SavedScreen;