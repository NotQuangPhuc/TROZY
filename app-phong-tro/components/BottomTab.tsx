import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const BottomTab = ({ currentTab, setCurrentTab, user }: any) => {
  return (
    <View style={styles.tabContainer}>
      {/* Tab Trang chủ */}
      <TouchableOpacity style={styles.tabItem} onPress={() => setCurrentTab('home')}>
        <Ionicons name={currentTab === 'home' ? "home" : "home-outline"} size={24} color={currentTab === 'home' ? "#ff6600" : "#666"} />
        <Text style={[styles.tabText, currentTab === 'home' && styles.activeText]}>Trang chủ</Text>
      </TouchableOpacity>

      {/* Tab Đã lưu */}
      <TouchableOpacity style={styles.tabItem} onPress={() => setCurrentTab('saved')}>
        <Ionicons name={currentTab === 'saved' ? "heart" : "heart-outline"} size={24} color={currentTab === 'saved' ? "#ff6600" : "#666"} />
        <Text style={[styles.tabText, currentTab === 'saved' && styles.activeText]}>Đã lưu</Text>
      </TouchableOpacity>

      {/* NÚT ĐĂNG TIN Ở GIỮA */}
      <TouchableOpacity style={styles.centerTabItem} onPress={() => setCurrentTab('post')}>
        <View style={styles.circlePost}>
          <Ionicons name="create" size={28} color="#fff" />
          <Text style={styles.postText}>Đăng tin</Text>
        </View>
      </TouchableOpacity>

      {/* Tab Quản lý tin */}
      <TouchableOpacity style={styles.tabItem} onPress={() => setCurrentTab('manage')}>
        <Ionicons name={currentTab === 'manage' ? "folder" : "folder-outline"} size={24} color={currentTab === 'manage' ? "#ff6600" : "#666"} />
        <Text style={[styles.tabText, currentTab === 'manage' && styles.activeText]}>Quản lý tin</Text>
      </TouchableOpacity>

      {/* Tab Cá nhân / Đăng nhập */}
      <TouchableOpacity style={styles.tabItem} onPress={() => setCurrentTab('profile')}>
        <Ionicons name={currentTab === 'profile' ? "person" : "person-outline"} size={24} color={currentTab === 'profile' ? "#ff6600" : "#666"} />
        <Text style={[styles.tabText, currentTab === 'profile' && styles.activeText]}>
          {user ? "Cá nhân" : "Đăng nhập"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: 'row',
    height: 65,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    justifyContent: 'space-around',
    alignItems: 'center',
    position: 'relative',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: width / 5,
  },
  tabText: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  activeText: {
    color: '#ff6600',
    fontWeight: 'bold',
  },
  centerTabItem: {
    top: -20, // Đẩy nút lên trên
    alignItems: 'center',
    justifyContent: 'center',
  },
  circlePost: {
    width: 65,
    height: 65,
    borderRadius: 35,
    backgroundColor: '#ff6600',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5, // Bóng đổ Android
    shadowColor: '#000', // Bóng đổ iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    borderWidth: 4,
    borderColor: '#fff',
  },
  postText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: -2,
  },
});

export default BottomTab;