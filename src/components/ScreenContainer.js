import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../styles/theme';

const ScreenContainer = ({ children, scroll = true, style, contentStyle }) => (
  <SafeAreaView style={[styles.safe, style]}>
    {scroll ? (
      <ScrollView
        contentContainerStyle={[styles.scrollContent, contentStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    ) : (
      <View style={[styles.staticContent, contentStyle]}>{children}</View>
    )}
  </SafeAreaView>
);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  staticContent: {
    flex: 1,
    padding: spacing.lg,
  },
});

export default ScreenContainer;
