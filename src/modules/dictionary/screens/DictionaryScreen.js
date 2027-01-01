import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyState from '../../../components/EmptyState';
import LoadingView from '../../../components/LoadingView';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchDictionaryWords, fetchFavoriteWords } from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';

const AMBIENT_BG = require('../../../assets/images/auth-bg.png');

const FILTERS = [
  { key: 'all', label: 'All', icon: 'apps-outline' },
  { key: 'favorites', label: 'Favorites', icon: 'heart-outline' },
  { key: 'beginner', label: 'Beginner', icon: 'leaf-outline' },
  { key: 'intermediate', label: 'Intermediate', icon: 'trending-up-outline' },
  { key: 'advanced', label: 'Advanced', icon: 'ribbon-outline' },
];

const getLevelBadgeStyle = (level) => {
  if (level === 'beginner') {
    return { bg: colors.successLight, text: colors.success };
  }
  if (level === 'advanced') {
    return { bg: colors.accentLight, text: colors.accentDark };
  }
  return { bg: colors.primaryLight, text: colors.primaryDark };
};

const DictionaryScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [words, setWords] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  const { playPronunciation } = useAudioFeedback();

  const loadWords = useCallback(async (searchText, selectedLevel, isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      if (selectedLevel === 'favorites') {
        const favs = await fetchFavoriteWords();
        const q = searchText.trim().toLowerCase();
        const filtered = q
          ? favs.filter(
              (w) =>
                (w.word || '').toLowerCase().includes(q) ||
                (w.simpleMeaning || '').toLowerCase().includes(q)
            )
          : favs;
        setWords(filtered);
        setTotal(filtered.length);
        return;
      }

      const params = { limit: 50 };
      if (searchText.trim()) params.q = searchText.trim();
      if (selectedLevel !== 'all') params.level = selectedLevel;
      const result = await fetchDictionaryWords(params);
      setWords(result.words);
      setTotal(result.meta?.total ?? result.words.length);
    } catch {
      setWords([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadWords(query, level);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, level, loadWords]);

  return (
    <ImageBackground
      source={AMBIENT_BG}
      resizeMode="cover"
      style={styles.screen}
      imageStyle={styles.ambientImage}
    >
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>English Dictionary</Text>
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {total} {total === 1 ? 'word' : 'words'}
            </Text>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={19} color={colors.primary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search words, meanings, synonyms..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={19} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTERS.map((item) => {
            const active = level === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setLevel(item.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={active ? colors.textOnPrimary : colors.textSecondary}
                />
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingView message="Searching dictionary..." />
      ) : (
        <FlatList
          data={words}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 10) + 28 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.primary}
              onRefresh={() => {
                setRefreshing(true);
                loadWords(query, level, true);
              }}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title={level === 'favorites' ? 'No favorite words yet' : 'No matching words found'}
              message={
                level === 'favorites'
                  ? 'Tap the heart icon on any word to save it here for quick revision.'
                  : 'Try another keyword or clear your difficulty filter.'
              }
              actionLabel={query || level !== 'all' ? 'Reset Filters' : undefined}
              onAction={
                query || level !== 'all'
                  ? () => {
                      setQuery('');
                      setLevel('all');
                    }
                  : undefined
              }
            />
          }
          renderItem={({ item }) => {
            const badge = getLevelBadgeStyle(item.level);
            const initial = (item.word || 'W').charAt(0).toUpperCase();
            return (
              <Pressable
                onPress={() => navigation.navigate('WordDetail', { wordId: item._id, word: item })}
                style={({ pressed }) => [styles.wordCard, pressed && styles.pressed]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.letterTile}>
                    <Text style={styles.letterText}>{initial}</Text>
                  </View>

                  <View style={styles.wordHead}>
                    <Text style={styles.word} numberOfLines={1}>
                      {item.word}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {item.partOfSpeech}
                      {item.category ? ` • ${item.category}` : ''}
                    </Text>
                    {item.syllableStress || item.pronunciationText ? (
                      <Text style={styles.stressText} numberOfLines={1}>
                        {item.syllableStress || `/${item.pronunciationText}/`}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.audioCol}>
                    <Pressable
                      onPress={() => playPronunciation(item.word, 0.88)}
                      style={styles.audioBtn}
                      accessibilityLabel={`Listen to ${item.word}`}
                    >
                      <Ionicons name="volume-high" size={17} color={colors.primary} />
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

                <Text style={styles.meaning} numberOfLines={2}>
                  {item.simpleMeaning}
                </Text>

                <View style={styles.cardFooter}>
                  <View style={styles.tagRow}>
                    <View style={[styles.levelPill, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.levelText, { color: badge.text }]}>
                        {item.isExternal ? 'Dictionary' : item.level}
                      </Text>
                    </View>
                    {item.synonyms?.slice(0, 2).map((syn) => (
                      <View key={syn} style={styles.synPill}>
                        <Text style={styles.synText}>{syn}</Text>
                      </View>
                    ))}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  ambientImage: {
    opacity: 0.65,
  },
  headerBlock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: 23,
  },
  countPill: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  countText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  searchBox: {
    ...shadows.inset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    minHeight: 50,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.text,
  },
  filterScroll: {
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  filterChip: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
    shadowColor: colors.primaryDark,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  filterTextActive: {
    color: colors.textOnPrimary,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: 112,
  },
  wordCard: {
    ...shadows.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  pressed: {
    transform: [{ scale: 0.982 }],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  letterTile: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  wordHead: {
    flex: 1,
  },
  word: {
    ...typography.heading,
    fontSize: 18,
    textTransform: 'capitalize',
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 1,
  },
  stressText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondaryDark,
    marginTop: 2,
  },
  audioCol: {
    alignItems: 'center',
    gap: 6,
  },
  audioBtn: {
    ...shadows.raisedSm,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slowBtn: {
    ...shadows.raisedSm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  slowText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.secondaryDark,
  },
  meaning: {
    ...typography.body,
    fontSize: 14,
    marginTop: spacing.md,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  levelPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  synPill: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  synText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});

export default DictionaryScreen;
