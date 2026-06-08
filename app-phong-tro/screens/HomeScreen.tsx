import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  FlatList,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

const { height, width } = Dimensions.get('window');

// ✅ Interface TinDang với đầy đủ trường cho VIP & stats
interface TinDang {
  id: number;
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
  trang_thai?: string;
  ho_ten?: string;
  avatar_nguoi_dung?: string;
  goi_id?: number | null;
  luot_xem?: number;
  luot_luu?: number;
  luot_lien_he?: number;
}

interface ListingWithSave extends TinDang {
  _isSaved?: boolean;
  _checkingSaved?: boolean;
}

interface BaiViet {
  id: number;
  tieu_de: string;
  slug: string;
  tom_tat: string;
  anh_dai_dien: string | null;
  luot_xem: number;
  ngay_dang: string;
}

// ✅ Interface cho VIP config
interface VipConfig {
  color: string;
  stars: number;
  uppercase: boolean;
  isVip: boolean;
  priority: number;
}

const HomeScreen = ({ user, onLogout, onGoToRegister, onGoToLogin, onGoToDetail, onGoToBlogDetail, navigation }: any) => {
  const [allDistricts, setAllDistricts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>('Đề xuất');
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [filterModalVisible, setFilterModalVisible] = useState<boolean>(false);
  
  const [provinces, setProvinces] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [loadingModal, setLoadingModal] = useState<boolean>(false);
  const [currentProvince, setCurrentProvince] = useState<any>(null); 
  const [selectedAreaText, setSelectedAreaText] = useState<string>('Toàn quốc');

  const [listings, setListings] = useState<ListingWithSave[]>([]);
  const [loadingListings, setLoadingListings] = useState<boolean>(true);
  
  const [blogs, setBlogs] = useState<BaiViet[]>([]);
  const [loadingBlogs, setLoadingBlogs] = useState<boolean>(false);

  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [pagination, setPagination] = useState({
    page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false,
  });
  
  const [filterParams, setFilterParams] = useState<any>({
    tinh_id: null, quan_huyen_id: null,
  });

  const [savedStatus, setSavedStatus] = useState<{[key: number]: boolean}>({});
  const [priceRange, setPriceRange] = useState<string>('all');
  const [areaRange, setAreaRange] = useState<string>('all');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);

  // State cho search location
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const priceRanges = [
    { key: 'all', label: 'Tất cả', min: null, max: null },
    { key: 'under1', label: 'Dưới 1 triệu', min: null, max: '1' },
    { key: '1-2', label: '1 - 2 triệu', min: '1', max: '2' },
    { key: '2-3', label: '2 - 3 triệu', min: '2', max: '3' },
    { key: '3-5', label: '3 - 5 triệu', min: '3', max: '5' },
    { key: '5-7', label: '5 - 7 triệu', min: '5', max: '7' },
    { key: '7-10', label: '7 - 10 triệu', min: '7', max: '10' },
    { key: '10-15', label: '10 - 15 triệu', min: '10', max: '15' },
    { key: 'over15', label: 'Trên 15 triệu', min: '15', max: null },
  ];

  const areaRanges = [
    { key: 'all', label: 'Tất cả', min: null, max: null },
    { key: 'under20', label: 'Dưới 20m²', min: null, max: '20' },
    { key: '20-30', label: 'Từ 20m² - 30m²', min: '20', max: '30' },
    { key: '30-50', label: 'Từ 30m² - 50m²', min: '30', max: '50' },
    { key: '50-70', label: 'Từ 50m² - 70m²', min: '50', max: '70' },
    { key: '70-90', label: 'Từ 70m² - 90m²', min: '70', max: '90' },
    { key: 'over90', label: 'Trên 90m²', min: '90', max: null },
  ];

  const features = [
    { key: 'da_noi_that', label: 'Đầy đủ nội thất', icon: 'home' },
    { key: 'co_may_lanh', label: 'Máy lạnh', icon: 'snow' },
    { key: 'co_may_nong_lanh', label: 'Nóng lạnh', icon: 'water' },
    { key: 'co_tu_lanh', label: 'Tủ lạnh', icon: 'thermometer' },
    { key: 'co_may_giat', label: 'Máy giặt', icon: 'shirt' },
    { key: 'co_wifi', label: 'Wifi', icon: 'wifi' },
    { key: 'co_thang_may', label: 'Thang máy', icon: 'arrow-up-circle' },
    { key: 'co_cho_de_xe', label: 'Chỗ để xe', icon: 'bicycle' },
    { key: 'co_ban_cong', label: 'Ban công', icon: 'home-outline' },
    { key: 'co_giuong', label: 'Giường', icon: 'bed' },
    { key: 'co_tu_quan_ao', label: 'Tủ quần áo', icon: 'shirt' },
    { key: 'co_ban_ghe', label: 'Bàn ghế', icon: 'table' },
  ];

  // ✅ Effects
  useEffect(() => { fetchProvinces(); }, []);
  useEffect(() => { fetchListings(); }, [filterParams, pagination.page]);
  useEffect(() => { if (activeTab === 'Blog' && blogs.length === 0) fetchBlogs(); }, [activeTab]);
  useEffect(() => { if (user?.id && listings.length > 0) checkSavedStatusForListings(); }, [user?.id, listings.map((item) => item.id).join(',')]);

  // ✅ Fetch functions
  const fetchBlogs = async () => {
    setLoadingBlogs(true);
    try {
      const response = await fetch(API_ENDPOINTS.BAI_VIET); 
      const result = await response.json();
      if (result.success) setBlogs(result.data);
    } catch (error) { console.error("Lỗi lấy bài viết:", error); } 
    finally { setLoadingBlogs(false); }
  };

  const fetchProvinces = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.PROVINCES);
      const result = await response.json();
      if (result.success) {
        setProvinces(result.data);
        const allDistrictsData: any[] = [];
        for (const province of result.data) {
          try {
            const districtRes = await fetch(`${API_ENDPOINTS.DISTRICTS}?tinh_id=${province.id}`);
            const districtResult = await districtRes.json();
            if (districtResult.success) {
              const districtsWithProvince = districtResult.data.map((d: any) => ({
                ...d, ten_tinh: province.ten, tinh_id: province.id
              }));
              allDistrictsData.push(...districtsWithProvince);
            }
          } catch (error) { console.error(`Lỗi lấy districts của tỉnh ${province.ten}:`, error); }
        }
        setAllDistricts(allDistrictsData);
      }
    } catch (error) { console.error("Lỗi lấy provinces:", error); }
  };

  const checkSavedStatusForListings = async () => {
    if (!user?.id) return;
    try {
      const newSavedStatus: {[key: number]: boolean} = {};
      for (const item of listings) {
        try {
          const response = await fetch(`${API_ENDPOINTS.TIN_DA_LUU_CHECK(item.id)}?nguoi_dung_id=${user.id}`);
          const result = await response.json();
          if (result.success && typeof result.isSaved === 'boolean') {
            newSavedStatus[item.id] = result.isSaved;
          }
        } catch (error) {}
      }
      setSavedStatus(prev => ({ ...prev, ...newSavedStatus }));
    } catch (error) {}
  };

  const handleSaveToggle = async (e: any, tinDangId: number) => {
    e?.stopPropagation?.();
    if (!user?.id) {
      Alert.alert('Yêu cầu đăng nhập', 'Vui lòng đăng nhập để lưu tin.', [
        { text: 'Hủy', style: 'cancel' }, { text: 'Đăng nhập', onPress: onGoToLogin }
      ]);
      return;
    }
    setSavedStatus(prev => ({ ...prev, [tinDangId]: !prev[tinDangId] }));
    try {
      const currentlySaved = savedStatus[tinDangId];
      if (!currentlySaved) {
        await fetch(API_ENDPOINTS.TIN_DA_LUU_SAVE, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nguoi_dung_id: user.id, tin_dang_id: tinDangId }),
        });
      } else {
        await fetch(`${API_ENDPOINTS.TIN_DA_LUU_UNSAVE(tinDangId)}?nguoi_dung_id=${user.id}`, { method: 'DELETE' });
      }
    } catch (error) {
      setSavedStatus(prev => ({ ...prev, [tinDangId]: savedStatus[tinDangId] }));
    }
  };

  const formatDisplayDate = (isoString: string | null | undefined): string => {
    if (!isoString) return '-';
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return '-';
      return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (error) { return '-'; }
  };

  const fetchListings = async () => {
    try {
      if (pagination.page === 1) setLoadingListings(true);
      const params = new URLSearchParams();
      params.append('page', pagination.page.toString());
      params.append('limit', pagination.limit.toString());
      if (filterParams.tinh_id) params.append('tinh_id', String(filterParams.tinh_id));
      if (filterParams.quan_huyen_id) params.append('quan_huyen_id', String(filterParams.quan_huyen_id));
      if (filterParams.min_gia) params.append('min_gia', filterParams.min_gia);
      if (filterParams.max_gia) params.append('max_gia', filterParams.max_gia);
      if (filterParams.min_dt) params.append('min_dt', filterParams.min_dt);
      if (filterParams.max_dt) params.append('max_dt', filterParams.max_dt);
      features.forEach(f => { if (filterParams[f.key]) params.append(f.key, 'true'); });
      
      const response = await fetch(`${API_ENDPOINTS.TIN_DANG_APPROVED}?${params.toString()}`);
      const result = await response.json();
      
      if (result.success) {
        const formattedListings = result.data.map((item: any) => {
          const rawGoiId = item.goi_id;
          const goiIdNum = rawGoiId !== null && rawGoiId !== undefined ? Number(rawGoiId) : 0;
          return {
            ...item,
            gia: parseFloat(item.gia),
            dien_tich: parseFloat(item.dien_tich),
            la_tin_noi_bat: Boolean(item.la_tin_noi_bat),
            co_video: Boolean(item.co_video),
            ngay_dang: item.ngay_dang,
            
            luot_xem: item.luot_xem !== null && item.luot_xem !== undefined ? Number(item.luot_xem) : 0,  // ✅ THÊM DÒNG NÀY
            luot_luu: item.luot_luu !== null && item.luot_luu !== undefined ? Number(item.luot_luu) : 0,
            luot_lien_he: item.luot_lien_he !== null && item.luot_lien_he !== undefined ? Number(item.luot_lien_he) : 0,
            
            goi_id: goiIdNum,
          };
        });
        if (pagination.page === 1) { setListings(formattedListings); setSavedStatus({}); } 
        else { setListings(prev => [...prev, ...formattedListings]); }
        if (result.pagination) setPagination(result.pagination);
      }
    } catch (error) { console.error("Lỗi fetchListings:", error); } 
    finally { setLoadingListings(false); }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'Blog') { await fetchBlogs(); } 
    else { setPagination(prev => ({ ...prev, page: 1 })); await fetchListings(); }
    setRefreshing(false);
  };

  const loadMore = () => {
    if (activeTab !== 'Blog' && Boolean(pagination.hasNextPage) && !loadingListings) {
      setPagination(prev => ({ ...prev, page: prev.page + 1 }));
    }
  };

  const handleSearchLocation = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) { setSearchResults([]); setIsSearching(false); return; }
    setIsSearching(true);
    const lowerQuery = query.toLowerCase().trim();
    const matchedProvinces = provinces.filter(p => p.ten.toLowerCase().includes(lowerQuery));
    const matchedDistricts = allDistricts.filter(d => d.ten.toLowerCase().includes(lowerQuery));
    const results = [
      ...matchedDistricts.map(d => ({ ...d, type: 'district', parent: d.ten_tinh || '' })),
      ...matchedProvinces.map(p => ({ ...p, type: 'province' }))
    ];
    setSearchResults(results.slice(0, 10));
  };

  const fetchDistrictsByProvince = async (province: any) => {
    setLoadingModal(true);
    setCurrentProvince(province);
    try {
      const response = await fetch(`${API_ENDPOINTS.DISTRICTS}?tinh_id=${province.id}`);
      const result = await response.json();
      if (result.success) setDistricts(result.data);
    } catch (error) { Alert.alert("Lỗi", "Không thể lấy danh sách quận huyện"); } 
    finally { setLoadingModal(false); }
  };

  const handleSelectFinalArea = (displayText: string, provinceId?: number, districtId?: number) => {
    setSelectedAreaText(displayText);
    setIsModalVisible(false);
    setSearchQuery(''); setSearchResults([]); setIsSearching(false);
    setPagination(prev => ({ ...prev, page: 1 }));
    setFilterParams({ tinh_id: provinceId ?? null, quan_huyen_id: districtId ?? null });
    setCurrentProvince(null); setDistricts([]);
  };

  const handleSelectSuggestion = (item: any) => {
    if (item.type === 'province') {
      if (!currentProvince) { handleSelectFinalArea(item.ten, item.id); } 
      else { fetchDistrictsByProvince(item); }
    } else if (item.type === 'district') {
      handleSelectFinalArea(`${item.ten}, ${item.parent || item.ten_tinh}`, item.tinh_id || item.id_tinh, item.id);
    }
    setSearchQuery(''); setSearchResults([]); setIsSearching(false);
  };

  const handleApplyFilter = () => {
    const selectedPrice = priceRanges.find(p => p.key === priceRange);
    const selectedArea = areaRanges.find(a => a.key === areaRange);
    const newFilterParams: any = { tinh_id: filterParams.tinh_id, quan_huyen_id: filterParams.quan_huyen_id };
    if (selectedPrice?.min) newFilterParams.min_gia = selectedPrice.min;
    if (selectedPrice?.max) newFilterParams.max_gia = selectedPrice.max;
    if (selectedArea?.min) newFilterParams.min_dt = selectedArea.min;
    if (selectedArea?.max) newFilterParams.max_dt = selectedArea.max;
    selectedFeatures.forEach(feature => { newFilterParams[feature] = 'true'; });
    setFilterParams(newFilterParams);
    setFilterModalVisible(false);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleResetFilter = () => {
    setPriceRange('all'); setAreaRange('all'); setSelectedFeatures([]);
    setSelectedAreaText('Toàn quốc');
    setFilterParams({ tinh_id: null, quan_huyen_id: null });
    setPagination(prev => ({ ...prev, page: 1 }));
    setFilterModalVisible(false);
  };

  const toggleFeature = (featureKey: string) => {
    setSelectedFeatures(prev => prev.includes(featureKey) ? prev.filter(f => f !== featureKey) : [...prev, featureKey]);
  };

  const handleViewDetail = (tinDang: TinDang) => { if (onGoToDetail) onGoToDetail(tinDang); };
  const handleViewBlog = (blog: BaiViet) => { if (onGoToBlogDetail) onGoToBlogDetail(blog); };

  const formatPrice = (gia: number, donVi: string) => {
    const unit = donVi === 'trieu' ? 'Tr' : donVi === 'ty' ? 'Tỷ' : '';
    return `${gia.toLocaleString()} ${unit}/tháng`;
  };

  // ✅ VIP Config: Map goi_id → style (ƯU TIÊN goi_id)
  const getVipConfig = (goiId: number | string | null | undefined, laTinNoiBat?: boolean): VipConfig => {
    // ✅ Bước 1: Ưu tiên goi_id nếu có giá trị hợp lệ (1-5)
    const goiIdNum = goiId !== null && goiId !== undefined ? Number(goiId) : 0;
    
    if (!isNaN(goiIdNum) && goiIdNum >= 1 && goiIdNum <= 5) {
      switch (goiIdNum) {
        case 5: return { color: '#e03c31', stars: 5, uppercase: true, isVip: true, priority: 5 }; // Đỏ
        case 4: return { color: '#e91e9c', stars: 4, uppercase: true, isVip: true, priority: 4 }; // Hồng
        case 3: return { color: '#ff9800', stars: 3, uppercase: true, isVip: true, priority: 3 }; // Cam
        case 2: return { color: '#2196f3', stars: 2, uppercase: true, isVip: true, priority: 2 }; // Xanh
        case 1:
        default: return { color: '#333333', stars: 1, uppercase: false, isVip: false, priority: 1 }; // Đen
      }
    }
    
    // ✅ Bước 2: Fallback về la_tin_noi_bat nếu goi_id không hợp lệ
    if (laTinNoiBat) {
      return { color: '#e03c31', stars: 5, uppercase: true, isVip: true, priority: 5 };
    }
    
    // ✅ Bước 3: Mặc định
    return { color: '#333333', stars: 1, uppercase: false, isVip: false, priority: 1 };
  };

  // ✅ Sorting: VIP priority → date
  const getDisplayData = () => {
    if (activeTab === 'Blog') return blogs;
    let filteredList = [...listings];
    if (activeTab === 'Mới đăng') {
      filteredList.sort((a, b) => new Date(b.ngay_dang).getTime() - new Date(a.ngay_dang).getTime());
    } else {
      filteredList.sort((a, b) => {
        const configA = getVipConfig(a.goi_id, a.la_tin_noi_bat);
        const configB = getVipConfig(b.goi_id, b.la_tin_noi_bat);
        if (configA.priority !== configB.priority) return configB.priority - configA.priority;
        return new Date(b.ngay_dang).getTime() - new Date(a.ngay_dang).getTime();
      });
    }
    return filteredList;
  };

  // ✅ Render Blog Card
  const renderBlogCard = ({ item }: { item: BaiViet }) => (
    <TouchableOpacity style={styles.blogCard} onPress={() => handleViewBlog(item)} activeOpacity={0.8}>
      <Image source={{ uri: item.anh_dai_dien || 'https://via.placeholder.com/150' }} style={styles.blogImage} />
      <View style={styles.blogContent}>
        <Text style={styles.blogTitle} numberOfLines={2}>{item.tieu_de}</Text>
        <Text style={styles.blogSummary} numberOfLines={2}>{item.tom_tat}</Text>
        <View style={styles.blogFooter}>
          <View style={styles.blogFooterItem}>
            <Ionicons name="time-outline" size={14} color="#999" />
            <Text style={styles.blogFooterText}>{formatDisplayDate(item.ngay_dang)}</Text>
          </View>
          <View style={styles.blogFooterItem}>
            <Ionicons name="eye-outline" size={14} color="#999" />
            <Text style={styles.blogFooterText}>{item.luot_xem || 0}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderFeaturedBadge = (vipConfig: VipConfig) => {
    if (vipConfig.priority >= 4) { 
      return (
        <View style={[styles.featuredBadge, { backgroundColor: vipConfig.color }]}>
          <View style={styles.featuredBadgeGlow} />
          <View style={styles.featuredBadgeContent}>
            <Ionicons name="star" size={14} color="#fff" />
            <Text style={styles.featuredBadgeText}>NỔI BẬT</Text>
          </View>
        </View>
      );
    }
    return null;
  };

  // ✅ Render Listing Card với VIP style + stats (PRODUCTION READY)
  const renderListingCard = ({ item }: { item: ListingWithSave }) => {
    const isSaved = savedStatus[item.id] || false;
    const vipConfig = getVipConfig(item.goi_id, item.la_tin_noi_bat);
    const isLargeCard = vipConfig.priority >= 4;

    return (
      <TouchableOpacity 
        key={`${item.id}-${vipConfig.priority}`}  // ✅ Force re-render khi VIP thay đổi
        style={[styles.listingCard, isLargeCard && styles.listingCardLarge]} 
        onPress={() => handleViewDetail(item)} 
        activeOpacity={0.9}
      >
        {/* Ảnh đại diện */}
        <View style={[styles.imageContainer, isLargeCard && styles.imageContainerLarge]}>
          <Image 
            source={{ uri: item.anh_dai_dien ? (item.anh_dai_dien.startsWith('http') ? item.anh_dai_dien : `${API_ENDPOINTS.TIN_DANG.replace('/tin-dang', '')}${item.anh_dai_dien}`) : 'https://via.placeholder.com/400x250' }} 
            style={[styles.listingImage, isLargeCard && styles.listingImageLarge]} 
          />
          <TouchableOpacity style={styles.saveButton} onPress={(e) => handleSaveToggle(e, item.id)}>
            <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={20} color={isSaved ? '#e03c31' : '#fff'} />
          </TouchableOpacity>
          {Boolean(item.co_video) && <View style={styles.videoBadgeSmall}><Ionicons name="play" size={12} color="#fff" /></View>}
          {vipConfig.priority >= 4 ? (
              renderFeaturedBadge(vipConfig)
            ) : vipConfig.priority >= 2 ? (
              <View style={[styles.vipBadge, { backgroundColor: vipConfig.color }]}>
                <Ionicons name="star" size={10} color="#fff" style={{ marginRight: 3 }} />
                <Text style={styles.vipBadgeText}>NỔI BẬT</Text>
              </View>
            ) : null}
          {renderFeaturedBadge(vipConfig)}
        </View>

        <View style={[styles.cardContent, isLargeCard && styles.cardContentLarge]}>
          {/* Stars row */}
          <View style={styles.starsRow}>
            {[...Array(5)].map((_, i) => (
              <Ionicons 
                key={i} 
                name={i < vipConfig.stars ? "star" : "star-outline"} 
                size={14} 
                color={i < vipConfig.stars ? "#ffc107" : "#ddd"} 
                style={{ marginRight: 2 }} 
              />
            ))}
          </View>
          
          {/* Tiêu đề với style VIP */}
          <Text 
            style={[
              styles.cardTitle, 
              { color: vipConfig.color, fontSize: isLargeCard ? 17 : 15 }, 
              vipConfig.uppercase && { textTransform: 'uppercase', fontWeight: '700' }
            ]} 
            numberOfLines={2}
          >
            {item.tieu_de}
          </Text>
          
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.locationText} numberOfLines={1}>
              {String(item.ten_quan || '')}, {String(item.ten_tinh || '')}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoItem}><Ionicons name="cash-outline" size={16} color="#27ae60" /><Text style={styles.priceText}>{formatPrice(item.gia, item.don_vi_gia)}</Text></View>
            <View style={styles.infoItem}><Ionicons name="resize-outline" size={16} color="#0056b3" /><Text style={styles.areaText}>{item.dien_tich} m²</Text></View>
          </View>

          {/* Stats row: Lượt xem | Lượt lưu | Lượt liên hệ */}
          <View style={styles.statsRow}>
            {/* ✅ Lượt xem */}
            <View style={styles.statItem}>
              <Ionicons name="eye-outline" size={14} color="#666" />
              <Text style={styles.statText}>{String(item.luot_xem || 0)}</Text>
            </View>
            
            {/* Lượt lưu */}
            <View style={styles.statItem}>
              <Ionicons name="heart-outline" size={14} color="#e03c31" />
              <Text style={styles.statText}>{String(item.luot_luu || 0)} lưu</Text>
            </View>
            
            {/* Lượt liên hệ */}
            <View style={styles.statItem}>
              <Ionicons name="call-outline" size={14} color="#27ae60" />
              <Text style={styles.statText}>{String(item.luot_lien_he || 0)} LH</Text>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <Text style={styles.postedDate}>
              Đăng: {formatDisplayDate(item.ngay_dang)}
            </Text>
            {Boolean(item.avatar_nguoi_dung) && (
              <Image source={{ uri: item.avatar_nguoi_dung }} style={styles.avatarSmall} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (activeTab === 'Blog') return null; 
    if (!Boolean(pagination.hasNextPage)) return null;
    if (Boolean(loadingListings) && pagination.page > 1) {
      return (<View style={styles.loadingMore}><ActivityIndicator size="small" color="#ff6600" /><Text style={styles.loadingMoreText}>Đang tải thêm...</Text></View>);
    }
    return (<TouchableOpacity style={styles.loadMoreBtn} onPress={loadMore}><Text style={styles.loadingMoreText}>Xem thêm tin đăng</Text></TouchableOpacity>);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.toolRow}>
          <TouchableOpacity style={styles.searchBox} onPress={() => setIsModalVisible(true)} activeOpacity={0.7}>
            <Ionicons name="location-outline" size={18} color="#666" />
            <Text style={styles.searchText} numberOfLines={1}>{selectedAreaText}</Text>
            {Boolean(filterParams.tinh_id || filterParams.quan_huyen_id) && (<TouchableOpacity onPress={handleResetFilter} style={styles.clearFilter}><Ionicons name="close-circle" size={16} color="#999" /></TouchableOpacity>)}
          </TouchableOpacity>
          <TouchableOpacity style={styles.filterBtn} onPress={() => setFilterModalVisible(true)}>
            <Ionicons name="funnel-outline" size={18} color="#333" />
            <Text style={styles.filterText}>Lọc</Text>
            {(priceRange !== 'all' || areaRange !== 'all' || selectedFeatures.length > 0) && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>
                  {String(selectedFeatures.length + (priceRange !== 'all' ? 1 : 0) + (areaRange !== 'all' ? 1 : 0))}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Modal Location Search */}
      <Modal animationType="slide" transparent={true} visible={Boolean(isModalVisible)} onRequestClose={() => { setIsModalVisible(false); setCurrentProvince(null); setSearchQuery(''); setSearchResults([]); setIsSearching(false); }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
                {(Boolean(currentProvince) || isSearching) && (<TouchableOpacity onPress={() => { if (isSearching) { setSearchQuery(''); setSearchResults([]); setIsSearching(false); } else { setCurrentProvince(null); } }} style={{marginRight: 15}}><Ionicons name="arrow-back" size={26} color="#333" /></TouchableOpacity>)}
                <Text style={styles.modalTitle}>{isSearching ? "Tìm khu vực" : (currentProvince ? currentProvince.ten : "Tìm theo khu vực")}</Text>
              </View>
              <TouchableOpacity onPress={() => { setIsModalVisible(false); setCurrentProvince(null); setSearchQuery(''); setSearchResults([]); setIsSearching(false); }}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>
            </View>
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={18} color="#999" style={styles.searchIcon} />
              <TextInput style={styles.searchInput} placeholder="Nhập tên tỉnh, thành hoặc quận, huyện..." value={searchQuery} onChangeText={handleSearchLocation} returnKeyType="search" clearButtonMode="while-editing" />
              {Boolean(searchQuery) && (<TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); setIsSearching(false); }} style={styles.clearSearch}><Ionicons name="close-circle" size={18} color="#999" /></TouchableOpacity>)}
            </View>
            {Boolean(loadingModal) ? (<View style={{flex: 1, justifyContent: 'center'}}><ActivityIndicator size="large" color="#ff6600" /></View>) : (<>
              {isSearching && searchResults.length > 0 && (<View style={styles.suggestionsContainer}><FlatList data={searchResults} keyExtractor={(item) => `${item.type}-${item.id}`} renderItem={({ item }) => (<TouchableOpacity style={styles.suggestionItem} onPress={() => handleSelectSuggestion(item)}><Ionicons name={item.type === 'province' ? "map-outline" : "location-outline"} size={18} color="#ff6600" /><View style={styles.suggestionTextContainer}><Text style={styles.suggestionText}>{item.ten}</Text>{item.type === 'district' && item.parent && (<Text style={styles.suggestionSubText}>{item.parent}</Text>)}</View><Ionicons name="chevron-forward" size={16} color="#ccc" /></TouchableOpacity>)} /></View>)}
              {!isSearching && (<FlatList data={currentProvince ? [{id: 'all', ten: `Tất cả ${currentProvince.ten}`}, ...districts] : [{id: 0, ten: 'Toàn quốc'}, ...provinces]} keyExtractor={(item: any) => item.id.toString()} renderItem={({ item }) => (<TouchableOpacity style={styles.provinceItem} onPress={() => { if (currentProvince) { if (item.id === 'all') { handleSelectFinalArea(`Tất cả ${currentProvince.ten}`, currentProvince.id); } else { handleSelectFinalArea(`${item.ten}, ${currentProvince.ten}`, currentProvince.id, item.id); } } else { if (item.id === 0) { handleSelectFinalArea('Toàn quốc'); } else { fetchDistrictsByProvince(item); } } }}><View style={styles.provinceLeft}><Ionicons name={currentProvince && item.id !== 'all' ? "map-outline" : "location-outline"} size={20} color="#ccc" /><Text style={styles.provinceText}>{item.ten}</Text></View><Ionicons name="chevron-forward" size={18} color="#ddd" /></TouchableOpacity>)} />)}
              {isSearching && searchQuery && searchResults.length === 0 && (<View style={styles.emptySearch}><Ionicons name="search-outline" size={48} color="#ccc" /><Text style={styles.emptySearchText}>Không tìm thấy khu vực "{searchQuery}"</Text><Text style={styles.emptySearchSubText}>Thử lại với từ khóa khác</Text></View>)}
            </>)}
          </View>
        </View>
      </Modal>

      {/* Modal Filter */}
      <Modal animationType="slide" transparent={true} visible={filterModalVisible} onRequestClose={() => setFilterModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.filterModalContent}>
            <View style={styles.filterModalHeader}><Text style={styles.filterModalTitle}>Bộ lọc</Text><TouchableOpacity onPress={() => setFilterModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity></View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.filterSection}><Text style={styles.filterSectionTitle}>Khoảng giá</Text><View style={styles.filterOptionsRow}>{priceRanges.map((range) => (<TouchableOpacity key={range.key} style={[styles.filterOption, priceRange === range.key && styles.filterOptionActive]} onPress={() => setPriceRange(range.key)}><Text style={[styles.filterOptionText, priceRange === range.key && styles.filterOptionTextActive]}>{range.label}</Text></TouchableOpacity>))}</View></View>
              <View style={styles.filterSection}><Text style={styles.filterSectionTitle}>Khoảng diện tích</Text><View style={styles.filterOptionsRow}>{areaRanges.map((range) => (<TouchableOpacity key={range.key} style={[styles.filterOption, areaRange === range.key && styles.filterOptionActive]} onPress={() => setAreaRange(range.key)}><Text style={[styles.filterOptionText, areaRange === range.key && styles.filterOptionTextActive]}>{range.label}</Text></TouchableOpacity>))}</View></View>
              <View style={styles.filterSection}><Text style={styles.filterSectionTitle}>Đặc điểm nổi bật</Text><View style={styles.featuresGrid}>{features.map((feature) => (<TouchableOpacity key={feature.key} style={[styles.featureItem, selectedFeatures.includes(feature.key) && styles.featureItemActive]} onPress={() => toggleFeature(feature.key)}><Ionicons name={feature.icon as any} size={18} color={selectedFeatures.includes(feature.key) ? '#fff' : '#666'} /><Text style={[styles.featureText, selectedFeatures.includes(feature.key) && styles.featureTextActive]}>{feature.label}</Text></TouchableOpacity>))}</View></View><View style={{ height: 20 }} />
            </ScrollView>
            <View style={styles.filterActions}><TouchableOpacity style={styles.resetButton} onPress={handleResetFilter}><Text style={styles.resetButtonText}>Reset</Text></TouchableOpacity><TouchableOpacity style={styles.applyButton} onPress={handleApplyFilter}><Text style={styles.applyButtonText}>Áp dụng</Text></TouchableOpacity></View>
          </View>
        </View>
      </Modal>

      {/* Main FlatList */}
      <FlatList 
        data={getDisplayData() as any[]} 
        renderItem={activeTab === 'Blog' ? (renderBlogCard as any) : (renderListingCard as any)} 
        keyExtractor={(item) => item.id.toString()} 
        contentContainerStyle={styles.listContainer} 
        refreshControl={<RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} colors={['#ff6600']} />} 
        onEndReached={loadMore} 
        onEndReachedThreshold={0.3} 
        ListFooterComponent={renderFooter} 
        ListHeaderComponent={<>
          <View style={styles.introSection}><Text style={styles.mainTitle}>App thông tin Phòng Trọ số 1 Việt Nam</Text><Text style={styles.subTitle}>App tìm kiếm, đăng tin cho thuê phòng trọ uy tín, hiệu quả.</Text></View>
          <View style={styles.tabContainer}>{['Đề xuất', 'Mới đăng', 'Blog'].map((tab) => (<TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabItem, activeTab === tab && styles.activeTabBorder]}><Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text></TouchableOpacity>))}</View>
          {loadingListings && pagination.page === 1 && listings.length === 0 && activeTab !== 'Blog' && (<View style={styles.loadingContainer}><ActivityIndicator size="large" color="#ff6600" /><Text style={styles.loadingText}>Đang tải tin đăng...</Text></View>)}
        </>} 
        showsVerticalScrollIndicator={false} 
      />
    </View>
  );
};

// ✅ Styles (PRODUCTION - không có debug styles)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { backgroundColor: '#fff', paddingTop: 12, paddingHorizontal: 12, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#eee', elevation: 3 },
  toolRow: { flexDirection: 'row' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f2f5', borderRadius: 25, paddingHorizontal: 15, height: 42, marginRight: 10 },
  searchText: { marginLeft: 8, color: '#333', fontSize: 14, flex: 1 },
  clearFilter: { marginLeft: 5 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 25, paddingHorizontal: 15, height: 42, position: 'relative' },
  filterText: { marginLeft: 5, fontSize: 14, color: '#333' },
  filterBadge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#e03c31', borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center' },
  filterBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', paddingHorizontal: 4 },
  listContainer: { backgroundColor: '#f5f5f5', paddingBottom: 20 },
  introSection: { padding: 15, backgroundColor: '#fff', marginBottom: 10 },
  mainTitle: { fontSize: 19, fontWeight: 'bold', color: '#333' },
  subTitle: { fontSize: 13, color: '#666', marginVertical: 8 },
  
  // Blog Card
  blogCard: { backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 12, borderRadius: 12, overflow: 'hidden', elevation: 2, flexDirection: 'row', height: 120 },
  blogImage: { width: 120, height: '100%', resizeMode: 'cover' },
  blogContent: { flex: 1, padding: 12, justifyContent: 'space-between' },
  blogTitle: { fontSize: 15, fontWeight: 'bold', color: '#333', lineHeight: 20 },
  blogSummary: { fontSize: 13, color: '#666', marginTop: 4, lineHeight: 18 },
  blogFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  blogFooterItem: { flexDirection: 'row', alignItems: 'center' },
  blogFooterText: { fontSize: 12, color: '#999', marginLeft: 4 },
  
  // Listing Card
  listingCard: { backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 12, borderRadius: 12, overflow: 'hidden', elevation: 2 },
  listingCardLarge: { borderWidth: 2, borderColor: '#ffc107', shadowColor: '#ffc107', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4 },
  imageContainer: { width: '100%', height: 180, position: 'relative' },
  imageContainerLarge: { height: 220 },
  listingImage: { width: '100%', height: '100%' },
  listingImageLarge: { resizeMode: 'cover' },
  saveButton: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  videoBadgeSmall: { position: 'absolute', top: 10, left: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  vipBadge: {
    position: 'absolute',
    top: 10,
    left: 10,  // ✅ Giảm từ 45 xuống 10 để về sát trái
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',  // ✅ Để icon và text nằm ngang
    alignItems: 'center',  // ✅ Căn giữa theo chiều dọc
    zIndex: 15,
  },
  vipBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  cardContent: { padding: 12 },
  cardContentLarge: { padding: 16 },
  starsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontWeight: '600', marginBottom: 6, lineHeight: 20 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  locationText: { fontSize: 13, color: '#666', marginLeft: 4, flex: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  infoItem: { flexDirection: 'row', alignItems: 'center' },
  priceText: { fontSize: 16, fontWeight: 'bold', color: '#27ae60', marginLeft: 4 },
  areaText: { fontSize: 14, color: '#0056b3', marginLeft: 4 },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f0f0f0', marginBottom: 8 },
  statItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginRight: 12  // ✅ Giảm từ 16 xuống 12 để có chỗ cho 3 stats
  },
  statText: { 
    fontSize: 11,    // ✅ Giảm font size một chút nếu cần
    color: '#666', 
    marginLeft: 4 
  },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  postedDate: { fontSize: 12, color: '#999' },
  avatarSmall: { width: 28, height: 28, borderRadius: 14 },
  
  loadingContainer: { padding: 40, alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666', fontSize: 14 },
  loadingMore: { padding: 20, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  loadingMoreText: { marginLeft: 10, color: '#666', fontSize: 13 },
  loadMoreBtn: { padding: 15, alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 12, marginBottom: 12, borderRadius: 8, borderWidth: 1, borderColor: '#ddd' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', height: height * 0.75, borderTopLeftRadius: 25, borderTopRightRadius: 25 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  modalTitle: { fontSize: 19, fontWeight: 'bold', color: '#333' },
  provinceItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  provinceLeft: { flexDirection: 'row', alignItems: 'center' },
  provinceText: { fontSize: 16, marginLeft: 15, color: '#333' },

  // Badge NỔI BẬT (thêm mới)
  featuredBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  featuredBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredBadgeGlow: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
  },
  featuredBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  
  // Search Styles
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f2f5', marginHorizontal: 20, marginTop: 10, marginBottom: 15, borderRadius: 25, paddingHorizontal: 15, height: 42 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#333', paddingVertical: 8 },
  clearSearch: { marginLeft: 5 },
  suggestionsContainer: { flex: 1, paddingHorizontal: 20, paddingBottom: 10 },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  suggestionTextContainer: { flex: 1, marginLeft: 12 },
  suggestionText: { fontSize: 15, color: '#333', fontWeight: '500' },
  suggestionSubText: { fontSize: 12, color: '#999', marginTop: 2 },
  emptySearch: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptySearchText: { fontSize: 15, color: '#666', marginTop: 15, fontWeight: '500' },
  emptySearchSubText: { fontSize: 13, color: '#999', marginTop: 5 },
  
  // Filter Modal
  filterModalContent: { backgroundColor: '#fff', height: height * 0.85, borderTopLeftRadius: 25, borderTopRightRadius: 25, paddingHorizontal: 20 },
  filterModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  filterModalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  filterSection: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  filterSectionTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 15 },
  filterOptionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  filterOption: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff', marginRight: 10, marginBottom: 10 },
  filterOptionActive: { backgroundColor: '#ff6600', borderColor: '#ff6600' },
  filterOptionText: { fontSize: 13, color: '#666' },
  filterOptionTextActive: { color: '#fff', fontWeight: '500' },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 10 },
  featureItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff', marginRight: 8, marginBottom: 8, gap: 6, minWidth: 120 },
  featureItemActive: { backgroundColor: '#ff6600', borderColor: '#ff6600' },
  featureText: { fontSize: 12, color: '#666' },
  featureTextActive: { color: '#fff', fontWeight: '500' },
  filterActions: { flexDirection: 'row', paddingVertical: 15, borderTopWidth: 1, borderTopColor: '#f0f0f0', gap: 10 },
  resetButton: { flex: 1, paddingVertical: 14, borderRadius: 25, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
  resetButtonText: { fontSize: 15, color: '#666', fontWeight: '600' },
  applyButton: { flex: 2, paddingVertical: 14, borderRadius: 25, backgroundColor: '#ff6600', alignItems: 'center' },
  applyButtonText: { fontSize: 15, color: '#fff', fontWeight: '600' },
  
  // Tabs
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  tabItem: { flex: 1, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontWeight: 'bold', color: '#666', fontSize: 14, textAlign: 'center' },
  activeTabBorder: { borderBottomWidth: 3, borderBottomColor: '#ff6600' },
  activeTabText: { color: '#ff6600' },
});

export default HomeScreen;