import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import LoadingView from '../../../components/LoadingView';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchWordDetails, saveWordProgress } from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const WordDetailScreen = ({ route }) => {
  const { wordId, word: initialWord } = route.params;
  const [word, setWord] = useState(initialWord || null);
  const [sentence, setSentence] = useState(initialWord?.progress?.sentencePractice || '');
  const [isFavorite, setIsFavorite] = useState(Boolean(initialWord?.progress?.isFavorite));
  const [saving, setSaving] = useState(false);
  const { playPronunciation } = useAudioFeedback();

  useEffect(() => {
    if (initialWord?.isExternal) return;

    const load = async () => {
      try {
        const fresh = await fetchWordDetails(wordId);
        setWord(fresh);
      } catch {
        // Keep initial word if fetch fails.
      }
    };
    load();
  }, [wordId, initialWord?.isExternal]);

  const handleToggleFavorite = async () => {
    const next = !isFavorite;
    setIsFavorite(next);
    try {
      await saveWordProgress(wordId, {
        status: word?.progress?.status && word.progress.status !== 'new' ? word.progress.status : 'viewed',
        isFavorite: next,
        minutesSpent: 0,
      });
    } catch (error) {
      setIsFavorite(!next);
      Alert.alert('Could not update favorite', extractErrorMessage(error));
    }
  };

  const handleSaveSentence = async () => {
    setSaving(true);
    try {
      await saveWordProgress(wordId, {
        status: 'practised',
        isFavorite,
        sentencePractice: sentence.trim(),
        minutesSpent: 2,
      });
      Alert.alert('Saved', 'Your sentence practice and progress were recorded.');
    } catch (error) {
      Alert.alert('Could not save', extractErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (!word) return <LoadingView message="Loading word details..." />;

  const isExternal = Boolean(word.isExternal);
  const translations = word.translations ? Object.entries(word.translations) : [];
  const formatLangLabel = (code) => {
    const map = { hi: 'Hindi', ta: 'Tamil', te: 'Telugu', en: 'English' };
    return map[code.toLowerCase()] || code;
  };

  return (
    <ScreenContainer>
      <AppCard style={styles.card}>
        <View style={styles.header}>
          <View style={styles.titleBlock}>
            <Text style={styles.word}>{word.word}</Text>
            <Text style={styles.meta}>
              {word.partOfSpeech}
              {word.level ? ` • ${word.level}` : ''}
              {word.category ? ` • ${word.category}` : ''}
            </Text>
            {word.pronunciationText || word.syllableStress ? (
              <Text style={styles.pronunciation}>
                {word.syllableStress ? `${word.syllableStress} ` : ''}
                {word.pronunciationText ? `(/${word.pronunciationText}/)` : ''}
              </Text>
            ) : null}
          </View>
          <View style={styles.headerActions}>
            {!isExternal ? (
              <Pressable
                onPress={handleToggleFavorite}
                style={styles.favBtn}
                accessibilityLabel="Toggle favorite"
              >
                <Ionicons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={22}
                  color={isFavorite ? colors.danger : colors.textMuted}
                />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => playPronunciation(word.word)}
              style={styles.audioBtn}
              accessibilityLabel="Play pronunciation"
            >
              <Ionicons name="volume-high" size={24} color={colors.primary} />
            </Pressable>
          </View>
        </View>

        {word.articulationTip ? (
          <View style={styles.tipBox}>
            <Text style={styles.tipLabel}>ARTICULATION TIP</Text>
            <Text style={styles.tipText}>{word.articulationTip}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>SIMPLE MEANING</Text>
        <Text style={styles.body}>{word.simpleMeaning}</Text>

        <Text style={styles.sectionLabel}>DEFINITION</Text>
        <Text style={styles.body}>{word.definition}</Text>
        {isExternal ? (
          <Text style={styles.sourceNote}>
            Public dictionary result from dictionaryapi.dev. Saving and sentence tracking are available for catalog words.
          </Text>
        ) : null}

        {translations.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>REGIONAL MEANINGS</Text>
            {translations.map(([lang, value]) => (
              <Text key={lang} style={styles.body}>
                {formatLangLabel(lang)}: {value}
              </Text>
            ))}
          </>
        ) : null}

        {word.examples?.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>EXAMPLES</Text>
            {word.examples.map((ex, idx) => (
              <View key={idx} style={styles.exampleRow}>
                <Text style={styles.exampleText}>• {ex}</Text>
                <Pressable onPress={() => playPronunciation(ex, 0.92)}>
                  <Ionicons name="play-circle-outline" size={22} color={colors.secondary} />
                </Pressable>
              </View>
            ))}
          </>
        ) : null}

        {word.synonyms?.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>SYNONYMS</Text>
            <View style={styles.pillWrap}>
              {word.synonyms.map((syn) => (
                <Text key={syn} style={styles.pill}>
                  {syn}
                </Text>
              ))}
            </View>
          </>
        ) : null}

        {word.antonyms?.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>ANTONYMS</Text>
            <View style={styles.pillWrap}>
              {word.antonyms.map((ant) => (
                <Text key={ant} style={[styles.pill, styles.antonymPill]}>
                  {ant}
                </Text>
              ))}
            </View>
          </>
        ) : null}
      </AppCard>

      {!isExternal ? (
        <AppCard>
          <Text style={styles.practiceTitle}>Write Your Own Sentence</Text>
          <AppInput
            placeholder={`Use "${word.word}" in a natural sentence...`}
            value={sentence}
            onChangeText={setSentence}
            multiline
            inputStyle={styles.multiline}
          />
          <AppButton
            title="Save Sentence & Mark Practised"
            onPress={handleSaveSentence}
            loading={saving}
          />
        </AppCard>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleBlock: { flex: 1 },
  word: { ...typography.display, textTransform: 'capitalize' },
  meta: { ...typography.caption, marginTop: 2 },
  pronunciation: { ...typography.caption, color: colors.primary, fontWeight: '600', marginTop: 4 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  favBtn: {
    ...shadows.raisedSm,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioBtn: {
    ...shadows.raisedSm,
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipBox: {
    ...shadows.inset,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  tipLabel: { ...typography.label, color: colors.secondary, marginBottom: 4 },
  tipText: { ...typography.caption, color: colors.text, fontWeight: '500' },
  sourceNote: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },
  sectionLabel: {
    ...typography.label,
    color: colors.secondary,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  body: { ...typography.body },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  exampleText: { ...typography.body, flex: 1, fontStyle: 'italic' },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    fontSize: 13,
    fontWeight: '600',
  },
  antonymPill: {
    backgroundColor: colors.dangerLight,
    color: colors.danger,
  },
  practiceTitle: { ...typography.heading, marginBottom: spacing.md },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
});

export default WordDetailScreen;
