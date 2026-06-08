import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, 
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Image 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // Import thêm bộ icon
import { API_ENDPOINTS } from '../config/apiConfig'; 

const LoginScreen = ({ onLoginSuccess, onSwitchRegister }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); // State để ẩn/hiện mật khẩu
  const logo = require('../assets/logo-app-trozy.png');

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Thông báo", "Vui lòng nhập đầy đủ email và mật khẩu");
      return;
    }

    try {
      const response = await fetch(API_ENDPOINTS.LOGIN, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, mat_khau: password }),
      });

      const result = await response.json();

      if (result.success) {
        Alert.alert("Thành công", "Đăng nhập thành công!");
        onLoginSuccess(result.data.user, result.data.token);
      } else {
        Alert.alert("Lỗi", result.message || "Sai tài khoản hoặc mật khẩu");
      }
    } catch (error) {
      Alert.alert("Lỗi kết nối", "Không thể kết nối đến server. Vui lòng kiểm tra lại cấu hình IP.");
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.inner}>
          <Image
            source={logo}
            style={styles.logo}
            resizeMode="contain"
          />
          
          <TextInput 
            style={styles.input} 
            placeholder="Email" 
            value={email} 
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          
          {/* Ô nhập mật khẩu có con mắt */}
          <View style={styles.passwordContainer}>
            <TextInput 
              style={styles.passwordInput} 
              placeholder="Mật khẩu" 
              secureTextEntry={!showPassword} // Đảo trạng thái dựa trên state
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity 
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
            >
              <Ionicons 
                name={showPassword ? "eye-outline" : "eye-off-outline"} 
                size={24} 
                color="#888" 
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.btnLogin} onPress={handleLogin}>
            <Text style={styles.btnText}>ĐĂNG NHẬP</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={{marginTop: 20}} 
            onPress={onSwitchRegister}
          >
            <Text style={{color: '#0056b3', textAlign: 'center'}}>
                Bạn chưa có tài khoản? Đăng ký ngay
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={{marginTop: 15}} 
            onPress={() => onLoginSuccess(null, null)}
          >
            <Text style={{color: '#666', textAlign: 'center'}}>Quay lại Trang chủ</Text>
          </TouchableOpacity>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff' 
  },
  inner: { 
    flex: 1, 
    justifyContent: 'center', 
    padding: 20 
  },
  title: { 
    fontSize: 22,
    fontWeight: '600',
    color: '#666',
    textAlign: 'center',
    marginBottom: 30, 
  },
  input: { 
    borderWidth: 1, 
    borderColor: '#ddd', 
    padding: 15, 
    borderRadius: 8, 
    marginBottom: 15,
    backgroundColor: '#fafafa',
    fontSize: 16
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: '#fafafa',
  },
  passwordInput: {
    flex: 1,
    padding: 15,
    fontSize: 16
  },
  eyeIcon: {
    paddingHorizontal: 15
  },
  btnLogin: { 
    backgroundColor: '#0056b3', 
    padding: 15, 
    borderRadius: 8, 
    alignItems: 'center' 
  },
  btnText: { 
    color: '#fff', 
    fontWeight: 'bold', 
    fontSize: 16 
  },
  logo: {
    width: 250,
    height: 160,
    alignSelf: 'center',
  },
});