import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LoadingView from '../components/LoadingView';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadows } from '../styles/theme';

import LoginScreen from '../modules/auth/screens/LoginScreen';
import RegisterScreen from '../modules/auth/screens/RegisterScreen';
import OnboardingScreen from '../modules/onboarding/screens/OnboardingScreen';
import DashboardScreen from '../modules/vocabulary/screens/DashboardScreen';
import DailyVocabularyScreen from '../modules/vocabulary/screens/DailyVocabularyScreen';
import DictionaryScreen from '../modules/dictionary/screens/DictionaryScreen';
import WordDetailScreen from '../modules/dictionary/screens/WordDetailScreen';
import FlashcardsScreen from '../modules/flashcards/screens/FlashcardsScreen';
import ArticulationScreen from '../modules/articulation/screens/ArticulationScreen';
import SpeakingPracticeScreen from '../modules/speaking/screens/SpeakingPracticeScreen';
import QuizzesScreen from '../modules/quizzes/screens/QuizzesScreen';
import QuizAttemptScreen from '../modules/quizzes/screens/QuizAttemptScreen';
import ProgressScreen from '../modules/progress/screens/ProgressScreen';
import ChallengeScreen from '../modules/challenge/screens/ChallengeScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: { active: 'home', inactive: 'home-outline' },
  Dictionary: { active: 'search', inactive: 'search-outline' },
  Speaking: { active: 'mic', inactive: 'mic-outline' },
  Challenge: { active: 'trophy', inactive: 'trophy-outline' },
  Progress: { active: 'stats-chart', inactive: 'stats-chart-outline' },
};

const FloatingTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvt, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvt, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  const bottomInset = Math.max(insets.bottom, 10);

  return (
    <View style={[styles.tabOuter, { paddingBottom: bottomInset + 6 }]} pointerEvents="box-none">
      <View style={styles.tabDock}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const isFocused = state.index === index;
          const iconPair = TAB_ICONS[route.name] || { active: 'ellipse', inactive: 'ellipse-outline' };

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel || label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.tabItem}
            >
              <View style={[styles.iconPill, isFocused && styles.iconPillActive]}>
                <Ionicons
                  name={isFocused ? iconPair.active : iconPair.inactive}
                  size={20}
                  color={isFocused ? colors.primary : colors.textMuted}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const MainTabs = () => (
  <Tab.Navigator
    tabBar={(props) => <FloatingTabBar {...props} />}
    screenOptions={{
      tabBarHideOnKeyboard: true,
      headerStyle: {
        backgroundColor: '#FFFFFF',
        elevation: 0,
        shadowOpacity: 0,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      },
      headerTitleStyle: { fontWeight: '800', color: colors.text },
      headerTintColor: colors.text,
      sceneStyle: { backgroundColor: colors.background },
    }}
  >
    <Tab.Screen name="Home" component={DashboardScreen} options={{ title: 'Learn' }} />
    <Tab.Screen name="Dictionary" component={DictionaryScreen} options={{ title: 'Dictionary' }} />
    <Tab.Screen name="Speaking" component={SpeakingPracticeScreen} options={{ title: 'Speak' }} />
    <Tab.Screen name="Challenge" component={ChallengeScreen} options={{ title: '30-Day' }} />
    <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: 'Progress' }} />
  </Tab.Navigator>
);

const AppNavigator = () => {
  const { user, isAuthenticated, bootstrapping } = useAuth();

  if (bootstrapping) {
    return <LoadingView message="Starting English Vocabulary & Articulation..." />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#FFFFFF' },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '800', color: colors.text },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: 'Create Account' }}
            />
          </>
        ) : !user?.onboardingCompleted ? (
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="DailyVocabulary"
              component={DailyVocabularyScreen}
              options={{ title: 'Daily Vocabulary' }}
            />
            <Stack.Screen
              name="WordDetail"
              component={WordDetailScreen}
              options={{ title: 'Word Details' }}
            />
            <Stack.Screen
              name="Flashcards"
              component={FlashcardsScreen}
              options={{ title: 'Flashcards' }}
            />
            <Stack.Screen
              name="Articulation"
              component={ArticulationScreen}
              options={{ title: 'Articulation Drills' }}
            />
            <Stack.Screen
              name="Quizzes"
              component={QuizzesScreen}
              options={{ title: 'Quizzes' }}
            />
            <Stack.Screen
              name="QuizAttempt"
              component={QuizAttemptScreen}
              options={{ title: 'Quiz' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  // Crisp white footer zone protects the tab dock and Android system navigation bar from bleed-through
  tabOuter: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(218, 232, 248, 0.72)',
    paddingTop: 8,
    paddingHorizontal: 14,
  },
  tabDock: {
    ...shadows.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    height: 62,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  iconPill: {
    width: 42,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: colors.primaryLight,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
});

export default AppNavigator;
