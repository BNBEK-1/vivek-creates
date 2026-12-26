# vivek.creates

The audited frontend includes a fictional walkthrough. The personal workspace checks one PDF or DOCX up to 5 MB (5,000,000 bytes) in the browser. Choose a file or try the fictional Mira Shah sample. Enter company and job title, then select Optimize My Resume to validate the input. For a personal file, select Extract text locally after validation. A pasted job description enables local keyword comparison, with expandable excerpts from both inputs. Open the results to see the [local estimate and evidence](docs/ATS_SCORING.md). Without a supported job description, review general document health. The sample uses illustrative values. Reset clears the workspace. Only theme preference persists. No API keys are needed.

## Start locally

Use Node 24 and npm 11, the verified toolchain. Git is needed for version control. Run these commands from the project root in PowerShell.

```powershell
npm ci
npx playwright install chromium --only-shell
npm run dev
```

Open the local URL printed by Vite, usually http://127.0.0.1:5173. Ctrl+C stops the dev server. The .env.example file is informational. Keep all real credentials outside this directory.

## Command guide in Hinglish

| Command                                        | Kya karta hai aur kyun                                                                                             | Output ka matlab                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `Get-ChildItem -Force`                         | Hidden files bhi dikhata hai taaki existing kaam safe rahe                                                         | Name aur Mode mein files aur folders dikhenge                                                |
| `node -v`, `npm -v`, `git --version`           | Runtime, package manager aur version control check karte hain                                                      | Version number ka matlab tool accessible hai                                                 |
| `git rev-parse --show-toplevel`                | Repo ki root directory dhoondhta hai                                                                               | Path mila toh repo hai. Fresh folder mein error aa sakta hai                                 |
| `git init -b main`                             | Naye project mein local history ka setup karta hai. Yahan ek baar ho chuka hai                                     | Initialized empty Git repository ka matlab main branch ready hai                             |
| `git status -sb`, `git remote -v`              | Local changes aur connected remotes check karte hain                                                               | ?? ka matlab untracked. Khaali remote list ka matlab koi remote configured nahi hai          |
| `npm view vite version engines`                | Registry se Vite version aur required Node range laata hai                                                         | Installed Node us range mein hona chahiye                                                    |
| `npm install --save-exact <package>`           | Approved package ka fixed version manifest aur lockfile mein save karta hai. Development tools ke liye -D add karo | added packages mein indirect dependencies bhi count hoti hain                                |
| `npm ci`                                       | Lockfile se reproducible install karta hai. Existing node_modules ko replace karta hai                             | Successful exit ka matlab lockfile aur manifest match hue                                    |
| `npm ls --depth=0`                             | Installed direct dependencies verify karta hai                                                                     | Missing ya invalid entry aaye toh version issue check karo                                   |
| `npx playwright install chromium --only-shell` | Matching headless browser local cache mein rakhta hai                                                              | Browser ka path ya download progress dikhega. Playwright purane unused builds hata sakta hai |
| `npm run dev`                                  | React changes locally dekhne ke liye Vite start karta hai                                                          | Local URL milta hai. Terminal active rehta hai                                               |
| `npm run typecheck`                            | Strict TypeScript checks chalata hai, JS files generate nahi karta                                                 | Exit 0 aur koi diagnostic nahi matlab types pass                                             |
| `npm run lint`                                 | ESLint code patterns, Hooks aur privacy guardrails check karta hai                                                 | File aur line number problem ki location batate hain                                         |
| `npm run format`, `npm run format:check`       | Pehla Prettier se files likhta hai. Doosra sirf formatting verify karta hai                                        | All matched files ka matlab formatting consistent hai                                        |
| `npm test`                                     | Vitest se unit logic run karta hai                                                                                 | Passed count aur failed assertions dikhte hain                                               |
| `npm run build`                                | Typecheck ke baad Vite optimized files dist/ mein banata hai                                                       | Bundle sizes aur built in ka matlab local build ready hai                                    |
| `npm run preview`                              | Latest dist/ locally serve karta hai                                                                               | Local URL se production build inspect kar sakte ho                                           |
| `npm run test:e2e`                             | Build ke baad Playwright khud preview start karke Chromium mein checks chalata hai                                 | Passing browser tests ka matlab navigation, storage, picker aur layout tests pass hue        |
| `npm audit`                                    | Package metadata ko registry advisories se compare karta hai                                                       | Zero ka matlab is scan mein koi known advisory match nahi hui                                |
| `git check-ignore -v .env resume.pdf`          | Dummy paths par ignore rules verify karta hai                                                                      | Matching rule aur line number milte hain                                                     |

## Packages

| Installed group                                                                                        | Purpose                                              |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| react, react-dom                                                                                       | Components and browser rendering                     |
| vite, @vitejs/plugin-react, typescript, @types/node, @types/react, @types/react-dom                    | Dev server, React refresh, bundling and strict types |
| tailwindcss, @tailwindcss/vite                                                                         | CSS utilities and theme generation                   |
| clsx, tailwind-merge                                                                                   | shadcn/ui class composition and conflict resolution  |
| @fontsource-variable/manrope, @fontsource-variable/inter                                               | Locally served Figma typography                      |
| eslint, @eslint/js, globals, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh | JS, browser, TypeScript and React rules              |
| prettier                                                                                               | Consistent formatting                                |
| vitest, @playwright/test                                                                               | Unit and production preview checks                   |

Direct versions live in package.json. The lockfile records the full dependency tree. shadcn/ui uses the manual configuration in components.json with aliases, CSS variables and the cn helper. Add component-specific packages only when using a component. See the [manual setup](https://ui.shadcn.com/docs/installation/manual) and [Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite).

## Home and browser verification

Open http://127.0.0.1:5173 when Vite is running on the default port. For local UI testing use only fictional data. The About and Menu dialogs close with Escape. Tab moves between actions. Enter or Space activates the focused control. The optional job description retains its draft while collapsed.

Run `npm run build` before `npm run test:e2e`. Playwright starts the preview on 127.0.0.1:4174. Run `npm exec --offline -- prettier --write src tests` to format only application and test files. Offline yahan installed CLI use karta hai. Prettier output mein unchanged ka matlab existing formatting pehle hi correct thi.

[Browser and Figma comparison](docs/FIGMA_COMPARISON.md) lists the measured sizes and pending design checks. Manually captured PNGs use empty or fictional states in designs/screenshots. Keep real files and data out of screenshots.

## Project map

- [DESIGN.md](DESIGN.md) holds the original tree and measured design references.
- [Product requirements](docs/PRD.md), [architecture](docs/ARCHITECTURE.md) and [ATS rules](docs/ATS_SCORING.md) describe the planned workflow.
- [Roadmap](docs/ROADMAP.md) and [progress](docs/PROGRESS.md) track milestones.
- Read [security rules](SECURITY.md), the [security plan](docs/SECURITY_PLAN.md) and [contributor instructions](AGENTS.md) before changes.

[GitHub project](https://github.com/BNBEK-1/vivek-creates) opens from the navigation. Released under the [MIT License](LICENSE).

## Phase 1C walkthrough

Run `npm run dev` and open the local URL printed by Vite. Try a sample resume → Optimize My Resume → Explore sample analysis → Start walkthrough → View sample results → Review Optimized Resume → Continue to export.

React Router URL ke hisaab se screen choose karta hai. Back aur Forward se draft memory mein rehta hai. Refresh se session clear hota hai. Personal file ko locally extract karke results dekho. Target badalne par purana report clear ho jata hai. Sample ke numbers Northstar example ke liye fixed hain. Target fields badalne se score recalculate nahi hota. Downloads disabled hain.

See [application routes and models](docs/ARCHITECTURE.md#phase-1c) and [verification](docs/PROGRESS.md#phase-1c).

## Phase 1D audit

[Findings](docs/FRONTEND_AUDIT.md) · [Tests](docs/TEST_REPORT.md) · [Performance](docs/PERFORMANCE_REPORT.md) · [Security](docs/SECURITY_REVIEW.md) · [Future contracts](docs/PHASE_2_READINESS.md)

- `npm exec --offline -- playwright install firefox webkit` installed Playwright CLI se matching browser engines download karta hai. First install ke liye network chahiye.
- `npm run test:e2e -- --browser=all --workers=4` ek production preview par teen engines mein tests chalata hai. Browser count ko unique scenarios se alag padhein.
- `npm audit` lockfile ke packages ko known advisories se match karta hai. Zero findings future safety ki guarantee nahi hain.
- Local synthetic screenshots and measurements stay ignored in designs/screenshots/phase-1d. The local gallery is index.html inside that folder. Never capture real documents.

## Public job lookup

Optional lookup after a personal file check uses [verified Greenhouse boards](docs/SUPPORTED_COMPANIES.md). Start npm run dev:worker alongside npm run dev. Agree to the company and title before submitting. Review the full listing and confirm a copy for the local rubric. [Setup and limits](docs/COMPANY_RESEARCH.md).

## Current handoff

Start with [the project handoff](PROJECT_HANDOFF.md), [final audit](docs/FINAL_AUDIT.md), [privacy review](docs/PRIVACY_REVIEW.md), [release checklist](docs/RELEASE_CHECKLIST.md), [deployment guide](docs/DEPLOYMENT_GUIDE.md), [local AI spec](docs/LOCAL_AI.md), [current risks](docs/KNOWN_ISSUES.md), [verification log](docs/PROGRESS.md#integration-review) and [roadmap](docs/ROADMAP.md).
