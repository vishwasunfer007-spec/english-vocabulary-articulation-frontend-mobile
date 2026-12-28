import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import EmptyState from '../../../components/EmptyState';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchDueFlashcards, submitFlashcardReview } from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const FlashcardsScreen = () => {
  const [cards, setCards] = useState([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [lastScheduleNote, setLastScheduleNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { playPronunciation } = useAudioFeedback();

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDueFlashcards(15);
      setCards(data);
      setIndex(0);
      setReviewedCount(0);
      setRevealed(false);
      setLastScheduleNote('');
    } catch (error) {
      Alert.alert('Could not load flashcards', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCards();
    }, [loadCards])
  );

  const handleReview = async (response) => {
    const current = cards[index];
    if (!current) return;

    setSubmitting(true);
    try {
      const res = await submitFlashcardReview({ wordId: current.word._id, response });
      const days = res?.review?.intervalDays || 1;
      setLastScheduleNote(
        `“${current.word.word}” scheduled for review in ${days} day${days === 1 ? '' : 's'}.`
      );
      setReviewedCount((prev) => prev + 1);
      if (index + 1 < cards.length) {
        setIndex((prev) => prev + 1);
        setRevealed(false);
      } else {
        setCards([]);
      }
    } catch (error) {
      Alert.alert('Review failed', extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingView message="Loading due flashcards..." />;

  const current = cards[index];
  if (!current) {
    return (
      <EmptyState
        title="All caught up!"
        message={
          lastScheduleNote
            ? `Great session (${reviewedCount} reviewed). ${lastScheduleNote}`
            : 'You have reviewed all due flashcards for now.'
        }
        actionLabel="Load More"
        onAction={loadCards}
      />
    );
  }

  return (
    <ScreenContainer contentStyle={styles.container}>
      <Text style={styles.counter}>
        Card {index + 1} of {cards.length} • Reviewed: {reviewedCount}
      </Text>
      <ProgressBar progress={(index + 1) / Math.max(1, cards.length)} style={styles.bar} />

      {lastScheduleNote ? (
        <View style={styles.noteBox}>
          <Text style={styles.noteText}>{lastScheduleNote}</Text>
        </View>
      ) : null}

      <Pressable onPress={() => setRevealed((prev) => !prev)}>
        <AppCard style={styles.flashcard}>
          <Text style={styles.cardHint}>
            {revealed ? 'MEANING & EXAMPLE' : 'TAP TO REVEAL MEANING'}
          </Text>
          <Text style={styles.word}>{current.word.word}</Text>
          <Text style={styles.meta}>
            {current.word.partOfSpeech}
            {current.word.syllableStress
              ? ` • ${current.word.syllableStress}`
              : current.word.pronunciationText
                ? ` • /${current.word.pronunciationText}/`
                : ''}
          </Text>

          <Pressable
            onPress={() => playPronunciation(current.word.word)}
            style={styles.audioBtn}
          >
            <Ionicons name="volume-high" size={20} color={colors.primary} />
            <Text style={styles.audioLabel}>Hear Word</Text>
          </Pressable>

          {revealed ? (
            <View style={styles.revealBlock}>
              <Text style={styles.meaning}>{current.word.simpleMeaning}</Text>
              {current.word.articulationTip ? (
                <Text style={styles.tip}>Tip: {current.word.articulationTip}</Text>
              ) : null}
              {current.word.examples?.[0] ? (
                <Text style={styles.example}>“{current.word.examples[0]}”</Text>
              ) : null}
              <Text style={styles.intervalHint}>
                Seen {current.reviewCount || 0} time{current.reviewCount === 1 ? '' : 's'}
              </Text>
            </View>
          ) : null}
        </AppCard>
      </Pressable>

      {revealed ? (
        <View style={styles.ratingRow}>
          <AppButton
            title="Difficult"
            variant="danger"
            loading={submitting}
            onPress={() => handleReview('difficult')}
            style={styles.ratingBtn}
          />
          <AppButton
            title="Remembered"
            loading={submitting}
            onPress={() => handleReview('remembered')}
            style={styles.ratingBtn}
          />
          <AppButton
            title="Mastered"
            variant="secondary"
            loading={submitting}
            onPress={() => handleReview('mastered')}
            style={styles.ratingBtn}
          />
        </View>
      ) : (
        <AppButton title="Reveal Meaning" onPress={() => setRevealed(true)} />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center' },
  counter: { ...typography.label, textAlign: 'center', marginBottom: spacing.xs },
  bar: { marginBottom: spacing.md },
  noteBox: {
    backgroundColor: colors.secondaryLight,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  noteText: { ...typography.caption, textAlign: 'center', color: colors.secondary, fontWeight: '600' },
  flashcard: {
    minHeight: 280,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
    marginBottom: spacing.xl,
  },
  cardHint: { ...typography.label, color: colors.secondary, marginBottom: spacing.md },
  word: { ...typography.display, textAlign: 'center', textTransform: 'capitalize' },
  meta: { ...typography.caption, marginTop: spacing.xs },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    marginTop: spacing.lg,
  },
  audioLabel: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  revealBlock: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    width: '100%',
  },
  meaning: { ...typography.body, textAlign: 'center', fontWeight: '600' },
  tip: { ...typography.caption, textAlign: 'center', color: colors.secondary, marginTop: spacing.xs },
  example: { ...typography.caption, textAlign: 'center', fontStyle: 'italic', marginTop: spacing.sm },
  intervalHint: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  ratingRow: { flexDirection: 'row', gap: spacing.sm },
  ratingBtn: { flex: 1, paddingHorizontal: spacing.sm },
});

export default FlashcardsScreen;
