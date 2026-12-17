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
import { PrimaryButton } from '../components/CommonUI';
import { COLORS } from '../theme/colors';

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Full name, email, and password are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await register({ name, username, email, password });
    } catch (err) {
      const parsed = classifyApiError(err, 'Registration failed.');
      setError(parsed.message);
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
        <View style={styles.card}>
          <Text style={styles.heading}>Create Developer Account</Text>
          <Text style={styles.subtext}>Join CodeConnect and collaborate across Web & Android.</Text>

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorMsg}>{error}</Text>
            </View>
          )}

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Alex Johnson"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Username (optional)</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            placeholder="alex_dev"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="alex@university.edu"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="At least 6 characters"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
          />

          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            placeholder="Re-enter password"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
          />

          <PrimaryButton
            title="Create Account"
            onPress={handleRegister}
            loading={submitting}
            style={styles.submitBtn}
          />

          <View style={styles.footerRow}>
            <Text style={styles.footerMuted}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 20,
  },
  heading: { color: COLORS.text, fontSize: 22, fontWeight: '800' },
  subtext: { color: COLORS.textMuted, fontSize: 13, marginTop: 4, marginBottom: 14 },
  errorBox: {
    backgroundColor: COLORS.roseSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.45)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errorMsg: { color: COLORS.text, fontSize: 12 },
  label: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600', marginBottom: 5, marginTop: 10 },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 14,
  },
  submitBtn: { marginTop: 20 },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  footerMuted: { color: COLORS.textMuted, fontSize: 13 },
  linkText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
});

export default RegisterScreen;
