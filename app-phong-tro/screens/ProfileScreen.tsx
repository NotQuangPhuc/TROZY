import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Alert, ActivityIndicator 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { API_ENDPOINTS } from '../config/apiConfig';

const ProfileScreen = ({ user, onLogout, onUserUpdate, onGoToBuyPackage }: any) => {
  const [uploading, setUploading] = useState(false);
  const [localUri, setLocalUri] = useState<string | null>(null);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Thông báo', 'Ứng dụng cần quyền truy cập thư viện ảnh để thay đổi avatar!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, 
      aspect: [1, 1],      
      quality: 0.7,        
    });

    if (!result.canceled) {
      setLocalUri(result.assets[0].uri); 
    }
  };

  const handleSaveAvatar = async () => {
    if (!localUri) return;

    setUploading(true);
    try {
      const formData = new FormData();
      const uriParts = localUri.split('.');
      const fileType = uriParts[uriParts.length - 1];

      // @ts-ignore
      formData.append('avatar', {
        uri: localUri,
        name: `avatar_${user.id}.${fileType}`,
        type: `image/${fileType}`,
      });

      const response = await fetch(`${API_ENDPOINTS.USER}/update-avatar/${user.id}`, {
        method: 'PUT',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const result = await response.json();

      if (result.success) {
        Alert.alert("Thành công", "Đã cập nhật ảnh đại diện mới.");
        onUserUpdate({ ...user, anh_dai_dien: result.data.anh_dai_dien });
        setLocalUri(null); 
      } else {
        Alert.alert("Thất bại", result.message || "Không thể upload ảnh.");
      }
    } catch (error) {
      console.error("Lỗi upload:", error);
      Alert.alert("Lỗi", "Không thể kết nối tới server.");
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Xác nhận", "Bạn có chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", onPress: onLogout, style: "destructive" }
    ]);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 1. HEADER */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Image 
            source={{ uri: localUri || user?.anh_dai_dien || 'https://i.pravatar.cc/300' }} 
            style={styles.avatar} 
          />
          <TouchableOpacity style={styles.editBadge} onPress={pickImage}>
            <Ionicons name="camera" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {localUri && (
          <TouchableOpacity 
            style={[styles.saveBtn, uploading && { backgroundColor: '#95a5a6' }]} 
            onPress={handleSaveAvatar}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Lưu ảnh đại diện</Text>
            )}
          </TouchableOpacity>
        )}

        <Text style={styles.userName}>{user?.ho_ten || 'Người dùng'}</Text>
        <View style={styles.roleTag}>
          <Text style={styles.roleText}>
            {user?.vai_tro === 'chu_nha' ? 'Chủ nhà' : 'Người thuê'}
          </Text>
        </View>
      </View>

      {/* 2. THÔNG TIN CÁ NHÂN & MUA GÓI */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
        
        <View style={styles.infoItem}>
          <Ionicons name="mail-outline" size={22} color="#0056b3" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <Ionicons name="phone-portrait-outline" size={22} color="#0056b3" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            <Text style={styles.infoValue}>{user?.so_dien_thoai}</Text>
          </View>
        </View>

        {/* NÚT MUA GÓI DỊCH VỤ (Thay cho trạng thái) */}
        <TouchableOpacity style={styles.upgradeBanner} onPress={onGoToBuyPackage} activeOpacity={0.8}>
          <View style={styles.upgradeIconBg}>
            <Ionicons name="star" size={24} color="#e67e22" />
          </View>
          <View style={styles.upgradeTextContainer}>
            <Text style={styles.upgradeTitle}>Mua gói dịch vụ</Text>
            <Text style={styles.upgradeSub}>Đẩy tin nổi bật, tiếp cận nhiều khách hàng hơn!</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#e67e22" />
        </TouchableOpacity>

      </View>

      {/* 3. CÀI ĐẶT & HÀNH ĐỘNG */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tài khoản</Text>
        
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="lock-closed-outline" size={22} color="#444" />
          <Text style={styles.menuText}>Đổi mật khẩu</Text>
          <Ionicons name="chevron-forward" size={18} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.menuItem, {marginTop: 10, borderBottomWidth: 0}]} 
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={22} color="#e03c31" />
          <Text style={[styles.menuText, {color: '#e03c31', fontWeight: 'bold'}]}>Đăng xuất</Text>
        </TouchableOpacity>
      </View>

      <View style={{height: 100}} />
    </ScrollView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#fff',
    paddingVertical: 30,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: '#e7f0ff',
  },
  editBadge: {
    position: 'absolute',
    right: 5,
    bottom: 5,
    backgroundColor: '#0056b3',
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  saveBtn: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 15,
  },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  userName: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  roleTag: {
    backgroundColor: '#e7f0ff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    marginTop: 8,
  },
  roleText: { color: '#0056b3', fontSize: 12, fontWeight: 'bold' },
  section: { backgroundColor: '#fff', marginTop: 15, paddingHorizontal: 20, paddingVertical: 15 },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#999', marginBottom: 15, textTransform: 'uppercase' },
  infoItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  infoContent: { marginLeft: 15 },
  infoLabel: { fontSize: 12, color: '#999' },
  infoValue: { fontSize: 15, color: '#333', fontWeight: '500' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  menuText: { flex: 1, marginLeft: 15, fontSize: 16, color: '#444' },
  
  // Banner Mua Gói
  upgradeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffcf5',
    borderWidth: 1,
    borderColor: '#fde3cd',
    borderRadius: 12,
    padding: 15,
    marginTop: 10,
  },
  upgradeIconBg: {
    backgroundColor: '#fde3cd',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  upgradeTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  upgradeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e67e22',
  },
  upgradeSub: {
    fontSize: 12,
    color: '#d35400',
    marginTop: 2,
    lineHeight: 16,
  }
});