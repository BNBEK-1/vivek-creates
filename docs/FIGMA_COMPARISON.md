# Phase 1A Home comparison

## What could be verified

The connected Figma MCP returned this message during Phase 1A.

> You've reached the Figma MCP tool call limit on the Starter plan.

New design context requests for all five requested nodes, plus Home screenshot and Flight export, were blocked. The implementation uses the earlier Home desktop design context and light render, the Foundations response and page 0:1 metadata from Phase 0. The earlier asset URLs still resolved. The local PNG is the approved aircraft with its blue halo. The upload icon uses the two unmodified SVG layers. The app renders real HTML and React controls.

## Measured comparison

Coordinates are in CSS pixels from the top left. These checks run in Chromium with the FAQ and optional job description collapsed and no application data selected. Tests round geometry to the nearest CSS pixel. Each row matched the corresponding workspace rectangle, artwork rectangle and page height in light and dark modes.

| Reference                                                                         | Screen size | Workspace x, y, width, height | Flight x, y, width, height | File target x, y, width, height | Primary action y |
| --------------------------------------------------------------------------------- | ----------- | ----------------------------- | -------------------------- | ------------------------------- | ---------------- |
| [2:82](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=2-82) desktop  | 1440 × 1936 | 144, 408, 1152, 448           | 778, 43, 495, 371          | 176, 488, 412, 264              | 711              |
| [2:240](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=2-240) tablet | 834 × 1958  | 40, 360, 754, 520             | 420, 90, 340, 255          | 64, 432, 248, 276               | 655              |
| [2:162](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=2-162) mobile | 390 × 2515  | 20, 350, 350, 870             | 227, 107, 170, 128         | 40, 418, 310, 184               | 1107             |

The three light pages place the comparison panel at y=1154, 1176 and 1662 respectively. Privacy starts at 1414, 1436 and 1977. FAQ starts at 1566, 1588 and 2145. The desktop layout uses local Manrope 800 at 72/78 for the two-line title and Inter at 16/24 for the introduction.

## Review and fixes

- The first mobile rendering wrapped the title onto a third line at 390 px. Reducing the interpolated size to 25 px at this width restored both 34 px lines and moved the panel from 366 to 350 px.
- The artwork now uses the measured frame ratios. The original image remains local at 1280 × 960. The tablet artwork stops growing after 374 px to avoid clipping the halo near the 1100 px layout change.
- The initial browser test reported a visible font overhang as clipping. The test now checks horizontal bounds, clipped vertical content, two heading lines and positive gaps before and after the intro. Real browser screenshots were inspected after the changes.
- The layout was tested at 320, 375, 390, 768, 834, 1024, 1440 and 1920 CSS pixels in both themes. Keyboard checks covered skip, menu, focus restoration, FAQ, description, links and theme controls. File tests used synthetic values and memory-only fixtures.
- Local PNG captures are in designs/screenshots. Each of desktop, tablet and mobile has a light and dark file. This folder is ignored by Git.

## Visual sign-off still open

- Fresh reference renders for the responsive and dark variants could not be retrieved. The dark mappings use the measured neutral and accent families. Dark surface values and exact variable bindings are provisional. See [dark desktop 2:320](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=2-320) and [Foundations 4:266](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=4-266).
- The 768 and 1100 px layout transitions are implementation choices. Only the three measured widths were specified. Menu and About use local dialogs, Privacy scrolls to the Home section and FAQ uses native disclosure controls.
- Some body copy was truncated in the metadata. The privacy and status messages describe this working preview. The company, role, location, experience options and sample behavior use the approved screen labels and synthetic values. The disabled action has a status hint and keyboard tooltip.
- The measurements establish alignment of specific elements. Pixel-level approval, exact dark colors and a fresh copy review require the original frame exports or restored MCP quota. Browser evidence is from Chromium on Windows.

## Phase 1B selected resume

Figma MCP returned "You've reached the Figma MCP tool call limit on the Starter plan." Comparison uses saved measurements from the [selected frame](https://www.figma.com/design/qLlS1R0JD42B3NEYchYrlu?node-id=3-62). Fresh screenshot and dark palette comparison remain open.

| Width and frame | File panel x,y and size in px | Expanded form x,y and size in px |
| --------------- | ----------------------------- | -------------------------------- |
| 1440 / 3:62     | 144,278 496x270               | 664,278 632x670                  |
| 834 / 3:142     | 40,278 354x270                | 418,278 376x670                  |
| 390 / 3:103     | 20,244 350x270                | 20,538 350x670                   |

Chromium matched these bounds after correcting tablet spacing and privacy text wrapping. The expanded action starts 582 px below the form top. Real filenames wrap and errors can increase height. A regular selection starts with the optional description collapsed.

## Phase 1C signed-in browser review

The MCP Starter quota remained exhausted. The Figma canvas was readable in the signed-in browser. Reviewed desktop Analysis, Results, Editor, Export and Privacy, the Foundations board and selected responsive examples including tablet Analysis, dark tablet Results, mobile Editor, dark mobile Export, mobile About and dark mobile FAQ.

| Screen       | Applied from reference                                                       | Functional differences                                                                                       |
| ------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Analysis     | Centered 620 px card, five stage indicators, thin progress bar               | Explicit start and cancellable walkthrough only for the sample                                               |
| Results      | Two columns, 68 → 76 illustration, six weighted rows                         | Expandable details and explicit source limitations                                                           |
| Editor       | Review changes, suggestions on left, white A4 paper on right, stacked mobile | Original Mira PDF facts retained. Empty sections stay hidden on paper. Additional reset and preview controls |
| Export       | Vertical template choices and paper preview                                  | Font, margin, filename and format controls. Download disabled                                                |
| Public pages | Home link and single-column information cards                                | Wording describes current local features                                                                     |

The Home geometry regression at 390 px was corrected by removing redundant target text beside the sample label. The workflow uses existing theme tokens. Screen heights vary with controls, text and footer. Visual review was qualitative, without a pixel diff across every frame.
