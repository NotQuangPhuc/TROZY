import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, Image, TouchableOpacity, ScrollView, Alert, ActivityIndicator,
  Modal, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { API_ENDPOINTS } from '../config/apiConfig';

const ProfileScreen = ({ user, onLogout, onUserUpdate, onGoToBuyPackage }: any) => {
  const [uploading, setUploading] = useState(false);
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null); // ✅ Preview ảnh mới

  // ✅ State cho đổi mật khẩu
  const [changePasswordModal, setChangePasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // ✅ State cho đổi số điện thoại
  const [changePhoneModal, setChangePhoneModal] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [phonePassword, setPhonePassword] = useState('');
  const [changingPhone, setChangingPhone] = useState(false);

  // ✅ State cho đổi email
  const [changeEmailModal, setChangeEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [changingEmail, setChangingEmail] = useState(false);

  // ✅ Pick và upload avatar (ĐÃ CẢI TIẾN)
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
      quality: 0.8,        
    });
    if (!result.canceled) {
      const selectedUri = result.assets[0].uri;
      const fileSize = result.assets[0].fileSize || 0;
      
      // ✅ Validate dung lượng (tối đa 5MB)
      if (fileSize > 5 * 1024 * 1024) {
        Alert.alert('Ảnh quá lớn', 'Vui lòng chọn ảnh dưới 5MB');
        return;
      }
      
      setPreviewUri(selectedUri); // ✅ Hiển thị preview ngay
    }
  };

  const handleSaveAvatar = async () => {
    const uriToUpload = previewUri || localUri;
    if (!uriToUpload) return;
    
    setUploading(true);
    try {
      const formData = new FormData();
      const uriParts = uriToUpload.split('.');
      const fileType = uriParts[uriParts.length - 1];
      
      // @ts-ignore
      formData.append('avatar', {
        uri: uriToUpload,
        name: `avatar_${user.id}_${Date.now()}.${fileType}`,
        type: `image/${fileType}`,
      });

      const response = await fetch(API_ENDPOINTS.UPDATE_AVATAR(user.id), {
        method: 'PUT',
        body: formData,
      });
      
      const result = await response.json();
      
      if (result.success) {
        Alert.alert("Thành công", "Đã cập nhật ảnh đại diện mới.");
        onUserUpdate({ ...user, anh_dai_dien: result.data.anh_dai_dien });
        setLocalUri(result.data.anh_dai_dien); // ✅ Cập nhật local state
        setPreviewUri(null); // ✅ Reset preview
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

  // ✅ Hủy chọn ảnh mới (quay về avatar cũ)
  const handleCancelPreview = () => {
    setPreviewUri(null);
  };

  // ✅ Validate mật khẩu
  const validatePassword = (password: string) => {
    if (password.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự';
    return null;
  };

  // ✅ Validate email
  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(email)) return 'Email không hợp lệ';
    return null;
  };

  // ✅ Validate số điện thoại VN
  const validatePhone = (phone: string) => {
    const re = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
    if (!re.test(phone.replace(/\s/g, ''))) return 'Số điện thoại không hợp lệ';
    return null;
  };

  // ✅ Hàm đổi mật khẩu
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ các trường');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return;
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      Alert.alert('Lỗi', passwordError);
      return;
    }
    
    setChangingPassword(true);
    try {
      const url = `${API_ENDPOINTS.USER}/${user.id}`;
      const response = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mat_khau_cu: currentPassword,
          mat_khau_moi: newPassword,
        }),
      });
      
      if (response.status === 404) {
        throw new Error('API không tồn tại');
      }
      if (response.status === 401) {
        throw new Error('Mật khẩu cũ không đúng');
      }
      
      const result = await response.json();
      
      if (result.success) {
        Alert.alert('Thành công', 'Đã đổi mật khẩu thành công. Vui lòng đăng nhập lại.', [
          { text: 'OK', onPress: () => {
            setChangePasswordModal(false);
            setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
            onLogout();
          }}
        ]);
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể đổi mật khẩu');
      }
    } catch (error: any) {
      console.error('❌ Lỗi đổi mật khẩu:', error);
      const errorMessage = error.message?.includes('API không tồn tại') 
        ? 'API không tồn tại. Vui lòng liên hệ admin để kiểm tra server.'
        : error.message || 'Có lỗi xảy ra. Vui lòng thử lại';
      Alert.alert('Lỗi', errorMessage);
    } finally {
      setChangingPassword(false);
    }
  };

  // ✅ Hàm đổi số điện thoại
  const handleChangePhone = async () => {
    if (!newPhone || !phonePassword) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập số điện thoại mới và mật khẩu xác thực');
      return;
    }
    const phoneError = validatePhone(newPhone);
    if (phoneError) {
      Alert.alert('Lỗi', phoneError);
      return;
    }
    if (newPhone === user?.so_dien_thoai) {
      Alert.alert('Thông báo', 'Số điện thoại mới trùng với số hiện tại');
      return;
    }
    
    setChangingPhone(true);
    try {
      const response = await fetch(`${API_ENDPOINTS.USER}/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mat_khau_xac_thuc: phonePassword,
          so_dien_thoai_moi: newPhone,
        }),
      });
      const result = await response.json();
      
      if (result.success) {
        onUserUpdate({ ...user, so_dien_thoai: newPhone });
        Alert.alert('Thành công', 'Đã cập nhật số điện thoại mới');
        setChangePhoneModal(false);
        setNewPhone(''); setPhonePassword('');
      } else {
        Alert.alert('Lỗi', result.message || 'Mật khẩu không đúng hoặc số điện thoại đã tồn tại');
      }
    } catch (error) {
      console.error('Lỗi đổi số điện thoại:', error);
      Alert.alert('Lỗi kết nối', 'Không thể kết nối đến server');
    } finally {
      setChangingPhone(false);
    }
  };

  // ✅ Hàm đổi email
  const handleChangeEmail = async () => {
    if (!newEmail || !emailPassword) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền email mới và mật khẩu xác thực');
      return;
    }
    const emailError = validateEmail(newEmail);
    if (emailError) {
      Alert.alert('Lỗi', emailError);
      return;
    }
    if (newEmail === user?.email) {
      Alert.alert('Thông báo', 'Email mới trùng với email hiện tại');
      return;
    }
    
    setChangingEmail(true);
    try {
      const response = await fetch(`${API_ENDPOINTS.USER}/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mat_khau_xac_thuc: emailPassword,
          email_moi: newEmail,
        }),
      });
      const result = await response.json();
      
      if (result.success) {
        onUserUpdate({ ...user, email: newEmail });
        Alert.alert('Thành công', 'Đã cập nhật email mới');
        setChangeEmailModal(false);
        setNewEmail(''); setEmailPassword('');
      } else {
        Alert.alert('Lỗi', result.message || 'Mật khẩu không đúng hoặc email đã tồn tại');
      }
    } catch (error) {
      console.error('Lỗi đổi email:', error);
      Alert.alert('Lỗi kết nối', 'Không thể kết nối đến server');
    } finally {
      setChangingEmail(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Xác nhận", "Bạn có chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      { text: "Đăng xuất", onPress: onLogout, style: "destructive" }
    ]);
  };

  // ✅ Hiển thị URI avatar hiện tại (ưu tiên preview > local > default)
  const getCurrentAvatarUri = () => {
    if (previewUri) return previewUri;
    if (localUri) return localUri.startsWith('http') ? localUri : `${API_ENDPOINTS.BASE_URL}${localUri}`;
    if (user?.anh_dai_dien) return user.anh_dai_dien.startsWith('http') ? user.anh_dai_dien : `${API_ENDPOINTS.BASE_URL}${user.anh_dai_dien}`;
    return 'https://i.pravatar.cc/300';
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 1. HEADER */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Image 
            source={{ uri: getCurrentAvatarUri() }} 
            style={styles.avatar} 
          />
          
          {/* ✅ Overlay khi đang chọn ảnh mới */}
          {previewUri && (
            <View style={styles.previewOverlay}>
              <Text style={styles.previewText}>Ảnh mới</Text>
              <TouchableOpacity style={styles.cancelPreviewBtn} onPress={handleCancelPreview}>
                <Ionicons name="close" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
          
          {/* ✅ Nút edit/avatar */}
          <TouchableOpacity style={styles.editBadge} onPress={pickImage}>
            <Ionicons name="camera" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* ✅ Nút Lưu/Hủy khi có ảnh mới */}
        {previewUri && (
          <View style={styles.previewActions}>
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnCancel]} 
              onPress={handleCancelPreview}
              disabled={uploading}
            >
              <Text style={styles.actionBtnTextCancel}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnSave, uploading && {backgroundColor: '#ccc'}]} 
              onPress={handleSaveAvatar}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.actionBtnTextSave}>Lưu ảnh</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.userName}>{user?.ho_ten || 'Người dùng'}</Text>
        <View style={styles.roleTag}>
          <Text style={styles.roleText}>
            {user?.vai_tro === 'chu_nha' ? '🏠 Chủ nhà' : '🔑 Người thuê'}
          </Text>
        </View>
      </View>

      {/* 2. THÔNG TIN CÁ NHÂN */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
        
        <View style={styles.infoItem}>
          <Ionicons name="mail-outline" size={22} color="#0056b3" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email || 'Chưa cập nhật'}</Text>
          </View>
          <TouchableOpacity onPress={() => setChangeEmailModal(true)} style={styles.editButton}>
            <Ionicons name="create-outline" size={18} color="#0056b3" />
          </TouchableOpacity>
        </View>

        <View style={styles.infoItem}>
          <Ionicons name="phone-portrait-outline" size={22} color="#0056b3" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            <Text style={styles.infoValue}>{user?.so_dien_thoai || 'Chưa cập nhật'}</Text>
          </View>
          <TouchableOpacity onPress={() => setChangePhoneModal(true)} style={styles.editButton}>
            <Ionicons name="create-outline" size={18} color="#0056b3" />
          </TouchableOpacity>
        </View>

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

      {/* 3. BẢO MẬT */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Bảo mật</Text>
        <TouchableOpacity style={styles.menuItem} onPress={() => setChangePasswordModal(true)}>
          <Ionicons name="lock-closed-outline" size={22} color="#444" />
          <Text style={styles.menuText}>Đổi mật khẩu</Text>
          <Ionicons name="chevron-forward" size={18} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* 4. TÀI KHOẢN */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tài khoản</Text>
        <TouchableOpacity 
          style={[styles.menuItem, {marginTop: 10, borderBottomWidth: 0}]} 
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={22} color="#e03c31" />
          <Text style={[styles.menuText, {color: '#e03c31', fontWeight: 'bold'}]}>Đăng xuất</Text>
        </TouchableOpacity>
      </View>

      <View style={{height: 100}} />

      {/* ✅ Các Modal giữ nguyên (đổi mật khẩu, SĐT, email) */}
      {/* ... (giữ nguyên code modal từ bản trước) ... */}
      
      {/* MODAL ĐỔI MẬT KHẨU */}
      <Modal visible={changePasswordModal} animationType="slide" transparent={true} onRequestClose={() => setChangePasswordModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🔐 Đổi mật khẩu</Text>
              <TouchableOpacity onPress={() => setChangePasswordModal(false)}><Ionicons name="close" size={26} color="#333" /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubTitle}>Nhập mật khẩu cũ và mật khẩu mới để bảo vệ tài khoản của bạn.</Text>
              
              <Text style={styles.inputLabel}>Mật khẩu hiện tại *</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput 
                  style={styles.textInput} 
                  placeholder="Nhập mật khẩu cũ" 
                  secureTextEntry={!showCurrentPassword}
                  value={currentPassword} 
                  onChangeText={setCurrentPassword} 
                />
                <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)} style={styles.eyeButton}>
                  <Ionicons name={showCurrentPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#666" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Mật khẩu mới *</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput 
                  style={styles.textInput} 
                  placeholder="Ít nhất 6 ký tự" 
                  secureTextEntry={!showNewPassword}
                  value={newPassword} 
                  onChangeText={setNewPassword} 
                />
                <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)} style={styles.eyeButton}>
                  <Ionicons name={showNewPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#666" />
                </TouchableOpacity>
              </View>
              {newPassword.length > 0 && (
                <Text style={[styles.hintText, validatePassword(newPassword) ? {color: '#e74c3c'} : {color: '#27ae60'}]}>
                  {validatePassword(newPassword) || '✓ Mật khẩu đủ mạnh'}
                </Text>
              )}

              <Text style={styles.inputLabel}>Xác nhận mật khẩu mới *</Text>
              <View style={styles.passwordInputContainer}>
                <TextInput 
                  style={styles.textInput} 
                  placeholder="Nhập lại mật khẩu mới" 
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword} 
                  onChangeText={setConfirmPassword} 
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeButton}>
                  <Ionicons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#666" />
                </TouchableOpacity>
              </View>
              {confirmPassword && newPassword !== confirmPassword && (
                <Text style={[styles.hintText, {color: '#e74c3c'}]}>✗ Mật khẩu không khớp</Text>
              )}

              <TouchableOpacity 
                style={[styles.submitBtn, (!currentPassword || !newPassword || !confirmPassword || changingPassword) && {backgroundColor: '#ccc'}]} 
                onPress={handleChangePassword}
                disabled={!currentPassword || !newPassword || !confirmPassword || changingPassword}
              >
                {changingPassword ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Đổi mật khẩu</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL ĐỔI SỐ ĐIỆN THOẠI */}
      <Modal visible={changePhoneModal} animationType="slide" transparent={true} onRequestClose={() => setChangePhoneModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📱 Đổi số điện thoại</Text>
              <TouchableOpacity onPress={() => setChangePhoneModal(false)}><Ionicons name="close" size={26} color="#333" /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubTitle}>Nhập số điện thoại mới và mật khẩu để xác thực thay đổi.</Text>
              
              <Text style={styles.inputLabel}>Số điện thoại mới *</Text>
              <TextInput 
                style={styles.textInput} 
                placeholder="Ví dụ: 0901234567" 
                keyboardType="phone-pad"
                value={newPhone} 
                onChangeText={(text) => setNewPhone(text.replace(/[^0-9+]/g, ''))} 
              />
              {newPhone.length > 0 && validatePhone(newPhone) && (
                <Text style={[styles.hintText, {color: '#e74c3c'}]}>{validatePhone(newPhone)}</Text>
              )}

              <Text style={styles.inputLabel}>Mật khẩu xác thực *</Text>
              <TextInput 
                style={styles.textInput} 
                placeholder="Nhập mật khẩu của bạn" 
                secureTextEntry
                value={phonePassword} 
                onChangeText={setPhonePassword} 
              />

              <TouchableOpacity 
                style={[styles.submitBtn, (!newPhone || !phonePassword || validatePhone(newPhone) || changingPhone) && {backgroundColor: '#ccc'}]} 
                onPress={handleChangePhone}
                disabled={!newPhone || !phonePassword || !!validatePhone(newPhone) || changingPhone}
              >
                {changingPhone ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Cập nhật số điện thoại</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL ĐỔI EMAIL */}
      <Modal visible={changeEmailModal} animationType="slide" transparent={true} onRequestClose={() => setChangeEmailModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>✉️ Đổi email</Text>
              <TouchableOpacity onPress={() => setChangeEmailModal(false)}><Ionicons name="close" size={26} color="#333" /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSubTitle}>Nhập email mới và mật khẩu để xác thực thay đổi.</Text>
              
              <Text style={styles.inputLabel}>Email mới *</Text>
              <TextInput 
                style={styles.textInput} 
                placeholder="example@email.com" 
                keyboardType="email-address"
                autoCapitalize="none"
                value={newEmail} 
                onChangeText={setNewEmail} 
              />
              {newEmail.length > 0 && validateEmail(newEmail) && (
                <Text style={[styles.hintText, {color: '#e74c3c'}]}>{validateEmail(newEmail)}</Text>
              )}

              <Text style={styles.inputLabel}>Mật khẩu xác thực *</Text>
              <TextInput 
                style={styles.textInput} 
                placeholder="Nhập mật khẩu của bạn" 
                secureTextEntry
                value={emailPassword} 
                onChangeText={setEmailPassword} 
              />

              <TouchableOpacity 
                style={[styles.submitBtn, (!newEmail || !emailPassword || validateEmail(newEmail) || changingEmail) && {backgroundColor: '#ccc'}]} 
                onPress={handleChangeEmail}
                disabled={!newEmail || !emailPassword || !!validateEmail(newEmail) || changingEmail}
              >
                {changingEmail ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Cập nhật email</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </ScrollView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#fff', paddingVertical: 30, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee' },
  avatarContainer: { position: 'relative', marginBottom: 10 },
  avatar: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: '#e7f0ff' },
  editBadge: { position: 'absolute', right: 5, bottom: 5, backgroundColor: '#0056b3', width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#fff' },
  
  // ✅ Badge xóa avatar
  removeBadge: { 
    position: 'absolute', 
    left: 5, 
    bottom: 5, 
    backgroundColor: '#e74c3c', 
    width: 30, 
    height: 30, 
    borderRadius: 15, 
    justifyContent: 'center', 
    alignItems: 'center',
    borderWidth: 3, 
    borderColor: '#fff',
  },
  
  // ✅ Overlay preview khi chọn ảnh mới
  previewOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  cancelPreviewBtn: {
    backgroundColor: '#e74c3c',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // ✅ Action buttons khi có preview
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 15,
  },
  actionBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  actionBtnCancel: {
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  actionBtnSave: {
    backgroundColor: '#27ae60',
  },
  actionBtnTextCancel: {
    color: '#333',
    fontWeight: '600',
    fontSize: 14,
  },
  actionBtnTextSave: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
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
  roleTag: { backgroundColor: '#e7f0ff', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 15, marginTop: 8 },
  roleText: { color: '#0056b3', fontSize: 12, fontWeight: 'bold' },
  
  section: { backgroundColor: '#fff', marginTop: 15, paddingHorizontal: 20, paddingVertical: 15 },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#999', marginBottom: 15, textTransform: 'uppercase' },
  infoItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  infoContent: { marginLeft: 15, flex: 1 },
  infoLabel: { fontSize: 12, color: '#999' },
  infoValue: { fontSize: 15, color: '#333', fontWeight: '500' },
  editButton: { padding: 8 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  menuText: { flex: 1, marginLeft: 15, fontSize: 16, color: '#444' },
  
  // Banner Mua Gói
  upgradeBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fffcf5', borderWidth: 1, borderColor: '#fde3cd', borderRadius: 12, padding: 15, marginTop: 10 },
  upgradeIconBg: { backgroundColor: '#fde3cd', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  upgradeTextContainer: { flex: 1, marginLeft: 12 },
  upgradeTitle: { fontSize: 16, fontWeight: 'bold', color: '#e67e22' },
  upgradeSub: { fontSize: 12, color: '#d35400', marginTop: 2, lineHeight: 16 },
  
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 15 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalSubTitle: { fontSize: 14, color: '#666', marginBottom: 20, lineHeight: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8, width: '100%' },
  textInput: { 
    width: '100%',
    backgroundColor: '#f9f9f9', 
    borderWidth: 1, 
    borderColor: '#ddd', 
    borderRadius: 8, 
    paddingHorizontal: 15, 
    paddingVertical: 12, 
    fontSize: 15, 
    color: '#333',
    marginBottom: 15,
  },
  passwordInputContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  eyeButton: { padding: 8 },
  hintText: { fontSize: 12, marginBottom: 15, marginLeft: 4 },
  submitBtn: { backgroundColor: '#ff6600', paddingVertical: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});