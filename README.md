# English Vocabulary & Articulation App — Mobile Frontend

Cross-platform mobile app built with **React Native + Expo SDK 58 (JavaScript + `StyleSheet`)** featuring a pure `#FFFFFF` white canvas paired with a **hybrid Neumorphism + Glassmorphism** UI/UX design system and a **Gemini Live–style hands-free AI Voice Agent**.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo `~58.1.5`, React `19.3.0`, React Native `0.88.2` |
| Navigation | `@react-navigation/native`, `native-stack`, `bottom-tabs` (custom safe-area `FloatingTabBar`) |
| HTTP Client | Axios (single centralized `src/services/api.js`, private `API_BASE_URL`) |
| Audio & Voice | `expo-audio` (recording, metering, Sarvam WAV playback), `expo-speech` (device TTS fallback) |
| Storage & Auth | `expo-secure-store` (persistent one-time login + rotating JWT refresh tokens) |
| Safe Area & Icons | `react-native-safe-area-context`, `react-native-screens`, `@expo/vector-icons` (Ionicons) |
| Builds | EAS Build (`development`, `preview` APK, `production` AAB / iOS App Store) |

---

## Design System (Mobile Only)

Defined in `src/styles/theme.js`:
- **Official Brand Palette**: Royal Blue (`#0088FF`), Sky Cyan (`#00A8F3`), Bookmark Gold (`#FFB703`), Deep Navy (`#0A1D4E`)
- **Canvas & Surfaces**: Pure `#FFFFFF` white background with subtle ambient `src/assets/images/auth-bg.png`
- **Soft UI Presets**: `shadows.card` (frosted glass + raised neumorphic), `shadows.raisedSm` (pills & icon buttons), `shadows.inset` (recessed inputs & tracks), `shadows.glass` (floating dock & hero overlays)
- **Bottom Navigation**: Custom in-flow safe-area `FloatingTabBar` that stays cleanly above Android 3-button navigation and iOS Home Indicator, and automatically hides while the keyboard is open.

---

## Project Structure

```text
frontend/
├── App.js                         # SafeAreaProvider + AuthProvider + StatusBar + AppNavigator
├── app.json                       # Expo config, app icon (./assets/applogo.png), permissions
├── eas.json                       # EAS build profiles (development, preview APK, production)
├── package.json
├── .env.example                   # Live vs Local API switcher template
├── assets/
│   └── applogo.png                # App icon, adaptive icon, and favicon
└── src/
    ├── assets/images/auth-bg.png  # Pure #FFFFFF ambient backdrop with subtle blue/gold accents
    ├── components/
    │   ├── AppButton.js           # Raised soft-UI pill buttons
    │   ├── AppCard.js             # Glass / Neumorphic / inset card wrapper
    │   ├── AppInput.js            # Recessed neumorphic text input
    │   ├── EmptyState.js
    │   ├── LoadingView.js
    │   ├── ProgressBar.js         # Recessed glossy track (supports custom trackColor)
    │   └── ScreenContainer.js     # Safe-area + KeyboardAvoidingView + ambient background
    ├── context/
    │   └── AuthContext.js         # Persistent one-time login, silent profile refresh, manual logout
    ├── hooks/
    │   ├── useAudioFeedback.js    # Sarvam AI bulbul:v3 WAV TTS + expo-speech fallback
    │   └── useVoiceRecorder.js    # expo-audio recording, metering, silence auto-stop & WPM pace
    ├── navigation/
    │   └── AppNavigator.js        # Auth / Onboarding / MainTabs stack + FloatingTabBar
    ├── services/
    │   ├── api.js                 # Single centralized API client (Live/Local switch, JWT refresh)
    │   ├── auth.service.js        # Re-export wrapper from api.js
    │   ├── learning.service.js    # Re-export wrapper from api.js
    │   ├── speech.service.js      # expo-speech helper
    │   └── storage.js             # expo-secure-store token & profile persistence
    ├── styles/
    │   └── theme.js               # Brand colors, typography, spacing, radius, shadows
    ├── utils/
    │   └── formatters.js
    └── modules/
        ├── auth/screens/          # LoginScreen (email or username), RegisterScreen
        ├── onboarding/screens/    # OnboardingScreen (persona, goal, target, vocab + speaking test)
        ├── vocabulary/screens/    # DashboardScreen (Learn tab), DailyVocabularyScreen
        ├── dictionary/screens/    # DictionaryScreen (search, filters, audio), WordDetailScreen
        ├── flashcards/screens/    # FlashcardsScreen (spaced repetition)
        ├── articulation/screens/  # ArticulationScreen (stress guides, pace & STT check)
        ├── speaking/screens/      # SpeakingPracticeScreen + LiveVoiceCallModal (AI Voice Agent)
        ├── quizzes/screens/       # QuizzesScreen, QuizAttemptScreen
        ├── challenge/screens/     # ChallengeScreen (Weekly 7-day & 30-day challenges)
        └── progress/screens/      # ProgressScreen (streaks, 7-day chart, badges, edit profile, feedback)
```

---

## Key Features

- **Persistent Auth**: Login with **email or username**; session stays signed in via `expo-secure-store` until explicit Sign Out (or `401`/`403` token rejection).
- **Onboarding Placement**: Short vocabulary + speaking check sets learner group, goal, daily target (`5`/`10`/`15`), and explanation language (`English`, `Hindi`, `Tamil`).
- **Learn Hub & Daily Vocabulary**: Daily rotated words with meanings, Hindi/Tamil regional support, normal/`0.6x` audio pronunciation, examples, synonyms/antonyms, favorites, and inline sentence practice.
- **Dictionary**: Live search, horizontal icon filter bar (`All`, `Favorites`, `Beginner`, `Intermediate`, `Advanced`), monogram word cards, stress guides, and quick audio playback.
- **Speaking Studio (`Speak` tab)**:
  - **Gemini Live–Style AI Voice Call** (`LiveVoiceCallModal.js`): Multi-ring animated orb with 5-bar live equalizer waveform, voice-level halo reactivity, **hands-free Auto Mic** (auto-opens after agent speaks & auto-sends on pause), instant **barge-in** interruption, agent quick-switcher (`Sarah`, `David`, `Maya`, `Alex`), distinct **Sarvam AI `bulbul:v3`** voices (`priya`, `shubh`, `ishita`, `rohan`), live captions, transcript drawer, and end-of-call **AI Scorecard**.
  - **Quick Speak**: Read-aloud drills with word-by-word green/red match highlighting and WPM pace feedback.
  - **Speak & Translate**: Voice/text translation across English & Indian languages (`Hindi`, `Tamil`, `Telugu`, `Kannada`, `Malayalam`, `Marathi`, `Bengali`, `Gujarati`) powered by **Sarvam AI `saarika:v2.5` + `mayura:v1`**.
- **Motivation Hub (`Progress` & `30-Day` tabs)**: Current/best streak, total minutes, active days, live Weekly Challenge banner, metric-switchable 7-day chart (`Words` / `Minutes` / `Tasks`), symmetrical badge grid, live **Speech, TTS & AI Stack** health monitor, **Edit Profile**, **Plans**, and **Pilot Feedback**.

---

## Live vs Local API Configuration

All API calls route through **`src/services/api.js`**. No backend URLs are ever shown in the UI, and no provider keys live in the mobile app.

Copy `.env.example` to `.env`:

```env
# Set to false for Live Vercel API, or true for Local backend
EXPO_PUBLIC_USE_LOCAL_API=false

# Live Vercel backend URL (default)
EXPO_PUBLIC_API_URL=https://english-vocabulary-articulation-api.vercel.app/api/v1

# Local backend URL (used when EXPO_PUBLIC_USE_LOCAL_API=true)
# Android emulator: http://10.0.2.2:5000/api/v1 | Physical device: http://<YOUR_LAN_IP>:5000/api/v1
EXPO_PUBLIC_LOCAL_API_URL=http://localhost:5000/api/v1
```

> After changing `.env`, restart Expo with cache cleared: `npx expo start -c`.

---

## Run Locally

```powershell
cd frontend
npm install
npx expo start -c
```

Shortcuts in Expo terminal:
- `a` — Open Android emulator
- `i` — Open iOS simulator
- `r` — Reload app on device
- Scan QR code with **Expo Go** on Android/iOS (same network for local API, or anywhere with the live Vercel API)

---

## EAS Build Profiles (`eas.json`)

All profiles are pre-configured to point to the live HTTPS Vercel API:

| Profile | Command | Output |
|---|---|---|
| Development | `npx eas build --profile development --platform android` | Internal dev client |
| Preview APK | `npx eas build --profile preview --platform android` | Installable Android `.apk` |
| Production (Android) | `npx eas build --profile production --platform android` | Play Store `.aab` (auto-increment) |
| Production (iOS) | `npx eas build --profile production --platform ios` | App Store distribution |
