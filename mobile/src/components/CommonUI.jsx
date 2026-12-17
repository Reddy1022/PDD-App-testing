import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../theme/colors';

export const PrimaryButton = ({ title, onPress, loading = false, disabled = false, style }) => (
  <TouchableOpacity
    activeOpacity={0.85}
    disabled={disabled || loading}
    onPress={onPress}
    style={[styles.primaryBtn, (disabled || loading) && styles.btnDisabled, style]}
  >
    {loading ? (
      <ActivityIndicator color={COLORS.white} size="small" />
    ) : (
      <Text style={styles.primaryBtnText}>{title}</Text>
    )}
  </TouchableOpacity>
);

export const SecondaryButton = ({ title, onPress, disabled = false, style, textStyle }) => (
  <TouchableOpacity
    activeOpacity={0.8}
    disabled={disabled}
    onPress={onPress}
    style={[styles.secondaryBtn, disabled && styles.btnDisabled, style]}
  >
    <Text style={[styles.secondaryBtnText, textStyle]}>{title}</Text>
  </TouchableOpacity>
);

export const UserAvatar = ({ name = 'U', size = 38, online }) => {
  const initials = String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: Math.max(12, size * 0.36) }]}>{initials}</Text>
      {typeof online === 'boolean' && (
        <View
          style={[
            styles.onlineDot,
            { backgroundColor: online ? COLORS.emerald : COLORS.textDim },
          ]}
        />
      )}
    </View>
  );
};

export const ConnectionChip = ({ connected, label }) => (
  <View
    style={[
      styles.connChip,
      {
        backgroundColor: connected ? COLORS.emeraldSoft : COLORS.amberSoft,
        borderColor: connected ? 'rgba(34,197,94,0.4)' : 'rgba(245,158,11,0.4)',
      },
    ]}
  >
    <View
      style={[
        styles.connDot,
        { backgroundColor: connected ? COLORS.emerald : COLORS.amber },
      ]}
    />
    <Text style={[styles.connText, { color: connected ? COLORS.emerald : COLORS.amber }]}>
      {label || (connected ? 'Live Sync' : 'Reconnecting...')}
    </Text>
  </View>
);

export const LangBadge = ({ label, color = COLORS.primary }) => (
  <View style={[styles.badge, { borderColor: color }]}>
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
  },
  secondaryBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 14,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  avatar: {
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.bg,
  },
  connChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  connDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  connText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
