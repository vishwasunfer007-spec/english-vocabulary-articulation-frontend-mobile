<div align="center">
  <img src="assets/applogo.png" alt="English Vocabulary & Articulation Logo" width="132" />
  <h1>English Vocabulary &amp; Articulation App</h1>
  <p><strong>Mobile Frontend</strong> — React Native + Expo SDK 58 • Pure <code>#FFFFFF</code> Neumorphism + Glassmorphism UI • Live Sarvam AI Voice Agent</p>
  <p>
    <a href="https://english-vocabulary-articulation-api.vercel.app/api/v1/health/integrations"><strong>Live Backend API</strong></a> •
    <a href="https://github.com/vishwasunfer007-spec/english-vocabulary-articulation-apis">Backend Repo</a> •
    <a href="https://github.com/vishwasunfer007-spec/english-vocabulary-articulation-admin">Admin Repo</a>
  </p>
</div>

---

## Full Project Overview

The **English Vocabulary & Articulation App** helps students, job seekers, and working professionals build vocabulary and speak clearly and confidently in **10–15 minutes a day**. It is organized as three connected repositories sharing one live REST API:

| Part | Stack & Hosting | Key Modules | Repository / Live Link |
|---|---|---|---|
| **Mobile App** *(this repo)* | React Native + Expo SDK 58 (EAS Builds) | Onboarding, Learn Hub, Daily Vocab, Dictionary, Flashcards, Articulation, **Live AI Voice Call (Auto Mic)**, Speak & Translate, Quizzes, Challenges, Motivation Hub | [english-vocabulary-articulation-frontend-mobile](https://github.com/vishwasunfer007-spec/english-vocabulary-articulation-frontend-mobile) |
| **Backend REST API** | Node.js + Express + MongoDB Atlas (Vercel) | 16 modular REST APIs, JWT refresh auth, **Sarvam AI** (`105b` Agent, `bulbul:v3` TTS, `saarika:v2.5` STT, `mayura:v1` Translate), EJS `/api-tester` | [english-vocabulary-articulation-apis](https://github.com/vishwasunfer007-spec/english-vocabulary-articulation-apis) • [Live API](https://english-vocabulary-articulation-api.vercel.app/api/v1) |
| **Web Admin Panel** | React 19 + Vite 6 (Firebase Hosting) | Role-protected Login, Overview & Live API Health, Vocabulary CMS, Quizzes, Users, Challenges, Pilot Feedback | [english-vocabulary-articulation-admin](https://github.com/vishwasunfer007-spec/english-vocabulary-articulation-admin) • `englishvoca-admin` |

```mermaid
flowchart LR
  M["Mobile App\n(Expo / React Native)"] -->|HTTPS REST / JWT| API["Backend API\n(Express on Vercel)"]
  A["Web Admin Panel\n(React + Vite on Firebase)"] -->|HTTPS REST / Admin JWT| API
  API --> DB[("MongoDB Atlas\n(Mongoose)")]
  API --> SA["Sarvam AI\n105B Agent • bulbul:v3 TTS\nsaarika:v2.5 STT • mayura:v1 Translate"]
```

### 10-Line Product Plan Coverage
1. **Goal:** Build vocabulary and speaking confidence in **10–15 min/day**.
2. **Users:** Students, job seekers, and working professionals (especially non-native English speakers).
3. **Onboarding:** Short vocabulary & speaking placement test sets level, goal, daily target & language.
4. **Daily Vocabulary:** Daily words with simple meanings, **Hindi & Tamil** support, examples, synonyms/antonyms & audio (`0.6x` slow option).
5. **Retention:** Spaced-repetition flashcards, daily quizzes, and sentence-making practice.
6. **Articulation:** Record & replay voice with syllable stress guides, WPM pace & STT accuracy checks.
7. **Speaking Practice:** **Gemini Live–style AI Voice Call** (`Interviews`, `Meetings`, `Daily Chat`, `1-Min Talk`), Auto Mic, barge-in, Quick Speak & Speak + Translate.
8. **Motivation:** Streaks, badges, 7-day progress charts, and Weekly (7-day) & 30-day challenges.
9. **Tech:** React Native/Expo + Express + MongoDB Atlas + live **Sarvam AI** (all keys stored only on backend).
10. **Launch:** Free Pilot (50–100 beta users) with in-app feedback, upcoming Pro plan, and full Web Admin CMS.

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

---

## Packages & Versions (All Projects)

### Mobile Frontend (`english-vocabulary-articulation-app` v`1.0.0`)
| Package | Version | Purpose |
|---|---|---|
| `expo` | `~58.1.5` | Managed React Native framework & SDK |
| `react` | `19.3.0` | UI library |
| `react-native` | `0.88.2` | Native mobile runtime |
| `@react-navigation/native` | `^7.5.5` | Core navigation container |
| `@react-navigation/native-stack` | `^7.22.0` | Native stack screens |
| `@react-navigation/bottom-tabs` | `^7.24.0` | Bottom tab navigator (`FloatingTabBar`) |
| `@expo/vector-icons` | `^15.0.2` | Ionicons icon set |
| `axios` | `^1.23.0` | Centralized REST API client & JWT interceptor |
| `expo-audio` | `~58.0.12` | Voice recording, metering & Sarvam WAV playback |
| `expo-secure-store` | `~58.0.4` | Encrypted token & session persistence |
| `expo-speech` | `~58.0.4` | On-device TTS fallback |
| `expo-status-bar` | `~58.0.6` | Status bar control |
| `react-native-safe-area-context` | `~5.11.1` | Notch & Android 3-button safe-area insets |
| `react-native-screens` | `~4.31.0` | Native screen optimization |
| `EAS CLI` (`eas.json`) | `>= 28.5.0` | Cloud APK / AAB / iOS builds |

### Web Admin Panel (`english-articulation-admin` v`1.0.0`)
| Package | Version | Type |
|---|---|---|
| `react` / `react-dom` | `^19.0.0` | dependency |
| `axios` | `^1.7.9` | dependency |
| `firebase` | `^13.5.1` | dependency |
| `lucide-react` | `^0.469.0` | dependency |
| `vite` | `^6.0.7` | devDependency |
| `@vitejs/plugin-react` | `^4.3.4` | devDependency |

### Backend API (`english-articulation-backend` v`1.0.0`, Node `>=18.0.0`)
| Package | Version | Type |
|---|---|---|
| `express` | `^4.21.2` | dependency |
| `mongoose` | `^8.9.5` | dependency |
| `axios` | `^1.7.9` | dependency |
| `bcryptjs` | `^2.4.3` | dependency |
| `cors` | `^2.8.5` | dependency |
| `dotenv` | `^16.4.7` | dependency |
| `ejs` | `^7.0.2` | dependency |
| `express-rate-limit` | `^7.5.0` | dependency |
| `helmet` | `^8.0.0` | dependency |
| `joi` | `^17.13.3` | dependency |
| `jsonwebtoken` | `^9.0.2` | dependency |
| `morgan` | `^1.10.0` | dependency |
| `multer` | `^1.4.5-lts.2` | dependency |
| `jest` | `^29.7.0` | devDependency |
| `nodemon` | `^3.1.9` | devDependency |
| `supertest` | `^7.0.0` | devDependency |

### AI Tools, Speech APIs & Model Versions
| Capability | Provider / Tool | Model / API Version | Status |
|---|---|---|---|
| **AI Voice Agent & Feedback (LLM)** | Sarvam AI | `sarvam-105b-conversations` | Live (primary) |
| **Text-to-Speech (TTS)** | Sarvam AI | `bulbul:v3` | Live (primary) |
| **Speech-to-Text (STT)** | Sarvam AI | `saarika:v2.5` | Live (primary) |
| **Translation** | Sarvam AI | `mayura:v1` | Live (primary) |
| **AI Feedback / Role-Play** | OpenAI | `gpt-4o-mini` | Optional (if active key set) |
| **Speech-to-Text** | Google Cloud STT | REST `v1` | Optional fallback |
| **Translation** | Google Cloud Translate | REST `v2` | Optional fallback |
| **Device TTS Fallback** | `expo-speech` | `~58.0.4` | Built-in mobile fallback |
