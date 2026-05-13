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

const HomeScreen = ({ user, onLogout, onGoToRegister, onGoToLogin, onGoToDetail, onGoToBlogDetail, navigation }: any) => {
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

  useEffect(() => { fetchProvinces(); }, []);
  useEffect(() => { fetchListings(); }, [filterParams, pagination.page]);
  
  useEffect(() => {
    if (activeTab === 'Blog' && blogs.length === 0) fetchBlogs();
  }, [activeTab]);

  useEffect(() => {
    if (user?.id && listings.length > 0) checkSavedStatusForListings();
  }, [user?.id, listings.map((item) => item.id).join(',')]);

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
      if (result.success) setProvinces(result.data);
    } catch (error) {}
  };

  const fetchDistrictsByProvince = async (province: any) => {
    setLoadingModal(true);
    setCurrentProvince(province);
    try {
      const response = await fetch(`${API_ENDPOINTS.DISTRICTS}?tinh_id=${province.id}`);
      const result = await response.json();
      if (result.success) setDistricts(result.data);
    } catch (error) {
      Alert.alert("Lỗi", "Không thể lấy danh sách quận huyện");
    } finally {
      setLoadingModal(false);
    }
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
      
      features.forEach(f => {
        if (filterParams[f.key]) params.append(f.key, 'true');
      });
      
      const response = await fetch(`${API_ENDPOINTS.TIN_DANG_APPROVED}?${params.toString()}`);
      const result = await response.json();
      
      if (result.success) {
        const formattedListings = result.data.map((item: any) => ({
          ...item,
          gia: parseFloat(item.gia),
          dien_tich: parseFloat(item.dien_tich),
          la_tin_noi_bat: Boolean(item.la_tin_noi_bat),
          co_video: Boolean(item.co_video),
          ngay_dang: item.ngay_dang,
        }));
        
        if (pagination.page === 1) {
          setListings(formattedListings);
          setSavedStatus({});
        } else {
          setListings(prev => [...prev, ...formattedListings]);
        }
        if (result.pagination) setPagination(result.pagination);
      }
    } catch (error) {
    } finally { setLoadingListings(false); }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (activeTab === 'Blog') {
      await fetchBlogs();
    } else {
      setPagination(prev => ({ ...prev, page: 1 }));
      await fetchListings();
    }
    setRefreshing(false);
  };

  const loadMore = () => {
    if (activeTab !== 'Blog' && Boolean(pagination.hasNextPage) && !loadingListings) {
      setPagination(prev => ({ ...prev, page: prev.page + 1 }));
    }
  };

  const handleSelectFinalArea = (displayText: string, provinceId?: number, districtId?: number) => {
    setSelectedAreaText(displayText);
    setIsModalVisible(false);
    setPagination(prev => ({ ...prev, page: 1 }));
    setFilterParams({ tinh_id: provinceId ?? null, quan_huyen_id: districtId ?? null });
    setCurrentProvince(null);
    setDistricts([]);
  };

  const handleApplyFilter = () => {
    const selectedPrice = priceRanges.find(p => p.key === priceRange);
    const selectedArea = areaRanges.find(a => a.key === areaRange);
    
    const newFilterParams: any = {
      tinh_id: filterParams.tinh_id,
      quan_huyen_id: filterParams.quan_huyen_id,
    };
    
    if (selectedPrice?.min) newFilterParams.min_gia = selectedPrice.min;
    if (selectedPrice?.max) newFilterParams.max_gia = selectedPrice.max;
    if (selectedArea?.min) newFilterParams.min_dt = selectedArea.min;
    if (selectedArea?.max) newFilterParams.max_dt = selectedArea.max;
    
    selectedFeatures.forEach(feature => {
      newFilterParams[feature] = 'true';
    });
    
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
    setSelectedFeatures(prev => 
      prev.includes(featureKey) ? prev.filter(f => f !== featureKey) : [...prev, featureKey]
    );
  };

  const handleViewDetail = (tinDang: TinDang) => {
    if (onGoToDetail) onGoToDetail(tinDang);
  };

  const handleViewBlog = (blog: BaiViet) => {
    if (onGoToBlogDetail) onGoToBlogDetail(blog);
  };

  const formatPrice = (gia: number, donVi: string) => {
    const unit = donVi === 'trieu' ? 'Tr' : donVi === 'ty' ? 'Tỷ' : '';
    return `${gia.toLocaleString()} ${unit}/tháng`;
  };

  const getVipConfig = (laTinNoiBat: boolean) => {
    if (laTinNoiBat) {
      return { color: '#e03c31', stars: 5, uppercase: true }; 
    }
    return { color: '#333333', stars: 1, uppercase: false };  
  };

  // ✅ ĐÃ SỬA: Sắp xếp theo yêu cầu (Xóa Có Video, Đề xuất ưu tiên Nổi Bật, Mới đăng ưu tiên thời gian)
  const getDisplayData = () => {
    if (activeTab === 'Blog') return blogs;

    let filteredList = [...listings];

    if (activeTab === 'Mới đăng') {
      filteredList.sort((a, b) => new Date(b.ngay_dang).getTime() - new Date(a.ngay_dang).getTime());
    } else {
      // Tab Đề xuất: Tin Nổi bật lên trước, sau đó mới tính theo thời gian mới nhất
      filteredList.sort((a, b) => {
        const rankA = a.la_tin_noi_bat ? 1 : 0;
        const rankB = b.la_tin_noi_bat ? 1 : 0;
        if (rankA !== rankB) return rankB - rankA; // Ưu tiên la_tin_noi_bat
        // Nếu cùng rank nổi bật hoặc cùng rank thường, so sánh theo ngày đăng
        return new Date(b.ngay_dang).getTime() - new Date(a.ngay_dang).getTime();
      });
    }

    return filteredList;
  };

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

  const renderListingCard = ({ item }: { item: ListingWithSave }) => {
    const isSaved = savedStatus[item.id] || false;
    const vipConfig = getVipConfig(item.la_tin_noi_bat);

    return (
      <TouchableOpacity style={styles.listingCard} onPress={() => handleViewDetail(item)} activeOpacity={0.9}>
        <View style={styles.imageContainer}>
          <Image 
            source={{ uri: item.anh_dai_dien ? (item.anh_dai_dien.startsWith('http') ? item.anh_dai_dien : `${API_ENDPOINTS.TIN_DANG.replace('/tin-dang', '')}${item.anh_dai_dien}`) : 'https://via.placeholder.com/400x250' }} 
            style={styles.listingImage} 
          />
          <TouchableOpacity style={styles.saveButton} onPress={(e) => handleSaveToggle(e, item.id)}>
            <Ionicons name={isSaved ? 'heart' : 'heart-outline'} size={20} color={isSaved ? '#e03c31' : '#fff'} />
          </TouchableOpacity>
          {Boolean(item.co_video) && (
            <View style={styles.videoBadgeSmall}>
              <Ionicons name="play" size={12} color="#fff" />
            </View>
          )}
        </View>

        <View style={styles.cardContent}>
          <View style={styles.starsRow}>
            {[...Array(vipConfig.stars)].map((_, i) => (
              <Ionicons key={i} name="star" size={14} color={vipConfig.color} style={{ marginRight: 2 }} />
            ))}
          </View>
          
          <Text 
            style={[styles.cardTitle, { color: vipConfig.color }, vipConfig.uppercase && { textTransform: 'uppercase' }]} 
            numberOfLines={2}
          >
            {item.tieu_de}
          </Text>
          
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.locationText} numberOfLines={1}>{item.ten_quan}, {item.ten_tinh}</Text>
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
            <Text style={styles.postedDate}>Đăng: {formatDisplayDate(item.ngay_dang)}</Text>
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
      return (
        <View style={styles.loadingMore}>
          <ActivityIndicator size="small" color="#ff6600" />
          <Text style={styles.loadingMoreText}>Đang tải thêm...</Text>
        </View>
      );
    }
    return (
      <TouchableOpacity style={styles.loadMoreBtn} onPress={loadMore}>
        <Text style={styles.loadingMoreText}>Xem thêm tin đăng</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.toolRow}>
          <TouchableOpacity style={styles.searchBox} onPress={() => setIsModalVisible(true)} activeOpacity={0.7}>
            <Ionicons name="location-outline" size={18} color="#666" />
            <Text style={styles.searchText} numberOfLines={1}>{selectedAreaText}</Text>
            {Boolean(filterParams.tinh_id || filterParams.quan_huyen_id) && (
              <TouchableOpacity onPress={handleResetFilter} style={styles.clearFilter}>
                <Ionicons name="close-circle" size={16} color="#999" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.filterBtn} onPress={() => setFilterModalVisible(true)}>
            <Ionicons name="funnel-outline" size={18} color="#333" />
            <Text style={styles.filterText}>Lọc</Text>
            {(priceRange !== 'all' || areaRange !== 'all' || selectedFeatures.length > 0) && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>
                  {selectedFeatures.length + (priceRange !== 'all' ? 1 : 0) + (areaRange !== 'all' ? 1 : 0)}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <Modal animationType="slide" transparent={true} visible={Boolean(isModalVisible)} onRequestClose={() => { setIsModalVisible(false); setCurrentProvince(null); }}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{flexDirection: 'row', alignItems: 'center'}}>
                {Boolean(currentProvince) && (
                  <TouchableOpacity onPress={() => setCurrentProvince(null)} style={{marginRight: 15}}>
                    <Ionicons name="arrow-back" size={26} color="#333" />
                  </TouchableOpacity>
                )}
                <Text style={styles.modalTitle}>{currentProvince ? currentProvince.ten : "Tìm theo khu vực"}</Text>
              </View>
              <TouchableOpacity onPress={() => { setIsModalVisible(false); setCurrentProvince(null); }}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            {Boolean(loadingModal) ? (
              <View style={{flex: 1, justifyContent: 'center'}}><ActivityIndicator size="large" color="#ff6600" /></View>
            ) : (
              <FlatList
                data={currentProvince ? [{id: 'all', ten: `Tất cả ${currentProvince.ten}`}, ...districts] : [{id: 0, ten: 'Toàn quốc'}, ...provinces]}
                keyExtractor={(item: any) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.provinceItem} 
                    onPress={() => {
                      if (currentProvince) {
                        if (item.id === 'all') handleSelectFinalArea(`Tất cả ${currentProvince.ten}`, currentProvince.id);
                        else handleSelectFinalArea(`${item.ten}, ${currentProvince.ten}`, currentProvince.id, item.id);
                      } else {
                        if (item.id === 0) handleSelectFinalArea('Toàn quốc');
                        else fetchDistrictsByProvince(item);
                      }
                    }}
                  >
                    <View style={styles.provinceLeft}>
                      <Ionicons name={currentProvince && item.id !== 'all' ? "map-outline" : "location-outline"} size={20} color="#ccc" />
                      <Text style={styles.provinceText}>{item.ten}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#ddd" />
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>

      <Modal animationType="slide" transparent={true} visible={filterModalVisible} onRequestClose={() => setFilterModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.filterModalContent}>
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Bộ lọc</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}><Ionicons name="close" size={28} color="#333" /></TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Khoảng giá</Text>
                <View style={styles.filterOptionsRow}>
                  {priceRanges.map((range) => (
                    <TouchableOpacity key={range.key} style={[styles.filterOption, priceRange === range.key && styles.filterOptionActive]} onPress={() => setPriceRange(range.key)}>
                      <Text style={[styles.filterOptionText, priceRange === range.key && styles.filterOptionTextActive]}>{range.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Khoảng diện tích</Text>
                <View style={styles.filterOptionsRow}>
                  {areaRanges.map((range) => (
                    <TouchableOpacity key={range.key} style={[styles.filterOption, areaRange === range.key && styles.filterOptionActive]} onPress={() => setAreaRange(range.key)}>
                      <Text style={[styles.filterOptionText, areaRange === range.key && styles.filterOptionTextActive]}>{range.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Đặc điểm nổi bật</Text>
                <View style={styles.featuresGrid}>
                  {features.map((feature) => (
                    <TouchableOpacity key={feature.key} style={[styles.featureItem, selectedFeatures.includes(feature.key) && styles.featureItemActive]} onPress={() => toggleFeature(feature.key)}>
                      <Ionicons name={feature.icon as any} size={18} color={selectedFeatures.includes(feature.key) ? '#fff' : '#666'} />
                      <Text style={[styles.featureText, selectedFeatures.includes(feature.key) && styles.featureTextActive]}>{feature.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={{ height: 20 }} />
            </ScrollView>

            <View style={styles.filterActions}>
              <TouchableOpacity style={styles.resetButton} onPress={handleResetFilter}><Text style={styles.resetButtonText}>Reset</Text></TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={handleApplyFilter}><Text style={styles.applyButtonText}>Áp dụng</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <FlatList
        data={getDisplayData() as any[]} 
        renderItem={activeTab === 'Blog' ? (renderBlogCard as any) : (renderListingCard as any)}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} colors={['#ff6600']} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListFooterComponent={renderFooter}
        ListHeaderComponent={
          <>
            <View style={styles.introSection}>
              <Text style={styles.mainTitle}>App thông tin Phòng Trọ số 1 Việt Nam</Text>
              <Text style={styles.subTitle}>App tìm kiếm, đăng tin cho thuê phòng trọ miễn phí, uy tín, hiệu quả.</Text>
            </View>

            <View style={styles.tabContainer}>
              {/* ✅ ĐÃ SỬA: Bỏ tab 'Có video' */}
              {['Đề xuất', 'Mới đăng', 'Blog'].map((tab) => (
                <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabItem, activeTab === tab && styles.activeTabBorder]}>
                  <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {loadingListings && pagination.page === 1 && listings.length === 0 && activeTab !== 'Blog' && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#ff6600" />
                <Text style={styles.loadingText}>Đang tải tin đăng...</Text>
              </View>
            )}
          </>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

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
  imageContainer: { width: '100%', height: 180, position: 'relative' },
  listingImage: { width: '100%', height: '100%' },
  saveButton: { position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  videoBadgeSmall: { position: 'absolute', top: 10, left: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  cardContent: { padding: 12 },
  starsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: '600', marginBottom: 6, lineHeight: 20 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  locationText: { fontSize: 13, color: '#666', marginLeft: 4, flex: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  infoItem: { flexDirection: 'row', alignItems: 'center' },
  priceText: { fontSize: 16, fontWeight: 'bold', color: '#27ae60', marginLeft: 4 },
  areaText: { fontSize: 14, color: '#0056b3', marginLeft: 4 },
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
  tabContainer: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    marginBottom: 10, 
    borderBottomWidth: 1, 
    borderBottomColor: '#eee', 
    // Xóa justifyContent và paddingHorizontal để các tab tràn đều
  },
  tabItem: { 
    flex: 1, // ✅ Quan trọng: Giúp 3 tab chia đều 3 phần bằng nhau (33.33%)
    paddingVertical: 14, 
    alignItems: 'center', // ✅ Căn giữa text theo chiều ngang
    justifyContent: 'center' 
  },
  tabText: { 
    fontWeight: 'bold', 
    color: '#666', 
    fontSize: 14, // Tăng chữ lên một xíu cho cân đối
    textAlign: 'center'
  },
  activeTabBorder: { 
    borderBottomWidth: 3, 
    borderBottomColor: '#ff6600' 
  },
  activeTabText: { 
    color: '#ff6600' 
  },
});

export default HomeScreen;