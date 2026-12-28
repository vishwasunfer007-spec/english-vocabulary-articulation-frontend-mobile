import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppCard from '../../../components/AppCard';
import EmptyState from '../../../components/EmptyState';
import LoadingView from '../../../components/LoadingView';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchDictionaryWords, fetchFavoriteWords } from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';

const LEVELS = ['all', 'favorites', 'beginner', 'intermediate', 'advanced'];

const DictionaryScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const { playPronunciation } = useAudioFeedback();

  const loadWords = useCallback(async (searchText, selectedLevel) => {
    setLoading(true);
    try {
      if (selectedLevel === 'favorites') {
        const favs = await fetchFavoriteWords();
        const q = searchText.trim().toLowerCase();
        setWords(
          q
            ? favs.filter(
                (w) =>
                  w.word.toLowerCase().includes(q) ||
                  (w.simpleMeaning || '').toLowerCase().includes(q)
              )
            : favs
        );
        return;
      }
      const params = { limit: 50 };
      if (searchText.trim()) params.q = searchText.trim();
      if (selectedLevel !== 'all') params.level = selectedLevel;
      const result = await fetchDictionaryWords(params);
      setWords(result.words);
    } catch {
      setWords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadWords(query, level);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, level, loadWords]);

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search English words, meanings, synonyms..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
        </View>
        <View style={styles.filterRow}>
          {LEVELS.map((item) => (
            <Pressable
              key={item}
              onPress={() => setLevel(item)}
              style={[styles.chip, level === item && styles.chipActive]}
            >
              <Text style={[styles.chipText, level === item && styles.chipTextActive]}>
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {loading ? (
        <LoadingView message="Searching dictionary..." />
      ) : (
        <FlatList
          data={words}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              title="No matching words found"
              message="Try a different keyword or change the difficulty filter."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('WordDetail', { wordId: item._id, word: item })}
            >
              <AppCard style={styles.wordCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.word}>{item.word}</Text>
                  <View style={styles.rightControls}>
                    <Pressable
                      onPress={() => playPronunciation(item.word, 0.88)}
                      style={styles.audioIcon}
                      accessibilityLabel={`Listen to ${item.word}`}
                    >
                      <Ionicons name="volume-high" size={16} color={colors.primary} />
                    </Pressable>
                    <Text style={styles.levelPill}>{item.level}</Text>
                  </View>
                </View>
                <Text style={styles.meta}>
                  {item.partOfSpeech}
                  {item.category ? ` • ${item.category}` : ''}
                  {item.syllableStress
                    ? ` • ${item.syllableStress}`
                    : item.pronunciationText
                      ? ` • /${item.pronunciationText}/`
                      : ''}
                </Text>
                <Text style={styles.meaning} numberOfLines={2}>
                  {item.simpleMeaning}
                </Text>
              </AppCard>
            </Pressable>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  searchWrap: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.textOnPrimary,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  wordCard: {
    marginBottom: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  word: {
    ...typography.heading,
    textTransform: 'capitalize',
    flex: 1,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  audioIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelPill: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    textTransform: 'capitalize',
  },
  meta: { ...typography.caption, marginTop: 2 },
  meaning: { ...typography.body, fontSize: 14, marginTop: spacing.sm },
});

export default DictionaryScreen;
