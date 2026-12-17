import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import AppNavigator from './navigation/AppNavigator';
import { COLORS } from './theme/colors';

function ToastOverlay() {
  const { latestToast } = useSocket();
  if (!latestToast?.text) return null;
  const bg =
    latestToast.type === 'error'
      ? COLORS.rose
      : latestToast.type === 'success'
      ? COLORS.emerald
      : COLORS.primary;
  return (
    <View pointerEvents="none" style={styles.toastWrap}>
      <View style={[styles.toastBox, { backgroundColor: bg }]}>
        <Text style={styles.toastText}>{String(latestToast.text)}</Text>
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <AuthProvider>
        <SocketProvider>
          <View style={styles.root}>
            <AppNavigator />
            <ToastOverlay />
          </View>
        </SocketProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  toastWrap: {
    position: 'absolute',
    top: 46,
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
  },
  toastBox: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
