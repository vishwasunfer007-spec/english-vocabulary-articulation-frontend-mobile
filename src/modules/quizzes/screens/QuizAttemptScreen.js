import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import ScreenContainer from '../../../components/ScreenContainer';
import { fetchQuizById, submitQuizAttempt } from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const QuizAttemptScreen = ({ route, navigation }) => {
  const { quizId } = route.params;
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [startedAt] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchQuizById(quizId);
        setQuiz(data);
      } catch (error) {
        Alert.alert('Could not load quiz', extractErrorMessage(error));
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [quizId, navigation]);

  const handleSubmit = async () => {
    if (!quiz) return;
    const formatted = quiz.questions.map((q) => ({
      questionId: q._id,
      selectedAnswer: answers[q._id] || '',
    }));

    setSubmitting(true);
    try {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const attempt = await submitQuizAttempt(quizId, { answers: formatted, durationSeconds });
      setResult(attempt);
    } catch (error) {
      Alert.alert('Submit failed', extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !quiz) return <LoadingView message="Preparing quiz..." />;

  if (result) {
    return (
      <ScreenContainer>
        <AppCard style={styles.resultCard}>
          <Text style={styles.resultLabel}>LESSON COMPLETE • +25 XP</Text>
          <Text style={styles.score}>
            {result.score} / {result.totalQuestions}
          </Text>
          <Text style={styles.accuracy}>{result.accuracy}% accuracy</Text>
        </AppCard>

        {result.answers.map((item, idx) => (
          <AppCard key={item.questionId} style={styles.card}>
            <Text style={styles.qLabel}>QUESTION {idx + 1}</Text>
            <Text style={[styles.badge, item.isCorrect ? styles.correct : styles.incorrect]}>
              {item.isCorrect ? 'Correct' : 'Incorrect'}
            </Text>
            <Text style={styles.answerLine}>Your answer: {item.selectedAnswer || '—'}</Text>
            {!item.isCorrect ? (
              <Text style={styles.answerLine}>Correct answer: {item.correctAnswer}</Text>
            ) : null}
            {item.explanation ? <Text style={styles.explanation}>{item.explanation}</Text> : null}
          </AppCard>
        ))}

        <AppButton
          title="Retake Quiz"
          variant="outline"
          onPress={() => {
            setAnswers({});
            setResult(null);
          }}
          style={styles.retakeBtn}
        />
        <AppButton title="Back to Quizzes" onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const totalCount = quiz.questions.length;

  return (
    <ScreenContainer>
      <Text style={styles.title}>{quiz.title}</Text>
      <Text style={styles.progressLabel}>
        Answered {answeredCount} of {totalCount} questions
      </Text>
      <ProgressBar progress={answeredCount / Math.max(1, totalCount)} style={styles.bar} />
      {quiz.questions.map((question, idx) => (
        <AppCard key={question._id} style={styles.card}>
          <Text style={styles.qLabel}>QUESTION {idx + 1}</Text>
          <Text style={styles.prompt}>{question.prompt}</Text>
          {question.options.map((option) => {
            const selected = answers[question._id] === option;
            return (
              <Pressable
                key={option}
                onPress={() => setAnswers((prev) => ({ ...prev, [question._id]: option }))}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </AppCard>
      ))}

      <AppButton title="Submit Quiz" onPress={handleSubmit} loading={submitting} />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: { ...typography.title, marginBottom: spacing.xs },
  progressLabel: { ...typography.caption, marginBottom: spacing.xs },
  bar: { marginBottom: spacing.lg },
  retakeBtn: { marginBottom: spacing.sm },
  card: { marginBottom: spacing.md },
  qLabel: { ...typography.label, marginBottom: spacing.xs },
  prompt: { ...typography.subheading, marginBottom: spacing.md },
  option: {
    ...shadows.raisedSm,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  optionSelected: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
    shadowColor: colors.primaryDark,
  },
  optionText: { ...typography.body, fontSize: 15, fontWeight: '600' },
  optionTextSelected: { color: colors.textOnPrimary, fontWeight: '800' },
  resultCard: {
    alignItems: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    borderBottomColor: colors.primaryDark,
  },
  resultLabel: { ...typography.label, color: colors.primaryDark },
  score: { fontSize: 44, fontWeight: '800', color: colors.primaryDark, marginTop: spacing.xs },
  accuracy: { ...typography.subheading, color: colors.text },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  correct: { backgroundColor: colors.successLight, color: colors.success },
  incorrect: { backgroundColor: colors.dangerLight, color: colors.danger },
  answerLine: { ...typography.body, fontSize: 14 },
  explanation: { ...typography.caption, marginTop: spacing.xs, color: colors.secondary },
});

export default QuizAttemptScreen;
