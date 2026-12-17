import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  ConnectionChip,
  LangBadge,
  PrimaryButton,
  SecondaryButton,
  UserAvatar,
} from '../components/CommonUI';

const DEFAULT_TEMPLATES = {
  javascript: '// Write collaborative JavaScript here\nconsole.log("Hello CodeConnect!");\n',
  python: '# Write collaborative Python here\nprint("Hello CodeConnect!")\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello CodeConnect!");\n    }\n}\n',
  c: '#include <stdio.h>\nint main() {\n    printf("Hello CodeConnect!\\n");\n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello CodeConnect!" << endl;\n    return 0;\n}\n',
  html: '<!DOCTYPE html>\n<html>\n  <body><h1>Hello CodeConnect!</h1></body>\n</html>\n',
  css: 'body {\n  background: #070B18;\n  color: #F8FAFC;\n}\n',
};

export default function DashboardScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const { socket, connected, unreadCount, showBanner } = useSocket();

  const [projects, setProjects] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [developersCount, setDevelopersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navLockRef = useRef(false);

  const safeNavigate = useCallback(
    (route, params) => {
      if (route === 'RoomWorkspace' && !String(params?.roomId || '').trim()) {
        showBanner('Invalid coding room ID.', 'error');
        return;
      }
      if (route === 'ProjectEditor' && !params?.projectId) {
        showBanner('Invalid project ID.', 'error');
        return;
      }
      if (navLockRef.current) return;
      navLockRef.current = true;
      navigation.navigate(route, params);
      setTimeout(() => {
        navLockRef.current = false;
      }, 650);
    },
    [navigation, showBanner]
  );

  const navigateAfterModalClose = useCallback(
    (closeFn, route, params) => {
      closeFn(false);
      InteractionManager.runAfterInteractions(() => {
        setTimeout(() => {
          safeNavigate(route, params);
        }, 120);
      });
    },
    [safeNavigate]
  );

  // Quick Create Room Modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomDesc, setRoomDesc] = useState('');
  const [roomLang, setRoomLang] = useState('javascript');
  const [roomPublic, setRoomPublic] = useState(true);
  const [creatingRoom, setCreatingRoom] = useState(false);

  // Join Room Modal
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);

  // Quick Create Project Modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectLang, setProjectLang] = useState('javascript');
  const [creatingProject, setCreatingProject] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [projRes, roomRes, devRes] = await Promise.all([
        api.get('/projects'),
        api.get('/rooms'),
        api.get('/users').catch(() => ({ data: { developers: [] } })),
      ]);
      setProjects(projRes.data?.projects || []);
      setRooms(roomRes.data?.rooms || []);
      setDevelopersCount((devRes.data?.developers || []).length);
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not load dashboard data.').message, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showBanner]);

  useEffect(() => {
    loadDashboard();
    refreshUser();
  }, [loadDashboard, refreshUser]);

  // Real-time bidirectional sync with Web and other Android clients
  useEffect(() => {
    if (!socket) return undefined;
    const onRoomCreated = ({ room }) => {
      if (!room) return;
      setRooms((prev) => {
        if (prev.some((r) => r.roomId === room.roomId || r._id === room._id)) return prev;
        return [room, ...prev];
      });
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
    const onProjectCreated = ({ project }) => {
      if (!project) return;
      setProjects((prev) => {
        if (prev.some((p) => p._id === project._id)) return prev;
        return [project, ...prev];
      });
    };
    const onProjectUpdated = ({ project }) => {
      if (!project) return;
      setProjects((prev) => prev.map((p) => (p._id === project._id ? { ...p, ...project } : p)));
    };
    const onProjectDeleted = ({ projectId }) => {
      if (!projectId) return;
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
    };

    socket.on('room:created', onRoomCreated);
    socket.on('room:updated', onRoomUpdated);
    socket.on('room:deleted', onRoomDeleted);
    socket.on('project:created', onProjectCreated);
    socket.on('project:updated', onProjectUpdated);
    socket.on('project:deleted', onProjectDeleted);

    return () => {
      socket.off('room:created', onRoomCreated);
      socket.off('room:updated', onRoomUpdated);
      socket.off('room:deleted', onRoomDeleted);
      socket.off('project:created', onProjectCreated);
      socket.off('project:updated', onProjectUpdated);
      socket.off('project:deleted', onProjectDeleted);
    };
  }, [socket]);

  const handleCreateRoom = async () => {
    if (!roomName.trim()) {
      showBanner('Please enter a room name.', 'error');
      return;
    }
    setCreatingRoom(true);
    try {
      const res = await api.post('/rooms', {
        name: roomName.trim(),
        description: roomDesc.trim(),
        language: roomLang,
        visibility: roomPublic ? 'public' : 'private',
        code: DEFAULT_TEMPLATES[roomLang] || DEFAULT_TEMPLATES.javascript,
      });
      const created = res.data?.room;
      setRoomName('');
      setRoomDesc('');
      if (created?.roomId) {
        navigateAfterModalClose(setRoomModalOpen, 'RoomWorkspace', {
          roomId: created.roomId,
          roomName: created.name,
        });
      } else {
        setRoomModalOpen(false);
      }
    } catch (err) {
      showBanner(classifyApiError(err, 'Failed to create room.').message, 'error');
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinRoom = async () => {
    const cleanId = joinRoomId.trim().toUpperCase();
    if (!cleanId) {
      showBanner('Enter a Room ID (e.g. CC-ABC123).', 'error');
      return;
    }
    setJoiningRoom(true);
    try {
      const res = await api.post('/rooms/join', { roomId: cleanId });
      const room = res.data?.room;
      setJoinRoomId('');
      navigateAfterModalClose(setJoinModalOpen, 'RoomWorkspace', {
        roomId: room?.roomId || cleanId,
        roomName: room?.name,
      });
    } catch (err) {
      showBanner(classifyApiError(err, 'Unable to join room.').message, 'error');
    } finally {
      setJoiningRoom(false);
    }
  };

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      showBanner('Please enter a project name.', 'error');
      return;
    }
    setCreatingProject(true);
    try {
      const res = await api.post('/projects', {
        name: projectName.trim(),
        description: projectDesc.trim(),
        language: projectLang,
        code: DEFAULT_TEMPLATES[projectLang] || DEFAULT_TEMPLATES.javascript,
      });
      const created = res.data?.project;
      setProjectName('');
      setProjectDesc('');
      if (created?._id) {
        navigateAfterModalClose(setProjectModalOpen, 'ProjectEditor', {
          projectId: created._id,
          project: created,
        });
      } else {
        setProjectModalOpen(false);
      }
    } catch (err) {
      showBanner(classifyApiError(err, 'Failed to create project.').message, 'error');
    } finally {
      setCreatingProject(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.topRow}>
          <View style={styles.userRow}>
            <UserAvatar name={user?.name || user?.username} size={44} online={connected} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.welcomeLabel}>Welcome back,</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || user?.username || 'Developer'}
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <ConnectionChip connected={connected} />
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => navigation.navigate('Notifications')}
              accessibilityLabel="Notifications button"
            >
              <Text style={styles.bellText}>Alerts</Text>
              {unreadCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => navigation.navigate('ProjectsTab')}
          >
            <Text style={styles.statValue}>{projects.length}</Text>
            <Text style={styles.statLabel}>My Projects</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => navigation.navigate('RoomsTab')}
          >
            <Text style={[styles.statValue, { color: COLORS.emerald }]}>{rooms.length}</Text>
            <Text style={styles.statLabel}>Active Rooms</Text>
          </TouchableOpacity>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: COLORS.sky }]}>{developersCount}</Text>
            <Text style={styles.statLabel}>Developers</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <PrimaryButton
            title="+ Create Room"
            onPress={() => setRoomModalOpen(true)}
            style={styles.actionBtn}
          />
          <SecondaryButton
            title="Join Room ID"
            onPress={() => setJoinModalOpen(true)}
            style={styles.actionBtn}
          />
        </View>
        <SecondaryButton
          title="+ New Code Project"
          onPress={() => setProjectModalOpen(true)}
          style={{ marginTop: 10 }}
        />

        {loading ? (
          <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 32 }} />
        ) : (
          <>
            {/* Active Coding Rooms */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Coding Rooms</Text>
              <TouchableOpacity onPress={() => navigation.navigate('RoomsTab')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            {rooms.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No coding rooms yet. Tap + Create Room to launch one.</Text>
              </View>
            ) : (
              rooms.slice(0, 4).map((room) => (
                <TouchableOpacity
                  key={room._id || room.roomId}
                  style={styles.listCard}
                  onPress={() =>
                    safeNavigate('RoomWorkspace', {
                      roomId: room.roomId,
                      roomName: room.name,
                    })
                  }
                >
                  <View style={styles.listCardTop}>
                    <Text style={styles.listTitle} numberOfLines={1}>
                      {room.name}
                    </Text>
                    <LangBadge language={room.language} />
                  </View>
                  <Text style={styles.listSub} numberOfLines={1}>
                    ID: {room.roomId} • {room.visibility === 'private' ? 'Private' : 'Public'} •{' '}
                    {room.memberCount ?? room.onlineCount ?? 1} members
                  </Text>
                </TouchableOpacity>
              ))
            )}

            {/* Recent Projects */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Projects</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ProjectsTab')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            {projects.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No saved projects yet. Create one to start coding.</Text>
              </View>
            ) : (
              projects.slice(0, 4).map((proj) => (
                <TouchableOpacity
                  key={proj._id}
                  style={styles.listCard}
                  onPress={() =>
                    safeNavigate('ProjectEditor', {
                      projectId: proj._id,
                      project: proj,
                    })
                  }
                >
                  <View style={styles.listCardTop}>
                    <Text style={styles.listTitle} numberOfLines={1}>
                      {proj.name}
                    </Text>
                    <LangBadge language={proj.language} />
                  </View>
                  <Text style={styles.listSub} numberOfLines={1}>
                    {proj.description || 'Collaborative code file'}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Create Room Modal */}
      <Modal visible={roomModalOpen} transparent animationType="fade" onRequestClose={() => setRoomModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Create Coding Room</Text>
            <TextInput
              style={styles.input}
              placeholder="Room Name (e.g. DSA Live Prep)"
              placeholderTextColor={COLORS.textDim}
              value={roomName}
              onChangeText={setRoomName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={COLORS.textDim}
              value={roomDesc}
              onChangeText={setRoomDesc}
            />
            <Text style={styles.modalLabel}>Language</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {LANGUAGE_LIST.map((l) => (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.chip, roomLang === l.id && styles.chipActive]}
                  onPress={() => setRoomLang(l.id)}
                >
                  <Text style={[styles.chipText, roomLang === l.id && styles.chipTextActive]}>
                    {l.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.chip, roomPublic && styles.chipActive]}
                onPress={() => setRoomPublic(true)}
              >
                <Text style={[styles.chipText, roomPublic && styles.chipTextActive]}>Public</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chip, !roomPublic && styles.chipActive]}
                onPress={() => setRoomPublic(false)}
              >
                <Text style={[styles.chipText, !roomPublic && styles.chipTextActive]}>Private</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalActions}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setRoomModalOpen(false)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Create & Launch"
                loading={creatingRoom}
                onPress={handleCreateRoom}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Join Room Modal */}
      <Modal visible={joinModalOpen} transparent animationType="fade" onRequestClose={() => setJoinModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Join Coding Room</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter Room ID (e.g. CC-8F3K9A)"
              placeholderTextColor={COLORS.textDim}
              autoCapitalize="characters"
              value={joinRoomId}
              onChangeText={setJoinRoomId}
            />
            <View style={styles.modalActions}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setJoinModalOpen(false)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Join Room"
                loading={joiningRoom}
                onPress={handleJoinRoom}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Project Modal */}
      <Modal visible={projectModalOpen} transparent animationType="fade" onRequestClose={() => setProjectModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Create New Project</Text>
            <TextInput
              style={styles.input}
              placeholder="Project Name"
              placeholderTextColor={COLORS.textDim}
              value={projectName}
              onChangeText={setProjectName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={COLORS.textDim}
              value={projectDesc}
              onChangeText={setProjectDesc}
            />
            <Text style={styles.modalLabel}>Language</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {LANGUAGE_LIST.map((l) => (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.chip, projectLang === l.id && styles.chipActive]}
                  onPress={() => setProjectLang(l.id)}
                >
                  <Text style={[styles.chipText, projectLang === l.id && styles.chipTextActive]}>
                    {l.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <SecondaryButton
                title="Cancel"
                onPress={() => setProjectModalOpen(false)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Create Project"
                loading={creatingProject}
                onPress={handleCreateProject}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 18, paddingBottom: 40 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  welcomeLabel: { color: COLORS.textMuted, fontSize: 12 },
  userName: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bellBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bellText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700' },
  badge: {
    backgroundColor: COLORS.rose,
    borderRadius: 99,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  statValue: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  statLabel: { color: COLORS.textMuted, fontSize: 12, marginTop: 4, fontWeight: '600' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  seeAll: { color: COLORS.primary, fontSize: 13, fontWeight: '700', marginBottom: 10 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1 },
  listCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  listCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  listTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', flex: 1 },
  listSub: { color: COLORS.textMuted, fontSize: 12 },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
  },
  emptyText: { color: COLORS.textMuted, fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.85)', justifyContent: 'center', padding: 20 },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginBottom: 14 },
  modalLabel: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 8 },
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
  toggleRow: { flexDirection: 'row', marginBottom: 16 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
