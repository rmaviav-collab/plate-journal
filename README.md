# Plate Journal · יומן הצלחת

**A Hebrew, right-to-left food journal that helps people lose weight in a healthy, encouraging way.**
Describe a meal in your own words (or snap a photo) and AI splits it into items, with every
assumption shown so you can fix it before anything is saved.

**Live app: [plate-journal.web.app](https://plate-journal.web.app)** · works on phone and desktop,
installable, and keeps working offline.

<p align="center">
  <img src="docs/screenshots/today-mobile.png" width="260" alt="Today screen on a phone: the plate fills with what was eaten, the calorie target is in a sticky bar and a water bottle sits in the corner">
  <img src="docs/screenshots/ai-review-mobile.png" width="260" alt="AI review: shakshuka, sourdough bread, tahini and olive oil as separate items, each with its assumption, amount and calories, before saving">
  <img src="docs/screenshots/progress-mobile.png" width="260" alt="Progress: calories for the last 7 days against the target line, current weight and earned badges">
</p>
<p align="center">
  <img src="docs/screenshots/today-desktop.png" width="800" alt="The same journal on a desktop screen">
</p>
<p align="center">
  <img src="docs/screenshots/day-summary-mobile.png" width="260" alt="Day summary after dinner: what went well and up to three gentle ideas for tomorrow">
  <img src="docs/screenshots/today-mobile-dark.png" width="260" alt="Dark theme">
</p>

## Features

**Logging**

- **Free-text AI logging.** “Shakshuka with 2 eggs, two slices of sourdough and tahini” becomes
  separate items: every food, drink, sauce and oil on its own line. Portions are assumed Israeli-style,
  and each assumption is shown (“2 slices, medium”) and can be fixed before saving.
- **Photo analysis.** A photo is shrunk in the browser to 1024 px, sent for analysis and never
  stored. A quantity written in the text wins over what the photo suggests.
- **Food database of 327 common Israeli foods** with suggestions while you type. Picking one keeps
  the rest of your text, so you can log a whole meal from a single sentence. Works offline.
- **Manual entry** and **“My foods”**, kept for next time.
- **Edit** any logged item (amount or meal) and **copy a meal from yesterday**.
- **Five meals** (breakfast, 10 o'clock, lunch, dinner, snacks), chosen automatically by the hour.

**Feedback**

- **Daily target** (Mifflin–St Jeor) in a sticky bar, and an illustrated **plate** that fills up.
- **12 nutrients** compared to the recommended daily amounts for your sex and age.
- **2-litre water bottle**, **sport** (minutes and type), **streak**, **7-day chart**, **weight card**
  and **surprise badges**.
- A **day summary** that appears only after dinner: what went well, plus at most three gentle ideas.

**Your data**

- **Use it without an account** (everything stays on the device), or **sign in** with Google or
  email to sync. Signing in moves the device journal into the account.
- **Export** everything as JSON (complete) or CSV (opens in Excel with Hebrew headers).
- **Delete the account**: confirm with your password or Google, and every document is removed.
- **A plain-Hebrew [privacy page](https://plate-journal.web.app/privacy)**.

## Product decisions

| Decision                                                                                                                                                                                      | Why                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Review before saving.** AI results are a proposal with visible assumptions, not a fact.                                                                                                     | Calorie estimates from text or a photo are guesses. Showing the assumption (“1 tbsp olive oil for frying”) lets the user correct the thing that matters most. |
| **The database is always the fallback.** Every AI error message points back to the suggestions.                                                                                               | Offline, over the daily limit or when the model is busy, logging still takes seconds.                                                                         |
| **Safety floors in the target.** A deficit of at most 500 kcal, never below BMR, never below 1,200 kcal (women) or 1,500 kcal (men), and no weight-loss target at all when BMI is under 18.5. | A journal that pushes people to eat too little does harm.                                                                                                     |
| **Sport is a bonus, not a licence.** Exercise is shown as an extra on top of the planned deficit; the food target doesn't go up.                                                              | Exercise calories are easy to overestimate, and “earning” food back is a common reason diets stall.                                                           |
| **No “forbidden foods”, no scores.** Items are tagged _nutritious / regular / treat_. Tips are short, kind and practical, and the summary never grades the day with a number.                 | Shame doesn't help people stick with a habit; small wins do.                                                                                                  |
| **Gender-aware Hebrew.** The interface addresses the user according to the sex in their profile. AI tips are written in neutral language, because the model doesn't know who's reading.       | Hebrew is gendered; getting it wrong feels careless.                                                                                                          |
| **Free to run.** Firebase Spark plan, Gemini free tier, no billing account.                                                                                                                   | A personal project should cost nothing to keep online. The trade-offs are listed below.                                                                       |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (React PWA)"]
    UI["Screens<br/>today · progress · profile · settings"] --> J["JournalProvider<br/>(state, badges, toasts)"]
    J --> R{{"Repository"}}
    R --> L["LocalRepository<br/>localStorage"]
    R --> F["FirestoreRepository<br/>+ offline cache (IndexedDB)"]
    UI --> AI["AI service<br/>schema + validation"]
    SW["Service worker<br/>(Workbox)"]
  end
  F <--> FS[("Cloud Firestore<br/>owner-only rules")]
  UI --> AUTH["Firebase Auth<br/>Google / email"]
  AI --> GEM["Firebase AI Logic<br/>Gemini Developer API"]
  AI -. "count per day" .-> FS
  GH["GitHub Actions"] -->|"tests pass"| HOST["Firebase Hosting<br/>+ rules deploy"]
```

- **React 19 + TypeScript + Vite**, mobile-first, RTL, light and dark themes. Fonts (Secular One,
  Heebo) are self-hosted.
- **Pure logic in `src/lib`** (targets, nutrients, search, summaries, badges, export). Every
  function is unit-tested, with no React or Firebase involved.
- **One `Repository` interface, two implementations.** The same journal code runs on `localStorage`
  for guests and on Firestore for accounts. Firestore's local cache makes logging work offline, and
  saves are never awaited, so the UI doesn't wait for the server.
- **Firebase is loaded lazily**: guests download about 97 KB of JavaScript (gzip). The Firebase
  SDK arrives only when someone signs in.
- **AI answers are structured and distrusted.** Gemini returns JSON that matches a schema (`items[]`
  with 12 nutrients, quality, produce flag and assumption, plus a tip). The app then validates and
  caps every value, drops what doesn't make sense, and says so when an answer was partial.
- **Security rules** (`firestore.rules`): each user can read and write only their own documents, with
  validated shapes and sizes. The AI counter can only go up by one, only for today, and never past 20.
- **PWA**: a web app manifest and a Workbox service worker keep the whole app, including the food
  database, on the device. New versions wait for the user to tap “update”, so nothing typed is lost.

### Honest limitations

- **The daily AI limit isn't fully enforced.** It's counted in Firestore and enforced by the
  security rules, but on the free plan there's no server of our own, so a determined user could
  bypass the client. The real ceiling is Gemini's free quota, which pauses rather than bills.
- **App Check is off.** reCAPTCHA v3 for App Check is being retired, and its replacement needs a
  billing account. The code is ready (`src/firebase/config.ts`); setting a site key turns it on.
- **Free-tier data use.** On the free tier, Google may use the text and photos sent to Gemini to
  improve its products. Only the meal description and photo are sent, never a name, email or
  weight, and the privacy page says so plainly.
- **Estimates, not medical advice.** The values come from USDA FoodData Central and Israel's
  Ministry of Health tables, and from the model; they are estimates.

## Quality

| Check                                       | What it covers                                                                                                                                                                         |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vitest** (230 tests)                      | Calculations, search, validation of AI answers, export, every screen and flow with Testing Library.                                                                                    |
| **Firestore rules tests** (9)               | Run against the emulator: owner-only access, document shapes, the daily AI counter.                                                                                                    |
| **Playwright** (68 runs, phone and desktop) | Logging, editing, sport, progress, sign-in and sign-out, moving a guest journal into an account, account deletion, export, offline use. Runs against the Auth and Firestore emulators. |
| **Accessibility**                           | axe (WCAG 2.2 AA) on every screen in both themes, keyboard-only logging, 44 px touch targets, skip link, labelled regions and live status messages.                                    |
| **ESLint + Prettier + `tsc`**               | Strict TypeScript, React hooks rules, jsx-a11y.                                                                                                                                        |

**CI/CD** (`.github/workflows/ci.yml`): every push and pull request runs all of the above. A push
to `main` that passes deploys the Firestore rules and publishes the site. A pull request from this
repository gets a 7-day preview link. The only secret is a narrowly scoped deploy service account,
stored in GitHub Actions secrets.

## Run locally

Requirements: Node 22+ (CI uses 24) and, for the emulators, Java 21.

```bash
npm install
npm run dev            # http://localhost:5173, using the project's public Firebase config
```

```bash
npm run check          # types, lint, formatting, unit tests
npm run test:rules     # Firestore security rules (starts the emulator)
npm run test:e2e       # Playwright on phone + desktop (starts the Auth and Firestore emulators)
```

To use your own Firebase project, replace the public web config in `src/firebase/config.ts` and the
project id in `.firebaserc`. You'll need Authentication (Google and Email/Password), Firestore and
AI Logic with the Gemini Developer API. `VITE_USE_EMULATORS=1 npm run dev` connects to local
emulators instead.

```
src/
  app/        Root, session, Firebase wiring, AI service, PWA registration
  features/   today · progress · profile · sport · settings · auth · privacy
  lib/        pure logic: targets, nutrients, search, summaries, badges, export
  store/      Repository interface + localStorage and Firestore implementations
  data/       foods.json (the food database)
e2e/          Playwright tests
tests/rules/  Firestore security rules tests
```

## Built with AI

This app was built in collaboration with **Claude** (Anthropic) as an AI pair programmer. I set the
product direction, the features, the health-safety rules and the design. Claude wrote most of the
code and tests in small milestones, each checked, committed and explained before the next. I made
the product and privacy decisions and did all the setup that needed a person: Firebase, Google
Cloud and GitHub secrets.

---

_Plate Journal gives general estimates only and isn't a substitute for medical advice. For a
personal nutrition plan, talk to a dietitian or a doctor._
