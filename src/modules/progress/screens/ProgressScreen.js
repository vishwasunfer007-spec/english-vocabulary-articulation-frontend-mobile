import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../../context/AuthContext';
import {
  fetchChallenges,
  fetchIntegrationStatus,
  fetchProgressHistory,
  fetchProgressSummary,
  fetchSubscriptionPlans,
  submitPilotFeedback,
} from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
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
  { key: 'activities', label: 'Tasks', color: colors.accent },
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
  const [weeklyChallenge, setWeeklyChallenge] = useState(null);
  const [integrations, setIntegrations] = useState(null);
  const [plans, setPlans] = useState([]);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [chartMetric, setChartMetric] = useState('words');
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState({});

  const load = useCallback(async () => {
    try {
      const [summaryData, historyData, challengesData, statusData, planData] = await Promise.all([
        fetchProgressSummary(),
        fetchProgressHistory(7),
        fetchChallenges().catch(() => []),
        fetchIntegrationStatus().catch(() => null),
        fetchSubscriptionPlans().catch(() => []),
      ]);
      setSummary(summaryData);
      setHistory(historyData);
      if (Array.isArray(challengesData) && challengesData.length > 0) {
        const weekly =
          challengesData.find((c) => c.durationDays === 7) || challengesData[0];
        setWeeklyChallenge(weekly);
      }
      if (statusData) setIntegrations(statusData);
      if (Array.isArray(planData)) setPlans(planData);
    } catch {
      // Keep previous state on transient network failure.
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRefreshIntegrations = async () => {
    setRefreshingStatus(true);
    try {
      const statusData = await fetchIntegrationStatus();
      setIntegrations(statusData);
    } catch (error) {
      Alert.alert('Status check failed', extractErrorMessage(error));
    } finally {
      setRefreshingStatus(false);
    }
  };

  const openEditProfile = () => {
    setDraftProfile({
      name: user?.name || '',
      username: user?.username || '',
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
      const payload = {
        name: draftProfile.name.trim(),
        userGroup: draftProfile.userGroup,
        learningGoal: draftProfile.learningGoal,
        dailyWordTarget: draftProfile.dailyWordTarget,
        learningLevel: draftProfile.learningLevel,
        preferredLanguage: draftProfile.preferredLanguage,
        timezone: (draftProfile.timezone || 'UTC').trim(),
      };
      if (draftProfile.username && draftProfile.username.trim()) {
        payload.username = draftProfile.username.trim().toLowerCase();
      }
      await saveProfile(payload);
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

  if (loading) return <LoadingView message="Loading your motivation hub..." />;

  const activeMetric = CHART_METRICS.find((m) => m.key === chartMetric) || CHART_METRICS[0];
  const metricValues = history.map((day) => getMetricValue(day, chartMetric));
  const sevenDayTotal = metricValues.reduce((sum, v) => sum + v, 0);
  const defaultCap =
    chartMetric === 'minutes'
      ? 15
      : chartMetric === 'activities'
        ? 5
        : user?.dailyWordTarget || 10;
  const maxVal = Math.max(1, ...metricValues, defaultCap);

  const badges = summary?.allBadges?.length ? summary.allBadges : summary?.achievements || [];
  const earnedCount = badges.filter((b) => b.earned !== false).length;

  const weeklyDone = weeklyChallenge?.userProgress?.completedDays?.length || 0;
  const weeklyDuration = weeklyChallenge?.durationDays || 7;
  const weeklyRatio = weeklyDone / Math.max(1, weeklyDuration);

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>MOTIVATION HUB</Text>
          <Text style={styles.title}>Streaks, Charts & Badges</Text>
        </View>
        <Pressable onPress={load} style={styles.refreshBtn} accessibilityLabel="Refresh progress">
          <Ionicons name="refresh" size={18} color={colors.primary} />
        </Pressable>
      </View>

      {/* 2x2 KPI Glass Grid */}
      <View style={styles.kpiGrid}>
        <AppCard glass style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: colors.streakLight }]}>
            <Ionicons name="flame" size={20} color={colors.streak} />
          </View>
          <Text style={[styles.bigNum, { color: colors.streakDark }]}>
            {summary?.streak?.currentStreak || 0}
          </Text>
          <Text style={styles.caption}>Current Streak</Text>
        </AppCard>
        <AppCard glass style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="trophy" size={20} color={colors.primary} />
          </View>
          <Text style={[styles.bigNum, { color: colors.primary }]}>
            {summary?.streak?.longestStreak || 0}
          </Text>
          <Text style={styles.caption}>Best Streak</Text>
        </AppCard>
        <AppCard glass style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: colors.secondaryLight }]}>
            <Ionicons name="time" size={20} color={colors.secondaryDark} />
          </View>
          <Text style={[styles.bigNum, { color: colors.secondaryDark }]}>
            {summary?.totals?.totalMinutes || 0}
          </Text>
          <Text style={styles.caption}>Total Minutes</Text>
        </AppCard>
        <AppCard glass style={styles.kpiCard}>
          <View style={[styles.kpiIconWrap, { backgroundColor: colors.purpleLight }]}>
            <Ionicons name="calendar" size={20} color={colors.purple} />
          </View>
          <Text style={[styles.bigNum, { color: colors.purple }]}>
            {summary?.totals?.activeDays || 0}
          </Text>
          <Text style={styles.caption}>Active Days</Text>
        </AppCard>
      </View>

      {/* Weekly Challenge Hero Card */}
      <Pressable onPress={() => navigation.navigate('Challenge')}>
        <AppCard style={styles.challengeBanner}>
          <View style={styles.challengeTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerLabel}>
                {weeklyChallenge?.durationDays === 7
                  ? 'WEEKLY CHALLENGE'
                  : 'WEEKLY & 30-DAY CHALLENGES'}
              </Text>
              <Text style={styles.bannerTitle}>
                {weeklyChallenge?.title || 'Keep your momentum alive'}
              </Text>
            </View>
            <View style={styles.challengePill}>
              <Text style={styles.challengePillText}>
                {weeklyChallenge ? `${weeklyDone}/${weeklyDuration}` : 'View'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.primaryDark} />
            </View>
          </View>
          {weeklyChallenge ? (
            <View style={{ marginTop: spacing.md }}>
              <ProgressBar
                progress={weeklyRatio}
                color={colors.accent}
                trackColor="rgba(255,255,255,0.28)"
                height={10}
              />
              <Text style={styles.bannerSub}>
                {weeklyDone >= weeklyDuration
                  ? 'Completed! Start your next 30-day challenge.'
                  : `${weeklyDuration - weeklyDone} day${weeklyDuration - weeklyDone === 1 ? '' : 's'} left — tap to log today’s task`}
              </Text>
            </View>
          ) : null}
        </AppCard>
      </Pressable>

      {/* Last 7 Days Progress Chart */}
      <AppCard glass style={styles.card}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.sectionTitle}>Last 7 Days</Text>
            <Text style={styles.chartSub}>
              Total: {sevenDayTotal} {activeMetric.label.toLowerCase()}
            </Text>
          </View>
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
        <View style={styles.chartWell}>
          <View style={styles.chart}>
            {history.map((day) => {
              const val = getMetricValue(day, chartMetric);
              const barHeight = Math.max(val > 0 ? 14 : 6, Math.round((val / maxVal) * 86));
              return (
                <View key={day.date} style={styles.barColumn}>
                  <Text style={styles.barValue}>{val}</Text>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: barHeight,
                        backgroundColor: val > 0 ? activeMetric.color : 'rgba(182, 200, 224, 0.45)',
                      },
                    ]}
                  />
                  <Text style={styles.barLabel}>{getShortWeekday(day.date)}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </AppCard>

      {/* Badges Grid */}
      <AppCard style={styles.card}>
        <View style={styles.chartHeader}>
          <Text style={styles.sectionTitle}>Badges</Text>
          <View style={styles.badgeCounterPill}>
            <Ionicons name="ribbon" size={13} color={colors.accentDark} />
            <Text style={styles.badgeCounter}>
              {earnedCount} / {badges.length}
            </Text>
          </View>
        </View>
        {badges.length > 0 ? (
          <View style={styles.badgeGrid}>
            {badges.map((badge, index) => {
              const earned = badge.earned !== false;
              const isOddLast = badges.length % 2 === 1 && index === badges.length - 1;
              return (
                <View
                  key={badge.code}
                  style={[
                    styles.badgeTile,
                    isOddLast && styles.badgeTileWide,
                    earned ? styles.badgeTileEarned : styles.badgeTileLocked,
                  ]}
                >
                  <View
                    style={[
                      styles.badgeIconCircle,
                      { backgroundColor: earned ? '#FFFFFF' : 'rgba(255,255,255,0.6)' },
                    ]}
                  >
                    <Ionicons
                      name={earned ? 'ribbon' : 'lock-closed-outline'}
                      size={19}
                      color={earned ? colors.accentDark : colors.textMuted}
                    />
                  </View>
                  <View style={isOddLast ? { flex: 1 } : undefined}>
                    <Text style={[styles.badgeTitle, !earned && styles.badgeLocked]}>
                      {badge.title}
                    </Text>
                    <Text style={styles.badgeDesc} numberOfLines={3}>
                      {earned ? badge.description : badge.criteria || badge.description}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.caption}>Keep learning to unlock your first badge!</Text>
        )}
      </AppCard>

      {/* Connected Tech & APIs */}
      {integrations ? (
        <AppCard style={styles.card}>
          <View style={styles.chartHeader}>
            <Text style={styles.sectionTitle}>Speech, TTS & AI Stack</Text>
            <Pressable
              onPress={handleRefreshIntegrations}
              disabled={refreshingStatus}
              style={styles.miniRefreshBtn}
            >
              <Ionicons name="sync" size={13} color={colors.primary} />
              <Text style={styles.miniRefreshText}>
                {refreshingStatus ? 'Checking...' : 'Check'}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.techCaption}>
            {integrations.stack?.frontend || 'React Native (Expo)'} •{' '}
            {integrations.stack?.backend || 'Node.js + Express'}
          </Text>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>MongoDB Atlas</Text>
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
            <Text style={styles.statusLabel}>Speech-to-Text (STT)</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.activeStt && integrations.providers.activeStt !== 'none'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.activeStt === 'sarvam'
                ? 'SARVAM LIVE'
                : integrations.providers?.activeStt === 'google'
                  ? 'GOOGLE LIVE'
                  : 'ADD KEY'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Speech & Text Translate</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.activeTranslate &&
                integrations.providers.activeTranslate !== 'none'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.activeTranslate === 'sarvam'
                ? 'SARVAM LIVE'
                : integrations.providers?.activeTranslate === 'google'
                  ? 'GOOGLE LIVE'
                  : 'ADD KEY'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Sarvam AI (Text-to-Speech)</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.sarvamTts === 'configured'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.sarvamTts === 'configured' ? 'LIVE' : 'DEVICE TTS'}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>AI Voice Agent (LLM)</Text>
            <Text
              style={[
                styles.statusBadge,
                integrations.providers?.activeAiAgent &&
                integrations.providers.activeAiAgent !== 'fallback'
                  ? styles.statusOn
                  : styles.statusWait,
              ]}
            >
              {integrations.providers?.activeAiAgent === 'sarvam'
                ? 'SARVAM 105B LIVE'
                : integrations.providers?.activeAiAgent === 'openai'
                  ? 'OPENAI LIVE'
                  : 'FALLBACK'}
            </Text>
          </View>
        </AppCard>
      ) : null}

      {/* Profile & Edit */}
      <AppCard style={styles.card}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{(user?.name || 'L').charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.email}>
              {user?.username ? `@${user.username} • ` : ''}
              {user?.email}
            </Text>
          </View>
          <Pressable
            onPress={() => (isEditingProfile ? setIsEditingProfile(false) : openEditProfile())}
            style={styles.editBtn}
            accessibilityLabel="Edit profile"
          >
            <Ionicons
              name={isEditingProfile ? 'close' : 'create-outline'}
              size={16}
              color={colors.primary}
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
            <AppInput
              label="Username (for quick login)"
              value={draftProfile.username}
              onChangeText={(val) =>
                setDraftProfile((prev) => ({ ...prev, username: val.replace(/\s+/g, '') }))
              }
              placeholder="e.g. kesav.m"
              autoCapitalize="none"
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
                    onPress={() =>
                      setDraftProfile((prev) => ({ ...prev, preferredLanguage: lang }))
                    }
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

      {plans.length > 0 ? (
        <AppCard style={styles.card}>
          <Text style={[styles.sectionTitle, { marginBottom: spacing.sm }]}>
            Plans & Pilot Access
          </Text>
          {plans.map((plan) => (
            <View
              key={plan.id}
              style={[styles.planBox, plan.active ? styles.planActive : styles.planSoon]}
            >
              <View style={styles.planHead}>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  eyebrow: { ...typography.label, fontSize: 11, color: colors.secondaryDark },
  title: { ...typography.title, fontSize: 23, marginTop: 2 },
  refreshBtn: {
    ...shadows.raisedSm,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { marginBottom: spacing.md },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
    marginBottom: spacing.md,
  },
  kpiCard: {
    width: '48.4%',
    alignItems: 'flex-start',
    padding: spacing.md,
  },
  kpiIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  bigNum: { fontSize: 26, fontWeight: '800', color: colors.text },
  caption: { ...typography.caption, fontSize: 12 },
  challengeBanner: {
    backgroundColor: colors.glassBlue,
    borderColor: 'rgba(255,255,255,0.4)',
    marginBottom: spacing.md,
  },
  challengeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  bannerLabel: { ...typography.label, fontSize: 10, color: 'rgba(255,255,255,0.85)' },
  bannerTitle: { ...typography.heading, color: colors.textOnPrimary, marginTop: 2 },
  bannerSub: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.9)', marginTop: 6 },
  challengePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  challengePillText: { fontSize: 12, fontWeight: '800', color: colors.primaryDark },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: { ...typography.heading, fontSize: 17 },
  chartSub: { ...typography.caption, fontSize: 12, marginTop: 1 },
  metricTabs: {
    ...shadows.inset,
    flexDirection: 'row',
    padding: 3,
    borderRadius: radius.pill,
    gap: 2,
  },
  metricTab: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  metricTabActive: { backgroundColor: colors.primary },
  metricTabText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  metricTabTextActive: { color: colors.textOnPrimary },
  chartWell: {
    ...shadows.inset,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 126,
  },
  barColumn: { alignItems: 'center', gap: 4 },
  barValue: { fontSize: 11, fontWeight: '700', color: colors.text },
  bar: { width: 24, borderRadius: 10 },
  barLabel: { fontSize: 10, fontWeight: '600', color: colors.textMuted },
  badgeCounterPill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeCounter: { fontSize: 12, color: colors.accentDark, fontWeight: '800' },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  badgeTile: {
    width: '48.4%',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'flex-start',
    gap: 5,
  },
  badgeTileWide: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badgeTileEarned: {
    ...shadows.raisedSm,
    backgroundColor: colors.accentLight,
  },
  badgeTileLocked: {
    ...shadows.inset,
  },
  badgeIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTitle: { ...typography.subheading, fontSize: 13, color: colors.text },
  badgeLocked: { color: colors.textMuted },
  badgeDesc: { ...typography.caption, fontSize: 11, lineHeight: 15 },
  miniRefreshBtn: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  miniRefreshText: { fontSize: 11, fontWeight: '800', color: colors.primary },
  techCaption: { ...typography.caption, fontSize: 12, marginBottom: spacing.sm, color: colors.textMuted },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statusLabel: { ...typography.caption, fontSize: 13, color: colors.text },
  statusBadge: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    textTransform: 'uppercase',
  },
  statusOn: { backgroundColor: colors.successLight, color: colors.success },
  statusWait: { backgroundColor: colors.accentLight, color: colors.accentDark },
  name: { ...typography.heading },
  email: { ...typography.caption, marginTop: 2 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.textOnPrimary },
  editBtn: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  editBtnText: { fontSize: 12, fontWeight: '800', color: colors.primary },
  editForm: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  formActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  meta: { ...typography.caption, marginTop: spacing.sm, color: colors.primaryDark, fontWeight: '600' },
  prefLabel: { ...typography.label, fontSize: 11, marginTop: spacing.md, marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderBottomColor: colors.primaryDark,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.text },
  chipTextActive: { color: colors.textOnPrimary },
  planBox: {
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  planHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  planActive: { ...shadows.raisedSm, backgroundColor: colors.successLight },
  planSoon: { ...shadows.inset },
  planFeature: { ...typography.caption, color: colors.text, marginTop: 2 },
  ratingRow: { flexDirection: 'row', gap: spacing.xs, marginVertical: spacing.sm },
  starBtn: { padding: 4 },
  feedbackInput: { minHeight: 72, textAlignVertical: 'top' },
});

export default ProgressScreen;
