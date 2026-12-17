import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { classifyApiError } from '../services/api';
import { PrimaryButton, UserAvatar } from '../components/CommonUI';

export default function ProfileScreen({ navigation }) {
  const { user, setUser, refreshUser } = useAuth();
  const { connected, showBanner } = useSocket();

  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      setSkillsText((user.skills || []).join(', '));
    }
  }, [user]);

  const handleSaveProfile = async () => {
    if (!name.trim() || !username.trim()) {
      showBanner('Full name and username are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.put('/users/profile', {
        name: name.trim(),
        username: username.trim(),
        bio: bio.trim(),
        skills,
      });
      if (res.data?.user) {
        setUser(res.data.user);
      }
      showBanner('Developer profile updated in MongoDB Atlas.', 'success');
    } catch (err) {
      showBanner(classifyApiError(err, 'Unable to update profile.').message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topRow}>
          <Text style={styles.pageTitle}>Developer Profile</Text>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsBtnText}>Settings</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.profileCard}>
          <UserAvatar name={user?.name || user?.username} size={72} online={connected} />
          <Text style={styles.displayName}>{user?.name || 'Developer'}</Text>
          <Text style={styles.handle}>@{user?.username}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Your full name"
          placeholderTextColor={COLORS.textDim}
        />

        <Text style={styles.label}>Username</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          placeholder="username"
          placeholderTextColor={COLORS.textDim}
        />

        <Text style={styles.label}>Bio</Text>
        <TextInput
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          multiline
          value={bio}
          onChangeText={setBio}
          placeholder="Tell other developers what you build..."
          placeholderTextColor={COLORS.textDim}
        />

        <Text style={styles.label}>Programming Skills (comma separated)</Text>
        <TextInput
          style={styles.input}
          value={skillsText}
          onChangeText={setSkillsText}
          placeholder="JavaScript, React Native, Node.js, Python"
          placeholderTextColor={COLORS.textDim}
        />

        <PrimaryButton
          title="Save Profile Changes"
          loading={saving}
          onPress={handleSaveProfile}
          style={{ marginTop: 10 }}
        />
      </ScrollView>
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
    marginBottom: 16,
  },
  pageTitle: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  settingsBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  settingsBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  profileCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  displayName: { color: COLORS.text, fontSize: 19, fontWeight: '800', marginTop: 12 },
  handle: { color: COLORS.primary, fontSize: 14, fontWeight: '600', marginTop: 2 },
  email: { color: COLORS.textMuted, fontSize: 13, marginTop: 4 },
  label: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
    marginBottom: 14,
  },
});
