import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import api, { classifyApiError } from '../services/api';
import { PrimaryButton } from '../components/CommonUI';
import { COLORS } from '../theme/colors';

const ForgotPasswordScreen = ({ navigation }) => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleRequestToken = async () => {
    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      if (data.resetTokenPreview) {
        setToken(data.resetTokenPreview);
      }
      setNotice(data.message || 'Reset token issued.');
      setStep(2);
    } catch (err) {
      setError(classifyApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!token.trim() || newPassword.length < 6) {
      setError('Valid token and a password of at least 6 characters are required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token: token.trim(), password: newPassword });
      setNotice('Password reset successful! Returning to login...');
      setTimeout(() => navigation.navigate('Login'), 1200);
    } catch (err) {
      setError(classifyApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} style={styles.bg}>
      <View style={styles.card}>
        <Text style={styles.heading}>Reset Password</Text>
        {!!notice && <Text style={styles.notice}>{notice}</Text>}
        {!!error && <Text style={styles.err}>{error}</Text>}

        {step === 1 ? (
          <>
            <Text style={styles.label}>Registered Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="developer@gmail.com"
              placeholderTextColor={COLORS.textDim}
              style={styles.input}
            />
            <PrimaryButton
              title="Generate Reset Token"
              onPress={handleRequestToken}
              loading={loading}
              style={styles.btn}
            />
          </>
        ) : (
          <>
            <Text style={styles.label}>Reset Token</Text>
            <TextInput
              value={token}
              onChangeText={setToken}
              placeholder="Paste reset token"
              placeholderTextColor={COLORS.textDim}
              style={styles.input}
            />
            <Text style={styles.label}>New Password</Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="At least 6 characters"
              placeholderTextColor={COLORS.textDim}
              style={styles.input}
            />
            <PrimaryButton
              title="Confirm Reset Password"
              onPress={handleReset}
              loading={loading}
              style={styles.btn}
            />
          </>
        )}

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.backBtn}>
          <Text style={styles.link}>Back to Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 20,
  },
  heading: { color: COLORS.text, fontSize: 22, fontWeight: '800', marginBottom: 12 },
  label: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
  },
  btn: { marginTop: 18 },
  notice: { color: COLORS.emerald, fontSize: 13, marginBottom: 8 },
  err: { color: COLORS.rose, fontSize: 13, marginBottom: 8 },
  backBtn: { marginTop: 16, alignItems: 'center' },
  link: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
});

export default ForgotPasswordScreen;
