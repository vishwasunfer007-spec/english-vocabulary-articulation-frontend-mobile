import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../../context/AuthContext';
import { API_BASE_URL } from '../../../services/api';
import { colors, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const LoginScreen = ({ navigation }) => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing details', 'Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      await signIn({ email: email.trim().toLowerCase(), password });
    } catch (error) {
      const hint = !error?.response
        ? `\n\nCould not reach backend at:\n${API_BASE_URL}`
        : '';
      Alert.alert('Sign in failed', `${extractErrorMessage(error)}${hint}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer contentStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.badge}>ENGLISH ARTICULATION</Text>
        <Text style={styles.title}>Speak with clarity every day.</Text>
        <Text style={styles.subtitle}>
          Build your vocabulary, practise pronunciation, and track your 30-day progress.
        </Text>
      </View>

      <AppCard>
        <Text style={styles.cardTitle}>Sign In</Text>
        <AppInput
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <AppInput
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
        />
        <AppButton title="Sign In" onPress={handleLogin} loading={loading} style={styles.cta} />
        <AppButton
          title="Create a new account"
          variant="ghost"
          onPress={() => navigation.navigate('Register')}
          style={styles.link}
        />
      </AppCard>

      <Text style={styles.apiNote}>API: {API_BASE_URL}</Text>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  hero: {
    marginBottom: spacing.xxl,
  },
  badge: {
    ...typography.label,
    color: colors.secondary,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.display,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  cardTitle: {
    ...typography.heading,
    marginBottom: spacing.lg,
  },
  cta: {
    marginTop: spacing.sm,
  },
  link: {
    marginTop: spacing.xs,
  },
  apiNote: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});

export default LoginScreen;
