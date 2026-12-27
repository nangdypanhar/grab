# 03. UX audit

Audit date: 26 December 2026. Sources: the live site, the code in `grab/frontend/src`, and the images in `screenshots/`.

**Roles:** "Reviewer" means the role called "Grab Admin" on the site.

## 1. Main findings

This audit lists 39 issues: 15 high, 20 medium and 4 low.

1. **Trust.** Private reviewer notes reach the organizer. AI scores are random numbers presented with confident reasons.
2. **Dead ends.** The offer is hidden from the organizer. Blank applications go through. Reloading loses everything.
3. **Access.** Pages do not fit a phone. The main button and most small text are hard to read. The queue does not work with a keyboard.
4. **Consistency.** Status names, score labels and buttons change from screen to screen.

Some of these come from the product still being a prototype with sample data. They are marked as issues because the redesign must decide how each one should work.

## 2. What already works

Keep these in the redesign:

- The reviewer dashboard gives a quick picture of volume, waiting work and upcoming events.
- The stage bar with counts makes the process easy to see.
- The Overview tab puts "What they offer Grab" next to "What they ask from Grab".
- The AI analysis goes beyond a score. It suggests a deal, answers each request and lists risks.
- The AI draft offer can be edited, updates its total and warns when the letter no longer matches the package.
- Messages, questions and files stay in one thread per application.
- "What happens next" on the organizer's status page sets expectations.

## 3. Corrected journeys

The code differs from the journeys in the audit request.

### Organizer

| Step | Expected | What the product does | Clicks |
|---|---|---|---|
| 1 | Submit proposal | "New Proposal", contact details and one file, "Next", "Submit Application". There are no event fields | 3, plus the form |
| 2 | Track status | Row, summary panel, "View full status". The page has Details and Discussion tabs | 2 |
| 3 | View result | There is no result page. The result is a status badge and a message in Discussion | 1 more |
| 4 | Discuss | Two kinds: free chat, and a question list from Grab. Answering the list sends the application back to "Under review" | 1 to 2 |
| 5 | Respond to offer | The offer is inside Discussion. Accept, Request changes or Decline. "Request changes" sends it back to review | From home: 4 or more, plus a long scroll |

### Reviewer

| Step | Expected | What the product does | Clicks |
|---|---|---|---|
| 1 | Find proposal | A row in the Overview tables opens the review directly. From the Review queue: tab, row, "Open full review" | 1 or 3 |
| 2 | Read PDF and AI analysis | The PDF opens in a window over the page. The analysis is on another tab. They cannot be seen together | 1 each |
| 3 | Decide | There is no "approve" step. The decision bar offers Decline, Ask a question, Write own offer and AI draft offer. **Sending an offer is the approval** | 1 |
| 4 | Discuss | Optional, and it happens **before** the offer. Formal questions are possible only while the application is under review | 1 to 2 |
| 5 | Make offer | Letter and package on one screen, then send. The partnership is confirmed only when the organizer accepts | 2 or more |

**Real order for reviewers:** find, read, discuss if needed, then offer or decline.

### Stages in the code

`review` goes to `waiting` when Grab sends questions, and back to `review` when the organizer replies. `review` goes to `decision` when an offer is sent. `decision` goes to `closed` when the offer is accepted or declined, or back to `review` when changes are requested. Declining an application goes straight to `closed`.

## 4. Issue list

**Severity.** High: blocks a main task, exposes private information, leads to a wrong decision, or shuts out a group of users. Medium: slows or confuses many users. Low: a small annoyance or a matter of polish.

**Effort** is an estimate for design and front-end work. S: up to one day. M: a few days. L: a week or more, or it also needs back-end or AI work.

| ID | Issue | Module | Role | Severity | Effort |
|---|---|---|---|---|---|
| [UX-01](#ux-01) | Notes marked "not sent" are sent to the organizer | Partnership | Both | High | S |
| [UX-02](#ux-02) | AI scores and claims are not based on the proposal | AI | Reviewer | High | L |
| [UX-03](#ux-03) | Every page is wider than a phone screen | All | Both | High | S |
| [UX-04](#ux-04) | Blank and invalid applications are accepted | Proposal | Organizer | High | M |
| [UX-05](#ux-05) | The AI score shows no evidence | AI | Reviewer | High | L |
| [UX-06](#ux-06) | The offer is hidden from the organizer | Partnership | Organizer | High | S |
| [UX-07](#ux-07) | Text and main buttons fail color contrast | All | Both | High | M |
| [UX-08](#ux-08) | Keyboard users cannot open an application or upload a file | All | Both | High | M |
| [UX-09](#ux-09) | Organizers can see every other organizer's application | User | Organizer | High | M |
| [UX-10](#ux-10) | There are no accounts, only a role switch | User | Both | High | L |
| [UX-11](#ux-11) | Pages have no address, and reload loses the work | All | Both | High | L |
| [UX-12](#ux-12) | One tap accepts or declines an offer for good | Partnership | Organizer | High | S |
| [UX-13](#ux-13) | Terms disappear after the offer is accepted | Partnership | Organizer | High | S |
| [UX-14](#ux-14) | An offer above the cash limit can be sent without approval | Partnership | Reviewer | High | M |
| [UX-15](#ux-15) | Unsaved work is lost without warning | All | Both | High | M |
| [UX-16](#ux-16) | AI score labels contradict each other | AI | Reviewer | Medium | M |
| [UX-17](#ux-17) | Waiting times do not match the dates | Proposal | Reviewer | Medium | S |
| [UX-18](#ux-18) | The same status has different names and colors | Proposal | Both | Medium | M |
| [UX-19](#ux-19) | The organizer's list does not lead with what they must do | Proposal | Organizer | Medium | S |
| [UX-20](#ux-20) | The PDF and the AI analysis cannot be seen together | AI | Reviewer | Medium | M |
| [UX-21](#ux-21) | Search looks only inside the open stage | Proposal | Both | Medium | S |
| [UX-22](#ux-22) | The mobile review page is crowded | Proposal | Reviewer | Medium | M |
| [UX-23](#ux-23) | The queue table is cut off on mobile | Proposal | Both | Medium | M |
| [UX-24](#ux-24) | The AI analysis is long, and the decision is not first | AI | Reviewer | Medium | M |
| [UX-25](#ux-25) | The summary panel lacks the facts needed to decide | Proposal | Reviewer | Medium | S |
| [UX-26](#ux-26) | Progress steps lose their names and move backwards | Proposal | Organizer | Medium | S |
| [UX-27](#ux-27) | Nothing in the lists shows new messages | User | Both | Medium | M |
| [UX-28](#ux-28) | Messages from the system are easy to miss | All | Both | Medium | S |
| [UX-29](#ux-29) | Controls lack names, labels and focus handling | All | Both | Medium | M |
| [UX-30](#ux-30) | A reviewer cannot be assigned | User | Reviewer | Medium | M |
| [UX-31](#ux-31) | "Write own offer" can send an empty offer | Partnership | Reviewer | Medium | M |
| [UX-32](#ux-32) | The upload rule is unclear | Proposal | Organizer | Medium | S |
| [UX-33](#ux-33) | The event name comes from the file name | Proposal | Both | Medium | M |
| [UX-34](#ux-34) | Demo tools sit in the main navigation | User | Both | Medium | S |
| [UX-35](#ux-35) | Organizers see an AI score column with no scores | AI | Organizer | Medium | S |
| [UX-36](#ux-36) | Some targets are too small to tap | All | Both | Low | S |
| [UX-37](#ux-37) | Main actions have no single style | All | Both | Low | M |
| [UX-38](#ux-38) | One thing has several names | Proposal | Both | Low | S |
| [UX-39](#ux-39) | Motion cannot be turned off | All | Both | Low | S |

## 5. High severity

<a id="ux-01"></a>

### UX-01. Notes marked "not sent" are sent to the organizer

| Module | Role | Severity | Effort |
|---|---|---|---|
| Partnership | Both | High | S |

- **Problem:** In "Write own offer", the field is labeled "Internal Notes (not sent)". Its text is saved into the offer and shown to the organizer in a yellow box.
- **User impact:** A reviewer can reveal a negotiating limit or an approval comment to the other side. The label promises the opposite.
- **Recommended fix:** Keep internal notes out of the offer. Add a separate field, "Note to organizer", as the AI draft screen already has. Show internal content in its own area with a lock icon and "Only Grab can see this".
- **Screenshot:** [partnership-organizer-offer-internal-note-visible-1440](screenshots/partnership-organizer-offer-internal-note-visible-1440.png), [partnership-reviewer-write-offer-1440](screenshots/partnership-reviewer-write-offer-1440.png)
- **Code:** AdminReview.jsx:2457-2464, 2501; EventStatus.jsx:316-318

<a id="ux-02"></a>

### UX-02. AI scores and claims are not based on the proposal

| Module | Role | Severity | Effort |
|---|---|---|---|
| AI | Reviewer | High | L |

- **Problem:** The score of a new application is a random number from 50 to 89, although the project guide says it follows the number of attendees. An application with only contact details and a file scored 66/100. The page stated that the audience "overlaps strongly", proposed a $1,640 deal and found no major risks. The Overview tab of the same application says no event details were extracted. When the number of attendees is missing, the deal is calculated for 500 people without saying so.
- **User impact:** Reviewers may commit money based on invented reasoning. Once they notice one false claim, they will stop trusting every score.
- **Recommended fix:** Show a score only when there is extracted text behind it. Otherwise show "Not enough information to score" with the list of missing facts and an "Ask the organizer" action. Mark every assumption, for example "Assumed 500 attendees". Until a real model is connected, label the analysis as sample data.
- **Screenshot:** [ai-reviewer-analysis-new-submission-1440](screenshots/ai-reviewer-analysis-new-submission-1440.png), [proposal-reviewer-review-new-submission-1440](screenshots/proposal-reviewer-review-new-submission-1440.png)
- **Code:** App.jsx:82, 234; App.jsx:15-20; AdminReview.jsx:1791, 1041-1045

<a id="ux-03"></a>

### UX-03. Every page is wider than a phone screen

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | High | S |

- **Problem:** The header needs 423px for organizers and 436px for reviewers. On a 390px phone every page scrolls sideways, and the avatar sits outside the screen. At 320px it still needs 378px and 391px.
- **User impact:** The whole product feels broken on a phone. Organizers are likely to check status there. This fails WCAG 1.4.10 Reflow.
- **Recommended fix:** Use a compact mobile header: short logo, bell, and one account menu that holds the role and profile. Test at 320, 360 and 390px.
- **Screenshot:** [proposal-reviewer-queue-to-review-390](screenshots/proposal-reviewer-queue-to-review-390.png), [proposal-organizer-dashboard-overview-390](screenshots/proposal-organizer-dashboard-overview-390.png), [user-organizer-role-menu-390](screenshots/user-organizer-role-menu-390.png)
- **Code:** Navbar.jsx

<a id="ux-04"></a>

### UX-04. Blank and invalid applications are accepted

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Organizer | High | M |

- **Problem:** "Next" moves on without checking anything, and step 2 removes the required fields from the page. A blank application was submitted successfully. Phone "abc", email "not-an-email" and a 12 MB file, above the stated 10 MB limit, were also accepted.
- **User impact:** Reviewers receive applications they cannot answer. Organizers believe they applied and wait for a reply that cannot arrive.
- **Recommended fix:** Check each field when the user leaves it and again on "Next". Show the message under the field, add a summary at the top, and move focus to the first error. Check file type and size as soon as a file is chosen.
- **Screenshot:** [proposal-organizer-submitted-blank-1440](screenshots/proposal-organizer-submitted-blank-1440.png), [proposal-organizer-form-step2-invalid-accepted-1440](screenshots/proposal-organizer-form-step2-invalid-accepted-1440.png), [proposal-organizer-form-step1-invalid-390](screenshots/proposal-organizer-form-step1-invalid-390.png)
- **Code:** EventForm.jsx:44, 129, 150

<a id="ux-05"></a>

### UX-05. The AI score shows no evidence

| Module | Role | Severity | Effort |
|---|---|---|---|
| AI | Reviewer | High | L |

- **Problem:** Expanding "Audience fit 29/30" shows only what the criterion means and "Strong contributor to the overall score". No quote, page number or fact from the proposal appears. The "Why the AI suggests this" popover repeats the score as its own first reason.
- **User impact:** Reviewers cannot check or defend a score. They must read the whole PDF, so the AI saves no time.
- **Recommended fix:** Give every criterion a one-line reason, one to three quotes with page numbers, and any missing information. Selecting a quote opens the PDF at that page.
- **Screenshot:** [ai-reviewer-analysis-criterion-expanded-1440](screenshots/ai-reviewer-analysis-criterion-expanded-1440.png), [ai-reviewer-why-popover-1440](screenshots/ai-reviewer-why-popover-1440.png)
- **Code:** AdminReview.jsx:447-455

<a id="ux-06"></a>

### UX-06. The offer is hidden from the organizer

| Module | Role | Severity | Effort |
|---|---|---|---|
| Partnership | Organizer | High | S |

- **Problem:** After an offer arrives, the status page opens on "Details", which shows contact information and the file. It does not mention the offer beyond a small badge. The offer is inside "Discussion", below an empty message box. "Accept Offer" is about 1,400px down on desktop and 2,240px down on mobile.
- **User impact:** The most important moment for an organizer is easy to miss. Slow replies delay the event and the campaign.
- **Recommended fix:** Show a "You have an offer from Grab" card at the top of the page with the total value, the reply-by date if one is set, and "Review offer". Give the offer its own tab or page.
- **Screenshot:** [proposal-organizer-status-offer-received-1440](screenshots/proposal-organizer-status-offer-received-1440.png), [partnership-organizer-offer-received-390](screenshots/partnership-organizer-offer-received-390.png)
- **Code:** EventStatus.jsx:147-168, 254

<a id="ux-07"></a>

### UX-07. Text and main buttons fail color contrast

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | High | M |

- **Problem:** White text on the main green button is 2.83:1. Muted gray text on white is 2.53:1. White on the amber "Good" label is 2.14:1. The minimum is 4.5:1. An automated check found 8 to 35 failing elements on each of the 13 screens tested.
- **User impact:** People with low vision, and anyone outdoors on a phone, will struggle to read labels, dates and the main action. This fails WCAG 1.4.3.
- **Recommended fix:** Use the tokens in the design brief: action green `#007A3D` (5.45:1 with white) and muted text `#5F6C65` (5.49:1 on white). Keep `#00B14F` for the logo and decoration.
- **Screenshot:** [proposal-reviewer-queue-to-review-1440](screenshots/proposal-reviewer-queue-to-review-1440.png), [proposal-organizer-dashboard-overview-1440](screenshots/proposal-organizer-dashboard-overview-1440.png), [partnership-reviewer-draft-offer-1440](screenshots/partnership-reviewer-draft-offer-1440.png)
- **Code:** 161 uses of `text-gray-400`; 181 uses of `#00B14F`

<a id="ux-08"></a>

### UX-08. Keyboard users cannot open an application or upload a file

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | High | M |

- **Problem:** Table rows and notifications react only to a mouse click. Pressing Tab goes from the last column header straight past every row. The file input is fully hidden, so keyboard users cannot reach it.
- **User impact:** Someone who uses a keyboard or a screen reader cannot review or submit anything. This fails WCAG 2.1.1.
- **Recommended fix:** Make the event name a real link in every row. Keep the file input reachable and visually hidden, with a visible focus style on the upload area. Use buttons or links for notifications.
- **Screenshot:** [proposal-reviewer-queue-to-review-1440](screenshots/proposal-reviewer-queue-to-review-1440.png), [proposal-organizer-form-step1-empty-1440](screenshots/proposal-organizer-form-step1-empty-1440.png), [user-reviewer-notifications-new-1440](screenshots/user-reviewer-notifications-new-1440.png)
- **Code:** Dashboard.jsx:338, 880; AdminOverview.jsx:301; EventForm.jsx:129; NotificationBell.jsx:87

<a id="ux-09"></a>

### UX-09. Organizers can see every other organizer's application

| Module | Role | Severity | Effort |
|---|---|---|---|
| User | Organizer | High | M |

- **Problem:** "My Applications" lists all nine applications from nine organizations. The summary panel shows each one's contact name, phone and email. There is no filter by owner.
- **User impact:** Sample data hides the risk today. With real data this exposes personal contact details and competitor offers.
- **Recommended fix:** Show only the applications that belong to the signed-in organization. Enforce this on the server, not only on the page.
- **Screenshot:** [proposal-organizer-dashboard-overview-1440](screenshots/proposal-organizer-dashboard-overview-1440.png), [proposal-organizer-summary-panel-1440](screenshots/proposal-organizer-summary-panel-1440.png)
- **Code:** Dashboard.jsx:677-688

<a id="ux-10"></a>

### UX-10. There are no accounts, only a role switch

| Module | Role | Severity | Effort |
|---|---|---|---|
| User | Both | High | L |

- **Problem:** Anyone can switch between "Organizer" and "Grab Admin" from the header. There is no login, profile, contact details page or list of users. The "User Management" module has no screens.
- **User impact:** The module that every permission depends on is missing. Organizers retype their contact details for each application.
- **Recommended fix:** Design login, invitation, profile, organization details and a user list with roles. After login, show only the screens for that role. Fill the application form from the profile.
- **Screenshot:** [user-organizer-role-menu-1440](screenshots/user-organizer-role-menu-1440.png), [user-reviewer-role-menu-1440](screenshots/user-reviewer-role-menu-1440.png)
- **Code:** Navbar.jsx; App.jsx

<a id="ux-11"></a>

### UX-11. Pages have no address, and reload loses the work

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | High | L |

- **Problem:** The address never changes. Reloading an open review returns the reviewer to the organizer home page and erases all changes. The browser Back button leaves the site. A direct link such as `/proposals/GP-1041` gives a 404 page. The browser tab always has the same title.
- **User impact:** Reviewers cannot share a link to a proposal, and notifications by email would have nothing to link to. One accidental reload loses everything.
- **Recommended fix:** Give each application and tab its own address and page title. Support Back and reload. Add a "not found" page and a "no permission" page.
- **Screenshot:** [user-both-deep-link-404-1440](screenshots/user-both-deep-link-404-1440.png)
- **Code:** App.jsx (`view` state)

<a id="ux-12"></a>

### UX-12. One tap accepts or declines an offer for good

| Module | Role | Severity | Effort |
|---|---|---|---|
| Partnership | Organizer | High | S |

- **Problem:** "Accept Offer" and "Decline" act immediately. There is no confirmation, no undo and no reason field when declining.
- **User impact:** A mistaken tap on a phone commits or ends a partnership worth thousands of dollars. This fails WCAG 3.3.4 Error Prevention.
- **Recommended fix:** Show a short confirmation that repeats the value and the organizer's obligations. Ask for an optional reason when declining.
- **Screenshot:** [partnership-organizer-offer-received-1440](screenshots/partnership-organizer-offer-received-1440.png), [partnership-organizer-offer-accepted-1440](screenshots/partnership-organizer-offer-accepted-1440.png)
- **Code:** EventStatus.jsx:381, 393

<a id="ux-13"></a>

### UX-13. Terms disappear after the offer is accepted

| Module | Role | Severity | Effort |
|---|---|---|---|
| Partnership | Organizer | High | S |

- **Problem:** Before accepting, the offer lists what Grab provides, what the organizer must do, next steps and notes. After accepting, only two schemes, the duration and the total remain, with "The Grab team will be in touch".
- **User impact:** The organizer cannot check what they agreed to. Missed obligations lead to disputes.
- **Recommended fix:** Keep the full offer on the page, marked "Accepted on [date]". Add a checklist of obligations, the next step with its owner, and a download option.
- **Screenshot:** [partnership-organizer-offer-accepted-1440](screenshots/partnership-organizer-offer-accepted-1440.png), [partnership-organizer-offer-received-1440](screenshots/partnership-organizer-offer-received-1440.png)
- **Code:** DiscussionThread.jsx; EventStatus.jsx:405-408

<a id="ux-14"></a>

### UX-14. An offer above the cash limit can be sent without approval

| Module | Role | Severity | Effort |
|---|---|---|---|
| Partnership | Reviewer | High | M |

- **Problem:** With cash at $9,000, the page says "Above Grab's usual $5,000 limit. Needs budget-owner approval." and "Needs leadership approval before an offer can be sent." The send button stays active and the footer says "Ready to send".
- **User impact:** A reviewer can commit money without permission, and the page contradicts itself.
- **Recommended fix:** When a limit is passed, replace "Send offer" with "Request approval". Name the approver, add a reason field and show the waiting state.
- **Screenshot:** [partnership-reviewer-draft-offer-over-limit-1440](screenshots/partnership-reviewer-draft-offer-over-limit-1440.png)
- **Code:** AdminReview.jsx:2235, 2338; partnershipSchemes.js:87-91

<a id="ux-15"></a>

### UX-15. Unsaved work is lost without warning

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | High | M |

- **Problem:** Cancelling an edited offer discards it with no message. Leaving a filled application form through the logo or Home clears it. Neither has a saved draft.
- **User impact:** Reviewers can lose a rewritten offer letter. Organizers may give up instead of typing everything again.
- **Recommended fix:** Save drafts automatically and show "Saved". Ask before discarding changes. Let users return to a draft from the list.
- **Screenshot:** [partnership-reviewer-draft-offer-1440](screenshots/partnership-reviewer-draft-offer-1440.png), [proposal-organizer-form-step1-filled-1440](screenshots/proposal-organizer-form-step1-filled-1440.png)
- **Code:** AdminReview.jsx (AiDraftProposal, ManualProposal); EventForm.jsx

## 6. Medium severity

<a id="ux-16"></a>

### UX-16. AI score labels contradict each other

| Module | Role | Severity | Effort |
|---|---|---|---|
| AI | Reviewer | Medium | M |

- **Problem:** Different limits are used for the grade (80, 60, 40), potential (70, 45), cash level (75, 55), recommendation (75, 40) and criterion bars (75, 50). The same value is called "Potential" and "Impact". A score of 74 is "Good" in amber in the queue and "High potential" on its own page. A score of 76 is "Medium". "Good" uses the warning color.
- **User impact:** Reviewers cannot tell what a number means or which label to follow.
- **Recommended fix:** Use one scale with four named bands on every screen, one color per band and a short legend. Remove "Potential" and "Impact". Show the recommendation as a separate decision, not as another score.
- **Screenshot:** [ai-reviewer-analysis-1440](screenshots/ai-reviewer-analysis-1440.png), [proposal-reviewer-queue-to-review-1440](screenshots/proposal-reviewer-queue-to-review-1440.png), [proposal-reviewer-dashboard-overview-1440](screenshots/proposal-reviewer-dashboard-overview-1440.png)
- **Code:** Dashboard.jsx:26; AdminReview.jsx:14; App.jsx:83; partnershipSchemes.js:7-11

<a id="ux-17"></a>

### UX-17. Waiting times do not match the dates

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Reviewer | Medium | S |

- **Problem:** The page header says 26 December 2026. An application submitted on 5 December shows "2d ago" and "Waiting 2 days". The age is stored as fixed text, not calculated from the date. New applications say "Just now" for as long as the page stays open.
- **User impact:** "Waiting longest", "over 3 days" and "last 7 days" are wrong, so reviewers may answer in the wrong order.
- **Recommended fix:** Calculate every age from the submitted date. Show the exact date and time on hover or focus.
- **Screenshot:** [proposal-reviewer-summary-panel-1440](screenshots/proposal-reviewer-summary-panel-1440.png), [proposal-reviewer-dashboard-overview-1440](screenshots/proposal-reviewer-dashboard-overview-1440.png)
- **Code:** App.jsx:30-63, 97; AdminOverview.jsx:32-38

<a id="ux-18"></a>

### UX-18. The same status has different names and colors

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Both | Medium | M |

- **Problem:** One application is "Under review" in blue in the queue and "To Review" in gray when opened. "Offer sent" changes from purple to amber. Blue means "Under review" on one page and "In discussion" on another.
- **User impact:** Users must relearn the status on each page and may think it changed. This works against WCAG 3.2.4 Consistent Identification.
- **Recommended fix:** Use one status set. Each status has one fixed name, color and icon per role, on every page. Amber always means "your turn". The full mapping is in the design brief.
- **Screenshot:** [proposal-reviewer-queue-to-review-1440](screenshots/proposal-reviewer-queue-to-review-1440.png), [proposal-reviewer-review-overview-1440](screenshots/proposal-reviewer-review-overview-1440.png), [partnership-reviewer-offer-pending-1440](screenshots/partnership-reviewer-offer-pending-1440.png)
- **Code:** Dashboard.jsx:626-636; AdminReview.jsx:364-374; EventStatus.jsx:56-61

<a id="ux-19"></a>

### UX-19. The organizer's list does not lead with what they must do

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Organizer | Medium | S |

- **Problem:** The organizer's second tab is called "Review queue", which is reviewer language. It opens on "Under Review", where the organizer has nothing to do. "Active" counts only the 4 applications under review, although 7 are open.
- **User impact:** Organizers have to search for the application that needs their reply.
- **Recommended fix:** Use one list called "My proposals". Put a "Needs your action" group first, with a direct button for each item: "Answer questions" or "Review offer".
- **Screenshot:** [proposal-organizer-dashboard-overview-1440](screenshots/proposal-organizer-dashboard-overview-1440.png), [proposal-organizer-queue-under-review-1440](screenshots/proposal-organizer-queue-under-review-1440.png)
- **Code:** Dashboard.jsx:657-661, 764-780

<a id="ux-20"></a>

### UX-20. The PDF and the AI analysis cannot be seen together

| Module | Role | Severity | Effort |
|---|---|---|---|
| AI | Reviewer | Medium | M |

- **Problem:** The document opens in a window that covers the review page. The AI Analysis tab has no link to the document.
- **User impact:** Checking one claim means open, read, remember, close, compare. Few reviewers will do it for every claim.
- **Recommended fix:** On desktop, show the PDF on the left and the analysis on the right. On mobile, use a "Document" and "Analysis" switch that keeps the reading position.
- **Screenshot:** [proposal-reviewer-document-preview-1440](screenshots/proposal-reviewer-document-preview-1440.png), [ai-reviewer-analysis-1440](screenshots/ai-reviewer-analysis-1440.png)
- **Code:** DocumentList.jsx:57; AdminReview.jsx

<a id="ux-21"></a>

### UX-21. Search looks only inside the open stage

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Both | Medium | S |

- **Problem:** Searching for "Food Expo" under "Under Review" shows "No applications match". The application exists under "In Discussion". The organizer's search box also promises to search by location, but the code does not.
- **User impact:** Users conclude that the application is missing.
- **Recommended fix:** Search all stages and show the status of each result. If a filter hides results, say "1 result in In discussion" with a link. Add location or remove it from the hint.
- **Screenshot:** [proposal-organizer-queue-no-results-1440](screenshots/proposal-organizer-queue-no-results-1440.png), [proposal-reviewer-queue-no-results-1440](screenshots/proposal-reviewer-queue-no-results-1440.png)
- **Code:** Dashboard.jsx:677-688, 841

<a id="ux-22"></a>

### UX-22. The mobile review page is crowded

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Reviewer | Medium | M |

- **Problem:** The decision bar has four buttons on three rows and takes 213px of an 844px screen. The green header takes another 260px. The "Discussion" tab is cut off at the edge.
- **User impact:** Little space is left for the content the reviewer has to judge, and one tab is easy to miss.
- **Recommended fix:** Show one main button and a "More" menu. Shrink the header after scrolling. Let the tabs scroll with a visible cue or fit the width.
- **Screenshot:** [proposal-reviewer-review-overview-viewport-390](screenshots/proposal-reviewer-review-overview-viewport-390.png), [ai-reviewer-analysis-390](screenshots/ai-reviewer-analysis-390.png)
- **Code:** AdminReview.jsx:533

<a id="ux-23"></a>

### UX-23. The queue table is cut off on mobile

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Both | Medium | M |

- **Problem:** At 390px the status label is cut after "Un" and the submitted date is off screen. The table scrolls sideways inside its card, with no sign that it does. The search box shows only "Search by".
- **User impact:** Status is the main reason to open this page, and it cannot be read.
- **Recommended fix:** Use cards below 640px: event name, status, next action, age, and score for reviewers.
- **Screenshot:** [proposal-reviewer-queue-to-review-390](screenshots/proposal-reviewer-queue-to-review-390.png), [proposal-organizer-queue-under-review-390](screenshots/proposal-organizer-queue-under-review-390.png)
- **Code:** Dashboard.jsx:312, 855

<a id="ux-24"></a>

### UX-24. The AI analysis is long, and the decision is not first

| Module | Role | Severity | Effort |
|---|---|---|---|
| AI | Reviewer | Medium | M |

- **Problem:** The page is about 2,180px tall on desktop and 4,130px on mobile. It has six blocks with similar weight. The recommendation comes after the score table, and the risks are at the bottom.
- **User impact:** Reviewers scroll through everything to find the answer and the reasons against it.
- **Recommended fix:** Lead with the recommendation, three reasons and the top risks. Put the deal, the negotiation plan and the full score below in sections that open.
- **Screenshot:** [ai-reviewer-analysis-1440](screenshots/ai-reviewer-analysis-1440.png), [ai-reviewer-analysis-390](screenshots/ai-reviewer-analysis-390.png)
- **Code:** AdminReview.jsx (OfferAnalysis)

<a id="ux-25"></a>

### UX-25. The summary panel lacks the facts needed to decide

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Reviewer | Medium | S |

- **Problem:** The panel repeats the score and age already in the row, then lists contact details. It leaves out the event date, attendees, what is asked for and the AI recommendation.
- **User impact:** Reviewers must open every application to sort them. The panel adds a click instead of saving one.
- **Recommended fix:** Show event date, attendees, what they ask for, recommendation and top risk. Let the event name open the full review directly.
- **Screenshot:** [proposal-reviewer-summary-panel-1440](screenshots/proposal-reviewer-summary-panel-1440.png)
- **Code:** Dashboard.jsx:1014-1050

<a id="ux-26"></a>

### UX-26. Progress steps lose their names and move backwards

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Organizer | Medium | S |

- **Problem:** On mobile the steps are numbers only. After the organizer answers questions, the progress goes from step 3 back to step 2.
- **User impact:** Organizers cannot tell where they are, and a helpful reply looks like a setback.
- **Recommended fix:** Always show the current step name, for example "Step 2 of 4: Review". Use a history list with dates. Treat discussion as something that happens during review, not as a step.
- **Screenshot:** [proposal-organizer-status-offer-received-390](screenshots/proposal-organizer-status-offer-received-390.png), [partnership-organizer-reply-sent-1440](screenshots/partnership-organizer-reply-sent-1440.png), [proposal-organizer-form-step1-invalid-390](screenshots/proposal-organizer-form-step1-invalid-390.png)
- **Code:** EventStatus.jsx:133; EventForm.jsx:94

<a id="ux-27"></a>

### UX-27. Nothing in the lists shows new messages

| Module | Role | Severity | Effort |
|---|---|---|---|
| User | Both | Medium | M |

- **Problem:** Unread counts appear only after an application is opened. The bell is the only alert. Its items always say "Just now" and disappear on reload.
- **User impact:** Messages and offers are missed, mainly by people who use the site once a week.
- **Recommended fix:** Add an unread mark and the last message time to each row. Keep a notification history with real times and direct links. Plan email alerts.
- **Screenshot:** [user-reviewer-notifications-new-1440](screenshots/user-reviewer-notifications-new-1440.png), [proposal-reviewer-queue-to-review-1440](screenshots/proposal-reviewer-queue-to-review-1440.png)
- **Code:** discussion.js (`unreadCount`); NotificationBell.jsx

<a id="ux-28"></a>

### UX-28. Messages from the system are easy to miss

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | Medium | S |

- **Problem:** Confirmation messages disappear after 4 seconds and cover the decision bar. They are not announced to screen readers, and their close button has no name.
- **User impact:** Users are unsure whether an offer was sent and may send it again. This fails WCAG 4.1.3.
- **Recommended fix:** Keep a lasting confirmation on the page. Use the short message only as an extra, place it away from action bars, and announce it.
- **Screenshot:** [partnership-reviewer-questions-sent-1440](screenshots/partnership-reviewer-questions-sent-1440.png), [partnership-organizer-reply-sent-1440](screenshots/partnership-organizer-reply-sent-1440.png)
- **Code:** Toast.jsx:33-35, 72; `aria-live` used 0 times

<a id="ux-29"></a>

### UX-29. Controls lack names, labels and focus handling

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | Medium | M |

- **Problem:** The close button in "Write own offer" and the message box in the decline form have no name. The offer editor has no label. Opening the document preview does not move focus into it, and Tab leaves it. No page has a main landmark. Contact fields do not support autofill.
- **User impact:** Screen reader users hear "button" with no purpose and lose their place. This fails WCAG 4.1.2, 1.3.1, 1.3.5 and 2.4.3.
- **Recommended fix:** Name every control. Use one accessible dialog that keeps focus and returns it on close. Add `main`, `nav` and a skip link. Add autofill hints for name, phone and email.
- **Screenshot:** [partnership-reviewer-write-offer-1440](screenshots/partnership-reviewer-write-offer-1440.png), [partnership-reviewer-decline-form-1440](screenshots/partnership-reviewer-decline-form-1440.png), [proposal-organizer-document-preview-1440](screenshots/proposal-organizer-document-preview-1440.png)
- **Code:** AdminReview.jsx:1355, 2390; DocumentList.jsx:57; EventForm.jsx

<a id="ux-30"></a>

### UX-30. A reviewer cannot be assigned

| Module | Role | Severity | Effort |
|---|---|---|---|
| User | Reviewer | Medium | M |

- **Problem:** The page shows "Reviewer: Unassigned" with no way to change it. The queue does not show a reviewer and cannot filter by one.
- **User impact:** Two reviewers can work on the same proposal, or both can assume the other has it.
- **Recommended fix:** Add "Assign to me" and a reviewer picker. Show the reviewer in the queue and add a "Mine" filter.
- **Screenshot:** [proposal-reviewer-review-overview-1440](screenshots/proposal-reviewer-review-overview-1440.png), [partnership-reviewer-offer-pending-1440](screenshots/partnership-reviewer-offer-pending-1440.png)
- **Code:** AdminReview.jsx:385

<a id="ux-31"></a>

### UX-31. "Write own offer" can send an empty offer

| Module | Role | Severity | Effort |
|---|---|---|---|
| Partnership | Reviewer | Medium | M |

- **Problem:** The letter opens with empty bullets under "What Grab will provide" and "What we ask in return". The same information is asked for again in fields below. Sending is allowed with all of it blank.
- **User impact:** The organizer can receive a formal offer with no content. The letter and the fields can disagree.
- **Recommended fix:** Use one offer builder for both routes: enter the terms once and create the letter from them. Require at least one item from Grab before sending. Show a preview.
- **Screenshot:** [partnership-reviewer-write-offer-1440](screenshots/partnership-reviewer-write-offer-1440.png), [partnership-organizer-offer-internal-note-visible-1440](screenshots/partnership-organizer-offer-internal-note-visible-1440.png)
- **Code:** AdminReview.jsx:2380-2510

<a id="ux-32"></a>

### UX-32. The upload rule is unclear

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Organizer | Medium | S |

- **Problem:** The product definition says one PDF per submission. The form accepts one PDF, DOC, DOCX or PPTX. The sample application GP-1041 has two files, and questions can ask for another. Files that are not PDFs have no preview.
- **User impact:** Reviewers may receive files they cannot open in the page or that the AI cannot read. It is not clear which version counts.
- **Recommended fix:** Accept one PDF and say so before upload. Keep earlier versions as "Version 1, Version 2" and mark the current one.
- **Screenshot:** [proposal-organizer-form-step1-empty-1440](screenshots/proposal-organizer-form-step1-empty-1440.png), [proposal-reviewer-review-overview-1440](screenshots/proposal-reviewer-review-overview-1440.png)
- **Code:** EventForm.jsx:128-129; App.jsx:33

<a id="ux-33"></a>

### UX-33. The event name comes from the file name

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Both | Medium | M |

- **Problem:** The form asks only for name, phone, email and a file. The event name is taken from the file name. The organization is filled with the contact person's name. The date, place and attendees stay empty.
- **User impact:** The queue shows names like "Partnership Proposal Youth Festival". A file called "final v3.pdf" would be listed as "final v3".
- **Recommended fix:** Ask for event name, organization, date, place and expected attendees. If the AI can read them from the PDF, fill them in and ask the organizer to confirm.
- **Screenshot:** [proposal-reviewer-review-new-submission-1440](screenshots/proposal-reviewer-review-new-submission-1440.png), [proposal-organizer-submitted-1440](screenshots/proposal-organizer-submitted-1440.png)
- **Code:** App.jsx:80-90; EventForm.jsx

<a id="ux-34"></a>

### UX-34. Demo tools sit in the main navigation

| Module | Role | Severity | Effort |
|---|---|---|---|
| User | Both | Medium | S |

- **Problem:** "Flow" and "Split Screen" take two of the header's main places. "Fill sample" buttons appear in real forms. The Flow page also describes a 3-step form with event details that does not exist.
- **User impact:** Real users see internal tools and technical diagrams, and wrong instructions.
- **Recommended fix:** Move them to a demo mode that users never see. Replace the diagram with a short "How it works" for organizers.
- **Screenshot:** [proposal-both-flow-diagram-1440](screenshots/proposal-both-flow-diagram-1440.png), [user-both-split-screen-demo-1440](screenshots/user-both-split-screen-demo-1440.png), [proposal-organizer-form-step1-empty-1440](screenshots/proposal-organizer-form-step1-empty-1440.png)
- **Code:** Navbar.jsx:37-60; EventForm.jsx; PartnershipFlow.jsx:10-13

<a id="ux-35"></a>

### UX-35. Organizers see an AI score column with no scores

| Module | Role | Severity | Effort |
|---|---|---|---|
| AI | Organizer | Medium | S |

- **Problem:** The first column of the organizer's list is "AI score", marked "Pending" while under review. Once the stage changes, the number appears with no explanation. A note in the code says that only admins should see AI scoring.
- **User impact:** Organizers worry about a score they cannot understand or change.
- **Recommended fix:** Remove the column for organizers unless the business decides to share it. If shared, show plain feedback, not a number.
- **Screenshot:** [proposal-organizer-queue-under-review-1440](screenshots/proposal-organizer-queue-under-review-1440.png), [user-both-split-screen-demo-1440](screenshots/user-both-split-screen-demo-1440.png)
- **Code:** Dashboard.jsx:882-886, 1018

## 7. Low severity

<a id="ux-36"></a>

### UX-36. Some targets are too small to tap

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | Low | S |

- **Problem:** The "?" buttons are 15 to 20px, the offer checkboxes are 16px, the sort headers are 16px high and the back links 20px high. The WCAG 2.5.8 minimum is 24px, unless there is enough space around the target.
- **User impact:** Mis-taps on phones, and harder use for people with limited dexterity.
- **Recommended fix:** Use at least 24px everywhere and 44px for main actions on touch screens.
- **Screenshot:** [ai-reviewer-analysis-390](screenshots/ai-reviewer-analysis-390.png), [partnership-reviewer-draft-offer-390](screenshots/partnership-reviewer-draft-offer-390.png)
- **Code:** AdminReview.jsx:2246; Dashboard.jsx (SortHeader)

<a id="ux-37"></a>

### UX-37. Main actions have no single style

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | Low | M |

- **Problem:** "Send" is green in the AI draft, blue in "Write own offer" and blue in the question list. There are 12 versions of the main button.
- **User impact:** Users cannot learn which button moves the work forward.
- **Recommended fix:** Use one button component with four variants: primary, secondary, quiet and danger. Allow one primary button per view.
- **Screenshot:** [partnership-reviewer-write-offer-1440](screenshots/partnership-reviewer-write-offer-1440.png), [partnership-reviewer-discussion-question-list-1440](screenshots/partnership-reviewer-discussion-question-list-1440.png), [partnership-reviewer-draft-offer-1440](screenshots/partnership-reviewer-draft-offer-1440.png)
- **Code:** AdminReview.jsx:1473, 2505; EventStatus.jsx:233, 382

<a id="ux-38"></a>

### UX-38. One thing has several names

| Module | Role | Severity | Effort |
|---|---|---|---|
| Proposal | Both | Low | S |

- **Problem:** The same record is an "Application", a "Proposal" and a "Partnership Application". The button "New Proposal" opens "Partnership Application". Dates also use three formats.
- **User impact:** Small doubts add up, mainly for people reading in a second language.
- **Recommended fix:** Use "proposal" for the record, "offer" for Grab's reply and "partnership" after acceptance. Use one date format, such as "15 Jan 2027".
- **Screenshot:** [proposal-organizer-dashboard-overview-1440](screenshots/proposal-organizer-dashboard-overview-1440.png), [proposal-organizer-form-step1-empty-1440](screenshots/proposal-organizer-form-step1-empty-1440.png)
- **Code:** Text across Dashboard, EventForm and AdminReview

<a id="ux-39"></a>

### UX-39. Motion cannot be turned off

| Module | Role | Severity | Effort |
|---|---|---|---|
| All | Both | Low | S |

- **Problem:** Status dots and the current step pulse without end. The site ignores the reduced motion setting. This was found in code, and a still image cannot show it.
- **User impact:** Distracting for many people and uncomfortable for some.
- **Recommended fix:** Respect the reduced motion setting. Use a still dot for status and keep motion for real loading.
- **Screenshot:** [proposal-organizer-status-under-review-1440](screenshots/proposal-organizer-status-under-review-1440.png)
- **Code:** index.css:160; `prefers-reduced-motion` used 0 times

## 8. Answers to the audit questions

| Topic | Verdict | Issues |
|---|---|---|
| Navigation | Weak. Few levels, but no addresses, demo tools in the header, and no Back or reload | UX-10, UX-11, UX-19, UX-34 |
| Visual hierarchy | Mixed. Dashboards are clear. Review and offer pages give everything the same weight | UX-06, UX-24, UX-25 |
| Number of steps | Good for submitting. Too many to reach an offer, or to start a review from the queue | UX-06, UX-25 |
| Status visibility | Present on every page, but names and colors conflict | UX-17, UX-18, UX-26, UX-27 |
| Forms | Poor. No validation, no drafts, missing event fields | UX-04, UX-15, UX-31, UX-32, UX-33 |
| Feedback states | Success states exist. Error, partial and not-found states do not | UX-02, UX-11, UX-28 |
| Responsiveness | Poor on phones. Every page overflows | UX-03, UX-22, UX-23 |
| Accessibility, WCAG 2.2 AA | Does not meet it. Contrast, keyboard, names, reflow and status messages fail | UX-03, UX-07, UX-08, UX-12, UX-28, UX-29, UX-36 |
| AI scores understandable? | No. Five sets of limits, and labels that conflict | UX-16 |
| AI scores backed by evidence? | No. Definitions only, with no quote or page. New scores are random | UX-02, UX-05, UX-20 |

## 9. How this was checked, and limits

- 114 screenshots at 1440px and 390px.
- An automated accessibility check (axe-core, WCAG 2.x A and AA rules) on 13 screens. Keyboard use, target sizes and page widths were tested by script.
- Not done: tests with a real screen reader, tests with users, testing on physical phones, Safari or Firefox, and speed measurements.
- Automated checks find only part of all accessibility problems, so the real number is probably higher.

Two points outside UX were noticed while reading the code. They were not tested, and a developer should look at them before real data is used:

- `AdminReview.jsx:34-219`: the exported report inserts application text into a new window without escaping it.
- `RichText.jsx:8-11`: the cleaning of offer letters may skip content nested inside elements that it removes.
