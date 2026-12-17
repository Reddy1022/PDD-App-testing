import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

const SplashScreen = () => (
  <View style={styles.container}>
    <View style={styles.logoBox}>
      <Text style={styles.logoSymbol}>{'</>'}</Text>
    </View>
    <Text style={styles.title}>CodeConnect</Text>
    <Text style={styles.subtitle}>Real-Time Collaborative IDE</Text>
    <ActivityIndicator size="large" color={COLORS.primary} style={styles.spinner} />
    <Text style={styles.hint}>Connecting to production server...</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoSymbol: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '800',
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.primary,
    fontSize: 14,
    marginTop: 4,
    fontWeight: '600',
  },
  spinner: {
    marginTop: 32,
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 12,
  },
});

export default SplashScreen;
