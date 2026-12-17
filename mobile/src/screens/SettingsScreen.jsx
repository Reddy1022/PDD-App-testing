import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme/colors';
import { PRODUCTION_BACKEND_URL, getBackendOrigin, setCustomBackendOrigin } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { classifyApiError } from '../services/api';
import { ConnectionChip, PrimaryButton, SecondaryButton } from '../components/CommonUI';

export default function SettingsScreen({ navigation }) {
  const { backendStatus, verifyHealth, logout } = useAuth();
  const { connected, reconnectSocket, showBanner } = useSocket();

  const [serverUrl, setServerUrl] = useState(getBackendOrigin());
  const [testingHealth, setTestingHealth] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const handleSaveUrl = async () => {
    setTestingHealth(true);
    try {
      await setCustomBackendOrigin(serverUrl);
      const ok = await verifyHealth();
      reconnectSocket();
      showBanner(
        ok
          ? `Connected to ${getBackendOrigin()}`
          : 'URL saved, but health endpoint did not respond yet.',
        ok ? 'success' : 'info'
      );
    } finally {
      setTestingHealth(false);
    }
  };

  const handleResetDefault = async () => {
    setServerUrl(PRODUCTION_BACKEND_URL);
    await setCustomBackendOrigin(PRODUCTION_BACKEND_URL);
    await verifyHealth();
    reconnectSocket();
    showBanner(`Restored production URL: ${PRODUCTION_BACKEND_URL}`, 'success');
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      showBanner('Enter current password and a new password (6+ chars).', 'error');
      return;
    }
    setChangingPass(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      showBanner(res.data?.message || 'Password updated successfully.', 'success');
    } catch (err) {
      showBanner(classifyApiError(err, 'Failed to change password.').message, 'error');
    } finally {
      setChangingPass(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Sign out of CodeConnect on this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <ConnectionChip connected={connected} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Backend Server & Health</Text>
          <Text style={styles.metaText}>Active URL: {getBackendOrigin()}</Text>
          <Text style={styles.metaText}>
            Backend Status: {backendStatus === 'online' ? 'Online (MongoDB Atlas Connected)' : backendStatus}
          </Text>
          <TextInput
            style={styles.input}
            value={serverUrl}
            onChangeText={setServerUrl}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={PRODUCTION_BACKEND_URL}
            placeholderTextColor={COLORS.textDim}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <SecondaryButton title="Reset Prod" onPress={handleResetDefault} style={{ flex: 1 }} />
            <PrimaryButton
              title="Apply & Test"
              loading={testingHealth}
              onPress={handleSaveUrl}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Security — Change Password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Current Password"
            placeholderTextColor={COLORS.textDim}
          />
          <TextInput
            style={styles.input}
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="New Password (min 6 characters)"
            placeholderTextColor={COLORS.textDim}
          />
          <PrimaryButton title="Update Password" loading={changingPass} onPress={handleChangePassword} />
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}>
          <Text style={styles.logoutText}>Sign Out of CodeConnect</Text>
        </TouchableOpacity>
      </ScrollView>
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
  container: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginBottom: 8 },
  metaText: { color: COLORS.textMuted, fontSize: 12, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 14,
    marginTop: 6,
    marginBottom: 12,
  },
  logoutBtn: {
    backgroundColor: COLORS.roseSoft,
    borderWidth: 1,
    borderColor: COLORS.rose,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  logoutText: { color: COLORS.rose, fontSize: 15, fontWeight: '800' },
});
