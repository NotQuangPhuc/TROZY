import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  SafeAreaView,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS } from '../config/apiConfig';

const { width } = Dimensions.get('window');

const BlogDetailScreen = ({ blog, onGoBack }: any) => {
  const [fullBlog, setFullBlog] = useState<any>(blog);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (blog && blog.id) {
      fetchBlogDetail(blog.id);
    }
  }, [blog?.id]);

  const fetchBlogDetail = async (id: number) => {
    setLoading(true);
    try {
      // Gọi API lấy chi tiết bài viết
      const response = await fetch(API_ENDPOINTS.BAI_VIET_BY_ID(id));
      const result = await response.json();
      if (result.success && result.result) {
        setFullBlog(result.result);
      }
    } catch (error) {
      console.error('Lỗi khi lấy chi tiết bài viết:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDisplayDate = (isoString: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (!fullBlog) return null;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onGoBack}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Chi tiết bài viết</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ff6600" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
          <Text style={styles.title}>{fullBlog.tieu_de}</Text>
          
          <View style={styles.metaDataRow}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <Text style={styles.metaText}>{formatDisplayDate(fullBlog.ngay_dang)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="eye-outline" size={16} color="#666" />
              <Text style={styles.metaText}>{fullBlog.luot_xem || 0} lượt xem</Text>
            </View>
          </View>

          <Text style={styles.summary}>{fullBlog.tom_tat}</Text>

          {Boolean(fullBlog.anh_dai_dien) && (
            <Image 
              source={{ uri: fullBlog.anh_dai_dien }} 
              style={styles.mainImage}
              resizeMode="cover"
            />
          )}

          <View style={styles.bodyContainer}>
            <Text style={styles.bodyText}>
              {fullBlog.noi_dung || 'Nội dung đang được cập nhật...'}
            </Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#fff',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222',
    paddingHorizontal: 15,
    paddingTop: 15,
    marginBottom: 10,
    lineHeight: 30,
  },
  metaDataRow: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    marginBottom: 15,
    gap: 15,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
    color: '#666',
  },
  summary: {
    fontSize: 15,
    fontStyle: 'italic',
    color: '#555',
    paddingHorizontal: 15,
    marginBottom: 15,
    lineHeight: 22,
  },
  mainImage: {
    width: width,
    height: width * 0.6,
    marginBottom: 20,
    backgroundColor: '#f5f5f5',
  },
  bodyContainer: {
    paddingHorizontal: 15,
    paddingBottom: 40,
  },
  bodyText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 26,
  },
});

export default BlogDetailScreen;