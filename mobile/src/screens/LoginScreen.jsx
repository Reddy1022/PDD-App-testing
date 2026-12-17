import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { classifyApiError } from '../services/api';
import { PRODUCTION_BACKEND_URL } from '../config/env';
import { ConnectionChip, PrimaryButton } from '../components/CommonUI';
import { COLORS } from '../theme/colors';

const LoginScreen = ({ navigation }) => {
  const { login, backendStatus, verifyHealth } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      setError({ isNetwork: false, message: 'Please enter your email/username and password.' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(identifier, password);
    } catch (err) {
      const parsed = classifyApiError(err, 'Invalid email/username or password.');
      setError({ isNetwork: parsed.isNetworkError, message: parsed.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>{'</>'}</Text>
          </View>
          <View>
            <Text style={styles.brandTitle}>CodeConnect</Text>
            <Text style={styles.brandSub}>Native Collaborative Coding</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.heading}>Welcome back</Text>
            <TouchableOpacity onPress={verifyHealth}>
              <ConnectionChip
                connected={backendStatus === 'online'}
                label={
                  backendStatus === 'online'
                    ? 'Server Online'
                    : backendStatus === 'checking'
                    ? 'Checking...'
                    : 'Server Offline'
                }
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.subtext}>
            Sign in to sync coding rooms, projects & chat across web and Android.
          </Text>

          {error && (
            <View
              style={[
                styles.errorBox,
                error.isNetwork && styles.networkErrorBox,
              ]}
            >
              <Text style={styles.errorTitle}>
                {error.isNetwork ? 'Network / Server Notice' : 'Authentication Failed'}
              </Text>
              <Text style={styles.errorMsg}>{error.message}</Text>
            </View>
          )}

          <Text style={styles.label}>Email or Username</Text>
          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="developer@gmail.com"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
          />

          <View style={styles.passLabelRow}>
            <Text style={styles.label}>Password</Text>
            <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={styles.linkText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.passWrap}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              placeholder="Enter password"
              placeholderTextColor={COLORS.textDim}
              style={[styles.input, styles.passInput]}
            />
            <TouchableOpacity onPress={() => setShowPass((v) => !v)} style={styles.eyeBtn}>
              <Text style={styles.eyeText}>{showPass ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>
          </View>

          <PrimaryButton
            title="Sign In"
            onPress={handleLogin}
            loading={submitting}
            style={styles.submitBtn}
          />

          <View style={styles.footerRow}>
            <Text style={styles.footerMuted}>New to CodeConnect? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.linkText}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.serverCaption}>Backend: {PRODUCTION_BACKEND_URL}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 12 },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: COLORS.white, fontWeight: '800', fontSize: 18 },
  brandTitle: { color: COLORS.text, fontSize: 24, fontWeight: '800' },
  brandSub: { color: COLORS.textMuted, fontSize: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 20,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  heading: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  subtext: { color: COLORS.textMuted, fontSize: 13, marginBottom: 16, lineHeight: 18 },
  errorBox: {
    backgroundColor: COLORS.roseSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.45)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  networkErrorBox: {
    backgroundColor: COLORS.amberSoft,
    borderColor: 'rgba(245,158,11,0.45)',
  },
  errorTitle: { color: COLORS.text, fontWeight: '700', fontSize: 12, marginBottom: 2 },
  errorMsg: { color: COLORS.textMuted, fontSize: 12 },
  label: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 10 },
  passLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 14,
  },
  passWrap: { flexDirection: 'row', alignItems: 'center' },
  passInput: { flex: 1, paddingRight: 60 },
  eyeBtn: { position: 'absolute', right: 14, paddingVertical: 8 },
  eyeText: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
  submitBtn: { marginTop: 20 },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
  footerMuted: { color: COLORS.textMuted, fontSize: 13 },
  linkText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  serverCaption: { textAlign: 'center', color: COLORS.textDim, fontSize: 11, marginTop: 18 },
});

export default LoginScreen;
