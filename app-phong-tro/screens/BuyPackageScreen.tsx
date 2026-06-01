import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

const BuyPackageScreen = ({ user, onUserUpdate, onGoBack }: any) => {
  const [activeTab, setActiveTab] = useState<'buy' | 'history'>('buy');
  
  const [packages, setPackages] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [processing, setProcessing] = useState(false);

  // 🎯 Helper: Lấy giá từ object (xử lý đa dạng field name từ API)
  const getPackagePrice = (pkg: any): number => {
    const price = pkg?.don_gia ?? pkg?.gia ?? pkg?.tong_tien ?? 0;
    return typeof price === 'string' ? parseFloat(price) : Number(price);
  };

  // 🎯 Tính toán gói đang active của user (chưa hết hạn, trạng thái hoạt động)
  const currentActivePackage = useMemo(() => {
    if (!history || history.length === 0) return null;
    
    const now = new Date();
    const active = history.find((item: any) => {
      if (item.trang_thai !== 'hoat_dong') return false;
      if (!item.ngay_ket_thuc) return false;
      const endDate = new Date(item.ngay_ket_thuc);
      return endDate >= now;
    });
    
    return active || null;
  }, [history]);

  useEffect(() => {
    fetchPackages();
  }, []);

  // ✅ Fetch history ngay khi có user để hiển thị banner gói đang dùng
  useEffect(() => {
    if (user?.id) {
      fetchHistory();
    }
  }, [user?.id]);

  // ✅ Fetch history khi chuyển sang tab History nếu chưa có data
  useEffect(() => {
    if (activeTab === 'history' && history.length === 0) {
      fetchHistory();
    }
  }, [activeTab]);

  const fetchPackages = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.GOI_DICH_VU);
      const result = await response.json();
      if (result.success) {
        // Sắp xếp theo ID tăng dần để hiển thị đúng thứ tự
        const sortedPackages = result.data.sort((a: any, b: any) => a.id - b.id);
        setPackages(sortedPackages);
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể tải danh sách gói dịch vụ.');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!user?.id) return;
    if (loadingHistory) return;
    
    try {
      setLoadingHistory(true);
      const response = await fetch(`${API_ENDPOINTS.GOI_DA_MUA}?nguoi_dung_id=${user.id}`);
      const result = await response.json();
      
      if (result.success) {
        const data = result.data || result.data?.data || [];
        setHistory(data);
      }
    } catch (error) {
      console.error('Lỗi lấy lịch sử:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '--/--/----';
    return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // 🎯 Kiểm tra xem gói có được phép mua không
  const canPurchasePackage = (pkg: any) => {
    if (!currentActivePackage) return { allowed: true, reason: 'new' as const };
    
    // Không cho mua lại chính gói đang active
    if (currentActivePackage.goi_id === pkg.id) {
      return { allowed: false, reason: 'same' as const, message: 'Bạn đang sử dụng gói này' };
    }
    
    // Lấy giá an toàn từ cả 2 object
    const currentPrice = getPackagePrice(currentActivePackage);
    const newPrice = getPackagePrice(pkg);
    
    // Chặn mua gói rẻ hơn hoặc BẰNG gói hiện tại
    if (newPrice <= currentPrice || isNaN(newPrice) || isNaN(currentPrice)) {
      return { 
        allowed: false, 
        reason: 'downgrade' as const, 
        message: `Không thể mua gói "${pkg.ten_goi}" (${formatPrice(newPrice)}) vì thấp hơn hoặc bằng gói "${currentActivePackage.ten_goi}" (${formatPrice(currentPrice)}) đang active` 
      };
    }
    
    // Cho phép nâng cấp
    const priceDiff = newPrice - currentPrice;
    return { allowed: true, reason: 'upgrade' as const, priceDiff };
  };

  const handleBuy = (pkg: any) => {
    if (!user) {
      Alert.alert("Yêu cầu đăng nhập", "Bạn cần đăng nhập để mua gói dịch vụ!");
      return;
    }

    const purchaseCheck = canPurchasePackage(pkg);
    
    if (!purchaseCheck.allowed) {
      if (purchaseCheck.reason === 'same') {
        Alert.alert("Thông báo", purchaseCheck.message);
      } else if (purchaseCheck.reason === 'downgrade') {
        Alert.alert("Không thể thực hiện", purchaseCheck.message);
      }
      return;
    }

    // Tính toán thông tin thanh toán
    const isUpgrade = purchaseCheck.reason === 'upgrade';
    
    if (isUpgrade && purchaseCheck.priceDiff === undefined) {
      Alert.alert("Lỗi", "Không thể tính toán số tiền nâng cấp!");
      return;
    }
    
    const displayPrice = isUpgrade 
      ? `Nâng cấp: ${formatPrice(purchaseCheck.priceDiff!)} (chênh lệch)` 
      : `Thanh toán: ${formatPrice(pkg.gia)}`;

    Alert.alert(
      isUpgrade ? "Xác nhận nâng cấp" : "Xác nhận thanh toán", 
      `Gói: ${pkg.ten_goi}\n${displayPrice}\n\nTiến hành thanh toán ngay?`,
      [
        { text: "Hủy", style: "cancel" },
        { 
          text: isUpgrade ? "Nâng cấp ngay" : "Thanh toán (Momo)", 
          onPress: async () => {
            setProcessing(true);
            try {
              // BƯỚC 1: TẠO ĐƠN HÀNG
              const createRes = await fetch(API_ENDPOINTS.GOI_DA_MUA, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  nguoi_dung_id: user.id, 
                  goi_id: pkg.id,
                  phuong_thuc_thanh_toan: 'momo',
                  ...(isUpgrade && {
                    goi_cu_id: currentActivePackage?.goi_id,
                    tinh_nang_dac_biet: 'nang_cap',
                    so_tien_chenh_lech: purchaseCheck.priceDiff
                  })
                })
              });
              const createData = await createRes.json();

              if (!createData.success) {
                Alert.alert("Lỗi tạo đơn", createData.message);
                setProcessing(false);
                return;
              }

              const orderId = createData.data.id;

              // BƯỚC 2: XÁC NHẬN THANH TOÁN
              const confirmRes = await fetch(API_ENDPOINTS.CONFIRM_PAYMENT(orderId), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ma_giao_dich: `MOMO_${Math.floor(Math.random() * 1000000)}`, 
                  so_ngay: pkg.so_ngay_su_dung,
                  ...(isUpgrade && { is_upgrade: true, previous_package_id: currentActivePackage?.goi_id })
                })
              });
              const confirmData = await confirmRes.json();

              if (confirmData.success) {
                Alert.alert(
                  isUpgrade ? "Nâng cấp thành công!" : "Tuyệt vời!", 
                  isUpgrade 
                    ? `Tài khoản đã được nâng cấp lên ${pkg.ten_goi}. Quyền lợi được cộng dồn!`
                    : "Tài khoản của bạn đã được nâng cấp thành Chủ Nhà."
                );
                
                onUserUpdate({ ...user, vai_tro: 'chu_nha' });
                setHistory([]);
                onGoBack();
              } else {
                Alert.alert("Thanh toán thất bại", confirmData.message);
              }

            } catch (error) {
              Alert.alert("Lỗi kết nối", "Không thể hoàn tất giao dịch.");
            } finally {
              setProcessing(false);
            }
          } 
        }
      ]
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'hoat_dong': 
        return <View style={[styles.badge, { backgroundColor: '#d1fae5' }]}><Text style={[styles.badgeText, { color: '#27ae60' }]}>Hoạt động</Text></View>;
      case 'het_han': 
        return <View style={[styles.badge, { backgroundColor: '#f3f4f6' }]}><Text style={[styles.badgeText, { color: '#6b7280' }]}>Hết hạn</Text></View>;
      case 'cho_thanh_toan': 
        return <View style={[styles.badge, { backgroundColor: '#fef3c7' }]}><Text style={[styles.badgeText, { color: '#f39c12' }]}>Chờ TT</Text></View>;
      case 'huy': 
        return <View style={[styles.badge, { backgroundColor: '#fee2e2' }]}><Text style={[styles.badgeText, { color: '#e74c3c' }]}>Đã hủy</Text></View>;
      default: 
        return null;
    }
  };

  const renderPackageCard = ({ item }: { item: any }) => {
    const isVIP = item.la_tin_noi_bat === 1 || item.la_tin_noi_bat === true;
    const purchaseCheck = canPurchasePackage(item);
    const isDisabled = !purchaseCheck.allowed;
    const isUpgrade = purchaseCheck.reason === 'upgrade';

    return (
      <View style={[
        styles.card, 
        isVIP && styles.cardVIP,
        isDisabled && styles.cardDisabled
      ]}>
        {isVIP && !isDisabled && (
          <View style={styles.badgeVIP}>
            <Text style={styles.badgeTextVIP}>Khuyên dùng</Text>
          </View>
        )}
        
        {/* Badge trạng thái gói */}
        {currentActivePackage && (
          <View style={styles.currentBadge}>
            {currentActivePackage.goi_id === item.id ? (
              <Text style={styles.currentBadgeText}>Đang dùng</Text>
            ) : isUpgrade ? (
              <Text style={styles.upgradeBadgeText}>↑ Nâng cấp</Text>
            ) : purchaseCheck.reason === 'downgrade' && (
              <Text style={styles.blockedBadgeText}>✕ Không khả dụng</Text>
            )}
          </View>
        )}
        
        <View style={styles.cardHeader}>
          <Text style={[styles.packageName, isVIP && { color: '#e67e22' }]}>{item.ten_goi}</Text>
          <Text style={styles.packagePrice}>{formatPrice(item.gia)}</Text>
          <Text style={styles.packageDuration}>Sử dụng trong {item.so_ngay_su_dung} ngày</Text>
          
          {/* Hiển thị giá chênh lệch khi nâng cấp */}
          {isUpgrade && (
            <View style={styles.upgradePriceBox}>
              <Text style={styles.upgradePriceLabel}>Chỉ cần thanh toán thêm:</Text>
              <Text style={styles.upgradePriceValue}>{formatPrice(purchaseCheck.priceDiff)}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.packageDesc}>{item.mo_ta}</Text>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={18} color="#27ae60" />
            <Text style={styles.featureText}>Đăng tối đa {item.so_tin_toi_da ? `${item.so_tin_toi_da} tin` : 'Không giới hạn tin'}</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name={isVIP ? "checkmark-circle" : "close-circle"} size={18} color={isVIP ? "#27ae60" : "#ccc"} />
            <Text style={[styles.featureText, !isVIP && { color: '#999', textDecorationLine: 'line-through' }]}>Được đẩy tin lên đầu (Tin nổi bật)</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[
            styles.buyBtn, 
            isVIP && styles.buyBtnVIP, 
            isDisabled && styles.buyBtnDisabled,
            processing && { opacity: 0.7 }
          ]} 
          onPress={() => !isDisabled && handleBuy(item)}
          disabled={isDisabled || processing}
        >
          {processing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : isDisabled ? (
            <Text style={styles.buyBtnTextDisabled}>
              {purchaseCheck.reason === 'same' ? 'Đang sử dụng' : 'Không khả dụng'}
            </Text>
          ) : (
            <Text style={styles.buyBtnText}>{isUpgrade ? 'Nâng cấp ngay' : 'Mua ngay'}</Text>
          )}
        </TouchableOpacity>
        
        {/* Message giải thích khi bị chặn */}
        {isDisabled && purchaseCheck.reason === 'downgrade' && (
          <Text style={styles.blockedMessage}>{purchaseCheck.message}</Text>
        )}
      </View>
    );
  };

  const renderHistoryCard = ({ item }: { item: any }) => {
    return (
      <View style={styles.historyCard}>
        <View style={styles.historyHeader}>
          <Text style={styles.historyPackageName}>{item.ten_goi || 'Gói dịch vụ'}</Text>
          {getStatusBadge(item.trang_thai)}
        </View>

        <View style={styles.historyBody}>
          <View style={styles.historyRow}>
            <Text style={styles.historyLabel}>Mã giao dịch:</Text>
            <Text style={styles.historyValue}>{item.ma_giao_dich || '---'}</Text>
          </View>
          <View style={styles.historyRow}>
            <Text style={styles.historyLabel}>Tổng tiền:</Text>
            <Text style={[styles.historyValue, { color: '#e03c31', fontWeight: 'bold' }]}>{formatPrice(item.tong_tien)}</Text>
          </View>
          <View style={styles.historyRow}>
            <Text style={styles.historyLabel}>Ngày mua:</Text>
            <Text style={styles.historyValue}>{formatDate(item.ngay_mua)}</Text>
          </View>
          
          {item.ngay_bat_dau && (
            <View style={styles.historyDateBox}>
              <View style={styles.dateCol}>
                <Text style={styles.dateBoxLabel}>Bắt đầu</Text>
                <Text style={styles.dateBoxValue}>{formatDate(item.ngay_bat_dau)}</Text>
              </View>
              <Ionicons name="arrow-forward-outline" size={20} color="#ccc" />
              <View style={styles.dateCol}>
                <Text style={styles.dateBoxLabel}>Kết thúc</Text>
                <Text style={[styles.dateBoxValue, item.trang_thai === 'het_han' && { color: '#e74c3c' }]}>{formatDate(item.ngay_ket_thuc)}</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onGoBack}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gói Dịch Vụ</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Hiển thị gói hiện tại đang active */}
      {currentActivePackage && activeTab === 'buy' && (
        <View style={styles.currentPackageBanner}>
          <Ionicons name="star" size={16} color="#f39c12" />
          <Text style={styles.currentPackageText}>
            Bạn đang dùng: <Text style={styles.currentPackageName}>{currentActivePackage.ten_goi}</Text> 
            {' '}(đến {formatDate(currentActivePackage.ngay_ket_thuc)})
          </Text>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'buy' && styles.tabButtonActive]}
          onPress={() => setActiveTab('buy')}
        >
          <Text style={[styles.tabText, activeTab === 'buy' && styles.tabTextActive]}>Mua gói</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'history' && styles.tabButtonActive]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>Lịch sử</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'buy' ? (
        loading ? (
          <View style={styles.center}><ActivityIndicator size="large" color="#ff6600" /></View>
        ) : (
          <FlatList
            data={packages}
            keyExtractor={(item) => `pkg_${item.id}`}
            renderItem={renderPackageCard}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            extraData={currentActivePackage}
            ListEmptyComponent={<Text style={styles.emptyText}>Hiện tại chưa có gói dịch vụ nào.</Text>}
          />
        )
      ) : (
        loadingHistory ? (
          <View style={styles.center}><ActivityIndicator size="large" color="#ff6600" /></View>
        ) : (
          <FlatList
            data={history}
            keyExtractor={(item) => `hist_${item.id}`}
            renderItem={renderHistoryCard}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={loadingHistory} onRefresh={fetchHistory} colors={['#ff6600']} />}
            ListEmptyComponent={
              <View style={styles.centerEmpty}>
                <Ionicons name="receipt-outline" size={60} color="#ccc" />
                <Text style={styles.emptyText}>Bạn chưa có giao dịch nào.</Text>
              </View>
            }
          />
        )
      )}
    </SafeAreaView>
  );
};

export default BuyPackageScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  backButton: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  centerEmpty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 100 },
  listContainer: { padding: 15, paddingBottom: 40 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 15 },
  
  // Banner gói hiện tại
  currentPackageBanner: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#fff3cd', 
    paddingHorizontal: 15, 
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ffeaa7'
  },
  currentPackageText: { fontSize: 13, color: '#856404', marginLeft: 5, flex: 1 },
  currentPackageName: { fontWeight: 'bold', color: '#856404' },
  
  // Tabs
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  tabButton: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabButtonActive: { borderBottomColor: '#ff6600' },
  tabText: { fontSize: 15, fontWeight: '600', color: '#666' },
  tabTextActive: { color: '#ff6600' },

  // Gói dịch vụ Cards
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#eee', position: 'relative', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3 },
  cardVIP: { borderColor: '#fde3cd', backgroundColor: '#fffcf5' },
  cardDisabled: { opacity: 0.6, backgroundColor: '#f8f9fa' },
  
  badgeVIP: { position: 'absolute', top: -10, right: 15, backgroundColor: '#e67e22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeTextVIP: { color: '#fff', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  
  // Badge trạng thái gói
  currentBadge: { 
    position: 'absolute', 
    top: 15, 
    left: 15, 
    paddingHorizontal: 8, 
    paddingVertical: 3, 
    borderRadius: 4,
    backgroundColor: '#e8f4fd'
  },
  currentBadgeText: { fontSize: 10, color: '#2980b9', fontWeight: '600' },
  upgradeBadgeText: { fontSize: 10, color: '#27ae60', fontWeight: '600' },
  blockedBadgeText: { fontSize: 10, color: '#e74c3c', fontWeight: '600' },
  
  cardHeader: { borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15, marginBottom: 15, alignItems: 'center', marginTop: 15 },
  packageName: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  packagePrice: { fontSize: 26, fontWeight: '900', color: '#e03c31', marginBottom: 5 },
  packageDuration: { fontSize: 13, color: '#666' },
  
  // Box giá nâng cấp
  upgradePriceBox: { 
    backgroundColor: '#d4edda', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 6, 
    marginTop: 10,
    alignItems: 'center'
  },
  upgradePriceLabel: { fontSize: 12, color: '#155724' },
  upgradePriceValue: { fontSize: 16, fontWeight: 'bold', color: '#27ae60' },
  
  cardBody: { marginBottom: 20 },
  packageDesc: { fontSize: 14, color: '#555', fontStyle: 'italic', marginBottom: 15, textAlign: 'center' },
  featureItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  featureText: { fontSize: 14, color: '#333', marginLeft: 10, flex: 1 },
  
  // Buttons
  buyBtn: { backgroundColor: '#0056b3', paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  buyBtnVIP: { backgroundColor: '#e67e22' },
  buyBtnDisabled: { backgroundColor: '#ccc' },
  buyBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  buyBtnTextDisabled: { color: '#666', fontSize: 14, fontWeight: '500' },
  
  // Message chặn
  blockedMessage: { 
    fontSize: 12, 
    color: '#e74c3c', 
    textAlign: 'center', 
    marginTop: 10, 
    fontStyle: 'italic',
    paddingHorizontal: 10
  },

  // Lịch sử Cards
  historyCard: { backgroundColor: '#fff', borderRadius: 10, padding: 15, marginBottom: 15, borderWidth: 1, borderColor: '#eee' },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  historyPackageName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: 'bold' },
  historyBody: { gap: 8 },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyLabel: { fontSize: 13, color: '#666' },
  historyValue: { fontSize: 13, color: '#333', fontWeight: '500' },
  historyDateBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginTop: 10 },
  dateCol: { alignItems: 'center' },
  dateBoxLabel: { fontSize: 11, color: '#999', marginBottom: 4 },
  dateBoxValue: { fontSize: 13, fontWeight: '600', color: '#333' }
});