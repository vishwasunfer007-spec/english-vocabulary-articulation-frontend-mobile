import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, shadows, spacing } from '../styles/theme';

const AppCard = ({ children, style, inset = false, glass = false }) => (
  <View
    style={[
      styles.card,
      inset ? shadows.inset : glass ? shadows.glass : shadows.card,
      style,
    ]}
  >
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
});

export default AppCard;
