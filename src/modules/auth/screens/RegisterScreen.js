import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage, getDeviceTimezone } from '../../../utils/formatters';

const RegisterScreen = ({ navigation }) => {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (name.trim().length < 2 || !email.trim() || password.length < 8) {
      Alert.alert(
        'Check your details',
        'Enter your name (2+ characters), a valid email, and a password of at least 8 characters.'
      );
      return;
    }

    setLoading(true);
    try {
      await signUp({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        preferredLanguage: preferredLanguage.trim() || 'English',
        timezone: getDeviceTimezone(),
      });
    } catch (error) {
      Alert.alert('Registration failed', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Start a focused 10–15 minute daily English habit.</Text>
      </View>

      <AppCard>
        <AppInput
          label="Full Name"
          placeholder="Your name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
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
          placeholder="Minimum 8 characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <AppInput
          label="Preferred Explanation Language"
          placeholder="English, Hindi, Tamil..."
          value={preferredLanguage}
          onChangeText={setPreferredLanguage}
        />
        <AppButton
          title="Create Account"
          onPress={handleRegister}
          loading={loading}
          style={styles.cta}
        />
        <AppButton
          title="Already have an account? Sign In"
          variant="ghost"
          onPress={() => navigation.goBack()}
          style={styles.link}
        />
      </AppCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  cta: {
    marginTop: spacing.sm,
  },
  link: {
    marginTop: spacing.xs,
  },
});

export default RegisterScreen;
