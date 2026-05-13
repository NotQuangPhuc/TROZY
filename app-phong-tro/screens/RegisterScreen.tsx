import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

const RegisterScreen = ({ onBackToLogin }: any) => {
  // State quản lý dữ liệu nhập vào
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Hàm kiểm tra tính hợp lệ của dữ liệu (Validation)
  const validateData = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(0[3|5|7|8|9])([0-9]{8})$/;

    if (!fullName || !email || !phone || !password || !confirmPassword) {
      Alert.alert("Thông báo", "Vui lòng nhập đầy đủ tất cả các thông tin.");
      return false;
    }
    if (!emailRegex.test(email)) {
      Alert.alert("Lỗi Email", "Địa chỉ email không đúng định dạng.");
      return false;
    }
    if (!phoneRegex.test(phone)) {
      Alert.alert("Lỗi Số điện thoại", "Số điện thoại phải có 10 số và bắt đầu bằng đầu số VN (03, 05, 07, 08, 09).");
      return false;
    }
    if (password.length < 6) {
      Alert.alert("Lỗi Mật khẩu", "Mật khẩu phải có tối thiểu 6 ký tự.");
      return false;
    }
    if (password !== confirmPassword) {
      Alert.alert("Lỗi xác nhận", "Mật khẩu nhập lại không trùng khớp.");
      return false;
    }
    return true;
  };

  // Hàm xử lý gọi API đăng ký
  const handleRegister = async () => {
    if (!validateData()) return;

    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.REGISTER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ho_ten: fullName,
          email: email,
          so_dien_thoai: phone,
          mat_khau: password,
          vai_tro: 'nguoi_thue' // Mặc định vai trò
        }),
      });

      const result = await response.json();

      if (response.status === 201 || result.success) {
        Alert.alert("Thành công", "Tài khoản của bạn đã được tạo thành công!", [
          { text: "Đăng nhập ngay", onPress: onBackToLogin }
        ]);
      } else {
        Alert.alert("Đăng ký thất bại", result.message || "Email hoặc số điện thoại đã tồn tại.");
      }
    } catch (error) {
      Alert.alert("Lỗi kết nối", "Không thể kết nối đến server. Vui lòng kiểm tra API hoặc IP máy tính.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            {/* Logo hoặc Icon minh họa */}
            <View style={styles.iconHeader}>
              <Ionicons name="person-add" size={60} color="#0056b3" />
            </View>

            <Text style={styles.title}>Tạo tài khoản</Text>
            <Text style={styles.subTitle}>Cùng bắt đầu tìm kiếm phòng trọ ưng ý</Text>

            {/* Form nhập liệu */}
            <View style={styles.inputGroup}>
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Họ và tên"
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="phone-portrait-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Số điện thoại"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mật khẩu"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Xác nhận mật khẩu"
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
              </View>
            </View>

            {/* Nút đăng ký */}
            <TouchableOpacity 
              style={[styles.btnRegister, loading && { backgroundColor: '#95a5a6' }]} 
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>ĐĂNG KÝ</Text>
              )}
            </TouchableOpacity>

            {/* Chuyển sang đăng nhập */}
            <TouchableOpacity style={styles.loginLink} onPress={onBackToLogin}>
              <Text style={styles.loginLinkText}>
                Bạn đã có tài khoản? <Text style={styles.loginLinkBold}>Đăng nhập</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 50,
  },
  card: {
    width: '100%',
  },
  iconHeader: {
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0056b3',
    textAlign: 'center',
  },
  subTitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    marginTop: 5,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    marginBottom: 15,
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 15,
    color: '#333',
  },
  btnRegister: {
    backgroundColor: '#27ae60', // Màu xanh lá cho hành động Đăng ký
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  btnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  loginLink: {
    marginTop: 25,
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 15,
    color: '#555',
  },
  loginLinkBold: {
    color: '#0056b3',
    fontWeight: 'bold',
  },
});