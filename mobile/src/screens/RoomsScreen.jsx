import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  InteractionManager,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, LANGUAGE_LIST } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { classifyApiError } from '../services/api';
import { LangBadge, PrimaryButton, SecondaryButton } from '../components/CommonUI';

export default function RoomsScreen({ navigation }) {
  const { user } = useAuth();
  const { socket, showBanner } = useSocket();

  const [rooms, setRooms] = useState([]);
  const [search, setSearch] = useState('');
  const [joinId, setJoinId] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // all | public | private
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const navLockRef = useRef(false);

  const safeNavigateToRoom = useCallback(
    (roomObj) => {
      const targetId = String(roomObj?.roomId || '').trim().toUpperCase();
      if (!targetId) {
        showBanner('Invalid room identifier.', 'error');
        return;
      }
      if (navLockRef.current) return;
      navLockRef.current = true;
      navigation.navigate('RoomWorkspace', {
        roomId: targetId,
        roomName: roomObj?.name || 'Coding Room',
      });
      setTimeout(() => {
        navLockRef.current = false;
      }, 650);
    },
    [navigation, showBanner]
  );

  const fetchRooms = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await api.get('/rooms');
      setRooms(res.data?.rooms || []);
    } catch (err) {
      showBanner(classifyApiError(err, 'Unable to load coding rooms.').message, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showBanner]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (!socket) return undefined;
    const onRoomCreated = ({ room }) => {
      if (!room) return;
      setRooms((prev) =>
        prev.some((r) => r.roomId === room.roomId || r._id === room._id) ? prev : [room, ...prev]
      );
    };
    const onRoomUpdated = ({ room }) => {
      if (!room) return;
      setRooms((prev) =>
        prev.map((r) => (r.roomId === room.roomId || r._id === room._id ? { ...r, ...room } : r))
      );
    };
    const onRoomDeleted = ({ roomId }) => {
      if (!roomId) return;
      setRooms((prev) => prev.filter((r) => r.roomId !== roomId));
    };

    socket.on('room:created', onRoomCreated);
    socket.on('room:updated', onRoomUpdated);
    socket.on('room:deleted', onRoomDeleted);
    return () => {
      socket.off('room:created', onRoomCreated);
      socket.off('room:updated', onRoomUpdated);
      socket.off('room:deleted', onRoomDeleted);
    };
  }, [socket]);

  const handleJoinById = async () => {
    const clean = joinId.trim().toUpperCase();
    if (!clean) {
      showBanner('Enter a Room ID first.', 'error');
      return;
    }
    setJoining(true);
    try {
      const res = await api.post('/rooms/join', { roomId: clean });
      const room = res.data?.room;
      setJoinId('');
      safeNavigateToRoom({
        roomId: room?.roomId || clean,
        roomName: room?.name,
      });
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not join room.').message, 'error');
    } finally {
      setJoining(false);
    }
  };

  const handleCreateRoom = async () => {
    if (!roomName.trim()) {
      showBanner('Room Name is required.', 'error');
      return;
    }
    setCreating(true);
    try {
      const res = await api.post('/rooms', {
        name: roomName.trim(),
        description: description.trim(),
        language,
        visibility: isPublic ? 'public' : 'private',
      });
      const created = res.data?.room;
      setCreateOpen(false);
      setRoomName('');
      setDescription('');
      if (created?.roomId) {
        InteractionManager.runAfterInteractions(() => {
          setTimeout(() => {
            safeNavigateToRoom({
              roomId: created.roomId,
              roomName: created.name,
            });
          }, 120);
        });
      }
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not create room.').message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRoom = (room) => {
    Alert.alert('Delete Coding Room', `Delete "${room.name}" (${room.roomId})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/rooms/${room.roomId}`);
            setRooms((prev) => prev.filter((r) => r.roomId !== room.roomId));
            showBanner(`${room.name} removed.`, 'success');
          } catch (err) {
            showBanner(classifyApiError(err, 'Could not delete room.').message, 'error');
          }
        },
      },
    ]);
  };

  const filteredRooms = rooms.filter((r) => {
    if (filterMode === 'public' && r.visibility === 'private') return false;
    if (filterMode === 'private' && r.visibility !== 'private') return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (r.name || '').toLowerCase().includes(q) ||
      (r.roomId || '').toLowerCase().includes(q) ||
      (r.language || '').toLowerCase().includes(q)
    );
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Coding Rooms</Text>
        <TouchableOpacity style={styles.newBtn} onPress={() => setCreateOpen(true)}>
          <Text style={styles.newBtnText}>+ Create</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.joinRow}>
        <TextInput
          style={styles.joinInput}
          placeholder="Room ID (CC-XXXXXX)"
          placeholderTextColor={COLORS.textDim}
          autoCapitalize="characters"
          value={joinId}
          onChangeText={setJoinId}
        />
        <TouchableOpacity style={styles.joinBtn} onPress={handleJoinById} disabled={joining}>
          <Text style={styles.joinBtnText}>{joining ? '...' : 'Join'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterWrap}>
        <TextInput
          style={styles.searchInput}
          placeholder="Filter rooms by name or language..."
          placeholderTextColor={COLORS.textDim}
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.filterChips}>
          {['all', 'public', 'private'].map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[styles.filterChip, filterMode === mode && styles.filterChipActive]}
              onPress={() => setFilterMode(mode)}
            >
              <Text style={[styles.filterText, filterMode === mode && styles.filterTextActive]}>
                {mode.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredRooms}
          keyExtractor={(item) => item._id || item.roomId}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchRooms(true)}
              tintColor={COLORS.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No matching rooms</Text>
              <Text style={styles.emptySub}>Create a coding room or join using a shared Room ID.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const creatorId = item.creator?._id || item.creator;
            const isCreator =
              item.isCreator || (user?._id && creatorId && String(creatorId) === String(user._id));
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() =>
                  safeNavigateToRoom({
                    roomId: item.roomId,
                    roomName: item.name,
                  })
                }
              >
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <LangBadge language={item.language} />
                </View>
                <Text style={styles.cardDesc} numberOfLines={2}>
                  {item.description || 'Real-time collaborative room'}
                </Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.metaText}>
                    {item.roomId} • {item.visibility === 'private' ? 'Private' : 'Public'} •{' '}
                    {item.memberCount ?? 1} members
                  </Text>
                  {isCreator ? (
                    <TouchableOpacity onPress={() => handleDeleteRoom(item)}>
                      <Text style={styles.deleteText}>Delete</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Create Coding Room</Text>
            <TextInput
              style={styles.input}
              placeholder="Room Name"
              placeholderTextColor={COLORS.textDim}
              value={roomName}
              onChangeText={setRoomName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={COLORS.textDim}
              value={description}
              onChangeText={setDescription}
            />
            <Text style={styles.label}>Programming Language</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {LANGUAGE_LIST.map((l) => (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.chip, language === l.id && styles.chipActive]}
                  onPress={() => setLanguage(l.id)}
                >
                  <Text style={[styles.chipText, language === l.id && styles.chipTextActive]}>
                    {l.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', marginBottom: 16 }}>
              <TouchableOpacity
                style={[styles.chip, isPublic && styles.chipActive]}
                onPress={() => setIsPublic(true)}
              >
                <Text style={[styles.chipText, isPublic && styles.chipTextActive]}>Public</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chip, !isPublic && styles.chipActive]}
                onPress={() => setIsPublic(false)}
              >
                <Text style={[styles.chipText, !isPublic && styles.chipTextActive]}>Private</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              <SecondaryButton title="Cancel" onPress={() => setCreateOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Create & Launch" loading={creating} onPress={handleCreateRoom} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerTitle: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  newBtn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  newBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  joinRow: { flexDirection: 'row', paddingHorizontal: 18, gap: 8, marginBottom: 10 },
  joinInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  joinBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  joinBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  filterWrap: { paddingHorizontal: 18, marginBottom: 8 },
  searchInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 8,
  },
  filterChips: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  filterText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: COLORS.primary },
  listContent: { padding: 18, paddingTop: 6, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700', flex: 1 },
  cardDesc: { color: COLORS.textMuted, fontSize: 13, marginTop: 6 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaText: { color: COLORS.textDim, fontSize: 12 },
  deleteText: { color: COLORS.rose, fontSize: 13, fontWeight: '700' },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  emptySub: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center', marginTop: 6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(2,6,23,0.85)', justifyContent: 'center', padding: 20 },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginBottom: 14 },
  label: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  chipText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: COLORS.primary },
  modalActions: { flexDirection: 'row', gap: 10 },
});
