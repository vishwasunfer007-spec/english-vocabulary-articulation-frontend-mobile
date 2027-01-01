import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../styles/theme';

const AppInput = ({ label, error, style, inputStyle, ...props }) => (
  <View style={[styles.container, style]}>
    {label ? <Text style={styles.label}>{label}</Text> : null}
    <TextInput
      placeholderTextColor={colors.textMuted}
      style={[styles.input, error && styles.inputError, inputStyle]}
      {...props}
    />
    {error ? <Text style={styles.error}>{error}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
    marginLeft: 2,
  },
  input: {
    ...shadows.inset,
    minHeight: 50,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    fontWeight: '500',
    color: colors.text,
  },
  inputError: {
    borderColor: colors.danger,
    borderTopColor: colors.danger,
    borderLeftColor: colors.danger,
  },
  error: {
    marginTop: spacing.xs,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
});

export default AppInput;
