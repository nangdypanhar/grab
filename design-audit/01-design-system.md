# 01. Current design system

Audit date: 26 December 2026. Code: `grab/frontend` at commit `df303a0`. Live site: https://grab-blue.vercel.app/

The live site and the local code are the same app. A scratch build of the local code has the same text strings as the live bundle, and its CSS differs only by 21 classes from one unused component. Every finding here therefore applies to both.

**How to read the tables**

- **Defined**: the value exists in `tailwind.config.js` or as a CSS variable in `src/index.css`.
- **Inferred**: the value is not in any config. It was found by counting repeated use in the components.
- Counts are matches in `src/**/*.jsx` and `src/index.css`.
- File paths are relative to `grab/frontend/`.

## 1. Summary

1. The project has a proper token set, and the screens mostly ignore it. `grab-*` color classes appear about 36 times, nearly all in the Flow diagram. The same colors are typed as raw hex or replaced by Tailwind grays hundreds of times.
2. The most common "dark green" in the product, `#00875A` (73 uses), is not a token.
3. The main button color fails contrast. White text on `#00B14F` is 2.83:1. The minimum is 4.5:1.
4. There is no shared Button, Input, Badge, Tabs, Modal or Stepper. Each screen builds its own, so there are 12 versions of the primary button.
5. shadcn/ui and `lucide-react` are installed but not used. The app has 157 hand-drawn inline SVG icons. The project guide (`agent.md`) already names shadcn/ui as the library for new controls, so the redesign can build on it.

## 2. Stack

| Area | What is used | Source |
|---|---|---|
| Framework | React 19 with Vite 8, JavaScript (JSX), no TypeScript | `package.json` |
| Styling | Tailwind CSS 3.4, plus many arbitrary values such as `bg-[#00B14F]` | `tailwind.config.js` |
| Global CSS | Base styles, shadcn variables, animations, rich text styles | `src/index.css` |
| UI library | shadcn/ui is configured (new-york style, neutral base). Only `button.jsx` exists, and nothing imports it | `components.json`, `src/components/ui/button.jsx` |
| Icons | `lucide-react` is installed with 0 imports. 157 inline `<svg>` elements are used instead | `src/components/**` |
| Rich text | TipTap 3 for offer letters | `src/components/shared/RichTextEditor.jsx` |
| Fonts | Inter 400 to 800 for everything. Poppins 500 for the logo wordmark only | `index.html` |
| Animation | `tailwindcss-animate` plus custom keyframes | `src/index.css` |
| Routing | None. A `view` string in `src/App.jsx` picks the screen, and the URL never changes | `src/App.jsx` |
| Project rules | `agent.md`: use shadcn/ui 2.3.0 for new controls, take colors from the CSS variables, keep the `Ticket` card for summaries, add no other UI library | `../agent.md` |
| Data | Nine sample records held in memory. No login, no API calls, no storage | `src/App.jsx:30-63` |

## 3. Color palette

### 3.1 Defined tokens: Grab theme

Source: `tailwind.config.js`, `theme.extend.colors.grab`.

| Token | Hex | Role | Where it is really used | Status |
|---|---|---|---|---|
| `grab-green` | `#00B14F` | Primary | Main buttons, active tabs, links, progress. Written as raw hex 181 times | Defined |
| `grab-green-hover` | `#009E47` | Primary, hover | Button hover, gradient ends. Raw hex ×14 | Defined |
| `grab-green-active` | `#00873D` | Primary, pressed | Raw hex ×9 | Defined |
| `grab-green-dark` | `#006C31` | Primary, dark | Rare | Defined |
| `grab-green-darker` | `#005339` | Primary, darkest | Rare | Defined |
| `grab-green-light` | `#8FDFB1` | Primary, light | Rare | Defined |
| `grab-green-subtle` | `#C2EDD4` | Primary, tint | Rare | Defined |
| `grab-green-50` | `#E5F7ED` | Surface, primary tint | Rare | Defined |
| `grab-yellow` | `#FFD84D` | Accent | Rare | Defined |
| `grab-dark` | `#1C1C1C` | Text | Body default in `src/index.css`. Screens use `gray-900` instead | Defined |
| `grab-neutral-700` | `#6E6E6E` | Text, secondary | Form buttons, Flow diagram | Defined |
| `grab-neutral-500` | `#9A9A9A` | Text, muted | Flow diagram | Defined |
| `grab-neutral-300` | `#DBDBDB` | Border, strong | Flow diagram | Defined |
| `grab-neutral-200` | `#E5E5E5` | Border | Flow diagram, form buttons | Defined |
| `grab-neutral-100` | `#F2F2F2` | Surface, sunken | Flow diagram | Defined |
| `grab-neutral-50` | `#F7F7F7` | Surface, page | Page background | Defined |
| `grab-success` / `-bg` | `#00873D` / `#E5F7ED` | Success | Hardly used. Screens use Tailwind emerald | Defined |
| `grab-warning` / `-bg` | `#9A6A00` / `#FFF6DB` | Warning | Hardly used. Screens use Tailwind amber | Defined |
| `grab-error` / `-bg` | `#D93A2B` / `#FDECEA` | Error | Hardly used. Screens use Tailwind red and rose | Defined |
| `grab-info` / `-bg` | `#1A6ED8` / `#E8F1FD` | Info | Hardly used. Screens use Tailwind blue | Defined |

All four defined status pairs miss 4.5:1 when the text color sits on its own background: success 4.16, warning 4.38, error 4.00, info 4.32.

### 3.2 Defined tokens: shadcn CSS variables

Source: `src/index.css:6-30`. No screen uses them. Only the unused `ui/button.jsx` does.

| Variable | HSL value | Role | Status |
|---|---|---|---|
| `--background` | `0 0% 100%` | Surface | Defined, unused |
| `--foreground` | `0 0% 11%` | Text | Defined, unused |
| `--primary` | `146.8 100% 34.7%` (`#00B14F`) | Primary | Defined, unused |
| `--secondary`, `--muted` | `0 0% 95%` | Surface | Defined, unused |
| `--muted-foreground` | `0 0% 43%` | Text, secondary | Defined, unused |
| `--accent` / `--accent-foreground` | `146.7 53% 93%` / `147.2 100% 21.2%` | Surface and text | Defined, unused |
| `--destructive` | `5.2 69.6% 51%` | Error | Defined, unused |
| `--border`, `--input` | `220 13% 91%` | Border | Defined, unused |
| `--ring` | same as primary | Focus | Defined, unused |

### 3.3 Inferred colors: what users see

| Color or class | Hex | Uses | Role | Where | Status |
|---|---|---|---|---|---|
| Raw hex | `#00875A` | 73 | Primary, dark | Reviewer header, avatar, active queue stage, links. Mostly `AdminReview.jsx` and `Dashboard.jsx` | Inferred |
| Raw hex | `#00472F` | 5 | Primary, dark hover | Link hover | Inferred |
| `text-gray-900` | `#111827` | 103 | Text | Headings, values | Inferred |
| `text-gray-700` | `#374151` | 61 | Text | Body copy | Inferred |
| `text-gray-500` | `#6B7280` | 67 | Text, secondary | Labels, helper text | Inferred |
| `text-gray-400` | `#9CA3AF` | 161 | Text, muted | Small labels, hints, dates. The most used text color, and it fails contrast at 2.53:1 | Inferred |
| `border-gray-200` | `#E5E7EB` | 79 | Border | Cards, inputs | Inferred |
| `border-gray-100` | `#F3F4F6` | 45 | Border, light | Dividers | Inferred |
| `bg-gray-50` | `#F9FAFB` | 60 | Surface, sunken | Table headers, info tiles | Inferred |
| Raw hex, `emerald-*` | `#10B981` | 14 | Success, high score | Score rings, score bars, "High" | Inferred |
| Raw hex, `amber-*` | `#F59E0B`, `#D97706` | 23, 8 | Warning, medium score | "Good" grade, waiting states | Inferred |
| Raw hex, `red-*` | `#EF4444` | 21 | Error, low score | Low scores, decline | Inferred |
| `blue-*` | `#3B82F6`, `#2563EB` | 7 raw | Info, and two primary buttons | "Under review", question list, Write own offer | Inferred |
| `purple-*`, `violet-*` | `#8B5CF6`, `#7C3AED` | 14, 4 | Offer status and AI marker | "Offer received" and every AI label | Inferred |
| Raw hex | `#0EA5E9` | 11 | Info | Flow diagram, cash row | Inferred |

### 3.4 Near-duplicate colors

| Group | Values in use | Suggested result |
|---|---|---|
| Brand greens | `#00B14F` `#00A86B` `#00964A` `#009E47` `#00875A` `#00873D` `#007A3D` `#007A36` `#006C31` `#00663F` `#005339` `#00472F` `#22B56B` `#5CC993` | One brand green and one action green with hover and pressed steps |
| Success greens | Tailwind emerald and Grab green, both used for "good" | One success color |
| Grays | Tailwind cool grays, and Grab neutral grays | One neutral scale |
| Ambers | `#F59E0B`, `#D97706`, `#9A6A00`, `#FFD84D`, Tailwind orange | One warning color |
| Reds | `#EF4444`, `#DC2626`, `#D93A2B`, Tailwind rose | One error color |
| Purples | Tailwind purple for "offer", violet for "AI" | Split the meanings. Mark AI with an icon and label |

## 4. Typography

| Item | Value | Status |
|---|---|---|
| Font family | Inter (`fontFamily.grab`, and body in `src/index.css`) | Defined |
| Logo font | Poppins 500 | Defined (`index.html`) |
| Body default | 14px, line height 1.5 | Defined |
| Type scale | None in config. Screens use 17 to 18 different sizes | Inferred |

| Size | Uses | Typical use | Status |
|---|---|---|---|
| 9px | 6 | Score grade labels | Inferred |
| 10px | 81 | Uppercase labels, dates, AI tags | Inferred |
| 11px | 59 | Helper text, table headers | Inferred |
| 12px (`text-xs`) | 148 | Secondary text, badges | Inferred |
| 13px | 8 | One-offs | Inferred |
| 14px (`text-sm`) | 193 | Body, buttons, inputs | Inferred |
| 16px (`text-base`) | 12 | Section titles | Inferred |
| 18px and 20px | 7 and 8 | Section titles | Inferred |
| 24px (`text-2xl`) | 9 | Page titles | Inferred |
| 30px and 36px | 2 and 1 | Scores | Inferred |
| 15, 17, 28, 32px | single uses | One-offs | Inferred |

Weights: semibold ×163, bold ×152, medium ×34, extrabold ×24. With this much bold text, weight no longer signals importance.

146 uses are 11px or smaller, including labels that a reviewer needs in order to understand a score.

## 5. Spacing, radius, shadow, breakpoints

### Spacing

| Token | Value | Uses | Status |
|---|---|---|---|
| `grab-xs`, `-sm`, `-md`, `-lg`, `-xl`, `-2xl` | 4, 8, 16, 24, 32, 48px | 0 | Defined, unused |
| Tailwind steps `1.5` `2` `2.5` `3` `4` `5` | 6, 8, 10, 12, 16, 20px | Most layouts | Inferred |
| Page container | `max-w-6xl mx-auto px-4 sm:px-6 py-8` (1152px) | All main screens | Inferred |
| Narrow container | `max-w-3xl` (768px) | Confirmation screens | Inferred |

### Radius

| Class | Value | Uses | Status |
|---|---|---|---|
| `rounded-full` | pill | 68 | Inferred |
| `rounded-lg` | 8px | 65 | Inferred, same as `grab-md` |
| `rounded-grab-md` | 8px | 54 | Defined |
| `rounded-grab-lg` | 12px | 39 | Defined |
| `rounded-xl` | 12px | 35 | Inferred, same as `grab-lg` |
| `rounded-md` | 6px | 31 | Inferred |
| `rounded-2xl` | 16px | 12 | Inferred, same as `grab-xl` |
| `rounded-grab-sm` / `-xl` | 4px / 16px | Few | Defined |

### Shadow

| Class | Value | Uses | Status |
|---|---|---|---|
| `shadow-grab-sm` | `0 1px 4px rgba(0,0,0,.05)` | ×5 for all four | Defined |
| `shadow-grab-md` | `0 2px 10px rgba(0,0,0,.08)` | as above | Defined |
| `shadow-grab-lg` | `0 8px 24px rgba(0,0,0,.12)` | as above | Defined |
| `shadow-grab-xl` | `0 16px 40px rgba(0,0,0,.18)` | as above | Defined |
| Tailwind `shadow-sm` / `md` / `lg` | Tailwind defaults | 25 / 5 / 5 | Inferred |

### Breakpoints

Tailwind defaults, no custom values in config: `sm` 640px (138 uses), `md` 768px (15), `lg` 1024px (16), and one `min-[360px]`. The layout changes almost entirely at 640px, so there is no real tablet design.

## 6. Component inventory

"Shared" means at least two screens import it.

| Component | Variants | File | Shared |
|---|---|---|---|
| Navbar | Organizer, Grab Admin | `src/components/shared/Navbar.jsx` | Yes |
| NotificationBell | Light, on dark; empty, with items | `src/components/shared/NotificationBell.jsx` | Yes |
| Toast, SplitToast | success, info, warning, error | `src/components/shared/Toast.jsx` | Yes |
| StatTile | With badge, with suffix | `src/components/shared/StatTile.jsx` | Yes |
| Dashboard | Organizer, Reviewer; Overview, Queue | `src/components/shared/Dashboard.jsx` | Yes |
| ScoreRing | Excellent, Good, Fair, Low, Pending | inside `Dashboard.jsx` | No |
| SortMenu, SortHeader, Pagination | None | inside `Dashboard.jsx` | No |
| EventSummaryPanel | Side panel, mobile bottom sheet | inside `Dashboard.jsx` | No |
| DocumentList, PreviewModal, FileBadge | PDF, DOCX, PPTX | `src/components/shared/DocumentList.jsx` | Yes |
| DiscussionThread, DiscussionNote, MessageComposer | Note: amber, blue, green | `src/components/shared/DiscussionThread.jsx` | Yes |
| RichTextEditor, RichText | Edit, read | `src/components/shared/RichTextEditor.jsx`, `RichText.jsx` | Yes |
| Ticket set | Header: green, plain; status: light, outline, draft, submitted | `src/components/shared/Ticket.jsx` | Yes |
| PartnershipFlow | Full, success path, walkthrough | `src/components/shared/PartnershipFlow.jsx` | Yes (demo) |
| GrabLogo, GrabPartnershipLogo | Light, dark | `src/components/shared/GrabLogo.jsx` | Yes |
| AdminOverview parts: Panel, SegmentedBar, Gauge, EventTable, LinkButton | None | `src/components/admin/AdminOverview.jsx` | No |
| AdminReview parts: DecisionBar, OfferAnalysis, RecommendedDeal, ApplicationSummary, AiWhy, RejectForm, AskMoreForm, AiDraftProposal, ManualProposal, AcceptedScreen, SidePanel, EditableList | Several | `src/components/admin/AdminReview.jsx` (2,627 lines) | No |
| EventForm parts: Section, Field | Input states: default, focus | `src/components/organizer/EventForm.jsx` | No |
| EventStatus parts: TabBtn, LightStatCard, OfferItem, Banner, DeclinedBanner | Several | `src/components/organizer/EventStatus.jsx` | No |
| EventSubmitted | None | `src/components/organizer/EventSubmitted.jsx` | No |
| Button (shadcn) | default, destructive, outline, secondary, ghost, link | `src/components/ui/button.jsx` | Unused |

## 7. Inconsistencies

### 7.1 Hardcoded values

- 46 different hex values are typed directly into JSX.
- `#00B14F` appears 181 times as raw hex, although `grab-green` exists.
- The defined spacing tokens have 0 uses.

### 7.2 Duplicate components

| Pattern | Copies | Where |
|---|---|---|
| Primary button | 12 styles: `h-12 px-8`, `px-6 py-2.5`, `px-5 py-2.5`, `px-4 py-2`, `py-3`, gradient, blue | `EventForm.jsx:150`, `EventStatus.jsx:233,382`, `AdminReview.jsx:1473,2505` and others |
| Stepper | 5 | `EventForm`, `EventStatus`, `EventSubmitted`, `AdminReview`, `PartnershipFlow` |
| Tabs | 3 | `Dashboard`, `EventStatus`, `AdminReview` |
| Card with header | 3 | `Panel`, `SidePanel`, `Section` |
| Close icon | 9 | Across the app |
| Date formatter | 7 functions, 2 of them unused | Across the app, so dates read "5 Dec 2026", "Jan 15, 2027" and "15 January 2027" |
| Score grade function | 3. Two share the same limits, the unused one differs | `Dashboard.jsx:26`, `AdminReview.jsx:14`, `EventStatus.jsx:493` (unused) |
| Status label and color map | 5 | `Dashboard.jsx:626-636`, `Dashboard.jsx:710`, `AdminReview.jsx:364-374`, `EventStatus.jsx:56-61`, `AdminOverview.jsx` |

### 7.3 One status, several looks

| Stage in code | Reviewer queue | Reviewer detail page | Reviewer stage tab | Organizer |
|---|---|---|---|---|
| `review` | "Under review", blue | "To Review", gray | "To Review" | "Under review", blue |
| `review` with a new reply | "Action required", orange | "To Review", gray | "To Review" | "Under review", blue |
| `waiting` | "Awaiting organizer", amber | "In Discussion", blue | "In Discussion" | "In discussion", amber |
| `decision` | "Offer sent", purple | "Offer Sent", amber | "Offer Sent" | "Offer received", purple |
| `closed` | "Accepted" or "Declined" | "Completed", green | "Completed" | "Accepted" or "Declined" |

### 7.4 Missing states

| Component | Missing |
|---|---|
| Form fields | Error, required mark, helper text, disabled |
| Buttons | Loading. Focus style is not consistent |
| File upload | Drag-over, progress, too large, wrong type, failed |
| Lists | First-use empty state, loading |
| Pages | Error, offline, not found, no permission |
| Table rows | Keyboard focus |
| Toast | Announcement to screen readers |
| AI analysis | Failed, partial, low confidence, not enough information |

### 7.5 Unused code

Not a design problem, but it makes the files harder to work in: `SidebarNav`, `AdminSidebar`, `OrganizerSidebar`, `AiBrief`, `AiSummary`, `AiSummaryInline`, `MiniRow`, `AiNote`, `InfoTile`, the default `Toast` export, `assignPotential`, `formatTicketDate`, `ui/button.jsx`, and a few helpers in `Dashboard.jsx`.

Two styles probably do nothing. They were read in code and not tested: `w-4.5 h-4.5` in `NotificationBell.jsx:29` is not in Tailwind 3, and the `fadeSlide` animation used in `PartnershipFlow.jsx:150` is never defined.
