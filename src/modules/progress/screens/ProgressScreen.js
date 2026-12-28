import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import LoadingView from '../../../components/LoadingView';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../../context/AuthContext';
import {
  fetchIntegrationStatus,
  fetchProgressHistory,
  fetchProgressSummary,
  fetchSubscriptionPlans,
  submitPilotFeedback,
} from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import {
  capitalize,
  extractErrorMessage,
  formatGoalLabel,
  formatUserGroupLabel,
} from '../../../utils/formatters';

const TARGETS = [5, 10, 15];
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const USER_GROUPS = ['student', 'job_seeker', 'working_professional', 'general'];
const GOALS = ['everyday', 'interviews', 'workplace', 'exams', 'fluency'];
const LANGUAGES = ['English', 'Hindi', 'Tamil'];

const CHART_METRICS = [
  { key: 'words', label: 'Words', color: colors.secondary },
  { key: 'minutes', label: 'Minutes', color: colors.primary },
  { key: 'activities', label: 'Activities', color: colors.accent },
];

const getMetricValue = (day, metricKey) => {
  if (metricKey === 'minutes') return day.minutesSpent || 0;
  if (metricKey === 'activities') {
    return (
      (day.flashcardsReviewed || 0) +
      (day.articulationCompleted || 0) +
      (day.quizCompleted || 0) +
      (day.speakingCompleted || 0)
    );
  }
  return day.wordsLearned || 0;
};

const getShortWeekday = (dateStr) => {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    });
  } catch {
    return dateStr.slice(5);
  }
};

const ProgressScreen = ({ navigation }) => {
  const { user, saveProfile, signOut } = useAuth();
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [integrations, setIntegrations] = useState(null);
  const [plans, setPlans] = useState([]);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [chartMetric, setChartMetric] = useState('words');
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState({});

  const load = useCallback(async () => {
    try {
      const [summaryData, historyData, statusData, planData] = await Promise.all([
        fetchProgressSummary(),
        fetchProgressHistory(7),
        fetchIntegrationStatus().catch(() => null),
        fetchSubscriptionPlans().catch(() => []),
      ]);
      setSummary(summaryData);
      setHistory(historyData);
      if (statusData) setIntegrations(statusData);
      if (Array.isArray(planData)) setPlans(planData);
    } catch {
      // Keep previous state on transient network failure.
    } finally {
      setLoading(false);
    }
  }, []);

  const openEditProfile = () => {
    setDraftProfile({
      name: user?.name || '',
      userGroup: user?.userGroup || 'student',
      learningGoal: user?.learningGoal || 'everyday',
      dailyWordTarget: user?.dailyWordTarget || 10,
      learningLevel: user?.learningLevel || 'beginner',
      preferredLanguage: user?.preferredLanguage || 'English',
      timezone: user?.timezone || 'UTC',
    });
    setIsEditingProfile(true);
  };

  const handleSaveProfileForm = async () => {
    if (!draftProfile.name || draftProfile.name.trim().length < 2) {
      Alert.alert('Invalid name', 'Please enter your name (at least 2 characters).');
      return;
    }
    setSavingPrefs(true);
    try {
      await saveProfile({
        name: draftProfile.name.trim(),
        userGroup: draftProfile.userGroup,
        learningGoal: draftProfile.learningGoal,
        dailyWordTarget: draftProfile.dailyWordTarget,
        learningLevel: draftProfile.learningLevel,
        preferredLanguage: draftProfile.preferredLanguage,
        timezone: (draftProfile.timezone || 'UTC').trim(),
      });
      setIsEditingProfile(false);
      await load();
      Alert.alert('Profile updated', 'Your changes have been saved.');
    } catch (error) {
      Alert.alert('Could not update profile', extractErrorMessage(error));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleUpdatePreference = async (updates) => {
    setSavingPrefs(true);
    try {
      await saveProfile(updates);
      await load();
    } catch (error) {
      Alert.alert('Could not update profile', extractErrorMessage(error));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSendFeedback = async () => {
    if (feedbackText.trim().length < 3) {
      Alert.alert('Share a quick note', 'Please write at least 3 characters of feedback.');
      return;
    }
    setSendingFeedback(true);
    try {
      await submitPilotFeedback({
        rating: feedbackRating,
        category: 'general',
        message: feedbackText.trim(),
        appVersion: '1.0.0',
      });
      setFeedbackText('');
      Alert.alert('Thank you!', 'Your pilot feedback has been sent to the team.');
    } catch (error) {
      Alert.alert('Could not send feedback', extractErrorMessage(error));
    } finally {
      setSendingFeedback(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return <LoadingView message="Loading your progress..." />;

  const activeMetric = CHART_METRICS.find((m) => m.key === chartMetric) || CHART_METRICS[0];
  const metricValues = history.map((day) => getMetricValue(day, chartMetric));
  const defaultCap = chartMetric === 'minutes' ? 15 : chartMetric === 'activities' ? 5 : user?.dailyWordTarget || 10;
  const maxVal = Math.max(1, ...metricValues, defaultCap);

  const badges = summary?.allBadges?.length ? summary.allBadges : summary?.achievements || [];
  const earnedCount = badges.filter((b) => b.earned !== false).length;

  return (
    <ScreenContainer>
      <Text style={styles.title}>Progress & Motivation</Text>

      <View style={styles.streakRow}>
        <AppCard style={styles.streakCard}>
          <Ionicons name="flame" size={24} color={colors.accent} />
          <Text style={styles.bigNum}>{summary?.streak?.currentStreak || 0}</Text>
          <Text style={styles.caption}>Current Streak</Text>
        </AppCard>
        <AppCard style={styles.streakCard}>
          <Ionicons name="trophy" size={24} color={colors.primary} />
          <Text style={[styles.bigNum, { color: colors.primary }]}>
            {summary?.streak?.longestStreak || 0}
          </Text>
          <Text style={styles.caption}>Best Streak</Text>
        </AppCard>
        <AppCard style={styles.streakCard}>
          <Ionicons name="time" size={24} color={colors.secondary} />
          <Text style={[styles.bigNum, { color: colors.secondary }]}>
            {summary?.totals?.totalMinutes || 0}
          </Text>
          <Text style={styles.caption}>Total Min</Text>
        </AppCard>
      </View>

      <AppCard style={styles.card}>
        <View style={styles.chartHeader}>
          <Text style={styles.sectionTitle}>Last 7 Days</Text>
          <View style={styles.metricTabs}>
            {CHART_METRICS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setChartMetric(m.key)}
                style={[styles.metricTab, chartMetric === m.key && styles.metricTabActive]}
              >
                <Text
                  style={[
                    styles.metricTabText,
                    chartMetric === m.key && styles.metricTabTextActive,
                  ]}
                >
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.chart}>
          {history.map((day) => {
            const val = getMetricValue(day, chartMetric);
            const barHeight = Math.max(val > 0 ? 12 : 4, Math.round((val / maxVal) * 84));
            return (
              <View key={day.date} style={styles.barColumn}>
                <Text style={styles.barValue}>{val}</Text>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      backgroundColor: val > 0 ? activeMetric.color : colors.surfaceAlt,
                    },
                  ]}
                />
                <Text style={styles.barLabel}>{getShortWeekday(day.date)}</Text>
              </View>
            );
          })}
        </View>
      </AppCard>

      <Pressable onPress={() => navigation.navigate('Challenge')}>
        <AppCard style={styles.challengeBanner}>
          <View style={styles.bannerText}>
            <Text style={styles.bannerLabel}>WEEKLY & 30-DAY CHALLENGES</Text>
            <Text style={styles.bannerTitle}>Keep your momentum alive</Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={28} color={colors.textOnPrimary} />
        </AppCard>
      </Pressable>

      <AppCard style={styles.card}>
        <View style={styles.chartHeader}>
          <Text style={styles.sectionTitle}>Badges</Text>
          <Text style={styles.badgeCounter}>
            {earnedCount} / {badges.length} unlocked
          </Text>
        </View>
        {badges.length > 0 ? (
          <View style={styles.badgeGrid}>
            {badges.map((badge) => {
              const earned = badge.earned !== false;
              return (
                <View
                  key={badge.code}
                  style={[styles.badgeTile, earned ? styles.badgeTileEarned : styles.badgeTileLocked]}
                >
                  <Ionicons
                    name={earned ? 'ribbon' : 'lock-closed-outline'}
                    size={22}
                    color={earned ? colors.accent : colors.textMuted}
                  />
                  <Text style={[styles.badgeTitle, !earned && styles.badgeLocked]}>
                    {badge.title}
                  </Text>
                  <Text style={styles.badgeDesc} numberOfLines={2}>
                    {earned ? badge.description : badge.criteria || badge.description}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.caption}>Keep learning to unlock your first badge!</Text>
        )}
      </AppCard>

      <AppCard style={styles.card}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(user?.name || 'L').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
          <Pressable
            onPress={() => (isEditingProfile ? setIsEditingProfile(false) : openEditProfile())}
            style={styles.editBtn}
            accessibilityLabel="Edit profile"
          >
            <Ionicons
              name={isEditingProfile ? 'close' : 'create-outline'}
              size={18}
              color={colors.secondaryDark}
            />
            <Text style={styles.editBtnText}>{isEditingProfile ? 'Close' : 'Edit'}</Text>
          </Pressable>
        </View>

        <Text style={styles.meta}>
          {formatUserGroupLabel(user?.userGroup)} • {formatGoalLabel(user?.learningGoal)} •{' '}
          {capitalize(user?.learningLevel || 'beginner')} • {user?.dailyWordTarget || 10} words/day
          • Today: {summary?.today?.minutesSpent || 0} / {summary?.dailyMinutesGoal || 15} min
        </Text>

        {isEditingProfile ? (
          <View style={styles.editForm}>
            <AppInput
              label="Full Name"
              value={draftProfile.name}
              onChangeText={(val) => setDraftProfile((prev) => ({ ...prev, name: val }))}
              placeholder="Your full name"
            />

            <Text style={styles.prefLabel}>LEARNER PROFILE</Text>
            <View style={styles.chipRow}>
              {USER_GROUPS.map((group) => {
                const active = draftProfile.userGroup === group;
                return (
                  <Pressable
                    key={group}
                    onPress={() => setDraftProfile((prev) => ({ ...prev, userGroup: group }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {formatUserGroupLabel(group)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.prefLabel}>LEARNING GOAL</Text>
            <View style={styles.chipRow}>
              {GOALS.map((goal) => {
                const active = draftProfile.learningGoal === goal;
                return (
                  <Pressable
                    key={goal}
                    onPress={() => setDraftProfile((prev) => ({ ...prev, learningGoal: goal }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {formatGoalLabel(goal)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.prefLabel}>DAILY TARGET</Text>
            <View style={styles.chipRow}>
              {TARGETS.map((count) => {
                const active = draftProfile.dailyWordTarget === count;
                return (
                  <Pressable
                    key={count}
                    onPress={() => setDraftProfile((prev) => ({ ...prev, dailyWordTarget: count }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {count}/day
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.prefLabel}>LEARNING LEVEL</Text>
            <View style={styles.chipRow}>
              {LEVELS.map((lvl) => {
                const active = draftProfile.learningLevel === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setDraftProfile((prev) => ({ ...prev, learningLevel: lvl }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {capitalize(lvl)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.prefLabel}>EXPLANATION LANGUAGE</Text>
            <View style={styles.chipRow}>
              {LANGUAGES.map((lang) => {
                const active = draftProfile.preferredLanguage === lang;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => setDraftProfile((prev) => ({ ...prev, preferredLanguage: lang }))}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{lang}</Text>
                  </Pressable>
                );
              })}
            </View>

            <AppInput
              label="Timezone"
              value={draftProfile.timezone}
              onChangeText={(val) => setDraftProfile((prev) => ({ ...prev, timezone: val }))}
              placeholder="Asia/Kolkata"
              style={{ marginTop: spacing.md }}
            />

            <View style={styles.formActions}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setIsEditingProfile(false)}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Save Changes"
                loading={savingPrefs}
                onPress={handleSaveProfileForm}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <View>
            <Text style={styles.prefLabel}>QUICK DAILY TARGET</Text>
            <View style={styles.chipRow}>
              {TARGETS.map((count) => {
                const active = (user?.dailyWordTarget || 10) === count;
                return (
                  <Pressable
                    key={count}
                    disabled={savingPrefs}
                    onPress={() => handleUpdatePreference({ dailyWordTarget: count })}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {count}/day
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </AppCard>

      {integrations ? (
        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Connected Tech & APIs</Text>
          <View style={styles.statusRow}>
            <Text style={styles.caption}>MongoDB Atlas</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.stack?.database === 'connected' ? styles.statusOn : styles.statusWait,
              ]}
            >
              {integrations.stack?.database}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.caption}>OpenAI (Feedback / Role-Play)</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.openaiFeedback === 'configured'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.openaiFeedback === 'configured' ? 'live' : 'fallback'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.caption}>Sarvam AI (Text-to-Speech)</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.sarvamTts === 'configured'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.sarvamTts === 'configured' ? 'live' : 'device TTS'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.caption}>Google STT (Speech-to-Text)</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.googleStt === 'configured'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.googleStt === 'configured' ? 'live' : 'add key'}
            </Text>
          </View>
        </AppCard>
      ) : null}

      {plans.length > 0 ? (
        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Plans & Pilot Access</Text>
          {plans.map((plan) => (
            <View
              key={plan.id}
              style={[styles.planBox, plan.active ? styles.planActive : styles.planSoon]}
            >
              <View style={styles.chartHeader}>
                <Text style={styles.badgeTitle}>{plan.name}</Text>
                <Text style={[styles.statusBadge, plan.active ? styles.statusOn : styles.statusWait]}>
                  {plan.active ? 'CURRENT' : 'COMING SOON'}
                </Text>
              </View>
              <Text style={styles.caption}>{plan.priceLabel}</Text>
              {plan.features?.slice(0, 3).map((feat, idx) => (
                <Text key={idx} style={styles.planFeature}>
                  • {feat}
                </Text>
              ))}
            </View>
          ))}
        </AppCard>
      ) : null}

      <AppCard style={styles.card}>
        <Text style={styles.sectionTitle}>Pilot Feedback (50–100 User Beta)</Text>
        <Text style={styles.caption}>Help us improve before our public launch!</Text>
        <View style={styles.ratingRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable
              key={star}
              onPress={() => setFeedbackRating(star)}
              style={styles.starBtn}
            >
              <Ionicons
                name={star <= feedbackRating ? 'star' : 'star-outline'}
                size={24}
                color={star <= feedbackRating ? colors.accent : colors.textMuted}
              />
            </Pressable>
          ))}
        </View>
        <AppInput
          placeholder="What did you like or what should we improve?"
          value={feedbackText}
          onChangeText={setFeedbackText}
          multiline
          inputStyle={styles.feedbackInput}
        />
        <AppButton
          title="Send Pilot Feedback"
          variant="secondary"
          loading={sendingFeedback}
          onPress={handleSendFeedback}
        />
      </AppCard>

      <AppButton title="Sign Out" variant="outline" onPress={signOut} />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: { ...typography.title, marginBottom: spacing.md },
  card: { marginBottom: spacing.md },
  streakRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  streakCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xs },
  bigNum: { fontSize: 26, fontWeight: '700', color: colors.accent, marginTop: 2 },
  caption: { ...typography.caption, fontSize: 12 },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: { ...typography.heading },
  metricTabs: { flexDirection: 'row', gap: 4 },
  metricTab: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  metricTabActive: { backgroundColor: colors.primary },
  metricTabText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  metricTabTextActive: { color: colors.textOnPrimary },
  chart: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 124 },
  barColumn: { alignItems: 'center', gap: 4 },
  barValue: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  bar: { width: 24, borderRadius: radius.sm },
  barLabel: { fontSize: 10, color: colors.textMuted },
  challengeBanner: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  bannerText: { flex: 1 },
  bannerLabel: { ...typography.label, fontSize: 10, color: '#CBD5E1' },
  bannerTitle: { ...typography.heading, color: colors.textOnPrimary, marginTop: 2 },
  badgeCounter: { ...typography.caption, color: colors.secondary, fontWeight: '700' },
  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  badgeTile: {
    width: '48.5%',
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    alignItems: 'flex-start',
    gap: 4,
  },
  badgeTileEarned: { backgroundColor: colors.accentLight, borderColor: '#FDE68A' },
  badgeTileLocked: { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
  badgeTitle: { ...typography.subheading, fontSize: 13, color: colors.text },
  badgeLocked: { color: colors.textMuted },
  badgeDesc: { ...typography.caption, fontSize: 11 },
  name: { ...typography.heading },
  email: { ...typography.caption, marginTop: 2 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    borderBottomWidth: 3,
    borderBottomColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.textOnPrimary },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.secondaryLight,
    borderWidth: 2,
    borderColor: colors.secondary,
  },
  editBtnText: { fontSize: 12, fontWeight: '800', color: colors.secondaryDark },
  editForm: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 2,
    borderTopColor: colors.border,
  },
  formActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  meta: { ...typography.caption, marginTop: spacing.sm, color: colors.primaryDark, fontWeight: '600' },
  prefLabel: { ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    textTransform: 'uppercase',
  },
  statusOn: { backgroundColor: colors.successLight, color: colors.success },
  statusWait: { backgroundColor: colors.accentLight, color: '#92400E' },
  planBox: {
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  planActive: { backgroundColor: colors.successLight, borderColor: '#BBF7D0' },
  planSoon: { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
  planFeature: { ...typography.caption, color: colors.text, marginTop: 2 },
  ratingRow: { flexDirection: 'row', gap: spacing.xs, marginVertical: spacing.sm },
  starBtn: { padding: 4 },
  feedbackInput: { minHeight: 72, textAlignVertical: 'top' },
});

export default ProgressScreen;
