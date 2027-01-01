import React from 'react';
import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../styles/theme';

const AMBIENT_BG = require('../assets/images/auth-bg.png');

const ScreenContainer = ({
  children,
  scroll = true,
  style,
  contentStyle,
  edges = [],
}) => {
  const insets = useSafeAreaInsets();
  const safeBottom = Math.max(insets.bottom, 10) + 28;

  return (
    <ImageBackground
      source={AMBIENT_BG}
      resizeMode="cover"
      style={styles.bg}
      imageStyle={styles.bgImage}
    >
      <SafeAreaView style={[styles.safe, style]} edges={edges}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {scroll ? (
            <ScrollView
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: safeBottom },
                contentStyle,
              ]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.staticContent, { paddingBottom: safeBottom }, contentStyle]}>
              {children}
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    backgroundColor: colors.background,
  },
  bgImage: {
    opacity: 0.52,
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  staticContent: {
    flex: 1,
    padding: spacing.lg,
  },
});

export default ScreenContainer;
