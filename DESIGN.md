# Project structure

```text
vivek-creates/
├── src/
│   ├── components/
│   ├── pages/
│   ├── features/
│   │   ├── resume-parser/
│   │   ├── resume-analysis/
│   │   ├── company-research/
│   │   ├── optimization/
│   │   └── export/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   ├── store/
│   └── styles/
├── worker/
├── designs/
├── tests/
├── public/
├── docs/
├── AGENTS.md
├── DESIGN.md
├── SECURITY.md
├── README.md
├── LICENSE
└── .gitignore
```

# vivek.creates design reference

[Approved Figma file](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu) · [Foundations](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=4-266) · [Home desktop](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=2-82)

Phase 1A implements Home. The original project tree above is preserved. The owner still needs to choose a license.

## Evidence and limits

Figma MCP page 0:1 has 114 screen frames plus artwork, component masters and the design system. Each state has desktop, mobile and tablet variants in light and dark. The measurements below come from frame metadata, Home desktop design context and the Foundations render. Home returned an empty variable dictionary. The separate system variable query reached the MCP limit. CSS names are local mappings. See the Phase 1A notes below for measured checks and inferred values.

## Color and type

| Role                                   | Value                                 | Use                            |
| -------------------------------------- | ------------------------------------- | ------------------------------ |
| Canvas / surface                       | #FAFAF8 / #FFFFFF                     | Page and workspace             |
| Ink / muted / border                   | #111113 / #62626B / #E5E5E8           | Content, secondary copy, rules |
| Primary                                | #245BFF                               | CTA, links and focus stroke    |
| Success / review                       | #16835C / #B86A00                     | Foundation swatches            |
| Ready                                  | #126549 on #DDF6EC                    | Badge                          |
| Needs review                           | #884800 on #FFF0D5                    | Badge                          |
| Hero / divider                         | #000000 / #26272C                     | Shared navigation              |
| Theme control                          | #1b1c22 / #35363c                     | Surface and border             |
| Dot / headline accent / eyebrow / body | #5280FF / #7196FF / #91AFFF / #CED0D9 | On black                       |
| File target                            | #F3F6FF / #A9BCFF                     | Surface and dashed outline     |
| Example                                | #0B0C10                               | Before and after panel         |

Use Manrope ExtraBold (800) for headings. Desktop size/line height in px is 72/78 with −4% tracking for display, 36/51 for sections, 21/30 for panel titles and 25/35 for the wordmark. The latter three use −2.5% tracking. Inter Regular 14–16 for copy, 16/24 for hero body, 12/18 for hints and Inter SemiBold 14/20 for actions. The eyebrow is 11/16 with 9% tracking. Use local font files.

## Responsive reference

| Home frame   | Width × height | Gutter / content | Hero height | Workspace y / height | Inner padding | File target | Field width |
| ------------ | -------------- | ---------------- | ----------- | -------------------- | ------------- | ----------- | ----------- |
| Mobile 2:162 | 390 × 2515     | 20 / 350         | 430         | 350 / 870            | 20            | 310 × 184   | 310         |
| Tablet 2:240 | 834 × 1958     | 40 / 754         | 440         | 360 / 520            | 24            | 248 × 276   | 205         |
| Desktop 2:82 | 1440 × 1936    | 144 / 1152       | 488         | 408 / 448            | 32            | 412 × 264   | 310         |

All measurements use px. Navigation height is 72 with a 40 px theme control. Mobile shows Menu and stacks the file and role fields. Tablet and desktop use inline links, two workspace columns and a 16 px gap between paired inputs. The panel overlaps the hero by 80 px. The headline line boxes measure 34, 48 and 78 px respectively. Artwork sizes are 170 × 128, 340 × 255 and 495 × 371. Use the Flight artwork at 1:2 when building Home.

Test at each measured width. These are viewport references. The exact transition between layouts is unspecified. The shell interpolates gutters between the measured widths and caps content at 1152 px. Dark Home references are 2:400, 2:478 and 2:320 respectively.

## Reusable parts

The base spacing step is 8 px. Inputs are 44 px high, buttons 48 px, both with 10 px radii and 14 px horizontal padding. The file target has a 14 px radius and the workspace 20 px.

| Source            | Pattern                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------- |
| 1:8, 1:9, 1:11    | Upload glyph (24, displayed at 32), primary action, company field                         |
| 4:282, 4:287      | Review card 352 × 182, discard dialog 390 × 210                                           |
| 4:294, 4:300      | Ready and Needs review pills, height 36 and radius 18                                     |
| 4:296, 4:298      | Estimate tooltip 304 × 48, focus specimen 352 × 50 with 2 px blue border and 12 px radius |
| 2:85, 2:99, 2:101 | Navigation, resume workspace, file drop zone                                              |

## Screen index

Light desktop starting nodes on page 0:1. Resolve the corresponding width and theme by frame name.

- Home 2:82, Selected 3:62, Analysis 3:304, Results 3:462, Editor 3:728, Export 3:1096.
- Privacy 3:1386, About 3:1520, FAQ 3:1636, Menu 3:1770.
- Success 3:1922, Cancelled 3:2044, Failure 3:2166, Invalid 3:2288, Protected 3:2410, Scanned 3:2532, Research 3:2672, AI 3:2794, Empty 3:2916.

Home prototype links include theme switching, Privacy, sample selection, job description, analysis, FAQ and About. Validate transitions with the relevant frame before adding behavior. Resolve references to Word export in mock copy against the approved PDF/DOCX output scope.

## Phase 1A implementation notes

The [browser comparison](docs/FIGMA_COMPARISON.md) records the measured layout and review limits. The shared CSS entry is src/styles/index.css. Tailwind theme aliases reference the same CSS variables used by controls.css and home.css. The page uses a single semantic document in both themes. Layout changes use two main transitions.

| Width             | Home layout                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Below 768 px      | Stacked workspace, Menu dialog and one-column example. Below 370 px reduce inner spacing. Keep the two-line display clear of Flight  |
| 768–1099 px       | Inline navigation, two workspace columns and two paired field rows. At 834 px the workspace has 24 px padding and a 32 px column gap |
| 1100 px and wider | 32 px workspace padding and 40 px column gap. Center the shell at a maximum 1152 px                                                  |

These media queries are inferred. Dark Home uses a black hero, a #0B0C10 page, a #15161B card, #35363C rules, #B9BBC6 muted copy and #91AFFF secondary actions. Verify this provisional combination against the dark reference when access returns. User-selected theme values are light and dark. Both themes keep the Figma hero and local Flight artwork.

Upload uses the 1:8 cloud and arrow at their original dimensions with the 32 px instance scale. Input, Select, Textarea and Card compose native HTML through the existing shadcn cn helper. Native dialog handles modal focus and Escape. Details and summary provide keyboard control of the FAQ. The optimizer uses aria-disabled and a focusable explanation. The disabled state and preview privacy wording reflect the Phase 1A scope.

## Phase 1C reference notes

Signed-in Figma canvas review followed an MCP Starter quota failure. Desktop frames at 1440 px showed Analysis 858 px high, Results 982, Editor 1238, Export 1154 and Privacy 864. Reference content starts at x 144. Approximate panel widths are 620 for analysis, 496 for the first dashboard/editor column, 540 for paper and 760 for information cards. Mobile editor stacks the paper below editing controls. Results tablet uses two columns. Foundations confirmed Manrope ExtraBold, Inter and the existing primary blue.

The implementation keeps the actual fictional PDF facts, labels illustrative data, adds explicit controls, and disables generation. Heights adapt to content. Exact dark surface values and full cross-variant pixel comparisons remain open.

## Phase 1D

The mobile dark Home and desktop selected canvas were reviewed in the signed-in browser. Dark card and drop tones are visual approximations. The original flight.png remains available. Web delivery uses a same-size WebP and small favicon. The normalized cloud SVG retains the Figma viewBox and CSS dimensions. Keep exact color binding and physical-device sign-off open.
