import React, { useCallback, useState } from 'react';
import { Alert, FlatList, ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';

const AMBIENT_BG = require('../../../assets/images/auth-bg.png');
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import EmptyState from '../../../components/EmptyState';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import { useAuth } from '../../../context/AuthContext';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchDailyVocabulary, saveWordProgress } from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const LANG_OPTIONS = ['All', 'Hindi', 'Tamil'];

const getDisplayTranslations = (word, selectedLang) => {
  if (!word.translations) return [];
  const entries = Object.entries(word.translations).map(([key, value]) => ({
    lang: key === 'hi' ? 'Hindi' : key === 'ta' ? 'Tamil' : key,
    value,
  }));
  if (selectedLang === 'All') return entries.slice(0, 2);
  return entries.filter((entry) => entry.lang.toLowerCase() === selectedLang.toLowerCase());
};

const DailyVocabularyScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [openSentenceId, setOpenSentenceId] = useState(null);
  const [sentenceDrafts, setSentenceDrafts] = useState({});
  const [selectedLang, setSelectedLang] = useState(
    user?.preferredLanguage === 'Hindi' || user?.preferredLanguage === 'Tamil'
      ? user.preferredLanguage
      : 'All'
  );
  const { playPronunciation } = useAudioFeedback();

  const loadLesson = useCallback(async () => {
    try {
      const data = await fetchDailyVocabulary();
      setLesson(data);
    } catch (error) {
      Alert.alert('Could not load lesson', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLesson();
    }, [loadLesson])
  );

  const handleMarkStatus = async (wordId, status) => {
    setUpdatingId(wordId);
    try {
      await saveWordProgress(wordId, { status, minutesSpent: 1 });
      await loadLesson();
    } catch (error) {
      Alert.alert('Update failed', extractErrorMessage(error));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveInlineSentence = async (item) => {
    const text = (sentenceDrafts[item._id] || '').trim();
    if (text.length < 4) {
      Alert.alert('Write a sentence', `Use "${item.word}" in a short complete sentence.`);
      return;
    }
    setUpdatingId(item._id);
    try {
      const saved = await saveWordProgress(item._id, {
        status: 'practised',
        sentencePractice: text,
        minutesSpent: 1,
      });
      const usedWord = saved?.sentenceCheck?.usedTargetWord;
      Alert.alert(
        usedWord ? 'Great sentence!' : 'Sentence saved',
        usedWord
          ? `Nice job using "${item.word}" in context.`
          : `Saved! Try including "${item.word}" directly in your next sentence.`
      );
      setOpenSentenceId(null);
      await loadLesson();
    } catch (error) {
      Alert.alert('Could not save sentence', extractErrorMessage(error));
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingView message="Loading today's vocabulary set..." />;

  if (!lesson?.words?.length) {
    return (
      <EmptyState
        title="No words available yet"
        message="Seed the database or add vocabulary entries from the admin endpoint."
        actionLabel="Reload"
        onAction={loadLesson}
      />
    );
  }

  return (
    <ImageBackground
      source={AMBIENT_BG}
      resizeMode="cover"
      style={styles.screen}
      imageStyle={styles.ambientImage}
    >
      <FlatList
        style={styles.transparentList}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 12) + 28 },
        ]}
      data={lesson.words}
      keyExtractor={(item) => item._id}
      ListHeaderComponent={
        <AppCard style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>DAILY SET • {lesson.date}</Text>
          <Text style={styles.summaryTitle}>
            {lesson.completedCount} of {lesson.dailyTarget} words completed
          </Text>
          <ProgressBar
            progress={lesson.completedCount / Math.max(1, lesson.dailyTarget)}
            style={styles.bar}
          />
          <View style={styles.langRow}>
            <Text style={styles.langLabel}>Meaning Language:</Text>
            {LANG_OPTIONS.map((lang) => (
              <Pressable
                key={lang}
                onPress={() => setSelectedLang(lang)}
                style={[styles.langChip, selectedLang === lang && styles.langChipActive]}
              >
                <Text style={[styles.langText, selectedLang === lang && styles.langTextActive]}>
                  {lang}
                </Text>
              </Pressable>
            ))}
          </View>
        </AppCard>
      }
      renderItem={({ item }) => {
        const status = item.progress?.status || 'new';
        const isDone = status === 'practised' || status === 'mastered';
        const translations = getDisplayTranslations(item, selectedLang);

        return (
          <AppCard style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.wordBlock}>
                <Text style={styles.word}>{item.word}</Text>
                <Text style={styles.meta}>
                  {item.partOfSpeech}
                  {item.category ? ` • ${item.category}` : ''}
                  {item.syllableStress
                    ? ` • ${item.syllableStress}`
                    : item.pronunciationText
                      ? ` • /${item.pronunciationText}/`
                      : ''}
                </Text>
              </View>
              <View style={styles.iconActions}>
                <Pressable
                  onPress={() =>
                    saveWordProgress(item._id, {
                      status: status === 'new' ? 'viewed' : status,
                      isFavorite: !item.progress?.isFavorite,
                      minutesSpent: 0,
                    })
                      .then(loadLesson)
                      .catch((error) => Alert.alert('Update failed', extractErrorMessage(error)))
                  }
                  style={styles.favBtn}
                  accessibilityLabel={`Toggle favorite for ${item.word}`}
                >
                  <Ionicons
                    name={item.progress?.isFavorite ? 'heart' : 'heart-outline'}
                    size={20}
                    color={item.progress?.isFavorite ? colors.danger : colors.textMuted}
                  />
                </Pressable>
                <Pressable
                  onPress={() => playPronunciation(item.word, 0.88)}
                  style={styles.audioBtn}
                  accessibilityLabel={`Listen to ${item.word}`}
                >
                  <Ionicons name="volume-high" size={20} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => playPronunciation(item.word, 0.65)}
                  style={styles.slowBtn}
                  accessibilityLabel={`Listen slowly to ${item.word}`}
                >
                  <Text style={styles.slowText}>0.6x</Text>
                </Pressable>
              </View>
            </View>

            <Text style={styles.meaning}>{item.simpleMeaning}</Text>

            {translations.length > 0 ? (
              <View style={styles.translationBox}>
                {translations.map((entry) => (
                  <Text key={entry.lang} style={styles.translationText}>
                    {entry.lang}: {entry.value}
                  </Text>
                ))}
              </View>
            ) : null}

            {item.articulationTip ? (
              <Text style={styles.tip}>Tip: {item.articulationTip}</Text>
            ) : null}

            {item.examples?.[0] ? (
              <View style={styles.exampleRow}>
                <Text style={styles.example}>“{item.examples[0]}”</Text>
                <Pressable
                  onPress={() => playPronunciation(item.examples[0], 0.9)}
                  accessibilityLabel="Listen to example sentence"
                >
                  <Ionicons name="play-circle-outline" size={22} color={colors.secondary} />
                </Pressable>
              </View>
            ) : null}

            {item.synonyms?.length || item.antonyms?.length ? (
              <View style={styles.synAntBox}>
                {item.synonyms?.length ? (
                  <Text style={styles.synText} numberOfLines={1}>
                    Syn: {item.synonyms.slice(0, 3).join(', ')}
                  </Text>
                ) : null}
                {item.antonyms?.length ? (
                  <Text style={styles.antText} numberOfLines={1}>
                    Ant: {item.antonyms.slice(0, 3).join(', ')}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.actions}>
              <AppButton
                title={openSentenceId === item._id ? 'Hide Box' : 'Write Sentence'}
                variant="outline"
                onPress={() =>
                  setOpenSentenceId((prev) => (prev === item._id ? null : item._id))
                }
                style={styles.actionBtn}
              />
              <AppButton
                title={isDone ? 'Mastered' : 'Mark Practised'}
                variant={isDone ? 'secondary' : 'primary'}
                loading={updatingId === item._id}
                onPress={() => handleMarkStatus(item._id, isDone ? 'mastered' : 'practised')}
                style={styles.actionBtn}
              />
            </View>

            {openSentenceId === item._id ? (
              <View style={styles.sentenceBox}>
                <AppInput
                  placeholder={`Write your own sentence using "${item.word}"...`}
                  value={
                    sentenceDrafts[item._id] !== undefined
                      ? sentenceDrafts[item._id]
                      : item.progress?.sentencePractice || ''
                  }
                  onChangeText={(val) =>
                    setSentenceDrafts((prev) => ({ ...prev, [item._id]: val }))
                  }
                  multiline
                />
                <View style={styles.sentenceActions}>
                  <AppButton
                    title="Save Sentence"
                    loading={updatingId === item._id}
                    onPress={() => handleSaveInlineSentence(item)}
                    style={styles.actionBtn}
                  />
                  <AppButton
                    title="Full Details"
                    variant="ghost"
                    onPress={() =>
                      navigation.navigate('WordDetail', { wordId: item._id, word: item })
                    }
                    style={styles.actionBtn}
                  />
                </View>
              </View>
            ) : null}
          </AppCard>
        );
      }}
      />
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  ambientImage: { opacity: 0.5 },
  transparentList: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.lg, paddingBottom: 108 },
  summaryCard: { marginBottom: spacing.lg },
  summaryLabel: { ...typography.label, color: colors.secondary },
  summaryTitle: { ...typography.heading, marginTop: spacing.xs },
  bar: { marginTop: spacing.md },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  langLabel: { ...typography.caption, fontWeight: '600', marginRight: 4 },
  langChip: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  langChipActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
  },
  langText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  langTextActive: { color: colors.textOnPrimary },
  card: { marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wordBlock: { flex: 1 },
  word: { ...typography.title, textTransform: 'capitalize' },
  meta: { ...typography.caption, marginTop: 2 },
  iconActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  favBtn: {
    ...shadows.raisedSm,
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioBtn: {
    ...shadows.raisedSm,
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slowBtn: {
    ...shadows.raisedSm,
    paddingHorizontal: 9,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slowText: { fontSize: 11, fontWeight: '800', color: colors.secondaryDark },
  meaning: { ...typography.body, marginTop: spacing.md },
  translationBox: {
    ...shadows.inset,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  translationText: { ...typography.caption, color: colors.text, fontWeight: '500' },
  tip: { ...typography.caption, color: colors.secondary, marginTop: spacing.xs, fontWeight: '500' },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  example: { ...typography.caption, fontStyle: 'italic', flex: 1 },
  synAntBox: { marginTop: spacing.xs, gap: 2 },
  synText: { ...typography.caption, fontSize: 12, color: colors.primary, fontWeight: '500' },
  antText: { ...typography.caption, fontSize: 12, color: colors.danger, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  actionBtn: { flex: 1, minHeight: 42 },
  sentenceBox: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sentenceActions: { flexDirection: 'row', gap: spacing.sm },
});

export default DailyVocabularyScreen;
