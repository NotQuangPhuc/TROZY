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
  Modal,
  Linking,
  TextInput,
  ScrollView,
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
  ngay_het_han: string;
  luot_xem?: number;        // ✅ Lượt xem
  luot_luu?: number;        // ✅ Lượt lưu
  luot_lien_he?: number;    // ✅ Lượt liên hệ
}

interface ContactItem {
  id: number;
  tin_dang_id: number;
  nguoi_dung_id: number | null;
  ten_nguoi_lien_he: string;
  so_dien_thoai: string;
  email: string;
  noi_dung: string;
  trang_thai: string;
  ngay_tao: string;
  ten_nguoi_gui?: string;
  sdt_nguoi_gui?: string;
}

type StatusFilter = 'all' | 'cho_duyet' | 'da_duyet' | 'tam_an' | 'het_han';
type SortOption = 'newest' | 'oldest' | 'most_viewed';

const ManageListingsScreen = ({ user, onGoBack, onEditListing }: any) => {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ✅ Stats
  const [stats, setStats] = useState({
    totalViews: 0,
    totalSaves: 0,
    totalContacts: 0,
    activeListings: 0,
    expiringSoon: 0,
  });

  // ✅ Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFilterModal, setShowFilterModal] = useState(false);

  // ✅ Contact modal
  const [contactModalVisible, setContactModalVisible] = useState(false);
  const [selectedListing, setSelectedListing] = useState<ListingItem | null>(null);
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [refreshingContacts, setRefreshingContacts] = useState(false);

  useEffect(() => {
    if (user?.id) fetchMyListings();
  }, [user?.id]);

  // ✅ Fetch listings + tính stats
  const fetchMyListings = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      const response = await fetch(
        API_ENDPOINTS.TIN_DANG_MY_LISTINGS(user.id)
      );
      const result = await response.json();
      
      if (result.success) {
        const formattedListings = result.data.map((item: any) => ({
          ...item,
          gia: parseFloat(item.gia),
          dien_tich: parseFloat(item.dien_tich),
          // ✅ Parse số liệu stats đúng cách (tránh NaN)
          luot_xem: item.luot_xem !== null && item.luot_xem !== undefined ? Number(item.luot_xem) : 0,
          luot_luu: item.luot_luu !== null && item.luot_luu !== undefined ? Number(item.luot_luu) : 0,
          luot_lien_he: item.luot_lien_he !== null && item.luot_lien_he !== undefined ? Number(item.luot_lien_he) : 0,
        }));
        
        setListings(formattedListings);
        
        // Tính stats
        const totalViews = formattedListings.reduce((sum: number, l: ListingItem) => sum + (l.luot_xem || 0), 0);
        const totalSaves = formattedListings.reduce((sum: number, l: ListingItem) => sum + (l.luot_luu || 0), 0);
        const totalContacts = formattedListings.reduce((sum: number, l: ListingItem) => sum + (l.luot_lien_he || 0), 0);
        const activeListings = formattedListings.filter((l: ListingItem) => l.trang_thai === 'da_duyet').length;
        
        // Tin sắp hết hạn (trong 7 ngày)
        const now = new Date();
        const sevenDaysLater = new Date(now);
        sevenDaysLater.setDate(now.getDate() + 7);
        
        const expiringSoon = formattedListings.filter((l: ListingItem) => {
          if (!l.ngay_het_han || l.trang_thai !== 'da_duyet') return false;
          const expiryDate = new Date(l.ngay_het_han);
          return expiryDate <= sevenDaysLater && expiryDate > now;
        }).length;
        
        setStats({ totalViews, totalSaves, totalContacts, activeListings, expiringSoon });
      } else {
        Alert.alert("Lỗi", result.message || "Không thể tải danh sách tin");
      }
    } catch (error) {
      console.error("Lỗi fetch listings:", error);
      Alert.alert("Lỗi", "Không thể kết nối đến server");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ✅ Fetch contacts theo tin
  const fetchContactsByListing = async (tinDangId: number) => {
    try {
      setLoadingContacts(true);
      const response = await fetch(
        `${API_ENDPOINTS.LIEN_HE_BY_TIN_DANG(tinDangId)}?page=1&limit=50`
      );
      const result = await response.json();
      
      if (result.success) {
        setContacts(result.data || []);
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể tải danh sách liên hệ');
      }
    } catch (error) {
      console.error('Lỗi fetch contacts:', error);
      Alert.alert('Lỗi kết nối', 'Không thể tải danh sách liên hệ');
    } finally {
      setLoadingContacts(false);
      setRefreshingContacts(false);
    }
  };

  const handleViewContacts = async (listing: ListingItem) => {
    setSelectedListing(listing);
    setContactModalVisible(true);
    await fetchContactsByListing(listing.id);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchMyListings();
  };

  const handleRefreshContacts = async () => {
    if (selectedListing?.id) {
      setRefreshingContacts(true);
      await fetchContactsByListing(selectedListing.id);
    }
  };

  // ✅ Format helpers
  const formatPrice = (gia: number, donVi: string) => {
    const unit = donVi === 'trieu' ? 'Tr' : donVi === 'ty' ? 'Tỷ' : '';
    return `${gia.toLocaleString()} ${unit}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Chưa có';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const getStatusConfig = (trang_thai: string) => {
    const config: Record<string, { label: string; color: string; bgColor: string; icon: string; description: string; }> = {
      'cho_duyet': { label: 'Chờ duyệt', color: '#f39c12', bgColor: '#fef3c7', icon: 'time-outline', description: 'Tin đang chờ admin kiểm duyệt' },
      'da_duyet': { label: 'Đã duyệt', color: '#27ae60', bgColor: '#d1fae5', icon: 'checkmark-circle-outline', description: 'Tin đang hiển thị công khai' },
      'tam_an': { label: 'Bị từ chối/Ẩn', color: '#e74c3c', bgColor: '#fee2e2', icon: 'close-circle-outline', description: 'Tin chưa đạt yêu cầu hoặc đã bị ẩn' },
      'tu_choi': { label: 'Bị từ chối', color: '#e74c3c', bgColor: '#fee2e2', icon: 'close-circle-outline', description: 'Tin chưa đạt yêu cầu' },
      'het_han': { label: 'Hết hạn', color: '#6b7280', bgColor: '#f3f4f6', icon: 'calendar-outline', description: 'Tin đã hết thời hạn. Vui lòng gia hạn!' },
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

  // ✅ Filter & Sort logic
  const getFilteredListings = () => {
    let filtered = [...listings];
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item => 
        item.tieu_de?.toLowerCase().includes(query) ||
        item.ten_tinh?.toLowerCase().includes(query) ||
        item.ten_quan?.toLowerCase().includes(query)
      );
    }
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => item.trang_thai === statusFilter);
    }
    
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.ngay_dang).getTime() - new Date(a.ngay_dang).getTime();
        case 'oldest':
          return new Date(a.ngay_dang).getTime() - new Date(b.ngay_dang).getTime();
        case 'most_viewed':
          return (b.luot_xem || 0) - (a.luot_xem || 0);
        default:
          return 0;
      }
    });
    
    return filtered;
  };

  // ✅ Actions
  const handleEdit = async (listing: ListingItem) => {
    try {
      const response = await fetch(`${API_ENDPOINTS.TIN_DANG_BY_ID(listing.id)}/detail`);
      const result = await response.json();
      if (result.success) {
        onEditListing?.({ ...result.data, _original_status: listing.trang_thai });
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
              const response = await fetch(`${API_ENDPOINTS.TIN_DANG_BY_ID(listing.id)}`, {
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
              const response = await fetch(`${API_ENDPOINTS.TIN_DANG_BY_ID(listing.id)}/extend`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nguoi_dung_id: user.id })
              });
              const result = await response.json();
              if (result.success) {
                Alert.alert("Thành công", result.message);
                fetchMyListings();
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

  const handleDeleteContact = (contactId: number, contactName: string) => {
    Alert.alert(
      'Xóa liên hệ',
      `Bạn có chắc muốn xóa liên hệ từ "${contactName}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_ENDPOINTS.LIEN_HE}/${contactId}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
              });
              const result = await response.json();
              if (result.success) {
                setContacts(prev => prev.filter(c => c.id !== contactId));
                Alert.alert('Thành công', 'Đã xóa liên hệ');
              } else {
                Alert.alert('Lỗi', result.message || 'Không thể xóa');
              }
            } catch (error) {
              console.error('Lỗi xóa contact:', error);
              Alert.alert('Lỗi', 'Không thể kết nối server');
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

  // ✅ Renderers
  const renderContactItem = ({ item }: { item: ContactItem }) => (
    <View style={styles.contactItem}>
      <View style={styles.contactHeader}>
        <View style={styles.contactAvatar}>
          <Text style={styles.contactAvatarText}>
            {item.ten_nguoi_lien_he?.charAt(0)?.toUpperCase() || 'K'}
          </Text>
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName} numberOfLines={1}>
            {item.ten_nguoi_lien_he || 'Khách vãng lai'}
          </Text>
          <Text style={styles.contactDate}>{formatDateTime(item.ngay_tao)}</Text>
        </View>
        <TouchableOpacity 
          onPress={() => handleDeleteContact(item.id, item.ten_nguoi_lien_he || 'Người này')} 
          style={styles.deleteContactBtn}
        >
          <Ionicons name="trash-outline" size={18} color="#999" />
        </TouchableOpacity>
      </View>
      <Text style={styles.contactMessage} numberOfLines={3}>{item.noi_dung}</Text>
      <View style={styles.contactActions}>
        {Boolean(item.so_dien_thoai) && (
          <TouchableOpacity style={styles.contactActionBtn} onPress={() => Linking.openURL(`tel:${item.so_dien_thoai}`)}>
            <Ionicons name="call-outline" size={16} color="#0056b3" />
            <Text style={styles.contactActionText}>Gọi</Text>
          </TouchableOpacity>
        )}
        {Boolean(item.email) && (
          <TouchableOpacity style={styles.contactActionBtn} onPress={() => Linking.openURL(`mailto:${item.email}`)}>
            <Ionicons name="mail-outline" size={16} color="#0056b3" />
            <Text style={styles.contactActionText}>Email</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  // ✅ Render Listing Card với 3 stats giống HomeScreen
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

            {/* ✅ Stats Row - GIỐNG HOMESCREEN: 👁️ ❤️ 📞 */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Ionicons name="eye-outline" size={14} color="#666" />
                <Text style={styles.statText}>{String(item.luot_xem || 0)}</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="heart-outline" size={14} color="#e03c31" />
                <Text style={styles.statText}>{String(item.luot_luu || 0)} lưu</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="call-outline" size={14} color="#27ae60" />
                <Text style={styles.statText}>{String(item.luot_lien_he || 0)} LH</Text>
              </View>
            </View>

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
          {item.trang_thai === 'da_duyet' && (
            <>
              <TouchableOpacity style={styles.actionButtonContact} onPress={() => handleViewContacts(item)}>
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="#e67e22" />
                <Text style={[styles.actionButtonText, { color: '#e67e22' }]}>Liên hệ</Text>
              </TouchableOpacity>
              <View style={styles.actionDivider} />
            </>
          )}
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

  const renderContactsEmptyState = () => (
    <View style={styles.contactsEmptyContainer}>
      <Ionicons name="chatbubble-outline" size={56} color="#ccc" />
      <Text style={styles.contactsEmptyText}>Chưa có liên hệ nào</Text>
      <Text style={styles.contactsEmptySubText}>
        Khi có người quan tâm đến tin "{selectedListing?.tieu_de}", họ sẽ hiển thị ở đây
      </Text>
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
        <Text style={styles.headerTitle}>Tin của tôi</Text>
        <TouchableOpacity onPress={fetchMyListings}>
          <Ionicons name="refresh-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      {/* ✅ Stats Cards */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsScroll}>
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#e3f2fd' }]}>
              <Ionicons name="eye-outline" size={24} color="#1976d2" />
            </View>
            <View style={styles.statInfo}>
              <Text style={styles.statValue}>{stats.totalViews.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Lượt xem</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#ffebee' }]}>
              <Ionicons name="heart-outline" size={24} color="#e03c31" />
            </View>
            <View style={styles.statInfo}>
              <Text style={styles.statValue}>{stats.totalSaves}</Text>
              <Text style={styles.statLabel}>Đã lưu</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#e8f5e9' }]}>
              <Ionicons name="call-outline" size={24} color="#27ae60" />
            </View>
            <View style={styles.statInfo}>
              <Text style={styles.statValue}>{stats.totalContacts}</Text>
              <Text style={styles.statLabel}>Liên hệ</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#e8f5e9' }]}>
              <Ionicons name="checkmark-circle-outline" size={24} color="#388e3c" />
            </View>
            <View style={styles.statInfo}>
              <Text style={styles.statValue}>{stats.activeListings}</Text>
              <Text style={styles.statLabel}>Đang hiển thị</Text>
            </View>
          </View>
          {stats.expiringSoon > 0 && (
            <View style={[styles.statCard, { backgroundColor: '#fff3e0', borderColor: '#ffb74d' }]}>
              <View style={[styles.statIcon, { backgroundColor: '#ffe0b2' }]}>
                <Ionicons name="alert-circle-outline" size={24} color="#f57c00" />
              </View>
              <View style={styles.statInfo}>
                <Text style={[styles.statValue, { color: '#f57c00' }]}>{stats.expiringSoon}</Text>
                <Text style={styles.statLabel}>Sắp hết hạn</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ✅ Search & Filter Bar */}
      <View style={styles.filterBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#999" />
          <TextInput 
            style={styles.searchInput} 
            placeholder="Tìm kiếm tin..." 
            value={searchQuery} 
            onChangeText={setSearchQuery} 
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.filterButton} onPress={() => setShowFilterModal(true)}>
          <Ionicons name="filter" size={20} color="#666" />
          <Text style={styles.filterButtonText}>Lọc</Text>
          {statusFilter !== 'all' && (<View style={styles.filterBadge}><Text style={styles.filterBadgeText}>1</Text></View>)}
        </TouchableOpacity>
      </View>

      {/* ✅ Listings List */}
      <FlatList
        data={getFilteredListings()}
        renderItem={renderListingCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ff6600']} />}
        ListEmptyComponent={!loading ? renderEmptyState : null}
      />

      {loading && (<View style={styles.loadingOverlay}><ActivityIndicator size="large" color="#ff6600" /></View>)}

      {/* ✅ Contact Modal */}
      <Modal visible={contactModalVisible} animationType="slide" transparent={true} onRequestClose={() => setContactModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Liên hệ của tin</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>{selectedListing?.tieu_de}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={handleRefreshContacts} style={{ marginRight: 10 }}><Ionicons name="refresh-outline" size={20} color="#666" /></TouchableOpacity>
                <TouchableOpacity onPress={() => setContactModalVisible(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity>
              </View>
            </View>
            {loadingContacts && !refreshingContacts ? (
              <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#ff6600" /><Text style={styles.loadingText}>Đang tải liên hệ...</Text></View>
            ) : contacts.length === 0 ? (
              renderContactsEmptyState()
            ) : (
              <FlatList data={contacts} renderItem={renderContactItem} keyExtractor={(item) => item.id.toString()} refreshControl={<RefreshControl refreshing={refreshingContacts} onRefresh={handleRefreshContacts} colors={['#ff6600']} />} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }} />
            )}
          </View>
        </View>
      </Modal>

      {/* ✅ Filter & Sort Modal */}
      <Modal visible={showFilterModal} animationType="slide" transparent={true} onRequestClose={() => setShowFilterModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowFilterModal(false)}>
          <View style={styles.filterModalContent}>
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Bộ lọc & Sắp xếp</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Trạng thái</Text>
                <View style={styles.filterOptions}>
                  {[{ label: 'Tất cả', value: 'all' }, { label: 'Chờ duyệt', value: 'cho_duyet' }, { label: 'Đã duyệt', value: 'da_duyet' }, { label: 'Bị ẩn/Từ chối', value: 'tam_an' }, { label: 'Hết hạn', value: 'het_han' }].map(option => (
                    <TouchableOpacity key={option.value} style={[styles.filterOption, statusFilter === option.value && styles.filterOptionActive]} onPress={() => setStatusFilter(option.value as StatusFilter)}>
                      <Text style={[styles.filterOptionText, statusFilter === option.value && styles.filterOptionTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Sắp xếp theo</Text>
                <View style={styles.filterOptions}>
                  {[{ label: 'Mới nhất', value: 'newest' }, { label: 'Cũ nhất', value: 'oldest' }, { label: 'Nhiều lượt xem', value: 'most_viewed' }].map(option => (
                    <TouchableOpacity key={option.value} style={[styles.filterOption, sortBy === option.value && styles.filterOptionActive]} onPress={() => setSortBy(option.value as SortOption)}>
                      <Text style={[styles.filterOptionText, sortBy === option.value && styles.filterOptionTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <TouchableOpacity style={styles.resetFilterButton} onPress={() => { setSearchQuery(''); setStatusFilter('all'); setSortBy('newest'); }}><Text style={styles.resetFilterText}>Đặt lại bộ lọc</Text></TouchableOpacity>
            </ScrollView>
            <TouchableOpacity style={styles.applyFilterButton} onPress={() => setShowFilterModal(false)}><Text style={styles.applyFilterText}>Áp dụng</Text></TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default ManageListingsScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  listContainer: { padding: 12, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
  statsScroll: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  statsContainer: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  statCard: { flex: 1, minWidth: 120, flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#eee' },
  statIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  statInfo: { flex: 1 },
  statValue: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 10, color: '#666', marginTop: 2 },
  filterBar: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', gap: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 25, paddingHorizontal: 15, height: 40 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#333' },
  filterButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 25, paddingHorizontal: 15, height: 40, position: 'relative' },
  filterButtonText: { marginLeft: 5, fontSize: 14, color: '#666', fontWeight: '500' },
  filterBadge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#ff6600', borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center' },
  filterBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', paddingHorizontal: 4 },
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
  
  // ✅ Stats Row - GIỐNG HOMESCREEN
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f0f0f0', marginBottom: 8 },
  statItem: { flexDirection: 'row', alignItems: 'center', marginRight: 16 },
  statText: { fontSize: 12, color: '#666', marginLeft: 4 },
  
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  dateText: { fontSize: 11, color: '#999' },
  statusDescription: { fontSize: 10, color: '#999', marginTop: 4, fontStyle: 'italic' },
  cardActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f0f0f0', marginHorizontal: 12, marginBottom: 12, paddingBottom: 4 },
  actionButtonContact: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6 },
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
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '85%', padding: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15, marginBottom: 10 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  modalSubtitle: { fontSize: 12, color: '#666', marginTop: 2 },
  loadingContainer: { padding: 40, alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666' },
  contactsEmptyContainer: { padding: 30, alignItems: 'center' },
  contactsEmptyText: { marginTop: 12, fontSize: 15, color: '#666', fontWeight: '500' },
  contactsEmptySubText: { marginTop: 5, fontSize: 12, color: '#999', textAlign: 'center' },
  contactItem: { backgroundColor: '#f9f9f9', borderRadius: 12, padding: 15, marginBottom: 12, borderWidth: 1, borderColor: '#eee' },
  contactHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  contactAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e67e22', justifyContent: 'center', alignItems: 'center' },
  contactAvatarText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  contactInfo: { flex: 1, marginLeft: 12 },
  contactName: { fontSize: 15, fontWeight: '600', color: '#333' },
  contactUserHint: { fontSize: 11, color: '#999', fontWeight: 'normal' },
  contactDate: { fontSize: 11, color: '#999', marginTop: 2 },
  deleteContactBtn: { padding: 5 },
  contactMessage: { fontSize: 14, color: '#444', lineHeight: 20, marginBottom: 12, backgroundColor: '#fff', padding: 10, borderRadius: 8 },
  contactActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10 },
  contactActionBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 15, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#0056b3' },
  contactActionText: { fontSize: 12, color: '#0056b3', marginLeft: 4, fontWeight: '500' },
  filterModalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '70%', padding: 20 },
  filterModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#eee', marginBottom: 20 },
  filterModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  filterSection: { marginBottom: 25 },
  filterSectionTitle: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 12 },
  filterOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterOption: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  filterOptionActive: { backgroundColor: '#ff6600', borderColor: '#ff6600' },
  filterOptionText: { fontSize: 13, color: '#666' },
  filterOptionTextActive: { color: '#fff', fontWeight: '600' },
  resetFilterButton: { padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginTop: 10 },
  resetFilterText: { color: '#666', fontSize: 14, fontWeight: '500' },
  applyFilterButton: { backgroundColor: '#ff6600', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  applyFilterText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});