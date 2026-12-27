# 04. Redesign brief: Grab Partnership Portal

This brief stands on its own. You do not need the code. Codes such as UX-06 refer to `03-ux-audit.md`, for anyone who wants the evidence.

Section 9 holds the prompt to paste into Claude Design and the list of screenshots to attach.

## 1. The product

Event organizers in Cambodia ask Grab to sponsor their events. Today the portal lets an organizer send a proposal, lets the Grab partnership team review it with help from AI, and lets both sides discuss and agree on an offer.

An offer can include cash, ride discounts (GrabRide), food discounts (GrabFood), delivery discounts (GrabExpress) and promotion inside the Grab app (In-App Visibility).

**Current state:** a working front-end prototype with sample data. It has no login, no server connection and no real AI yet.

### The two roles

| | Organizer | Reviewer |
|---|---|---|
| Who | A student club, company or community group running an event | A member of the Grab partnership team. The current site calls this role "Grab Admin" |
| How often | A few times a year, often on a phone | Every working day, mostly on a desktop |
| Main goal | Get support for the event with little effort, and always know what happens next | Decide quickly and fairly, and be able to explain the decision |
| Main worry | "Did they get it? What do they want from me?" | "Can I trust this score? Am I allowed to offer this?" |
| Success | Sends a complete proposal in one visit and answers an offer without help | Reaches a decision with evidence, without reading every page of the PDF |

### Goals of the redesign

1. **Clearer.** Every screen answers "What is the status?" and "What do I do next?" first.
2. **Faster.** Organizers reach an offer in one click from home. Reviewers check any AI claim in one click.
3. **Friendlier.** Plain words, helpful errors, no internal or technical language for organizers.

## 2. How it works

### Journeys

**Organizer:** submit a proposal, track its status, answer questions if asked, receive an offer, then accept it, ask for changes or decline.

**Reviewer:** find a proposal, read the PDF and the AI analysis, ask questions if needed, then send an offer or decline. **Sending an offer is the approval.** There is no separate approve step. The partnership is confirmed when the organizer accepts.

### Status set

Use these names, colors and icons on every screen. **Amber always means "it is your turn".**

| Stage | Reviewer sees | Organizer sees |
|---|---|---|
| New proposal | **To review**, amber | **In review**, blue |
| Questions sent | **Waiting for organizer**, gray | **Needs your reply**, amber |
| Organizer replied | **Reply received**, amber | **In review**, blue |
| Offer sent | **Offer sent**, purple | **Offer received**, amber |
| Organizer asked for changes | **Changes requested**, amber | **Changes requested**, blue |
| Accepted | **Accepted**, green | **Accepted**, green |
| Declined by either side | **Declined**, gray | **Declined**, gray |
| Draft (new) | Not visible | **Draft**, gray |
| Over the limit (new) | **Waiting for approval**, gray for the reviewer and amber for the approver | **In review**, blue |

Red is kept for errors and for actions that destroy or end something. A declined proposal is an outcome, not an error.

The four stages a proposal passes through are: Submitted, In review, Offer, Decision. Questions happen inside "In review". They are not a separate step, so progress never moves backwards.

## 3. Visual direction

### The target

![Style reference: a green and white project dashboard with a left sidebar, number cards, charts, an action card, lists and a half-ring gauge](references/style-reference-dashboard.png)

File: `style-reference-dashboard.png`. **This is the look the product owner chose. Match it.** Put a finished screen next to this picture. Both should look like the work of the same design team.

The picture shows another product, so take its look and not its content. Section 6 says what goes on each screen.

| What makes it work | In the reference, scaled to 1440px wide | Do this in the portal |
|---|---|---|
| Deep, rich green | Dark green gradient on the first number card, the main buttons and the sidebar card. Middle and light greens in the charts | Use the full green scale in section 4. A screen with one flat green on white is not finished |
| Strong size contrast | Page title about 32px, numbers about 44px, card titles 16px | Same sizes. Numbers are the loudest thing on the page |
| A full screen | Ten cards in three rows, all visible at 1440 by 1080 | Both home pages do the same |
| Many kinds of content | Number, chart, action, list, people, gauge | Cards in one row show different kinds of content. Never a stack of equal white rows |
| An uneven grid | Wide and narrow cards side by side, small equal gaps | 12 columns, such as 5 + 4 + 3, with 16 to 20px gaps |
| Finished details | Round icon button in the corner of a card, small change line under a number, hatched bars, a label on the main bar, avatars, soft status tags, small "View all" links | Use all of these |
| A sidebar with weight | Grouped links, active item with a filled green icon, a count, a dark card at the bottom | Same structure, with the links in section 5 |

Leave out the "Rexiva" name and logo, the people, photos, email address and sample data, the calendar, time tracker and "Go Premium" offer, and the very small pale text.

### How bold to be

**Go all out.** A polished, dense and confident product is the goal. When you hesitate between a safe choice and a bold one, choose the bold one. If this brief does not forbid something, you may do it.

Some design skills and built-in rules ask for restraint on dashboards, or warn against number cards, gradients, hatched bars and gauges. The product owner chose these on purpose. Use them. Do not pick another visual direction.

| Fixed | Free |
|---|---|
| Facts, data fields and features in sections 6 and 8 | Layout, card sizes and how a page is composed |
| Who may see what, in section 5 | Chart types, and which facts become a chart |
| Status names and meanings, in section 2 | Gradients, shadows, patterns and illustration in the green family |
| Contrast, keyboard use and phone support | More tints of the greens and grays in section 4 |
| Logo and the Inter font | Type sizes above 16px, icons and motion |

### Home page layouts

Start from these. Improve them if you can.

```
REVIEWER HOME, 1440 wide
+---------+--------------------------------------------------------------+
| Logo    | Search                               bell | person and role  |
|         | Overview               [Review next]  [All proposals]        |
| Menu    | +-----------+ +-----------+ +-----------+ +-----------+      |
|  Over.  | | To review | | Reply     | | Waiting   | | Offers    |      |
|  Prop.12| | dark green| | received  | | over 3 d. | | sent      |      |
|  People | +-----------+ +-----------+ +-----------+ +-----------+      |
|         | +----------------------+ +----------------+ +-----------+    |
| General | | Proposals by stage   | | Next to review | | Upcoming  |    |
|  Account| | 7 pill bars, solid   | | main button,   | | events    |    |
|  Help   | | and hatched          | | then 2 more    | | with dates|    |
|  Sign out +----------------------+ +----------------+ +-----------+    |
| +-----+ | +----------------+ +------------------+ +----------------+   |
| |dark | | | Team workload  | | Score quality    | | Support        |   |
| |card | | | avatars, tags  | | half-ring gauge  | | offered, chart |   |
+---------+--------------------------------------------------------------+

ORGANIZER HOME, 1440 wide
+---------+--------------------------------------------------------------+
| Logo    | Search                               bell | person and role  |
|         | My proposals               [New proposal]  [How it works]    |
| Menu    | +-----------+ +-----------+ +-----------+ +-----------+      |
|         | | Needs your| | With Grab | | Accepted  | | Support   |      |
|         | | action    | |           | |           | | agreed    |      |
|         | | dark green| |           | |           | |           |      |
|         | +-----------+ +-----------+ +-----------+ +-----------+      |
|         | +----------------------+ +----------------+ +-----------+    |
| General | | Offer received       | | Questions from | | Upcoming  |    |
|         | | $11,700, value bar,  | | Grab, main     | | events    |    |
|         | | [Review offer]       | | button         | | with dates|    |
| +-----+ | +----------------------+ +----------------+ +-----------+    |
| |dark | | +----------------------+ +----------------+ +-----------+    |
| |card | | | All proposals with   | | Partnership    | | Latest    |    |
| |     | | | status and progress  | | tasks, gauge   | | message   |    |
+---------+--------------------------------------------------------------+
```

The dark sidebar card holds something real, with a button. Organizers get "What makes a strong proposal", which opens "How it works" and shows no internal limits. Reviewers get "Scoring guide".

### Other screens in the same style

| Screen | Main visual idea |
|---|---|
| Offer, organizer | A wide dark green panel with the total at 44px and a bar divided by cash, GrabRide, GrabFood and In-App Visibility. Below it, one card per part with its value. The answer buttons sit in a ticket-shaped card that stays in view |
| AI analysis | The recommendation in a dark green panel, with the gauge and the four criteria beside it. All visible before scrolling. A selected quote lights up in the PDF |
| Proposal list | Stage filters as number tabs, a small score ring and an avatar in each row, and a rich preview panel |
| New proposal | The form on the left. On the right, a ticket card that fills in while the person types |
| Proposal page, organizer | Four large stage steps across the top, then the next step card, history and details in uneven columns |
| Sign in | Half the screen is a dark green panel with the ticket card, the other half is the form |

### The first attempt was rejected

A first design followed an older version of this brief. It was worse than the current site. Do not repeat this:

| What was wrong | What to do |
|---|---|
| It did not look like the style reference | Compare with the reference after every round |
| Big headings with white rows below them, and one card type for everything | Three rows of different cards |
| One flat green rectangle on an empty pale page | The full green scale, gradients, charts and patterns |
| Titles at 24px and thin text, so nothing stood out | 32px titles and 44px numbers |
| Invented poster art in orange, navy and purple | Character comes from the greens, charts, numbers and the ticket card |
| No charts, avatars or trends, and a tall, almost empty sidebar | The details listed above |

### Look check

Answer these with your screenshots open. If one answer is no, **change the layout, not only the details**, and check again.

1. Next to the reference, do they look like the same family?
2. Next to `proposal-reviewer-dashboard-overview-1440.png`, is the new screen clearly better?
3. At 1440 by 1080, does each home page show at least nine cards, with no empty area larger than a card?
4. Can you see dark, middle and light green?
5. Are there at least four kinds of content: number, chart, action, list, people, progress?
6. At a quarter of its size, is the most important thing still the first thing you notice?

### What to do with the current look

| Keep | Change | Remove |
|---|---|---|
| "Grab Partnership" logo as it is | Main button `#00B14F` with white text (2.83:1, fails) becomes the button gradient in section 4 | Blue main buttons |
| Inter | Muted text `#9CA3AF` (2.53:1, fails) becomes `#5F6C65` | "Potential" and "Impact" labels, which repeat the score with other limits |
| Stage bar with counts, as an idea | 18 type sizes, many at 10 or 11px, become the scale in section 4 | "Flow", "Split Screen" and "Fill sample" from anything a real user sees. Keep them in a separate demo mode |
| Ticket card with a tear line. It gives the product character | A "Good" score in amber becomes green. Words carry the meaning | The AI score column in the organizer's list |
| "What they offer Grab" beside "What they ask from Grab" | Purple means "offer" only, never "AI" | Endless motion, such as pulsing dots |

### Avoid the generic AI look

These 20 habits make a design look machine-made. **They are a finishing check, not a reason to hold back.** If this list and the style reference disagree, the reference wins. The last column names what is allowed because the reference uses it.

| # | Avoid | Do this instead | Allowed |
|---|---|---|---|
| 1 | Tags and pills as decoration | No "New", "AI" or category tags | One soft status tag per proposal, counts in the sidebar |
| 2 | Italics | Weight 500 or 600 | |
| 3 | Instrument Serif, or any decorative serif | Inter only | |
| 4 | Negative letter spacing | Normal letter spacing | |
| 5 | Detail that says nothing | Real facts from section 6 | Dense dashboards |
| 6 | Too many dividers | Space | Lines between rows of a list or table |
| 7 | Random shades and opacities | The scales in section 4 | Tints of the same greens and grays |
| 8 | Boxes inside boxes | Space and alignment | Cards on a page, side by side |
| 9 | Complicated diagrams | Simple charts with labels | Bars, half-ring gauge, divided bar, small area chart |
| 10 | Long or repeated text | One short sentence at most | A useful line under the page title, such as "2 proposals need your action" |
| 11 | Breadcrumbs styled like code | One plain link, such as "Back to proposals" | |
| 12 | Section numbers such as "01" | Plain headings | "Step 1 of 3" in the form |
| 13 | Small label above a title | The title alone. Remove "PARTNERSHIPS" | Group names in the sidebar |
| 14 | Dithering, grain or noise | Flat color or a smooth gradient | |
| 15 | ASCII art | Nothing | |
| 16 | Squircles, and icons in colored tiles | Normal corners | White or outlined round icon buttons in card corners |
| 17 | Monospaced text | Inter with tabular figures | |
| 18 | All caps | Sentence case, also in the sidebar | |
| 19 | Gradient page backgrounds, rainbow or purple gradients | White or pale page | The dark green gradient on number cards, buttons and dark panels |
| 20 | Periods in titles | No period in titles, buttons, labels or statuses | |

## 4. Design tokens

All ratios were calculated with the WCAG formula and rounded down. Normal text needs 4.5:1. Large text, icons, input borders and focus rings need 3:1.

### Surfaces, text and borders

| Token | Hex | Use | On white | On page | On sunken |
|---|---|---|---|---|---|
| `surface` | `#FFFFFF` | Cards, inputs | | | |
| `surface-page` | `#F6F8F7` | Page background | | | |
| `surface-sunken` | `#EEF2F0` | Table headers, tracks | | | |
| `text` | `#17211C` | Titles, values, body | 16.52 | 15.49 | 14.63 |
| `text-secondary` | `#4A5750` | Labels, supporting text | 7.58 | 7.10 | 6.71 |
| `text-muted` | `#5F6C65` | Hints, dates, placeholders | 5.49 | 5.15 | 4.86 |
| `border` | `#DCE3DF` | Card edges, and lines between table rows. Decoration only | 1.30 | 1.22 | 1.15 |
| `border-strong` | `#7C8A83` | Edges of inputs, checkboxes and upload area | 3.60 | 3.38 | 3.19 |
| `focus` | `#0B5CC4` | 2px ring with a 2px gap | 6.28 | 5.89 | 5.56 |

### Brand and actions

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `brand` | `#00B14F` | Logo, chart parts with a label, decoration. Never text or button fill | 2.83 on white |
| `primary` | `#007A3D` | Main button, links, active tab, score bar | White text 5.45. On white 5.45. On page 5.11 |
| `primary-hover` | `#006633` | Hover | White text 7.12 |
| `primary-active` | `#005229` | Pressed | White text 9.37 |
| `primary-soft` | `#E5F5EC` | Selected row, active sidebar item, soft background | `primary` text on it 4.83 |
| `green-900` | `#003B20` | Dark end of gradients, darkest chart part | White text 12.75 |
| `green-300` | `#A6E0BE` | Light chart parts, and accents on dark panels | Dark text 11.03. On `green-900` 8.51 |
| `gradient-dark` | `#003B20` to `#007A3D`, 135 degrees | First number card, dark panels, sidebar card | White text 5.45 or more |
| `gradient-button` | `#005229` to `#007A3D`, 135 degrees | Main buttons | White text 5.45 or more |
| `on-dark-soft` | `#D9F0E3` | Supporting text on dark green | 4.55 or more |
| `danger` | `#B42318` | Final decline button, error icon | White text 6.57 |
| `danger-hover` | `#912018` | Hover | White text 8.66 |

**Dark green.** Use `gradient-dark` for the first number card, the card at the bottom of the sidebar, and one large panel on the offer and AI analysis pages. That is two or three dark areas per screen, as in the reference. Buttons on dark green are white with `primary` text (5.45:1).

**Charts.** Solid `green-900`, `primary` and `green-300` for the parts, and the hatched pattern for "waiting for the organizer". Write the value beside or above every part, because the light parts have low contrast with white.

### Status

| Token | Text | Background | Contrast | Meaning |
|---|---|---|---|---|
| `status-neutral` | `#3D4A43` | `#EEF2F0` | 8.23 | Waiting for someone else, declined, draft |
| `status-info` | `#1F4FA3` | `#E8F0FC` | 6.76 | In progress |
| `status-warning` | `#7A4B00` | `#FFF3D6` | 6.71 | Your turn |
| `status-offer` | `#5B35B0` | `#F0EBFC` | 6.97 | Offer sent |
| `status-success` | `#00622F` | `#E0F4E8` | 6.55 | Accepted, saved, sent |
| `status-error` | `#A8261A` | `#FDECEA` | 6.20 | Error message |

Every status has an icon and a word. Color is never the only signal. Show each status as a soft tag, with its text color on its background color, in lists and beside the title of a proposal page. One tag per proposal.

### Score

One scale on every screen. It keeps the current limits.

| Score | Name |
|---|---|
| 80 to 100 | Excellent |
| 60 to 79 | Good |
| 40 to 59 | Fair |
| 0 to 39 | Low |
| No score | Not enough information |

Show the number, the name and a bar in `primary` on `surface-sunken` (4.82:1). Use the half-ring gauge for the total score on the AI analysis page and for score quality on the reviewer home. Do not use traffic-light colors. The score is one input, not the decision.

### Type

Inter, with system fonts as fallback.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 44 / 52, or 36 / 44 on phones | 500 | Counts, score, offer total. The loudest text on the page |
| `title` | 32 / 40, or 28 / 36 on phones | 600 | Page title |
| `heading` | 20 / 28 | 600 | Section title, main text of a dark panel |
| `card-title` | 16 / 24 | 600 | Card title |
| `body-lg` | 16 / 24 | 400 | Reading text, all inputs, mobile body |
| `body` | 14 / 20 | 400, or 500 for values | Tables, labels, desktop body |
| `caption` | 12 / 16 | 500 | Dates and badges. The smallest size allowed |

Use sentence case. No all caps, italics, monospaced text or changed letter spacing.

### Space, shape and layout

| Group | Values |
|---|---|
| Spacing | 4, 8, 12, 16, 20, 24, 32, 48. Gaps between cards are 16 to 20 |
| Radius | Full for buttons, icon buttons and badges. 12 for inputs and sidebar items. 16 for cards and dialogs |
| Hatched pattern | 2px diagonal lines in `border-strong` on white (3.60:1). Means "waiting for someone else" |
| Shadow | Cards have a thin border or a soft shadow, `0 6px 20px rgba(0,59,32,.06)`. `0 2px 10px rgba(0,0,0,.08)` for menus and sticky bars. `0 16px 40px rgba(0,0,0,.18)` for dialogs |
| Control height | 44px, or 36px for compact desktop toolbars. No target smaller than 24px |
| Sidebar | 240px wide, or 72px with icons only |
| Page width | Content fills the space beside the sidebar, up to 1400px. The AI review screen uses the full width with the narrow sidebar |
| Design widths | 390, 768 and 1440. Nothing may scroll sideways from 320px up |
| Motion | 150 to 200ms for controls. Charts and numbers may grow in once, in under 600ms. Nothing loops. Off when the user prefers reduced motion |

## 5. Information architecture

### Organizer

```
Sidebar: logo
         Menu: My proposals (count that needs action) | New proposal | How it works
         General: Account | Sign out
         dark card: "What makes a strong proposal"
Top bar: search | bell | person and organization
|
|- My proposals (home)   number cards, offer, questions, upcoming events,
|                         all proposals, partnership tasks, latest message
|- New proposal: 1 Event  2 Contact and file  3 Check and send
|- Proposal page
|   |- Overview      status, next step, history, submitted details, PDF
|   |- Offer         only when an offer exists, then opens first
|   |- Discussion
|- Account: profile, organization, sign out
```

### Reviewer

```
Sidebar: logo
         Menu: Overview | Proposals (count to review) | People
         General: Account | Help | Sign out
         dark card: "Scoring guide"
Top bar: search | bell | person and role
|
|- Overview (home)   number cards, stages, next to review, events, team, scores
|- Proposals         search, stage filter, "Mine" filter, sort
|- Proposal page     decision bar stays visible on every tab
|   |- Summary       facts, what they offer, what they ask
|   |- AI analysis   beside the PDF
|   |- Discussion
|   |- Offer         builder, or the offer that was sent
|- People            only for reviewers who manage accounts
|- Account
```

### Rules

- **Sidebar:** full from 1024px. Icons only, with labels on hover and focus, from 640 to 1023px, and on the AI analysis and offer builder screens. The active item has a `primary-soft` background, a filled green icon and `primary` text in weight 600. The dark card shows only when the sidebar is full.
- **On phones,** there is no sidebar. The header shows a short logo, the bell and one menu button. Everything else moves into the menu.
- **Every page has its own address and title,** such as `/proposals/GP-1041/offer`. Back, reload and shared links work.
- **Each role sees only its own screens.** There is no role switch.
- **Organizers see only their own organization's proposals.** They never see AI scores, internal notes, other organizers or internal limits.
- **Names:** "proposal" for the record, "offer" for Grab's reply, "partnership" after acceptance. Dates look like "15 Jan 2027".

## 6. Screens

"New" marks something the product does not have today. Section 8 lists the new data it needs.

### 6.1 User Management

#### U1. Sign in (new)

- **Purpose:** get each person to the right home page.
- **Content:** email, password or a sign-in link, "Forgot password", and a link for organizers to create an account. Reviewers join by invitation.
- **Primary action:** Sign in.
- **States:** wrong details, locked, session expired, link expired, sending. Allow paste and password managers.

#### U2. Account and organization (new)

- **Purpose:** hold contact details once, so that forms fill themselves in.
- **Content:** full name, phone, email, organization, role (read only).
- **Primary action:** Save changes.
- **States:** field errors, unsaved changes, saved, failed to save.

#### U3. People (new, reviewers who manage accounts)

- **Purpose:** see who has access, and with which role.
- **Content:** list with name, email, organization, role, status (active, invited, disabled) and last active date. Search and role filter.
- **Primary action:** Invite reviewer.
- **States:** no results, invitation sent, invitation failed, confirm before removing access, "You cannot remove your own access".

#### U4. Notifications

- **Purpose:** show what changed since the last visit.
- **Content:** message, proposal name, real time, read or unread, link to the exact place.
- **Primary action:** open the item.
- **States:** nothing new, loading, failed to load. Items remain after reload.

### 6.2 Proposal Management

#### P1. My proposals (organizer home)

- **Purpose:** show what needs the organizer's action, and how everything else is going.
- **Layout:** the organizer dashboard in section 3. On phones: number cards 2 by 2, then the action cards, then the rest in one column.
- **Number cards:** Needs your action (dark green), With Grab, Accepted, Support agreed.
- **Cards:** the offer with its total, a divided value bar and "Review offer". Questions from Grab with "Answer questions". Upcoming events with dates. All proposals with event date, status, stage progress, last update and unread mark. Partnership tasks as a gauge, such as "5 of 8 done" (from M5). The latest message from Grab with "Reply". Search covers all proposals.
- **Primary action:** the next step for the first item. "New proposal" when nothing is waiting.
- **When a card has no content,** another card takes its space. Never show an empty card.
- **States:** first visit (short "How it works" and one button), draft to continue, no search results with a hint to other groups, loading, failed to load.

#### P2. New proposal

- **Purpose:** send a complete proposal in one visit.
- **Content:**
  - Step 1, Event: event name, date, place, expected attendees (new as form fields), what you offer Grab, what you ask from Grab, type of support.
  - Step 2, Contact and file: contact details from the account, one PDF up to 10 MB. State the rule before the upload.
  - Step 3, Check and send: summary in the ticket card style, with "Edit" next to each part.
- **Primary action:** Continue, then Send proposal.
- **States:** error under each field and a summary at the top, wrong file type, file too large, upload progress, upload failed with retry, draft saved, leave page warning, sending, sent.
- **Note:** if the AI can read the event details from the PDF, start with the file, fill in the fields and ask the organizer to confirm them.

#### P3. Proposal sent

- **Purpose:** confirm and set expectations.
- **Content:** reference number, what happens next, how the organizer will hear back, link to the proposal.
- **Primary action:** View proposal.
- **States:** sent. If sending fails, the form stays filled in.

#### P4. Proposal page (organizer)

- **Purpose:** answer "Where is my proposal and what do I do now?"
- **Content:** event name, status, a "next step" card, the four stages with the current one named, a dated history, submitted details, PDF, contact details once.
- **Primary action:** depends on the status: Answer questions, Review offer, or none while Grab is reviewing.
- **States:** one for each status in section 2, not found, no permission.

#### P5. Overview (reviewer home)

- **Purpose:** show today's work and the health of the pipeline.
- **Layout:** the reviewer dashboard in section 3. On phones: number cards 2 by 2, then the rest in one column.
- **Number cards:** To review (dark green), Reply received, Waiting over 3 days, Offers sent. Each has one useful line below, such as "4 received this week".
- **Proposals by stage:** seven vertical pill bars with counts. Dark and middle green: Grab must act. Hatched: waiting for the organizer. Light green: finished. One line below gives the acceptance rate.
- **Next to review:** the proposal that has waited longest, with score, attendees and "Start review", then the next two.
- **Upcoming events:** date, event name and status.
- **Team workload (new):** reviewer, open proposals, and how many wait over 3 days. Depends on reviewer assignment.
- **Score quality:** half-ring gauge with the average, divided into Excellent, Good, Fair and Low, with counts.
- **Support offered:** total of open offers, with a divided bar for cash, GrabRide, GrabFood and In-App Visibility.
- **Primary action:** open the proposal that has waited longest.
- **States:** nothing waiting, loading, failed to load. Ages are calculated from the date the proposal was sent.

#### P6. Proposals (reviewer list)

- **Purpose:** find and sort proposals.
- **Content:** stage filter with counts, search across all stages, "Mine" filter (new), sort by score, waiting time or event date. Columns: event and organization, status, AI score, event date, waiting time, reviewer. A preview panel shows attendees, what they ask for, the AI recommendation and the top risk.
- **Primary action:** open the proposal. The event name is a link.
- **States:** no results with a hint to other filters, stage is empty, unread message, loading, failed. On phones, use cards.

#### P7. Proposal summary (reviewer)

- **Purpose:** give the facts before any opinion.
- **Content:** event name, organization, date, place, attendees, audience, stated budget, type of support, what they offer, what they ask, contact, PDF with version, reviewer with "Assign to me" (new). Mark each fact as "from the form" or "from the PDF, page 3".
- **Primary action:** the decision bar. One main button follows the AI recommendation. The others are Ask a question, Write own offer and Decline. On phones, one button and "More".
- **States:** missing facts with "Ask the organizer", updated PDF available, reviewed by someone else, closed (read only).

### 6.3 AI Processing

#### A1. AI analysis beside the PDF

- **Purpose:** help the reviewer decide, and let them check every claim.
- **Layout:** PDF on the left, analysis on the right. On phones, a "Document" and "Analysis" switch that remembers the position.
- **Content, in this order:**
  1. Recommendation: partner, negotiate or decline, in one sentence, with three reasons.
  2. Risks to check.
  3. Score out of 100 with its name, and four criteria: Audience fit (30), Mobility demand (25), Measurable value (20), Brand visibility (25).
  4. For each criterion: one-line reason, one to three quotes with page numbers (new), and what is missing.
  5. Sections that open: recommended deal, answer to each request (Accept, Counter, Replace, Exclude), what to ask for in return, extracted text (new).
- **Primary action:** select a quote to open the PDF at that place. The decision bar stays visible.
- **States:** see A2.
- **Always show:** "AI suggestion, you decide", the date of the analysis and the PDF version used. Mark assumptions, for example "Assumed 500 attendees. The proposal does not say."

#### A2. AI states (new)

| State | What the reviewer sees |
|---|---|
| Processing | Steps with progress: reading the PDF, finding facts, scoring. The PDF and form details can be used already |
| Not enough information | No score. A list of missing facts, and the button "Ask the organizer" with questions ready to send |
| Partly done | Criteria with evidence are scored. The others say "Not found in the proposal" |
| Low confidence | A plain warning beside the criterion, never only a color |
| Out of date | "A newer PDF was uploaded. Run the analysis again" |
| Failed | The reason, "Try again" and "Review without AI" |

### 6.4 Partnership Management

#### M1. Discussion (both roles)

- **Purpose:** keep every message about one proposal in one place.
- **Content:** messages with sender, real time and attachments, plus events such as "Offer sent". For reviewers, two choices: a message, or a question list that asks the organizer to reply. For organizers, each question has its own answer box.
- **Primary action:** Send.
- **States:** no messages, waiting for a reply, sending, failed with retry, attachment too large, unread divider, closed (read only).
- **Rule:** internal notes are in a separate area with a lock icon and the text "Only Grab can see this". They never share a form with content for the organizer.

#### M2. Offer builder (reviewer)

- **Purpose:** make a correct offer once, starting from the AI draft or from empty.
- **Content:** type of support, cash amount, schemes (GrabRide, GrabFood, GrabExpress, In-App Visibility) with value and conditions, what the organizer provides, duration, next steps, note to organizer, total. The letter is written from these terms and can be edited. A preview shows exactly what the organizer will see.
- **Primary action:** Send offer, with the total. Above a limit it becomes **Request approval** (new).
- **States:** writing the draft, saved, letter does not match the terms, nothing offered yet, above the limit, waiting for approval, approved, rejected with reason, confirm before discarding, sent.
- **Limits to show:** cash up to $5,000 for scores of 75 and above, up to $3,000 for 55 to 74, none below 55. An event budget of $50,000 or more needs leadership approval. Merchandise, recruitment, venue, logistics and merchant requests need their own approval.

#### M3. Offer (organizer)

- **Purpose:** understand the offer in under a minute and answer with confidence.
- **Content, in this order:** total value, what Grab provides, **what you must do**, duration, next steps, note, full letter, download (new).
- **Primary action:** Accept offer. Second: Ask for changes. Quiet: Decline.
- **States:** new, confirm before accepting (repeats total and obligations), changes requested, confirm before declining with an optional reason, accepted, declined, replaced by a newer offer. On phones the buttons stay visible at the bottom.

#### M4. Decline a proposal (reviewer)

- **Purpose:** decline in a kind and clear way.
- **Content:** reasons (some suggested by the AI and marked as such), message to the organizer, preview.
- **Primary action:** Decline and notify, in `danger`.
- **States:** no reason chosen, sending, sent, failed.

#### M5. Partnership page (both roles)

- **Purpose:** keep the agreement easy to find after acceptance.
- **Content:** "Accepted on [date]", the full terms, a checklist of what each side must do, the next step and who owns it, contact person, discussion.
- **Primary action:** the next open task.
- **States:** just accepted, tasks open, all done.

### 6.5 On every screen

- Loading uses placeholders in the shape of the content. Errors say what happened and offer "Try again".
- After an important action, a lasting confirmation stays on the page. Short pop-up messages are extra and never cover buttons.
- WCAG 2.2 AA: full keyboard use, visible focus, labels on all controls, errors linked to fields, dialogs that hold focus and close with Escape, status changes announced to screen readers.

## 7. Top 10 improvements, in priority order

| # | Improvement | Why it matters | Issues |
|---|---|---|---|
| 1 | Separate private from shared. Internal notes, scores and other organizers' data never reach an organizer | Today notes marked "not sent" are sent, and organizers see everyone's contacts | UX-01, 09, 35 |
| 2 | Show evidence for every AI claim, beside the PDF. No evidence means no score | New scores are random, and no claim can be checked | UX-02, 05, 16, 20, 24 |
| 3 | Put the offer and the next action first for organizers | The offer is hidden in a tab, 1,400px down the page | UX-06, 12, 13, 19 |
| 4 | Check the form as people fill it in, and ask for the event details | Blank and wrong applications are accepted | UX-04, 32, 33 |
| 5 | Make every page fit a phone | Every page scrolls sideways at 390px | UX-03, 22, 23 |
| 6 | Fix contrast, keyboard use and labels | The main button fails contrast. The list cannot be used with a keyboard | UX-07, 08, 29, 36, 39 |
| 7 | Use one status set where amber means "your turn", with real waiting times and unread marks | Names and colors change between screens | UX-17, 18, 26, 27, 28, 38 |
| 8 | Build one offer builder with limits, approval, preview and saved drafts | Offers above the limit, or empty, can be sent today | UX-14, 15, 31, 37 |
| 9 | Add accounts, roles and reviewer assignment | Roles are a menu that anyone can switch | UX-10, 30, 34 |
| 10 | Give every page an address, and make search and sorting reliable | Reload loses everything, and links cannot be shared | UX-11, 21, 25 |

UX-01 is a plain defect. Fix it now, without waiting for the redesign.

## 8. Constraints

### Keep these features

- Proposal form with a check step, document preview, status page, message thread with attachments.
- Question list with an optional request for an updated file.
- AI score with four criteria, recommendation, suggested deal, answer to each request, conditions, risks, and "why" explanations.
- AI draft offer with an editable letter, package with automatic total, own offer, decline with reasons.
- Organizer can accept, ask for changes or decline.
- Reviewer dashboard, export of a proposal report, notifications.
- Demo mode for presentations, outside the real product.

### Keep these data fields

| Record | Fields |
|---|---|
| User | Contact name, phone, email, organization, role |
| Proposal | Reference (GP-1041), title, description, event date, submitted date, attendees, place, audience, type of support (in-kind, in-kind and cash, cash), budget range, what they offer, what they ask, document (name, size, link), stage, result, reviewer |
| AI | Score 0 to 100, four criteria scores |
| Questions and reply | Questions, request for updated file, reply text, reply file, date, kind |
| Offer | Type of support, letter, what Grab provides, schemes (name, description, conditions, value), total, what the organizer provides, duration, next steps, note |
| Decline | Reasons, message |
| Discussion | Sender, kind, text, attachment, date, seen by each role |

### New data the design needs

| Data | Used in | Depends on |
|---|---|---|
| Login, account status, invitations | U1, U2, U3 | Back end |
| Event details as form fields, saved drafts | P1, P2 | Back end |
| PDF versions | P7, A1, A2 | Back end |
| Extracted text, quotes with page numbers, reasons, missing facts, assumptions, confidence | A1, A2 | AI and back end |
| Internal notes, stored apart from the offer | M1, M2 | Back end |
| Approver, approval status and reason | M2 | Business rule and back end |
| Read status, real event times | U4, P1, P6 | Back end |
| Reviewer assigned to a proposal | P5, P6, P7 | Back end |
| Partnership tasks and who owns them | P1, M5 | Back end |

If one of these is not available at first, hide that part of the screen. Do not show made-up content.

### Technology

- React 19 with JavaScript, Vite 8 and Tailwind CSS 3.4.
- shadcn/ui, in its Tailwind 3 version, is the only UI library. Use its Button, Input, Select, Dialog, Tabs, Badge, Table and Tooltip patterns, restyled to match section 3. Its default look is not the goal. Colors come from CSS variables. Draw charts as SVG or CSS.
- Icons in the lucide style. Letter editor: TipTap.
- The planned back end is NestJS with PostgreSQL. It has no features yet.
- Language is English today. Leave room for longer text in case Khmer is added.
- Light theme only.

### Open decisions

The design should not lock these in:

1. May organizers ever see their score or feedback from the AI? The brief assumes no.
2. One PDF only, or more files and types? The brief assumes one PDF, with versions.
3. Is the approver a separate role? The brief assumes a reviewer with extra rights.
4. Are the score names and cash limits official?
5. Is the use of the Grab name and logo approved?
6. May reviewers see each other's workload? The brief assumes yes.

## 9. Ready-to-paste prompt for Claude Design

### Attach

All 14 files are also collected in the `claude-design-upload` folder.

1. This file, `04-claude-design-brief.md`.
2. The style reference, `references/style-reference-dashboard.png`.
3. These 12 images from the `screenshots` folder:

| # | File | Shows |
|---|---|---|
| 1 | `proposal-organizer-dashboard-overview-1440.png` | Organizer home |
| 2 | `proposal-organizer-form-step1-empty-1440.png` | New proposal form |
| 3 | `proposal-organizer-status-offer-received-1440.png` | Status page with the offer missing from view |
| 4 | `partnership-organizer-offer-received-1440.png` | Offer inside Discussion |
| 5 | `partnership-organizer-discussion-questions-1440.png` | Questions from Grab |
| 6 | `proposal-reviewer-dashboard-overview-1440.png` | Reviewer home |
| 7 | `proposal-reviewer-summary-panel-1440.png` | Reviewer list and panel |
| 8 | `proposal-reviewer-review-overview-1440.png` | Reviewer summary |
| 9 | `ai-reviewer-analysis-criterion-expanded-1440.png` | AI score without evidence |
| 10 | `partnership-reviewer-draft-offer-over-limit-1440.png` | Offer builder above the limit |
| 11 | `proposal-reviewer-review-overview-viewport-390.png` | Reviewer on a phone |
| 12 | `proposal-organizer-dashboard-overview-390.png` | Organizer on a phone, page too wide |

### Prompt

```text
Redesign the Grab Partnership Portal. Event organizers in Cambodia use it to ask Grab for
sponsorship. Reviewers in the Grab partnership team use it to read proposals with AI help,
discuss them and send offers.

I attached a design brief, one style reference and 12 screenshots of the current product.

THE LOOK COMES FIRST
style-reference-dashboard.png is the look I chose. Match it. A finished screen next to this picture
should look like the work of the same design team. Take its look, not its content.
- Dark green gradient on the first number card, the main buttons, and a card at the bottom of the
  sidebar. Middle and light greens in the charts.
- Page titles at 32px and numbers at 44px. Numbers are the loudest thing on the page.
- Home pages with at least nine cards in three rows, visible at 1440 by 1080, in an uneven grid.
- Different kinds of cards side by side: numbers, a pill bar chart with solid and hatched bars, an
  action card with a large button, lists with dates, people with avatars, a half-ring gauge.
- Finished details: round icon buttons in card corners, a change line under numbers, soft status
  tags, "View all" links, grouped sidebar links with counts.
Do not copy its name, logo, people, sample data, small pale text, calendar, time tracker or premium
offer.

GO ALL OUT
I want a polished, dense and confident product. Between a safe choice and a bold one, choose the
bold one. Layout, charts, gradients, shadows, patterns, tints and motion are yours to decide, inside
the green family. Fixed: facts and features, who may see what, status meanings, contrast, keyboard
use, phone support, the logo and Inter. If a design skill or built-in rule warns against number
cards, gradients, hatched bars or gauges, I chose them on purpose. Use them.

An earlier design was rejected because it was bland: headings with white rows below them, one flat
green box on an empty page, 24px titles, no charts, and invented poster art in orange and navy. Do
not make that again.

BEFORE YOU SHOW ME ANYTHING
Put each screen next to the style reference and next to the current site. If it does not look like
the reference, or is not clearly better than the current site, change the layout and check again.
Use the "Look check" in section 3 of the brief.

START WITH THESE TWO SCREENS ONLY, at 1440 wide
1. Reviewer home. Follow the layout sketch in section 3.
2. Organizer home. Follow the layout sketch in section 3.
Then stop and wait for my feedback. After I approve the look, continue in this order, at 1440 and
390 wide:
3. Design system: every component from the approved screens, with its states
4. Organizer offer page: total, what Grab provides, what you must do, then accept, ask for changes
   or decline, with a confirmation step
5. Reviewer AI analysis beside the PDF: recommendation, risks, score, then criteria with quotes and
   page numbers. Also the "Not enough information" state
6. Reviewer proposal list, with cards on phones
7. New proposal form in 3 steps, with field errors and upload errors
8. Offer builder, including the state above the cash limit, where "Send offer" becomes "Request
   approval"
9. Organizer proposal page for each status
10. Discussion for both roles, with a separate internal notes area for reviewers
11. Sign in, account and people list

TOKENS
Page #F6F8F7, card #FFFFFF, sunken #EEF2F0. Text #17211C, secondary #4A5750, muted #5F6C65.
Card edge and table line #DCE3DF, input border #7C8A83, focus ring #0B5CC4 (2px, 2px gap).
Greens: #003B20, #005229, #007A3D, #A6E0BE, #E5F5EC. Brand green #00B14F for the logo and labeled
chart parts. It fails contrast for text and buttons.
Dark gradient: #003B20 to #007A3D, with white text and #D9F0E3 supporting text. Buttons on it are
white with #007A3D text. Main button gradient: #005229 to #007A3D, with white text.
Danger #B42318.
Status text on background: gray #3D4A43 on #EEF2F0, blue #1F4FA3 on #E8F0FC, amber #7A4B00 on
#FFF3D6, purple #5B35B0 on #F0EBFC, green #00622F on #E0F4E8, red #A8261A on #FDECEA.
Inter. Sizes 44, 32, 20, 16, 14, 12. Weights 400, 500, 600.
Radius: full for buttons and tags, 12 for inputs, 16 for cards. Gaps between cards 16 to 20.
Sidebar 240px, or 72px with icons on the AI analysis and offer builder screens. No sidebar on
phones.

RULES
- Amber always means "your turn". Red is only for errors and final destructive actions.
- One solid green button per card, and at most two per screen. Controls are 44px high.
- No sideways scrolling from 320px up. No text below 12px. Sentence case.
- WCAG 2.2 AA: contrast, keyboard, visible focus, labels, linked errors. Never use color alone.
- Organizers never see AI scores, internal notes, internal limits or other organizers' data.
- Every AI claim shows its source: a quote and a page number. Without evidence, show "Not enough
  information" and no score. Mark assumptions. Say "AI suggestion, you decide".
- Say "proposal" for the record, "offer" for Grab's reply and "partnership" after acceptance.
  Dates look like "15 Jan 2027".
- Remove Flow, Split Screen, Fill sample and the role switch from the product screens.
- It must be buildable with React, Tailwind CSS 3 and shadcn/ui, with lucide icons. Light theme.

FINISHING CHECK
These habits look machine-made. Remove them at the end, but do not let them make the design timid.
The style reference wins if they disagree: decorative tags, italics, serif or monospaced fonts, all
caps, negative letter spacing, small labels above titles, section numbers such as "01", breadcrumbs
styled like code, grain, ASCII art, squircles, icons in colored tiles, boxes inside boxes, needless
dividers, purple or rainbow gradients, complicated diagrams, long or repeated text, and periods in
titles or buttons.

SAMPLE CONTENT, ALL FICTIONAL
Reviewer home, 7 Dec 2026:
- Number cards: To review 12 (4 received this week). Reply received 5 (2 since yesterday). Waiting
  over 3 days 3 (longest 6 days). Offers sent 6 ($48,200 in total).
- Proposals by stage: To review 12, Reply received 5, Changes requested 2, Waiting for organizer 8,
  Offer sent 6, Accepted 9, Declined 4. Below: 9 of 13 decided proposals were accepted.
- Next to review: Tech Startup Summit, 500 attendees, score 65 Good, waiting 6 days. Then Campus
  Career Fair, 5 days, and Street Food Evening, 4 days.
- Upcoming events: Campus Food Day 8 Jan 2027, National Youth Festival 15 Jan 2027, Regional Food
  Expo 23 Jan 2027, Riverside Music Weekend 20 Feb 2027.
- Team workload, proposals to review: Dara K. 5 (2 over 3 days), Maly S. 4 (1 over 3 days),
  Rithy P. 3.
- Score quality, 33 open proposals: average 71. Excellent 9, Good 14, Fair 7, Low 3.
- Support offered, $48,200: cash $18,000, GrabRide $14,500, GrabFood $7,700, In-App Visibility
  $8,000.

Organizer home, 26 Dec 2026, Sari Vong, SE Asia Events Co.:
- Number cards: Needs your action 2 (1 offer, 1 reply). With Grab 2 (last update 21 Dec 2026).
  Accepted 1 (event on 10 Jan 2027). Support agreed $4,200 (1 partnership).
- Offer: National Youth Festival, 15 Jan 2027, $11,700.
- Questions from Grab: Riverside Music Weekend, 20 Feb 2027, 3 questions.
- All proposals: the two above, Campus Career Fair (6 Mar 2027, Changes requested), Street Food
  Evening (27 Mar 2027, In review), City Fun Run (10 Jan 2027, Accepted), Night Market Festival
  (3 Oct 2026, Declined).
- Partnership tasks: City Fun Run, 5 of 8 done. Next: send the final logo placement by 2 Jan 2027.
- Latest message: "Can you share the expected number of guests per day?" about Riverside Music
  Weekend.

Main proposal: National Youth Festival, GP-1041, SE Asia Events Co., 15 Jan 2027, Koh Pich
Convention Center, 2,000 university students aged 18 to 25, budget $15,000 to $50,000.
They offer: main stage branding, Grab booth, MC mentions, 50K social reach, promo codes to all
attendees. They ask: $10,000 cash, ride vouchers, GrabFood credits, co-branded merchandise.
Score 89 Excellent: audience fit 29/30, mobility demand 22/25, measurable value 16/20, brand
visibility 22/25. Recommendation: partner, but counter the cash at $5,000.
Suggested offer $11,700: cash $5,000, GrabRide $3,000, GrabFood $1,200, In-App Visibility $2,500.
Quotes and page numbers do not exist yet. Write short examples and mark them as sample text.
```
