import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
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
import { PrimaryButton, SecondaryButton } from '../components/CommonUI';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier';

export default function ProjectEditorScreen({ route, navigation }) {
  const { projectId, project: initialProject } = route.params || {};
  const { socket, showBanner } = useSocket();

  const [name, setName] = useState(initialProject?.name || '');
  const [description, setDescription] = useState(initialProject?.description || '');
  const [language, setLanguage] = useState(initialProject?.language || 'javascript');
  const [code, setCode] = useState(initialProject?.code || '');
  const [stdin, setStdin] = useState('');
  const [output, setOutput] = useState(null);

  const [loading, setLoading] = useState(!initialProject);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!projectId) return;
      try {
        const res = await api.get(`/projects/${projectId}`);
        const proj = res.data?.project;
        if (proj && active) {
          setName(proj.name || '');
          setDescription(proj.description || '');
          setLanguage(proj.language || 'javascript');
          setCode(proj.code || '');
        }
      } catch (err) {
        if (active) {
          showBanner(classifyApiError(err, 'Unable to load project.').message, 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [projectId, showBanner]);

  useEffect(() => {
    if (!socket || !projectId) return undefined;
    const onUpdated = ({ project }) => {
      if (project?._id === projectId) {
        setName(project.name || '');
        setDescription(project.description || '');
        setLanguage(project.language || 'javascript');
        setCode(project.code || '');
      }
    };
    socket.on('project:updated', onUpdated);
    return () => socket.off('project:updated', onUpdated);
  }, [socket, projectId]);

  const handleSave = async () => {
    if (!name.trim()) {
      showBanner('Project name cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/projects/${projectId}`, {
        name: name.trim(),
        description: description.trim(),
        language,
        code,
      });
      showBanner('Project saved to MongoDB Atlas.', 'success');
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not save project.').message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRun = async () => {
    setRunning(true);
    setOutput(null);
    try {
      const res = await api.post('/execute', {
        language,
        sourceCode: code,
        stdin,
      });
      setOutput(res.data);
    } catch (err) {
      setOutput({
        stderr: classifyApiError(err, 'Code execution failed.').message,
        status: 'Error',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar} collapsable={false}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {name || 'Project Editor'}
        </Text>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving || loading}>
          <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View key="proj-loading-pane" collapsable={false} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <View key={`proj-body-${projectId || 'current'}`} collapsable={false} style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            removeClippedSubviews={false}
          >
            <TextInput
              style={styles.metaInput}
              placeholder="Project Name"
              placeholderTextColor={COLORS.textDim}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.metaInput}
              placeholder="Description"
              placeholderTextColor={COLORS.textDim}
              value={description}
              onChangeText={setDescription}
            />

            <View collapsable={false} style={{ marginBottom: 12 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                removeClippedSubviews={false}
              >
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
            </View>

            <Text style={styles.sectionLabel}>Source Code</Text>
            <TextInput
              key={`proj-code-input-${projectId || 'current'}`}
              style={styles.codeEditor}
              multiline
              textAlignVertical="top"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              value={code}
              onChangeText={setCode}
              placeholder="Write your code here..."
              placeholderTextColor={COLORS.textDim}
            />

            <Text style={styles.sectionLabel}>Custom Input (stdin)</Text>
            <TextInput
              style={styles.stdinInput}
              multiline
              value={stdin}
              onChangeText={setStdin}
              placeholder="Optional program input..."
              placeholderTextColor={COLORS.textDim}
            />

            <View style={styles.actionRow} collapsable={false}>
              <SecondaryButton title="Save Changes" onPress={handleSave} style={{ flex: 1 }} />
              <PrimaryButton title="Run Code" loading={running} onPress={handleRun} style={{ flex: 1 }} />
            </View>

            {output ? (
              <View style={styles.outputCard} collapsable={false}>
                <Text style={styles.outputTitle}>
                  Execution Output ({output.status?.description || output.status || 'Done'})
                </Text>
                {output.stdout ? <Text style={styles.stdout}>{output.stdout}</Text> : null}
                {output.compileOutput ? (
                  <Text style={styles.stderr}>Compile Error:{'\n'}{output.compileOutput}</Text>
                ) : null}
                {output.stderr ? <Text style={styles.stderr}>{output.stderr}</Text> : null}
                {!output.stdout && !output.stderr && !output.compileOutput ? (
                  <Text style={styles.mutedOut}>{output.message || '(No output printed)'}</Text>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        </View>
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
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  backBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  backText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  headerTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', flex: 1, textAlign: 'center' },
  saveBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  saveText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  container: { padding: 14, paddingBottom: 40 },
  metaInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  chipText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: COLORS.primary },
  sectionLabel: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  codeEditor: {
    minHeight: 240,
    backgroundColor: '#050816',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    color: '#E2E8F0',
    fontFamily: MONO,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  stdinInput: {
    minHeight: 60,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    color: COLORS.text,
    fontFamily: MONO,
    fontSize: 12,
    marginBottom: 14,
  },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  outputCard: {
    backgroundColor: '#050814',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
  },
  outputTitle: { color: COLORS.sky, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  stdout: { color: COLORS.emerald, fontFamily: MONO, fontSize: 12 },
  stderr: { color: COLORS.rose, fontFamily: MONO, fontSize: 12, marginTop: 4 },
  mutedOut: { color: COLORS.textMuted, fontSize: 12 },
});
