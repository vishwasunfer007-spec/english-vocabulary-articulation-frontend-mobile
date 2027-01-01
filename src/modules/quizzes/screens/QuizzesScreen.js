import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AppCard from '../../../components/AppCard';
import EmptyState from '../../../components/EmptyState';
import LoadingView from '../../../components/LoadingView';
import ScreenContainer from '../../../components/ScreenContainer';
import { fetchQuizHistory, fetchQuizzes } from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const QuizzesScreen = ({ navigation }) => {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadQuizzes = useCallback(async () => {
    try {
      const [quizData, historyData] = await Promise.all([
        fetchQuizzes(),
        fetchQuizHistory().catch(() => []),
      ]);
      setQuizzes(quizData);
      setAttempts(historyData);
    } catch (error) {
      Alert.alert('Could not load quizzes', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadQuizzes();
    }, [loadQuizzes])
  );

  if (loading) return <LoadingView message="Loading quizzes..." />;

  if (!quizzes.length) {
    return (
      <EmptyState
        title="No quizzes available"
        message="Run the backend seed script to add starter quizzes."
        actionLabel="Refresh"
        onAction={loadQuizzes}
      />
    );
  }

  return (
    <ScreenContainer>
      <Text style={styles.title}>Quizzes & Assessments</Text>
      <Text style={styles.subtitle}>Reinforce word meanings, synonyms, and real sentence usage.</Text>

      {quizzes.map((quiz) => (
        <Pressable
          key={quiz._id}
          onPress={() => navigation.navigate('QuizAttempt', { quizId: quiz._id, title: quiz.title })}
        >
          <AppCard style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.badge}>{quiz.level.toUpperCase()}</Text>
              <Text style={styles.count}>{quiz.questionCount} questions</Text>
            </View>
            <Text style={styles.quizTitle}>{quiz.title}</Text>
            <Text style={styles.description}>{quiz.description}</Text>
            <View style={styles.startRow}>
              <Text style={styles.startText}>Start Quiz</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary} />
            </View>
          </AppCard>
        </Pressable>
      ))}

      {attempts.length > 0 ? (
        <AppCard style={styles.historyCard}>
          <Text style={styles.historyLabel}>RECENT QUIZ SCORES</Text>
          {attempts.slice(0, 5).map((attempt) => (
            <View key={attempt._id} style={styles.attemptRow}>
              <View style={styles.attemptMeta}>
                <Text style={styles.attemptTitle}>{attempt.quizId?.title || 'Quiz'}</Text>
                <Text style={styles.count}>
                  {new Date(attempt.completedAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.accuracyBadge}>{attempt.accuracy}%</Text>
            </View>
          ))}
        </AppCard>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: { ...typography.title, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  count: { ...typography.caption },
  quizTitle: { ...typography.heading, marginTop: spacing.sm },
  description: { ...typography.caption, marginTop: spacing.xs },
  startRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md },
  startText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  historyCard: { marginTop: spacing.md },
  historyLabel: { ...typography.label, color: colors.primary, marginBottom: spacing.sm },
  attemptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  attemptMeta: { flex: 1 },
  attemptTitle: { ...typography.subheading, fontSize: 14 },
  accuracyBadge: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
});

export default QuizzesScreen;
