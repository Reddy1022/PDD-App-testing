import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme/colors';
import { useSocket } from '../context/SocketContext';
import api, { classifyApiError } from '../services/api';

export default function NotificationsScreen({ navigation }) {
  const { socket, setUnreadCount, showBanner } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await api.get('/notifications');
      const list = res.data?.notifications || [];
      setNotifications(list);
      setUnreadCount(res.data?.unreadCount ?? list.filter((n) => !n.isRead).length);
    } catch (err) {
      showBanner(classifyApiError(err, 'Unable to load notifications.').message, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnreadCount, showBanner]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNew = () => loadNotifications();
    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [socket, loadNotifications]);

  const markAsRead = async (item) => {
    try {
      await api.put(`/notifications/${item._id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      if (item.relatedRoomCode) {
        navigation.navigate('RoomWorkspace', { roomId: item.relatedRoomCode });
      }
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not mark all as read.').message, 'error');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={markAllRead}>
          <Text style={styles.markAllText}>Read All</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications(true)}
              tintColor={COLORS.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>You are all caught up.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, !item.isRead && styles.cardUnread]}
              onPress={() => markAsRead(item)}
            >
              <View style={styles.cardRow}>
                <Text style={styles.cardTitle}>{item.title || 'Activity'}</Text>
                {!item.isRead ? <View style={styles.dot} /> : null}
              </View>
              <Text style={styles.cardMsg}>{item.message}</Text>
              <Text style={styles.cardDate}>
                {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  markAllText: { color: COLORS.emerald, fontWeight: '700', fontSize: 13 },
  listContent: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardUnread: { borderColor: COLORS.primary, backgroundColor: COLORS.cardAlt },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  cardMsg: { color: COLORS.textMuted, fontSize: 13, marginTop: 4 },
  cardDate: { color: COLORS.textDim, fontSize: 11, marginTop: 6 },
  emptyBox: { padding: 30, alignItems: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: 14 },
});
