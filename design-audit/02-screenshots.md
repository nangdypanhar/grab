# 02. Screens and screenshots

Captured on 26 December 2026 from https://grab-blue.vercel.app/ with Playwright (Chromium), installed outside the project. There are 114 images: 58 at 1440px and 56 at 390px.

## 1. How the capture was done

- **Login:** none was needed. The site has no login. A menu in the header switches between "Organizer" and "Grab Admin". In this audit, **Reviewer means "Grab Admin"**.
- **Live data:** nothing was changed. The site keeps everything in browser memory and makes no API calls. The capture script also blocked every request that could write data, and none was attempted. Sample text typed into forms disappeared when each browser closed.
- **File names:** `{module}-{role}-{page}-{viewport}.png`. Modules are `user`, `proposal`, `ai` and `partnership`. Roles are `organizer`, `reviewer` and `both`.

## 2. Routes

The project has no router. `src/App.jsx` keeps the current screen in a variable, and the address is always `/`. These are the screens it can show:

| Screen | Role | Reached from | Sub-views |
|---|---|---|---|
| `home`, `dashboard` | Both | First load, logo, Home | Overview tab, Review queue tab with 4 stages, summary panel |
| `new-event` | Organizer | "New Proposal" | Step 1 Information, step 2 Review |
| `submitted` | Organizer | "Submit Application" | None |
| `status` | Organizer | Summary panel | Details tab, Discussion tab |
| `admin-review` | Reviewer | "Open full review" | Overview, AI Analysis and Discussion tabs. Decline, AI draft offer, Write own offer. Result screens |
| `flow` | Both | "Flow" in the header, 640px and wider | Full, success path, walkthrough |
| Split Screen | Both | "Split Screen" in the header, 640px and wider | Both roles side by side |

Any other address, such as `/proposals/GP-1041`, returns the hosting provider's 404 page.

## 3. Index

### User Management

| Name | Role | What it shows | State | Desktop | Mobile |
|---|---|---|---|---|---|
| `user-organizer-role-menu` | Organizer | Role switcher open. This replaces login and accounts | Modal or menu | [1440](screenshots/user-organizer-role-menu-1440.png) | [390](screenshots/user-organizer-role-menu-390.png) |
| `user-reviewer-role-menu` | Reviewer | Role switcher open | Modal or menu | [1440](screenshots/user-reviewer-role-menu-1440.png) | [390](screenshots/user-reviewer-role-menu-390.png) |
| `user-organizer-notifications-empty` | Organizer | Notification panel, nothing new | Empty | [1440](screenshots/user-organizer-notifications-empty-1440.png) | [390](screenshots/user-organizer-notifications-empty-390.png) |
| `user-reviewer-notifications-new` | Reviewer | Notification after a new application arrives | Normal | [1440](screenshots/user-reviewer-notifications-new-1440.png) | [390](screenshots/user-reviewer-notifications-new-390.png) |
| `user-both-split-screen-demo` | Both | Split Screen demo: both roles side by side | Demo | [1440](screenshots/user-both-split-screen-demo-1440.png) | Not available |
| `user-both-deep-link-404` | Both | Direct link `/proposals/GP-1041` shows the hosting provider's 404 page | Error | [1440](screenshots/user-both-deep-link-404-1440.png) | [390](screenshots/user-both-deep-link-404-390.png) |

### Proposal Management

| Name | Role | What it shows | State | Desktop | Mobile |
|---|---|---|---|---|---|
| `proposal-organizer-dashboard-overview` | Organizer | My Applications, Overview tab | Normal | [1440](screenshots/proposal-organizer-dashboard-overview-1440.png) | [390](screenshots/proposal-organizer-dashboard-overview-390.png) |
| `proposal-organizer-queue-under-review` | Organizer | Review queue tab, Under Review stage | Normal | [1440](screenshots/proposal-organizer-queue-under-review-1440.png) | [390](screenshots/proposal-organizer-queue-under-review-390.png) |
| `proposal-organizer-queue-completed` | Organizer | Review queue tab, Completed stage | Normal | [1440](screenshots/proposal-organizer-queue-completed-1440.png) | [390](screenshots/proposal-organizer-queue-completed-390.png) |
| `proposal-organizer-queue-no-results` | Organizer | Search for "Food Expo", which exists in another stage | Empty | [1440](screenshots/proposal-organizer-queue-no-results-1440.png) | [390](screenshots/proposal-organizer-queue-no-results-390.png) |
| `proposal-organizer-summary-panel` | Organizer | Summary panel for a selected row | Panel or sheet | [1440](screenshots/proposal-organizer-summary-panel-1440.png) | [390](screenshots/proposal-organizer-summary-panel-390.png) |
| `proposal-organizer-form-step1-empty` | Organizer | New proposal, step 1, blank | Empty | [1440](screenshots/proposal-organizer-form-step1-empty-1440.png) | [390](screenshots/proposal-organizer-form-step1-empty-390.png) |
| `proposal-organizer-form-step2-empty` | Organizer | Step 2 reached with every field blank | Form validation | [1440](screenshots/proposal-organizer-form-step2-empty-1440.png) | [390](screenshots/proposal-organizer-form-step2-empty-390.png) |
| `proposal-organizer-submitted-blank` | Organizer | Blank application accepted | Form validation | [1440](screenshots/proposal-organizer-submitted-blank-1440.png) | [390](screenshots/proposal-organizer-submitted-blank-390.png) |
| `proposal-organizer-form-step1-invalid` | Organizer | Phone "abc", email "not-an-email", 12 MB file. No errors shown | Form validation | [1440](screenshots/proposal-organizer-form-step1-invalid-1440.png) | [390](screenshots/proposal-organizer-form-step1-invalid-390.png) |
| `proposal-organizer-form-step2-invalid-accepted` | Organizer | The same bad values accepted on step 2 | Form validation | [1440](screenshots/proposal-organizer-form-step2-invalid-accepted-1440.png) | [390](screenshots/proposal-organizer-form-step2-invalid-accepted-390.png) |
| `proposal-organizer-form-step1-filled` | Organizer | Step 1 with sample data | Normal | [1440](screenshots/proposal-organizer-form-step1-filled-1440.png) | [390](screenshots/proposal-organizer-form-step1-filled-390.png) |
| `proposal-organizer-form-step2-review` | Organizer | Step 2, review before sending | Normal | [1440](screenshots/proposal-organizer-form-step2-review-1440.png) | [390](screenshots/proposal-organizer-form-step2-review-390.png) |
| `proposal-organizer-submitted` | Organizer | Confirmation after submitting | Success | [1440](screenshots/proposal-organizer-submitted-1440.png) | [390](screenshots/proposal-organizer-submitted-390.png) |
| `proposal-organizer-status-new` | Organizer | Status page of the new application | Normal | [1440](screenshots/proposal-organizer-status-new-1440.png) | [390](screenshots/proposal-organizer-status-new-390.png) |
| `proposal-organizer-status-under-review` | Organizer | Status page, Details tab, Under review | Normal | [1440](screenshots/proposal-organizer-status-under-review-1440.png) | [390](screenshots/proposal-organizer-status-under-review-390.png) |
| `proposal-organizer-status-in-discussion` | Organizer | Status page, Details tab, In discussion | Normal | [1440](screenshots/proposal-organizer-status-in-discussion-1440.png) | [390](screenshots/proposal-organizer-status-in-discussion-390.png) |
| `proposal-organizer-status-offer-received` | Organizer | Status page, Details tab, Offer received. No call to respond | Normal | [1440](screenshots/proposal-organizer-status-offer-received-1440.png) | [390](screenshots/proposal-organizer-status-offer-received-390.png) |
| `proposal-organizer-document-preview` | Organizer | Document preview | Modal | [1440](screenshots/proposal-organizer-document-preview-1440.png) | [390](screenshots/proposal-organizer-document-preview-390.png) |
| `proposal-reviewer-dashboard-overview` | Reviewer | Overview dashboard | Normal | [1440](screenshots/proposal-reviewer-dashboard-overview-1440.png) | [390](screenshots/proposal-reviewer-dashboard-overview-390.png) |
| `proposal-reviewer-queue-to-review` | Reviewer | Review queue, To Review stage | Normal | [1440](screenshots/proposal-reviewer-queue-to-review-1440.png) | [390](screenshots/proposal-reviewer-queue-to-review-390.png) |
| `proposal-reviewer-queue-no-results` | Reviewer | Search for an application in another stage | Empty | [1440](screenshots/proposal-reviewer-queue-no-results-1440.png) | [390](screenshots/proposal-reviewer-queue-no-results-390.png) |
| `proposal-reviewer-summary-panel` | Reviewer | Summary panel for a selected row | Panel or sheet | [1440](screenshots/proposal-reviewer-summary-panel-1440.png) | [390](screenshots/proposal-reviewer-summary-panel-390.png) |
| `proposal-reviewer-review-overview` | Reviewer | Full review, Overview tab, whole page | Normal | [1440](screenshots/proposal-reviewer-review-overview-1440.png) | [390](screenshots/proposal-reviewer-review-overview-390.png) |
| `proposal-reviewer-review-overview-viewport` | Reviewer | Same page, first screen only, with the sticky decision bar | Normal | [1440](screenshots/proposal-reviewer-review-overview-viewport-1440.png) | [390](screenshots/proposal-reviewer-review-overview-viewport-390.png) |
| `proposal-reviewer-review-new-submission` | Reviewer | Full review of a new application with no extracted details | Partial data | [1440](screenshots/proposal-reviewer-review-new-submission-1440.png) | [390](screenshots/proposal-reviewer-review-new-submission-390.png) |
| `proposal-reviewer-document-preview` | Reviewer | Document preview over the review page | Modal | [1440](screenshots/proposal-reviewer-document-preview-1440.png) | [390](screenshots/proposal-reviewer-document-preview-390.png) |
| `proposal-both-flow-diagram` | Both | Partnership Flow diagram | Demo | [1440](screenshots/proposal-both-flow-diagram-1440.png) | Not available |

### AI Processing

| Name | Role | What it shows | State | Desktop | Mobile |
|---|---|---|---|---|---|
| `ai-reviewer-analysis-loading` | Reviewer | AI Analysis tab while loading | Loading | [1440](screenshots/ai-reviewer-analysis-loading-1440.png) | [390](screenshots/ai-reviewer-analysis-loading-390.png) |
| `ai-reviewer-analysis` | Reviewer | AI Analysis tab, score 89 | Normal | [1440](screenshots/ai-reviewer-analysis-1440.png) | [390](screenshots/ai-reviewer-analysis-390.png) |
| `ai-reviewer-analysis-criterion-expanded` | Reviewer | "Audience fit" expanded. Shows a definition, no evidence | Expanded | [1440](screenshots/ai-reviewer-analysis-criterion-expanded-1440.png) | [390](screenshots/ai-reviewer-analysis-criterion-expanded-390.png) |
| `ai-reviewer-why-popover` | Reviewer | "Why the AI suggests this" popover | Popover | [1440](screenshots/ai-reviewer-why-popover-1440.png) | [390](screenshots/ai-reviewer-why-popover-390.png) |
| `ai-reviewer-analysis-low-score` | Reviewer | AI Analysis tab, score 28 | Normal | [1440](screenshots/ai-reviewer-analysis-low-score-1440.png) | [390](screenshots/ai-reviewer-analysis-low-score-390.png) |
| `ai-reviewer-analysis-new-submission` | Reviewer | Full AI analysis although nothing was extracted | Partial data | [1440](screenshots/ai-reviewer-analysis-new-submission-1440.png) | [390](screenshots/ai-reviewer-analysis-new-submission-390.png) |

### Partnership Management

| Name | Role | What it shows | State | Desktop | Mobile |
|---|---|---|---|---|---|
| `partnership-organizer-discussion-empty` | Organizer | Discussion tab, no messages | Empty | [1440](screenshots/partnership-organizer-discussion-empty-1440.png) | [390](screenshots/partnership-organizer-discussion-empty-390.png) |
| `partnership-organizer-discussion-questions` | Organizer | Questions from Grab, waiting for a reply | Normal | [1440](screenshots/partnership-organizer-discussion-questions-1440.png) | [390](screenshots/partnership-organizer-discussion-questions-390.png) |
| `partnership-organizer-reply-sent` | Organizer | After replying, with toast | Success | [1440](screenshots/partnership-organizer-reply-sent-1440.png) | [390](screenshots/partnership-organizer-reply-sent-390.png) |
| `partnership-organizer-offer-received` | Organizer | Offer inside the Discussion tab | Normal | [1440](screenshots/partnership-organizer-offer-received-1440.png) | [390](screenshots/partnership-organizer-offer-received-390.png) |
| `partnership-organizer-offer-request-changes` | Organizer | Request changes form | Form | [1440](screenshots/partnership-organizer-offer-request-changes-1440.png) | [390](screenshots/partnership-organizer-offer-request-changes-390.png) |
| `partnership-organizer-offer-accepted` | Organizer | After accepting the offer | Success | [1440](screenshots/partnership-organizer-offer-accepted-1440.png) | [390](screenshots/partnership-organizer-offer-accepted-390.png) |
| `partnership-organizer-declined` | Organizer | Declined application | Closed | [1440](screenshots/partnership-organizer-declined-1440.png) | [390](screenshots/partnership-organizer-declined-390.png) |
| `partnership-organizer-offer-internal-note-visible` | Organizer | Reviewer's "Internal Notes (not sent)" text visible to the organizer | Defect | [1440](screenshots/partnership-organizer-offer-internal-note-visible-1440.png) | [390](screenshots/partnership-organizer-offer-internal-note-visible-390.png) |
| `partnership-reviewer-discussion-message` | Reviewer | Discussion tab, free message | Empty | [1440](screenshots/partnership-reviewer-discussion-message-1440.png) | [390](screenshots/partnership-reviewer-discussion-message-390.png) |
| `partnership-reviewer-discussion-question-list` | Reviewer | Discussion tab, question list | Form | [1440](screenshots/partnership-reviewer-discussion-question-list-1440.png) | [390](screenshots/partnership-reviewer-discussion-question-list-390.png) |
| `partnership-reviewer-questions-sent` | Reviewer | After sending questions, with toast | Success | [1440](screenshots/partnership-reviewer-questions-sent-1440.png) | [390](screenshots/partnership-reviewer-questions-sent-390.png) |
| `partnership-reviewer-draft-offer-loading` | Reviewer | AI draft offer while generating | Loading | [1440](screenshots/partnership-reviewer-draft-offer-loading-1440.png) | [390](screenshots/partnership-reviewer-draft-offer-loading-390.png) |
| `partnership-reviewer-draft-offer` | Reviewer | AI draft offer, ready | Form | [1440](screenshots/partnership-reviewer-draft-offer-1440.png) | [390](screenshots/partnership-reviewer-draft-offer-390.png) |
| `partnership-reviewer-draft-offer-over-limit` | Reviewer | Cash raised to $9,000, above the $5,000 limit. Send still active | Form validation | [1440](screenshots/partnership-reviewer-draft-offer-over-limit-1440.png) | [390](screenshots/partnership-reviewer-draft-offer-over-limit-390.png) |
| `partnership-reviewer-offer-sent` | Reviewer | After sending the offer | Success | [1440](screenshots/partnership-reviewer-offer-sent-1440.png) | [390](screenshots/partnership-reviewer-offer-sent-390.png) |
| `partnership-reviewer-offer-pending` | Reviewer | Waiting for the organizer to respond | Normal | [1440](screenshots/partnership-reviewer-offer-pending-1440.png) | [390](screenshots/partnership-reviewer-offer-pending-390.png) |
| `partnership-reviewer-write-offer` | Reviewer | Write own offer | Form | [1440](screenshots/partnership-reviewer-write-offer-1440.png) | [390](screenshots/partnership-reviewer-write-offer-390.png) |
| `partnership-reviewer-decline-form` | Reviewer | Decline form with reasons | Form | [1440](screenshots/partnership-reviewer-decline-form-1440.png) | [390](screenshots/partnership-reviewer-decline-form-390.png) |
| `partnership-reviewer-declined` | Reviewer | After declining | Success | [1440](screenshots/partnership-reviewer-declined-1440.png) | [390](screenshots/partnership-reviewer-declined-390.png) |

## 4. Reading the images

- **Bars in the middle of long pages.** The header and the decision bar are sticky. In full-page captures they can appear part-way down the image. This comes from the capture, not from the site. `proposal-reviewer-review-overview-viewport` shows the real position.
- **Mobile images are wider than 390px.** Full-page mobile images are 423px (organizer) or 436px (reviewer) wide, because the page itself is wider than the phone screen. This is a real defect. See UX-03.
- **Mobile images are at double resolution.**

## 5. Not captured

| Route or state | Why |
|---|---|
| Login, sign-up, password reset, profile, account settings, role management | These screens do not exist |
| Reviewer assignment | There is no control for it. The page only shows "Unassigned" or a name |
| Flow and Split Screen at 390px | Their buttons are hidden below 640px |
| Form error messages | None exist. The captures show bad data being accepted instead |
| Server error, network failure, session expired | None exist, because the app makes no API calls |
| AI analysis failed or still processing | None exist. The only loading state is a short fixed delay |
| Organizer or reviewer with no applications at all | The sample data always loads. Emptying it would need a code change |
| "Preview not available" message for an uploaded DOCX or PPTX | It exists in code but was not captured |
| A real uploaded PDF inside the preview | The headless browser cannot display PDFs. The sample files show a generated page, not a real PDF |
| Export Report | It opens a print window that the capture script does not follow |
| Organizer view of the partnership that was already accepted (GP-1040) | Not captured. `partnership-organizer-offer-accepted` shows an application accepted during the capture |
| Tablet width | Not requested. The layout changes at 640px and 1024px |
