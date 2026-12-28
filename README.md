# Simple Ionic Angular App for Managing Personal Expenses

This is an Ionic project designed to manage personal expenses with a minimalistic UI.

The Minimalistic Expense Manager stores data locally, ensuring that personal data stays on your device.

This project uses [Ionic](https://ionicframework.com/) as an app development platform and [Capacitor](https://capacitorjs.com/) to build the Android app.

## Features

- Add expenses with a name, category, date and amount; manage your own categories
- View expenses grouped by month with monthly subtotals
- Sort by newest, oldest, or amount (high/low); the choice is remembered
- Filter by category and search by name; the total follows the filters
- Tap an expense to edit it; delete with confirmation
- Light and dark mode; all data stays on the device

## Screenshots

<table>
  <tr>
    <th>Add an expense</th>
    <th>Manage categories</th>
    <th>View expenses</th>
    <th>Edit an expense</th>
  </tr>
  <tr>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/add-expense-dark.png">
        <img src="docs/screenshots/add-expense-light.png" width="250" alt="Add Expense screen with a filled-in form">
      </picture>
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/categories-dark.png">
        <img src="docs/screenshots/categories-light.png" width="250" alt="Add/Remove Category dialog">
      </picture>
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/view-expenses-dark.png">
        <img src="docs/screenshots/view-expenses-light.png" width="250" alt="View Expenses screen with search, category filter, sorting, month groups and the total">
      </picture>
    </td>
    <td>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/edit-expense-dark.png">
        <img src="docs/screenshots/edit-expense-light.png" width="250" alt="Edit Expense dialog with name, category, amount and date">
      </picture>
    </td>
  </tr>
</table>

<sub>Screenshots follow your GitHub light/dark theme. They are generated automatically from the latest `main` build. See [Updating the screenshots](#updating-the-screenshots).</sub>

## Development

Requires the Node.js version in [`.nvmrc`](.nvmrc) (`nvm use`).

```bash
npm ci            # install dependencies
npm start         # dev server at http://localhost:4200
npm run lint      # ESLint
npm test          # unit tests (Vitest)
npm run build     # production build into www/
npm run e2e       # end-to-end tests against the build (run `npm run build` first)
npx cap sync android   # copy the build into the Android project
```

### Tests

There are two kinds of automated tests. Both run on every pull request and push to `main`, and a release is only built when they pass.

- **Unit tests** (`src/**/*.spec.ts`, `npm test`) check single pieces of code: sorting, filtering, totals, the storage service, each screen's logic.
- **End-to-end tests** ([`e2e/`](e2e), `npm run e2e`) use the real app like a person would, in a phone-sized browser: adding an expense (and refusing invalid ones), picking a date, managing categories, the expense list with month groups and totals, sort, search and category filter, editing, deleting, and checking that everything is still there after the app is reopened. Every test starts with an empty app on a fixed date (15 January 2026), so results don't depend on the day you run them.

The first time, download the test browser with `npx playwright install chromium`. Useful options:

```bash
npm run build && npm run e2e         # run all end-to-end tests
npx playwright test --ui             # watch the tests click through the app, step by step
npx playwright test e2e/categories.spec.ts   # run one file
```

When an end-to-end test fails in CI, open the failed run and download the **e2e-report** artifact. It has a screenshot and a step-by-step trace of the failure (open the trace at [trace.playwright.dev](https://trace.playwright.dev)).

#### Checks on your computer (Git hooks)

So that broken code doesn't leave your computer, Git runs the checks for you. `npm ci` / `npm install` turns this on (it points Git at [`.githooks/`](.githooks)):

| When | What runs | Time |
|---|---|---|
| `git commit` | lint, unit tests | ~40 s |
| `git push` (a branch) | production build, end-to-end tests | ~60 s |

If a check fails, the commit or push is stopped and the error is shown. Fix it and try again. To skip the checks once (e.g. a work-in-progress commit), add `--no-verify`. Pushing only a tag skips the checks, because the tagged commit was already tested. CI runs all checks again on GitHub either way.

The tests don't cover what only exists on a phone: installing the APK, the Android back button, the keyboard, and how the screen looks around the status and navigation bars. Check those by hand after a release.

## Releasing

Merging to `main` never publishes a release. Dependabot and screenshot merges included. A release (APK + GitHub Release) is built **only when you push a version tag**:

```bash
git checkout main && git pull
git tag -a v1.2.0 -m "v1.2.0"
git push origin v1.2.0
```

The [release job](.github/workflows/main.yml) then:

1. Checks the tag looks like `vMAJOR.MINOR.PATCH` and points at a commit on `main`.
2. Runs lint, tests and build, then builds the APK with that version (`versionName` 1.2.0, `versionCode` 10200, so Android sees each release as newer).
3. Publishes a GitHub Release `v1.2.0` with `minimal-expense-manager-1.2.0.apk` and release notes generated from the merged PRs.

Use [semantic versioning](https://semver.org): patch for fixes, minor for new features, major for breaking changes. Minor and patch must stay below 100.

### One-time setup: the signing key

Android only installs **signed** APKs, so the release job signs every APK with your release key. A release fails with a clear error if the key isn't configured.

1. Create the key on your computer (run this **outside** the repository folder, and choose a strong password; use the same one for the key when asked):

   ```bash
   keytool -genkeypair -v -keystore minimal-expense-manager-release.keystore \
     -alias release -keyalg RSA -keysize 4096 -validity 10000
   ```

2. Copy it as text: `base64 -i minimal-expense-manager-release.keystore | pbcopy` (macOS).
3. In GitHub, **Settings → Secrets and variables → Actions → New repository secret**, add:

   | Secret | Value |
   |---|---|
   | `ANDROID_KEYSTORE_BASE64` | the copied text from step 2 |
   | `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
   | `ANDROID_KEY_ALIAS` | `release` |
   | `ANDROID_KEY_PASSWORD` | the key password (same as the keystore password) |

> **Back up the keystore file and its password somewhere safe** (e.g. a password manager). Android only accepts an update if it is signed with the **same** key as the installed app. If the key is lost, users have to uninstall the app (losing its data) to install a new version.

## Dependency updates

[Dependabot](.github/dependabot.yml) checks for new npm packages and GitHub Actions every Monday:

- **Patch and minor updates** are grouped (Angular, Ionic, Capacitor, dev tools, other libraries) and **merge automatically** once lint, tests and build pass ([auto-merge workflow](.github/workflows/dependabot-automerge.yml)).
- **Major updates** get a `needs-review` label and a comment, and wait for you. For Angular, close the PR and run `npx ng update @angular/core @angular/cli angular-eslint` instead, because `ng update` also migrates the code. For Capacitor, run `npx cap migrate`.
- TypeScript only gets patch updates; it moves with Angular majors.

## Updating the screenshots

The images in [`docs/screenshots/`](docs/screenshots) are captured by [`scripts/screenshots.mjs`](scripts/screenshots.mjs). The script uses Playwright to open the production build on a Pixel 7-sized screen, in light and dark mode, with fixed demo data and a frozen clock, so the images only change when the UI does.

The **screenshots** job in [`.github/workflows/main.yml`](.github/workflows/main.yml) keeps them up to date:

- **On every push to `main`** (after lint, tests and build pass), it regenerates the screenshots. If any image changed, it opens a pull request (branch `bot/update-screenshots`), or updates the one that's already open. Merge it to refresh the README. `main` only accepts changes through pull requests, so the job never pushes to it directly.
- **On pull requests**, it uploads the screenshots as a workflow artifact, so reviewers can see UI changes before merging. It does not commit.
- **Manually**, from *Actions → Build Ionic Angular App → Run workflow*.

To generate them locally:

```bash
npx playwright install chromium   # once
npm run build
npm run screenshots
```

Locally generated images can differ slightly from the CI ones (fonts differ between macOS and Linux). The next run on `main` replaces them with the CI version.
