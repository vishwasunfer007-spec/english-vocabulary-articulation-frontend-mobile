import React, { useState } from 'react';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../../components/AppButton';
import { useAuth } from '../../../context/AuthContext';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const AUTH_BG = require('../../../assets/images/auth-bg.png');
const APP_LOGO = require('../../../../assets/applogo.png');

const FEATURE_PILLS = [
  { icon: 'flame', label: 'Daily Streaks', color: colors.streak, bg: colors.streakLight },
  { icon: 'mic', label: '1-to-1 Speak', color: colors.secondaryDark, bg: colors.secondaryLight },
  { icon: 'trophy', label: '30-Day Path', color: colors.primaryDark, bg: colors.primaryLight },
];

const LoginScreen = ({ navigation }) => {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setErrorMsg('');
    if (!identifier.trim() || !password) {
      setErrorMsg('Please enter your email or username and password.');
      return;
    }

    setLoading(true);
    try {
      await signIn({ identifier: identifier.trim().toLowerCase(), password });
    } catch (error) {
      if (!error?.response) {
        setErrorMsg('Unable to connect right now. Please check your internet connection and try again.');
      } else {
        setErrorMsg(extractErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground source={AUTH_BG} resizeMode="cover" style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Logo Hero */}
          <View style={styles.hero}>
            <View style={styles.logoFrame}>
              <Image source={APP_LOGO} style={styles.logoImage} resizeMode="cover" />
            </View>

            <Text style={styles.brand}>English Vocabulary & Articulation</Text>
            <Text style={styles.tagline}>
              Build vocabulary & speak clearly in just 10–15 minutes a day.
            </Text>

            <View style={styles.pillRow}>
              {FEATURE_PILLS.map((pill) => (
                <View key={pill.label} style={[styles.featurePill, { backgroundColor: pill.bg }]}>
                  <Ionicons name={pill.icon} size={13} color={pill.color} />
                  <Text style={[styles.featureText, { color: pill.color }]}>{pill.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Login Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Welcome back!</Text>

            <View
              style={[
                styles.inputBox,
                focusedField === 'identifier' && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="person-circle-outline"
                size={21}
                color={focusedField === 'identifier' ? colors.primary : colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="Email or username"
                placeholderTextColor={colors.textMuted}
                value={identifier}
                onChangeText={(val) => {
                  setIdentifier(val);
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => setFocusedField('identifier')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                returnKeyType="next"
              />
            </View>

            <View
              style={[
                styles.inputBox,
                focusedField === 'password' && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={focusedField === 'password' ? colors.secondary : colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                secureTextEntry={!showPassword}
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={10}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <AppButton
              title="Log In"
              onPress={handleLogin}
              loading={loading}
              style={styles.loginBtn}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <AppButton
              title="Create Free Account"
              variant="outline"
              onPress={() => navigation.navigate('Register')}
              style={styles.createBtn}
            />
          </View>

          <View style={styles.footer}>
            <Ionicons name="shield-checkmark-outline" size={13} color={colors.textMuted} />
            <Text style={styles.footerText}>English Vocabulary & Articulation</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  bg: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  logoFrame: {
    ...shadows.card,
    width: 110,
    height: 110,
    borderRadius: 30,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brand: {
    ...typography.display,
    fontSize: 27,
    textAlign: 'center',
    color: colors.text,
  },
  tagline: {
    ...typography.body,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    maxWidth: 290,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  featureText: {
    fontSize: 11,
    fontWeight: '800',
  },
  formCard: {
    ...shadows.card,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  formTitle: {
    ...typography.heading,
    fontSize: 19,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  inputBox: {
    ...shadows.inset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 54,
    marginBottom: spacing.md,
  },
  inputBoxFocused: {
    borderColor: colors.primary,
    borderTopColor: colors.primary,
    borderLeftColor: colors.primary,
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerLight,
    borderWidth: 2,
    borderColor: colors.danger,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.dangerDark,
  },
  loginBtn: {
    marginTop: spacing.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
  },
  dividerText: {
    ...typography.label,
    fontSize: 11,
    color: colors.textMuted,
  },
  createBtn: {
    ...shadows.raisedSm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.xl,
  },
  footerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
});

export default LoginScreen;
