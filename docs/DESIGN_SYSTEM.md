# BridgeIn design system

BridgeIn serves candidates, recruiters, and admins across professional networking and hiring workflows. Give each screen a clear title, a visible next action, and enough room to scan profiles, jobs, applications, and messages. Use neutral surfaces with a restrained violet accent. Prefer opaque surfaces, hairline borders, and quiet elevation.

## Codebase and migration

- React Router defines routes in `src/App.tsx`. Most signed-in views share `src/pages/MainLayout.tsx` and the role-aware sidebar. The shell uses a bottom navigation bar below `lg` and a 14rem desktop rail. Login, interview, and submitted résumé views have their own layouts.
- Reusable primitives live in `src/components/ui`. The shadcn registry style is `base-lyra` with Base UI, TypeScript, and CSS variables. The installed primitives include Button, Input, Label, Badge, Avatar, Tooltip, and Sonner. Several feature dialogs already use Base UI directly. Preserve their keyboard and focus semantics when restyling or consolidating them.
- Tailwind v4 runs through the Vite plugin. `src/index.css` owns the theme and `@theme inline` mappings. Legacy styles include neutral shadcn presets, a monospace root, a dark toaster, and page-local dark colors, blur, and shadows. Forms and icon sets vary across screens.
- Apply `bridgein-theme` to the redesigned page’s outer presentation wrapper and add `bg-background text-foreground font-product`. Its default scheme is light. A `dark` class on the scope or an ancestor switches its tokens to dark. Place portaled popups within the theme scope through the primitive’s portal container, or apply the same scope and mode to the portaled subtree. This foundation does not set a global theme preference or add a theme toggle.

## Color and elevation

Use semantic utilities such as `bg-background`, `text-foreground`, `bg-card text-card-foreground`, `border-border`, and `ring-ring`. The CSS holds the canonical values. Cards, popovers, and sidebar surfaces use the same foreground as the canvas.

| Role | Light | Dark |
| --- | --- | --- |
| Canvas / text | `#F8F7FB` / `#201B2D` | `#111018` / `#F4F1FA` |
| Card / popover | `#FFFFFF` / `#FFFFFF` | `#191723` / `#201D2C` |
| Primary / label | `#5B3CC4` / `#FFFFFF` | `#BBA9FF` / `#20143B` |
| Primary hover / active | `#4C30AA` / `#422795` | `#C9BBFF` / `#AB95F5` |
| Secondary / label | `#EEEDF4` / `#322B44` | `#2B2738` / `#E7E1F1` |
| Muted / supporting text | `#F1EFF6` / `#5F586E` | `#242132` / `#B6AEC5` |
| Accent / selected label | `#EEE9FF` / `#4930A1` | `#362862` / `#DED2FF` |
| Divider / input border / focus ring | `#DED9E8` / `#8C839C` / `#6D4CDA` | `#373244` / `#777087` / `#BBA9FF` |
| Destructive / label | `#B4233A` / `#FFFFFF` | `#FF9CA9` / `#451321` |
| Success / label | `#E6F5ED` / `#175A38` | `#173426` / `#94DFB2` |
| Warning / label | `#FFF2D9` / `#724806` | `#3B2D19` / `#F6CB83` |
| Info / label | `#E8EFFF` / `#294995` | `#202D50` / `#B4CAFF` |
| Error / label | `#FBE9ED` / `#972539` | `#42232E` / `#FFB6C1` |

Use 1px borders for structural separation and the stronger `border-input` where a control boundary identifies an interactive field. Flat surfaces are the default. Use `shadow-surface` sparingly for a raised card and `shadow-overlay` for floating menus and dialogs. Use `rounded-md` (8px) for controls and `rounded-lg` (10px) for cards and overlays. Reserve full rounding for avatars and compact status badges.

## Typography and spacing

Use the system sans-serif stack via `font-product`. Use JetBrains Mono for code or technical identifiers. Use tabular numerals for aligned counts, times, and comparisons. Preserve semantic heading levels and let titles wrap.

| Role | Size and line height | Weight |
| --- | --- | --- |
| Page title, `text-page-title` | 28 / 35px | 650 |
| Section title, `text-section-title` | 20 / 28px | 600 |
| Body | 16 / 24px | 400 |
| Controls and compact body | 14 / 20px | 400–500 |
| Metadata and badges | 12 / 16px | 400–600 |

Use Tailwind’s 4px spacing grid. Use 4–8px within labels and icon pairs, 12–16px within control groups, 16–24px inside cards, and 24–32px between major sections. Align content to shared gutters. Keep prose close to 65 characters per line and let data layouts use the width they need.

## Responsive layouts

| Range | Layout |
| --- | --- |
| Below `sm` (640px) | Single column with 16px gutters. Allow toolbars to wrap and keep primary actions reachable. Account for the bottom navigation and safe-area inset. |
| `sm` (640px) and `md` (768px) | Use 24px gutters. Introduce a second column where both regions remain usable. Keep filters and forms operable by touch. |
| `lg` (1024px) | Use 32px gutters in the existing sidebar shell. Add secondary rails or a split view only where the content benefits. |
| `xl` (1280px) and `2xl` (1536px) | Center ordinary page content within about 80rem. Use more width for data-heavy views when it improves scanning. |

Use CSS grid and flex, `min-w-0` on shrinking children, and dynamic viewport units for full-height panels. Keep page-level horizontal scrolling out of ordinary layouts. Wide data tables can scroll within a labeled region, with a usable keyboard path. Verify at 320–375px, 768px, 1024px, and 1440px, including long names, large counts, and zoom.

## Components and state

| Component | Design and behavior |
| --- | --- |
| Buttons | Reuse Button variants. Use a filled primary action for the task’s next step, secondary or outline for alternatives, and ghost for low-emphasis actions. Reserve destructive styling for destructive intent. Aim for 40px default controls and 44px touch targets. Preserve visible keyboard focus. |
| Fields | Pair Input and Label. Use a minimum of 16px input text on touch layouts. Put help and errors below the field, link them with `aria-describedby`, and mark invalid fields with `aria-invalid`. Keep placeholders supplemental. |
| Cards and rows | Pair `bg-card` and `text-card-foreground` with a quiet border. Align headings, metadata, and actions across repeated cards. Give rows a single clear navigation target and separate any secondary controls. |
| Dialogs | Use the app’s Base UI dialog behavior. Supply an accessible title, a clear close control, sensible initial focus, Escape dismissal where allowed, and focus return. Keep long content scrollable within the dialog. |
| Menus | Use the matching Base UI shadcn component when a page needs one. Support Enter, Space, arrow keys, and Escape as appropriate. Apply the popover tokens and keep views position-aware at viewport edges. |
| Tooltips | Reuse Tooltip for short supplemental guidance. Show it on pointer hover and keyboard focus. Give icon-only actions independent accessible names. |
| Icons | Use Lucide React with 16px icons inside compact controls and 20px for navigation or stand-alone controls. Use a consistent stroke weight and mark decorative icons `aria-hidden`. |

- On hover, use a modest fill or text change. Use `bg-primary-hover` and `bg-primary-active` for the corresponding primary states as variants are migrated. Use the accent pair for selection and expose selection state semantically. Pair focus with a full-strength 2px visible ring or outline, offset from the component when necessary.
- Use native disabled behavior for unavailable controls. Keep explanatory text readable and prevent duplicate submission while an existing request is pending. Expose meaningful busy state to assistive technology.
- Match skeletons to the real layout and mark them decorative. Use a short status message for loading, and keep a static indicator for reduced motion.
- Explain empty results and give an available next action, such as clearing filters. Distinguish an empty result from a failed request. Place errors at the point of recovery and expose the existing retry path when available. Confirm success with concise text. Use polite announcements for nonurgent async feedback and pair every status color with a word or meaningful icon.

## Motion

Use `framer-motion` and `src/lib/motion.ts` for new animated interactions. The app’s `MotionConfig` supplies a 180ms ease-out default and respects the system’s reduced-motion preference. `fadeVariants` and `riseVariants` share `hidden`, `visible`, and `exit` states. Pair exit animations with `AnimatePresence` and stable keys.

| Use | Treatment |
| --- | --- |
| Route content | Use a brief fade or 6px rise on a meaningful content entrance. Keep existing router keys, state, and focus behavior. |
| Dialogs and menus | Fade the backdrop and animate the panel over 150–220ms. Use the primitive’s positioning, focus, and dismissal lifecycle. |
| Hover and press | Use color or opacity feedback first. Where motion adds feedback, use a small `whileHover` or `whileTap` transform and keep keyboard focus immediately visible. |
| Feeds and layout | Animate inserted or removed rows using stable record IDs. Use position-only layout motion for a few affected rows. Avoid replaying a list entrance after ordinary data refreshes. |
| Disclosure | Update expanded state immediately. Prefer a brief fade or rise. When height motion is needed, disable it under reduced motion and keep focus out of collapsed content. |

Keep ordinary transitions within 150–300ms. Prefer opacity and transform, with no bounce or decorative loops. `MotionConfig` suppresses transform and layout animations in reduced motion while allowing opacity. Use `useReducedMotion` to bypass additional nonessential motion such as height, CSS keyframes, or scrolling, and avoid doubling up CSS and Framer transitions on the same property.

## Accessibility review

- Verify WCAG AA contrast in both themes. Target 4.5:1 for ordinary text and 3:1 for large text, essential control boundaries, and focus indicators against adjacent surfaces.
- Use native buttons for actions and links for navigation. Maintain logical tab order, landmarks, heading order, and visible focus around sticky navigation. Verify keyboard operation, accessible names, labels, focus return, and async announcements.
- Test reduced motion, zoom and reflow, touch hit areas, overflow, and empty, loading, failure, and success states. Use Vercel Web Design Guidelines to review the changed UI.

The design draws on UI/UX Pro Max’s SaaS app-shell guidance, shadcn’s semantic theme and Base UI conventions, and Vercel’s accessibility and interaction checklist. [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) · [shadcn/ui theming](https://ui.shadcn.com/docs/theming) · [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines)
