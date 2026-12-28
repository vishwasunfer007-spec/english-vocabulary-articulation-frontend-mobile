import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import LoadingView from '../components/LoadingView';
import { useAuth } from '../context/AuthContext';
import { colors } from '../styles/theme';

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

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerStyle: {
        backgroundColor: colors.surface,
        borderBottomWidth: 2,
        borderBottomColor: colors.border,
      },
      headerTitleStyle: { fontWeight: '800', color: colors.text },
      headerTintColor: colors.text,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopWidth: 2,
        borderTopColor: colors.border,
        height: 62,
        paddingBottom: 6,
        paddingTop: 6,
      },
      tabBarIcon: ({ focused, color, size }) => {
        const icons = {
          Home: focused ? 'home' : 'home-outline',
          Dictionary: focused ? 'search' : 'search-outline',
          Speaking: focused ? 'mic' : 'mic-outline',
          Challenge: focused ? 'trophy' : 'trophy-outline',
          Progress: focused ? 'stats-chart' : 'stats-chart-outline',
        };
        return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
      },
    })}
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
    return <LoadingView message="Starting English Articulation App..." />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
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

export default AppNavigator;
