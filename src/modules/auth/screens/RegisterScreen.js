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
import { extractErrorMessage, getDeviceTimezone } from '../../../utils/formatters';

const AUTH_BG = require('../../../assets/images/auth-bg.png');
const APP_LOGO = require('../../../../assets/applogo.png');

const LANGUAGES = ['English', 'Hindi', 'Tamil'];

const RegisterScreen = ({ navigation }) => {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [focusedField, setFocusedField] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setErrorMsg('');
    if (name.trim().length < 2) {
      setErrorMsg('Enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername && !/^[a-z0-9._-]{3,30}$/.test(cleanUsername)) {
      setErrorMsg('Username must be 3–30 chars (letters, numbers, ., _, -).');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        preferredLanguage,
        timezone: getDeviceTimezone(),
      };
      if (cleanUsername) payload.username = cleanUsername;
      await signUp(payload);
    } catch (error) {
      setErrorMsg(extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground source={AUTH_BG} resizeMode="cover" style={styles.bg}>
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.logoFrame}>
              <Image source={APP_LOGO} style={styles.logoImage} resizeMode="cover" />
            </View>
            <Text style={styles.title}>Start your free journey</Text>
            <Text style={styles.subtitle}>
              Create your account to build a 10–15 min daily English habit.
            </Text>
          </View>

          <View style={styles.formCard}>
            <View style={[styles.inputBox, focusedField === 'name' && styles.inputBoxFocused]}>
              <Ionicons
                name="person-outline"
                size={20}
                color={focusedField === 'name' ? colors.secondary : colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="Full name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={(val) => {
                  setName(val);
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
                autoComplete="name"
              />
            </View>

            <View style={[styles.inputBox, focusedField === 'username' && styles.inputBoxFocused]}>
              <Ionicons
                name="at-outline"
                size={20}
                color={focusedField === 'username' ? colors.primary : colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="Username (optional, e.g. kesav.m)"
                placeholderTextColor={colors.textMuted}
                value={username}
                onChangeText={(val) => {
                  setUsername(val.replace(/\s+/g, ''));
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={[styles.inputBox, focusedField === 'email' && styles.inputBoxFocused]}>
              <Ionicons
                name="mail-outline"
                size={20}
                color={focusedField === 'email' ? colors.secondary : colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={(val) => {
                  setEmail(val);
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            <View style={[styles.inputBox, focusedField === 'password' && styles.inputBoxFocused]}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={focusedField === 'password' ? colors.secondary : colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="Password (8+ characters)"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (errorMsg) setErrorMsg('');
                }}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={10}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            <Text style={styles.langLabel}>EXPLANATION LANGUAGE</Text>
            <View style={styles.langRow}>
              {LANGUAGES.map((lang) => {
                const active = preferredLanguage === lang;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => setPreferredLanguage(lang)}
                    style={[styles.langChip, active && styles.langChipActive]}
                  >
                    <Text style={[styles.langText, active && styles.langTextActive]}>{lang}</Text>
                  </Pressable>
                );
              })}
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <AppButton
              title="Create Account"
              onPress={handleRegister}
              loading={loading}
              style={styles.cta}
            />
            <AppButton
              title="I Already Have an Account"
              variant="outline"
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, backgroundColor: 'transparent' },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  logoFrame: {
    ...shadows.card,
    width: 84,
    height: 84,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  title: { ...typography.title, fontSize: 24, textAlign: 'center' },
  subtitle: {
    ...typography.body,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 280,
  },
  formCard: {
    ...shadows.card,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderRadius: radius.xl,
    padding: spacing.xl,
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
  langLabel: { ...typography.label, fontSize: 11, marginBottom: spacing.xs },
  langRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md },
  langChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.border,
  },
  langChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  langText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  langTextActive: { color: colors.primaryDark },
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
  errorText: { flex: 1, fontSize: 12, fontWeight: '700', color: colors.dangerDark },
  cta: { marginTop: spacing.xs },
  backBtn: { marginTop: spacing.sm },
});

export default RegisterScreen;
