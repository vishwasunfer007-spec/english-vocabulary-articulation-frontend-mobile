import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../styles/theme';

const AppCard = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
  },
});

export default AppCard;
