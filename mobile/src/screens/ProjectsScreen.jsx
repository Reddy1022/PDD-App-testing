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
import { useSocket } from '../context/SocketContext';
import api, { classifyApiError } from '../services/api';
import { LangBadge, PrimaryButton, SecondaryButton } from '../components/CommonUI';

const DEFAULT_TEMPLATES = {
  javascript: '// CodeConnect Project\nconsole.log("Hello from Project!");\n',
  python: '# CodeConnect Project\nprint("Hello from Project!")\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello!");\n    }\n}\n',
  c: '#include <stdio.h>\nint main() {\n    printf("Hello!\\n");\n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\nint main() {\n    cout << "Hello!" << endl;\n    return 0;\n}\n',
  html: '<!DOCTYPE html>\n<html><body><h1>CodeConnect</h1></body></html>\n',
  css: 'body {\n  background: #070B18;\n  color: #F8FAFC;\n}\n',
};

export default function ProjectsScreen({ navigation }) {
  const { socket, showBanner } = useSocket();
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [saving, setSaving] = useState(false);
  const navLockRef = useRef(false);

  const safeNavigateToEditor = useCallback(
    (params) => {
      if (navLockRef.current) return;
      navLockRef.current = true;
      navigation.navigate('ProjectEditor', params);
      setTimeout(() => {
        navLockRef.current = false;
      }, 650);
    },
    [navigation]
  );

  const fetchProjects = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await api.get('/projects', {
        params: search.trim() ? { search: search.trim() } : {},
      });
      setProjects(res.data?.projects || []);
    } catch (err) {
      showBanner(classifyApiError(err, 'Failed to fetch projects.').message, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, showBanner]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (!socket) return undefined;
    const onCreated = ({ project }) => {
      if (!project) return;
      setProjects((prev) => (prev.some((p) => p._id === project._id) ? prev : [project, ...prev]));
    };
    const onUpdated = ({ project }) => {
      if (!project) return;
      setProjects((prev) => prev.map((p) => (p._id === project._id ? { ...p, ...project } : p)));
    };
    const onDeleted = ({ projectId }) => {
      if (!projectId) return;
      setProjects((prev) => prev.filter((p) => p._id !== projectId));
    };

    socket.on('project:created', onCreated);
    socket.on('project:updated', onUpdated);
    socket.on('project:deleted', onDeleted);
    return () => {
      socket.off('project:created', onCreated);
      socket.off('project:updated', onUpdated);
      socket.off('project:deleted', onDeleted);
    };
  }, [socket]);

  const handleCreate = async () => {
    if (!name.trim()) {
      showBanner('Project name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/projects', {
        name: name.trim(),
        description: description.trim(),
        language,
        code: DEFAULT_TEMPLATES[language] || DEFAULT_TEMPLATES.javascript,
      });
      const created = res.data?.project;
      setCreateOpen(false);
      setName('');
      setDescription('');
      if (created) {
        InteractionManager.runAfterInteractions(() => {
          setTimeout(() => {
            safeNavigateToEditor({ projectId: created._id, project: created });
          }, 120);
        });
      }
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not create project.').message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item) => {
    Alert.alert('Delete Project', `Delete "${item.name}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/projects/${item._id}`);
            setProjects((prev) => prev.filter((p) => p._id !== item._id));
            showBanner(`Removed "${item.name}".`, 'success');
          } catch (err) {
            showBanner(classifyApiError(err, 'Could not delete project.').message, 'error');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Projects</Text>
        <TouchableOpacity style={styles.newBtn} onPress={() => setCreateOpen(true)}>
          <Text style={styles.newBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search projects..."
          placeholderTextColor={COLORS.textDim}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchProjects(true)}
              tintColor={COLORS.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No projects found</Text>
              <Text style={styles.emptySub}>Tap + New to create a project synced across Web & Android.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => safeNavigateToEditor({ projectId: item._id, project: item })}
            >
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <LangBadge language={item.language} />
              </View>
              <Text style={styles.cardDesc} numberOfLines={2}>
                {item.description || 'No description'}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={styles.dateText}>
                  Updated {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'recently'}
                </Text>
                <TouchableOpacity onPress={() => handleDelete(item)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>New Project</Text>
            <TextInput
              style={styles.input}
              placeholder="Project Name"
              placeholderTextColor={COLORS.textDim}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={COLORS.textDim}
              value={description}
              onChangeText={setDescription}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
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
            <View style={styles.modalActions}>
              <SecondaryButton title="Cancel" onPress={() => setCreateOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Create" loading={saving} onPress={handleCreate} style={{ flex: 1 }} />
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
  searchWrap: { paddingHorizontal: 18, marginBottom: 10 },
  searchInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 14,
  },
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
  dateText: { color: COLORS.textDim, fontSize: 12 },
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
