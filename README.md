# Wishboard

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=wishboards_wishboard&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=wishboards_wishboard)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=wishboards_wishboard&metric=coverage)](https://sonarcloud.io/summary/new_code?id=wishboards_wishboard)
[![Mutation Status](https://img.shields.io/endpoint?style=flat&url=https%3A%2F%2Fbadge-api.stryker-mutator.io%2Fgithub.com%2Fwishboards%2Fwishboard%2Fmain)](https://dashboard.stryker-mutator.io/reports/github.com/wishboards/wishboard/main)

Offline wish board for conventions, built to run on a Raspberry Pi or similar local device.

## Goals

- Run entirely disconnected from the Internet
- Provide tablet/kiosk views for wish entry and search
- Provide a rotating big-screen display of active wishes
- Support admin review and removal of flagged content
- Use a lightweight local database and open source stack
- Support identity-aware search compatibility for wishes and users
- Optional, privacy-preserving AI assistance (tag extraction & semantic search with $0 offline heuristics or free-tier cloud)

## Architecture

- Backend: Node.js + Express
- Database: libSQL/SQLite — a local file under `data/` for a bare `npm start`; the Docker/kiosk path runs a separate `libsql-server` container, and serverless uses hosted Turso
- Frontend: React + Vite
- Offline Hosting: static assets served locally by Express

## Project structure

- `src/server/` — backend Express API, matchmaking, AI worker, and static file serving
- `src/client/` — React + TypeScript app for kiosk, search, admin, and display
- `src/cli/` — unified deployment, database, and administration CLI (`wishboard`)
- `profiles/` — event profile taxonomies, matching rules, themes, and SVG sticker assets
- `docs/` — Astro Starlight documentation site (separate npm project)
- `data/` — local libSQL/SQLite file + uploaded images (bare install / kiosk bind mount)

## Getting started

### Using Docker (Recommended)

You can run Wishboard using the pre-built Docker container and `docker-compose.yml` published in this repository:

```bash
docker compose up -d
```

This will automatically pull the necessary images and start both the Wishboard backend and its internal libSQL database instance.

### AWS Serverless Deployment

For cloud deployments, Wishboard can be deployed to your own AWS account using **AWS SAM (CloudFormation)**, running completely serverless on Lambda, API Gateway, S3, CloudFront, and a hosted **Turso** (libSQL) database — no VPC or EFS.

Deployments are fully automated via **GitHub Actions** and an OIDC connection, so you don't need to manually configure infrastructure after the initial setup.

See the [**AWS Deployment Guide**](aws-serverless/deploy-instructions.md) for step-by-step setup instructions, teardown procedures, and pricing estimates.

### Local Installation

1. Install dependencies:

   ```bash
   npm install
   ```

2. Build the client and start the server:

   ```bash
   npm start
   ```

3. Open a browser to `http://localhost:3000`

## Development

- `npm run dev` — start Vite development server for the client and the Express backend concurrently with hot-reloading (runs `predev` to prepare profile assets)
- `npm run build` — produce production assets in `dist/` (runs `prebuild` to prepare profile assets and download offline fallback fonts)
- `npm run build:cli` — bundle the CLI into `dist/wishboard.js`
- `npm start` — build and launch the Express server
- `npm run storybook` — launch the Storybook UI component catalog at `http://localhost:6006` (`npm run build:storybook` to build `storybook-static/`)
- `npm run api:spec` — regenerate `api/openapi.json` from Zod route schemas (`npm run api:spec:check` to verify no spec drift)
- `npm run api:types` — regenerate TypeScript client API types in `src/client/src/api/schema.d.ts`
- `npm run analyze:taxonomy` — run the static profile taxonomy analyzer (`scripts/analyze-taxonomy.js`)
- `npm test` — run the unit & integration test suite (`npm run test:watch` for watch mode, `npm run test:coverage` for coverage reporting)
- `npm run test:integration` — run the dedicated integration test suite
- `npm run test:e2e` — run Playwright end-to-end tests (`npm run test:e2e:ui` for interactive UI mode)
- `npm run lint` — lint the codebase with ESLint (`npm run lint:fix` to auto-fix)
- `npm run type-check` — type-check the app source with the TypeScript compiler
- `npm run format` — format the codebase with Prettier (`npm run format:check` to verify only)
- `npm --prefix docs run build` — build the Astro Starlight documentation site (`npm --prefix docs run dev` for local preview)

### Code quality & git hooks

Husky git hooks run automatically: a **pre-commit** hook lints and formats staged files
(via lint-staged), and a **pre-push** hook builds and runs the test suite. The same
checks — lint, type-check, format, build, tests, gitleaks secret scanning, and the
SonarQube scan — also run in CI on every push and pull request.

## Documentation

Wishboard features a comprehensive, searchable documentation site powered by Astro Starlight. The documentation is automatically built and deployed to GitHub Pages.

👉 **[View the Wishboard Documentation](https://wishboards.github.io/wishboard)** _(Note: If you have forked this repository, this will be your fork's GitHub Pages URL)_

The documentation includes:

- **Deployment Guides** — [Local Kiosk Deployment](docs/src/content/docs/deployment-guide.md) and [AWS Serverless Deployment](docs/src/content/docs/serverless-deployment.md).
- **Hardware & Kiosk Validation Matrix** — [Physical hardware and companion mobile UX checklist](docs/src/content/docs/hardware-validation-matrix.md).
- **Event Profiles** — [Managing event profiles, themes, and declarative SVG stickers](docs/src/content/docs/event-profiles.md).
- **Matching Rules** — [Identity matchmaking engine and `validateRuleset` graph validation](docs/src/content/docs/matching-rules.md).
- **Optional AI, Semantic Search & Taxonomy Governance** — [Local/cloud AI assistance, review flows, and Governance Queue](docs/src/content/docs/ai-features.md).
- **UI Component Catalog (Storybook)** — [Component catalog guide](docs/src/content/docs/component-catalog.md) (published live at `/storybook/`).
- **Mutation Testing** — [Stryker mutation testing guide](docs/src/content/docs/mutation-testing.md) (nightly report published at `/mutation/`).
- **Forking & Bootstrapping Guide** — [Setting up CI/CD, AWS OIDC, and Turso on a fork](docs/src/content/docs/forking-guide.md).
- **Architecture & Design** — Technical decisions in `docs/src/content/docs/adr/` and design documents in `docs/src/content/docs/design/`.

The raw Markdown source files for the documentation are located in `docs/src/content/docs/`.

## User Interface

- The web interface is **mobile-first** and features large tap targets suitable for kiosk touchscreens. Identity fields use tap-friendly autocompletion suggestion pills.
- The UI is **self-documenting**: users can tap the inline info toggle (`ⓘ`) next to input fields to read conversational, non-intrusive help text explaining how matchmaking and attributes work.
- **Cross-device continuity**: To support users switching from kiosks to phones, the system generates QR codes encoding deep links. Anonymous wish creators can scan a QR code to securely manage their specific wish on their phone, and registered users can scan a QR code from their account page to instantly auto-login via a session token URL.
- **Anonymous Wish Claiming**: Registered users can adopt previously anonymous wishes into their account using the wish ID and passphrase.

## Remote access

- The production server listens on all network interfaces by default, so remote developers can access the app if the host is reachable on port `3000`.
- Use `http://<host>:3000/` to open the live preview.
- For cloud or tunneling-based development, expose port `3000` securely and point collaborators to the same URL.

## Contributing & Releases

Wishboard uses `release-please` and GitHub Actions to automatically manage semantic versioning and changelogs.

- To cut a new release, merge a Pull Request into `main` using Conventional Commits (e.g., `feat: added poster`, `fix: proxy error`).
- A Release PR will automatically be opened. Merging that PR will publish a new Docker image to `ghcr.io`.

## Administration & Monitoring

- **Admin Account**: An admin account is created automatically on first run. Default credentials can be customized via `WISHBOARD_ADMIN_USERNAME` and `WISHBOARD_ADMIN_SECRET` environment variables.
- **Live Matching Rules Editor (`Rules`)**: Create, edit, sort, and delete matching rules (`enrichment`, `acceptance`, `expansion`, `cross_match`, `exclusion`) directly in the database without restarting or redeploying.
- **Content Moderation (`Flags`) & User Accounts (`Users`)**: Review and resolve flagged wishes, manage accounts and passphrase resets, and run the **Demo Seeder** to populate sample users and wishes for development or testing.
- **Branding Studio (`Branding`)**: Customize theme presets (`midnight`, `daylight`, `corkhouse`, `high-contrast`), colors (with live WCAG AA contrast checks), board textures, tagline, and uploaded raster logo/background assets.
- **Taxonomy Governance Queue (`Governance`)**: Review quorum-gated runtime `taxonomy_proposals`, promote approved categories or rules directly into live DB overrides / `rules` (validated by `validateRuleset`), match bundled `CC0-1.0` / `MIT` SVG stickers or synthesize sanitized geometric SVGs, and **Export YAML** / SVG patch bundles for offline profiles.
- **System Overview (`System`)**: Displays live **AI Engine** runtime status (`Disabled`, `local`, or `cloud` + active model), the **Live Metrics Dashboard** (Recharts graphs for local CPU/memory/HTTP metrics or AWS CloudWatch metrics for Lambda, API Gateway, and CloudFront), and a live-tailing **Log Viewer** (rotating files in `data/logs` locally or AWS CloudWatch Logs in serverless mode).
- **Event Poster (`Poster`)**: Printable event poster view (`#poster`) with QR onboarding.

## Administration CLI

Wishboard provides a unified command line interface (`wishboard`) to automate deployments, configure environments, and manage OIDC authentication. Global flags `--dry-run` and `--event-profile <name>` apply across commands.

### Installation

During local development, you can invoke the CLI directly using Node:

```bash
node src/cli/wishboard.js --help
```

Or run it via `npx` once dependencies are installed:

```bash
npx wishboard --help
```

### Supported Commands

#### Fork & Site Bootstrapping

Bootstrap a repository fork with CI/CD scanner secrets, AWS OIDC deployment roles, database provisioning, and optional AI SSM configuration in one step:

```bash
npx wishboard bootstrap \
  --sonar-token <token> \
  --stryker-key <key> \
  --gitleaks-license <license> \
  --turso-db <db-name>
```

Optional AI flags: `--ai-api-key <key>`, `--ai-api-key-ssm <name>`, `--enable-ai`, `--ai-provider <cloud|local|noop>`, and `--skip-ai` (plus `--skip-oidc`, `--skip-secrets`, `--skip-db`). Add `--dry-run` to preview external resources and commands before creating them.

#### GitHub Actions OIDC Setup & Teardown

Configure or destroy GitHub Actions OIDC authentication with AWS:

```bash
# Setup OIDC template and configure repository secrets/variables
npx wishboard oidc setup --org <github_org> --repo <repo_name> --region <aws_region>

# Teardown OIDC template and delete secrets/variables
npx wishboard oidc destroy --org <github_org> --repo <repo_name> --region <aws_region>
```

Add `--dry-run` to preview the underlying commands without executing them.

#### Kiosk & Remote Deployments

Deploy, configure, or run Wishboard on a Raspberry Pi kiosk with a specific event profile:

```bash
# Deploy to Raspberry Pi over SSH using default 'lifestyle' profile
npx wishboard kiosk deploy --user pi --host raspberrypi.local --mode dev

# Deploy with a custom event profile, skip setup script, and override Docker Compose pull policy
npx wishboard kiosk deploy --event-profile professional --mode dual --skip-setup --pull-policy missing

# Local Pi setup or container run
npx wishboard kiosk setup --mode prod --domain wishboard.example.com
npx wishboard kiosk run --mode dev --pull-policy missing
```

Both `kiosk deploy` and `kiosk run` also support `--app-version <version>`, `--reset-rules`, `--pull-policy <always|missing|never>`, `--enable-ai`, and `--ai-provider <noop|local|cloud>`.

#### AWS Serverless Deploy & Teardown

Build and deploy (or tear down) the serverless stack:

```bash
# Deploy: prepare profile assets, build frontend + backend, deploy stack, upload assets, invalidate CloudFront
npx wishboard serverless deploy --mode dev --event-profile lifestyle --region <aws_region>

# Deploy with optional Cloud AI enabled via SSM
npx wishboard serverless deploy --mode prod --event-profile lifestyle \
  --enable-ai --ai-provider cloud --ai-api-key-ssm /wishboard/ai/gemini-api-key

# Deploy only the frontend to an already-deployed stack with a professional profile
npx wishboard serverless deploy --frontend-only --event-profile professional

# Tear down a stack (a non-dev/production stack additionally requires --force)
npx wishboard serverless destroy --stack-name <stack> --force
```

Options fall back to `aws-serverless/samconfig.toml`, then to your AWS config. Additional flags include `--profile`, `--stack-name`, `--project-name`, `--domain`, `--cert-domain`, `--hosted-zone-id`, `--acm-cert-arn`, `--database-url`, `--database-auth-token-ssm`, `--ai-model`, `--skip-frontend-upload`, `--dry-run`, and `--guided`.

#### Database Administration

Reset passwords or matching rules, store SSM auth tokens, and run verified backups/restores:

```bash
# Reset a user passphrase (remote URLs optionally supported via --url and --admin)
npx wishboard db reset-password <username> [new_passphrase]

# Reset matching rules to bundled defaults (remote URLs optionally supported via --url, --admin, and --force)
npx wishboard db reset-rules

# Store a Turso/libSQL database auth token in AWS SSM Parameter Store as a SecureString
npx wishboard db set-ssm-token /wishboard/dev/turso-auth-token "<token>" --region us-east-1

# Back up the database + uploaded images, verify recoverability, and retain the 14 newest snapshots
npx wishboard db backup --database-url <url> [--auth-token <token>] [--images-dir <dir> | --s3-bucket <bucket>] [--out <dir>] [--verify] [--strict] [--keep 14] [--copy-to <dir>] [--archive-s3-bucket <bucket>] [--archive-s3-prefix <prefix>]

# Recovery test: restore a backup into a throwaway database and check integrity (--latest picks the newest snapshot)
npx wishboard db verify-backup <backup_dir> [--latest] [--strict]

# Restore a backup (use --force to overwrite a target that already contains data)
npx wishboard db restore <backup_dir> --database-url <url> [--auth-token <token>] [--images-dir <dir> | --s3-bucket <bucket>] [--force]
```

#### Build Management

Manage event profile assets and offline fallback fonts:

```bash
# Copy the active event profile's theme.css and static assets (including stickers) into src/client/public/
npx wishboard build prepare-profile --event-profile lifestyle

# Prepare profile assets and download fallback Google fonts for offline kiosk execution
npx wishboard build download-fonts
```

#### User Authentication & Tokens

Generate session tokens:

```bash
# Generate an authenticated session token for a user (optionally pass --passphrase)
npx wishboard auth token <username> --url <base_url>
```

## Notes

- The system is designed for a private Wi-Fi network and on-device deployment.

## License

Wishboard core software is licensed under the **Creative Commons Attribution-NonCommercial 4.0 International Public License (CC BY-NC 4.0)** — see [LICENSE](LICENSE). Bundled seed taxonomy references and SVG sticker assets carry permissive third-party licenses (`Apache-2.0`, `MIT`, or `CC0-1.0`) documented in [profiles/PROVENANCE.md](profiles/PROVENANCE.md) and [profiles/provenance.json](profiles/provenance.json).
