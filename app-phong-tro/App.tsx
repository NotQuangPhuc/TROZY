import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import HomeScreen from './screens/HomeScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import BottomTab from './components/BottomTab';
import ProfileScreen from './screens/ProfileScreen';
import PostScreen from './screens/PostScreen';
import TinDangDetailScreen from './screens/DetailScreen';
import SavedScreen from './screens/SavedScreen';
import ManageListingsScreen from './screens/ManageListingsScreen';
import BlogDetailScreen from './screens/BlogDetailScreen';
import BuyPackageScreen from './screens/BuyPackageScreen';

// ✅ Thêm 'blogDetail' vào AppTab
type AppTab = 'home' | 'saved' | 'post' | 'manage' | 'profile' | 'detail' | 'blogDetail' | 'buyPackage';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [currentScreen, setCurrentScreen] = useState<'home' | 'login' | 'register'>('home');
  const [currentTab, setCurrentTab] = useState<AppTab>('home');
  
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [selectedBlog, setSelectedBlog] = useState<any>(null); // ✅ THÊM STATE LƯU BÀI VIẾT

  const [editingListing, setEditingListing] = useState<any>(null);

  const handleLoginSuccess = (userData: any) => {
    setUser(userData);
    setCurrentScreen('home');
    setCurrentTab('home');
  };

  const goToDetail = (post: any) => {
    setSelectedPost(post);
    setCurrentTab('detail');
  };

  const goBackFromDetail = () => {
    setCurrentTab('home');
    setSelectedPost(null);
  };

  // ✅ HÀM CHUYỂN TRANG CHI TIẾT BLOG
  const goToBlogDetail = (blog: any) => {
    setSelectedBlog(blog);
    setCurrentTab('blogDetail');
  };

  const goBackFromBlogDetail = () => {
    setCurrentTab('home');
    setSelectedBlog(null);
  };

  const renderTabContent = () => {
    switch (currentTab) {
      case 'home':
        return (
          <HomeScreen 
            user={user} 
            onGoToLogin={() => setCurrentScreen('login')} 
            onGoToRegister={() => setCurrentScreen('register')} 
            onGoToDetail={goToDetail} 
            onGoToBlogDetail={goToBlogDetail} // ✅ TRUYỀN HÀM XUỐNG HOMESCREEN
          />
        );
      case 'saved':
        return (
          <SavedScreen 
            user={user}
            onGoToDetail={goToDetail}
            onGoToLogin={() => setCurrentScreen('login')}
          />
        );
      case 'detail':
        return (
          <TinDangDetailScreen 
            post={selectedPost} 
            onGoBack={goBackFromDetail} 
            user={user}
          />
        );
      // ✅ THÊM CASE CHO BLOG DETAIL
      case 'blogDetail':
        return (
          <BlogDetailScreen 
            blog={selectedBlog} 
            onGoBack={goBackFromBlogDetail} 
          />
        );
      case 'post':
        return (
          <PostScreen 
            user={user} 
            onGoBack={() => {
              setCurrentTab('home');
              setEditingListing(null); 
            }}
            editData={editingListing}  
            onGoToBuyPackage={() => setCurrentTab('buyPackage')} // ✅ THÊM DÒNG NÀY LÀ XONG
          />
        );
      case 'manage':
        return (
          <ManageListingsScreen 
            user={user}
            onGoBack={() => {
              setCurrentTab('home');
              setEditingListing(null); 
            }}
            onEditListing={(listing: any) => {
              setEditingListing(listing);  
              setCurrentTab('post');        
            }}
          />
        );
      case 'profile':
        if (!user) {
          return (
            <LoginScreen 
              onLoginSuccess={handleLoginSuccess} 
              onSwitchRegister={() => setCurrentScreen('register')} 
              onGoHome={() => setCurrentTab('home')} 
            />
          );
        }
        return (
          <ProfileScreen 
            user={user} 
            onLogout={() => { setUser(null); setCurrentTab('home'); }} 
            onUserUpdate={(updatedUser: any) => setUser(updatedUser)} 
            onGoToBuyPackage={() => setCurrentTab('buyPackage')}  // <--- ĐƯA XUỐNG ĐÂY MỚI ĐÚNG
          />
        );
      case 'buyPackage':
        return (
          <BuyPackageScreen 
            user={user} // Thêm dòng này
            onUserUpdate={(updatedUser: any) => setUser(updatedUser)} // Thêm dòng này
            onGoBack={() => setCurrentTab('profile')} 
          />
        );
      default:
        return <HomeScreen user={user} onGoToDetail={goToDetail} />;
    }
  };

  if (currentScreen === 'login' && !user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} onSwitchRegister={() => setCurrentScreen('register')} onGoHome={() => setCurrentScreen('home')} />;
  }
  if (currentScreen === 'register') {
    return <RegisterScreen onBackToLogin={() => setCurrentScreen('login')} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ flex: 1 }}>
        {renderTabContent()}
      </View>
      
      {/* ✅ ẨN BOTTOM TAB KHI ĐANG Ở TRANG BLOG DETAIL NỮA */}
      {currentTab !== 'detail' && currentTab !== 'post' && currentTab !== 'blogDetail' && currentTab !== 'buyPackage' && (
        <BottomTab 
          currentTab={currentTab} 
          setCurrentTab={(tab: any) => setCurrentTab(tab)} 
          user={user}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});