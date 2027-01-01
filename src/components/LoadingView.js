import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../styles/theme';

const APP_LOGO = require('../../assets/applogo.png');

const LoadingView = ({ message = 'Loading...', showBrand = true }) => (
  <View style={styles.container}>
    {showBrand ? (
      <View style={styles.brandWrap}>
        <View style={styles.logoFrame}>
          <Image source={APP_LOGO} style={styles.logo} resizeMode="cover" />
        </View>
        <Text style={styles.brandName}>English Vocabulary & Articulation</Text>
      </View>
    ) : null}
    <ActivityIndicator size="large" color={colors.primary} style={styles.spinner} />
    <Text style={styles.text}>{message}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  brandWrap: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoFrame: {
    ...shadows.card,
    width: 84,
    height: 84,
    borderRadius: 24,
    padding: 4,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  brandName: {
    ...typography.heading,
    fontSize: 17,
    color: colors.text,
    textAlign: 'center',
  },
  spinner: {
    marginTop: spacing.xs,
  },
  text: {
    ...typography.caption,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});

export default LoadingView;
