# Muscles Hub Android — Mobile Application

This is the dedicated native mobile project for **Muscles Hub**, engineered with **React Native**, **Expo SDK**, **Expo Router**, and **TypeScript** adhering to the **Metallic Night** visual identity.

---

## 1. Project Architecture

Strictly isolated from backend (`IMPLEMENTATION/`) and web (`muscles-hub-web/`).

```
muscles-hub-mobile/
├── app/
│   ├── _layout.tsx                  # Root layout: Theme, Language, AuthProvider, Protected Routing
│   ├── index.tsx                    # Startup entrypoint & auth-aware gateway
│   ├── (auth)/                      # Authentication route group
│   │   ├── _layout.tsx
│   │   └── login.tsx                # Native Login Screen with show/hide password & validation
│   ├── onboarding/                  # Profile completion flow
│   │   ├── _layout.tsx
│   │   ├── index.tsx                # Onboarding gateway
│   │   ├── trainee-profile.tsx      # Trainee Profile completion (DOB, heightCm, sex, timeZone)
│   │   └── coach-profile.tsx        # Coach Profile completion (title, specialties, bio, certs)
│   ├── (trainee)/                   # Trainee area with dedicated navigation
│   │   ├── _layout.tsx
│   │   └── index.tsx
│   ├── (coach)/                     # Coach area with dedicated navigation
│   │   ├── _layout.tsx
│   │   └── index.tsx
│   └── (admin)/                     # Admin area with system moderation preview
│       ├── _layout.tsx
│       └── index.tsx
├── src/
│   ├── api/
│   │   ├── authApi.ts               # POST /api/Auth/login & GET /api/Auth/profile-status
│   │   ├── client.ts                # Centralized Fetch client with automatic Bearer token injection
│   │   ├── config.ts                # Environment URL resolution (10.0.2.2 emulator / LAN IP)
│   │   ├── profileApi.ts            # Trainee & Coach profile creation/update endpoints
│   │   ├── queryClient.ts           # TanStack Query client
│   │   └── types.ts                 # Strongly-typed responses & ApiError
│   ├── components/common/           # Metallic Night UI components
│   │   ├── Badge.tsx                # Semantic status badges
│   │   ├── Button.tsx               # Touch-friendly button variants
│   │   ├── Card.tsx                 # Gunmetal and elevated cards
│   │   ├── Header.tsx               # Header with RTL back navigation & language switch pill
│   │   ├── Input.tsx                # Form input with show/hide password toggle & RTL support
│   │   ├── ScreenContainer.tsx      # Safe-area & keyboard-avoiding wrapper
│   │   └── Text.tsx                 # Typography with RTL auto-alignment
│   ├── context/
│   │   └── AuthContext.tsx          # Session restoration, login, logout, profile status check
│   ├── i18n/                        # Localization (English LTR & Arabic RTL)
│   │   ├── locales/
│   │   │   ├── ar.json              # Arabic translations
│   │   │   └── en.json              # English translations
│   │   ├── index.ts                 # i18next configuration
│   │   └── LanguageContext.tsx      # Dynamic language switcher
│   ├── navigation/                  # Role-based bottom navigation & route guards
│   │   ├── BottomNavigationBar.tsx
│   │   ├── roleTabs.tsx
│   │   ├── types.ts
│   │   └── useProtectedRoute.ts     # Protected routing and authorization redirect guards
│   ├── theme/                       # Metallic Night tokens & reduced-motion support
│   └── utils/
│       ├── jwt.ts                   # Pure JS base64url JWT parser & expiration detector
│       └── secureStore.ts           # Expo SecureStore token & session abstraction
└── tests/                           # Isolated Jest test suites
    ├── apiConfig.test.ts
    ├── auth.test.ts                 # Login, logout, JWT expiration, 401 handling
    ├── isolation.test.ts            # Workspace isolation verification
    ├── localization.test.ts         # English LTR, Arabic RTL symmetry
    ├── profileCompletion.test.ts    # Profile rules, Admin exemption, Coach promotion
    ├── secureStore.test.ts          # Hardware keystore operations
    └── theme.test.ts                # Metallic Night design tokens
```

---

## 2. Milestone 2: Authentication & Profile Completion Integration

### Backend Endpoints & DTO Contracts (Inspected from Backend Source)

1. **Authentication:**
   - `POST /api/Auth/login`
     - Request: `LoginDto { email: string, password: string }`
     - Response: `AuthResponseDto { token: string, userId: number, email: string, fullName: string, role: string, expiresAtUtc: string, isProfileComplete: boolean }`
   - `GET /api/Auth/profile-status`
     - Header: `Authorization: Bearer <token>`
     - Response: `AuthResponseDto` with live role priority and profile completion status.

2. **Trainee Profile Completion:**
   - `POST /api/nutrition/trainees/profile`
   - Request: `UpdateTraineeProfileDto { dateOfBirth: string (YYYY-MM-DD), heightCm: number (> 0), sexCategory?: string, timeZoneId?: string }`
   - Rule: Required if primary role is `Trainee`.

3. **Coach Profile Completion:**
   - `POST /api/nutrition/coaches/profile`
   - Request: `UpdateCoachProfileDto { professionalTitle: string, specialties?: string, bio?: string, qualifications?: string }`
   - Rule: Required if primary role is `Coach`. Must have `professionalTitle` and at least one of (`specialties` or `bio`).

4. **Role Priority & Admin Exemption:**
   - Role Priority: `Admin > Coach > Trainee`.
   - `Admin` accounts are completely exempt from profile completion.
   - When a `Trainee` is promoted to `Coach`, their primary role becomes `Coach`, requiring `CoachProfile` completion.

5. **Token Storage & Expiration:**
   - Stored exclusively in **Expo SecureStore** (`muscles_hub_access_token`).
   - AsyncStorage is strictly blocked and never imported for tokens.
   - No refresh-token endpoint exists on backend; when JWT expires or returns 401, session is cleared and user is redirected to Login.

---

## 3. Running & Verifying

### Run Unit & Integration Tests:
```bash
npm test
```
All 28 tests pass across 7 test suites.

### Run TypeScript Verification:
```bash
npm run type-check
```

### Start Expo Development Server:
```bash
npm start
```
