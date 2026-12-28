import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing } from '../styles/theme';

const AppButton = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
}) => {
  const isDisabled = disabled || loading;

  const variantStyle =
    variant === 'secondary'
      ? styles.secondary
      : variant === 'outline'
        ? styles.outline
        : variant === 'ghost'
          ? styles.ghost
          : variant === 'danger'
            ? styles.danger
            : styles.primary;

  const labelStyle =
    variant === 'outline'
      ? styles.textOutline
      : variant === 'ghost'
        ? styles.textGhost
        : styles.textLight;

  const isFlat = variant === 'ghost';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      style={({ pressed }) => [
        styles.base,
        variantStyle,
        isDisabled && styles.disabled,
        pressed && !isDisabled && !isFlat && styles.pressed3d,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={
            variant === 'outline' || variant === 'ghost'
              ? colors.secondary
              : colors.textOnPrimary
          }
        />
      ) : (
        <Text style={[styles.text, labelStyle, textStyle]}>{title}</Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: colors.primaryDark,
  },
  secondary: {
    backgroundColor: colors.secondary,
    borderBottomWidth: 4,
    borderBottomColor: colors.secondaryDark,
  },
  outline: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
  },
  ghost: {
    backgroundColor: 'transparent',
    minHeight: 40,
  },
  danger: {
    backgroundColor: colors.danger,
    borderBottomWidth: 4,
    borderBottomColor: colors.dangerDark,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed3d: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  text: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  textLight: {
    color: colors.textOnPrimary,
  },
  textOutline: {
    color: colors.secondary,
  },
  textGhost: {
    color: colors.secondary,
  },
});

export default AppButton;
