# Frontend architecture

This is the standard for everyone who works on `frontend/`. It says where code goes, how data moves and what a change needs before it is merged. Paths start at `frontend/` unless they say otherwise.

Words used here: **must** is a rule, **should** is the default and needs a reason to break. If the code and this page disagree, fix one of them in the same pull request.

## 1. Overview

One React app for both roles, organizer and reviewer. It is built as static files and deployed once.

| Part | Choice |
| --- | --- |
| UI | React 19, JavaScript with JSX, no TypeScript |
| Build | Vite 8, Node 24 or newer |
| Pages | React Router 7 |
| Loaded data | TanStack Query 5 |
| Checks at the border | zod 4 |
| Parts | shadcn/ui on Radix |
| Styles | Tailwind CSS 4, and plain CSS with tokens |
| Tests | `node --test` and Playwright |

Today the app runs as a demo: all data stays in the browser. The same code can call a backend (section 5), but the backend has no endpoints for it yet.

```bash
npm install
npm run dev        # http://localhost:5173
```

## 2. Folders

```text
src/
  main.jsx                entry point
  app/                    puts the product together
    routes.jsx            every page and its address
    providers.jsx         query client and toasts
    session.js            useSession()
    layouts/              frame of a role, loader of a proposal, sidebar, top bar
    screens/              one component per page, combines features
    demo/                 start page of the demo
  features/
    identity/             session, account, people
    proposals/            the case: history, stages, queue, home pages, new proposal
    documents/            PDF field, attachments, storage, viewer
    analysis/             score, criteria, evidence
    offers/               offer rules, builder, letter
    discussion/           thread, questions, answers, internal notes
    notifications/        bell and what was read
  shared/
    api/                  request(), isMock, AppError
    ui/                   buttons, forms, dialogs, tickets
    lib/                  dates, money, paths, browser storage
    styles/               tokens.css, ui.css, font
scripts/check-boundaries.mjs
tests/unit/  tests/e2e/
```

### Who may import whom

```text
app       ->  features (only their index.js)  ->  shared  ->  packages
app       ->  shared
```

- A feature **must not** import another feature or `app`. If two features meet, a screen in `app/screens/` connects them.
- `app` **must not** import a file inside a feature. Export it from the feature's `index.js` first.
- `shared` imports only itself and packages, and **must not** hold product rules. The one place that knows the product is `shared/lib/paths.js`, because every feature links to pages.

`npm run lint` checks these rules for relative paths and for the `@/` alias (`@/` is `src/`).

How a screen connects two features: it passes data or a render function. The thread does not know how a file is drawn, the screen tells it:

```jsx
<Thread
  events={proposal.events} documents={proposal.documents} role="reviewer"
  renderFile={(document) => <FileLink session={session} document={document} chip />}
/>
```

### Where does my code go?

| You write | Put it in |
| --- | --- |
| A page | `app/screens/`, and a line in `app/routes.jsx` |
| Something one feature owns | that feature |
| Something that needs two features | `app/screens/`, with a prop on each feature |
| A visual part without product words, used by two features | `shared/ui/` |
| A helper without product words, used by two features | `shared/lib/` |

Do not move code to `shared` before a second feature needs it.

## 3. Inside a feature

```text
features/<name>/          features/analysis/ has every one of these files
  index.js        what app may use, nothing else is public
  components/     JSX
  hooks/          queries and mutations
  api.js          one function per action, chooses demo or backend
  mock.js         the demo version of these actions
  model.js        rules and calculations, no React
  schema.js       zod schemas (a single small one may stay in api.js)
  types.js        data contracts as JSDoc
  <name>.css      styles of this feature
  fixtures.json   sample data
```

Create only the files that the feature needs.

```text
component -> hook -> api.js -> mock.js            demo
                            -> shared request()   backend
```

- **Components** get data from a hook or from props. They **must not** call `api.js`, `mock.js`, `fetch`, `localStorage` or IndexedDB.
- **Hooks** own query keys, caching and what to refresh.
- Who uses a query handles all its states: loading, error and empty. Checking only `isLoading` hides a failure.
- **`api.js`** is the only place in a feature that chooses between demo and backend. Load the mock with `import('./mock.js')`, so that live mode does not download sample data.
- **`model.js`** holds each rule once. A component **must not** decide with its own copy of a limit, a stage list or a score band. A help text may name a limit, so search for the number when you change one.
- `model.js`, `mock.js` and what they import run in Node for the unit tests. They **must** use relative imports with the file ending, not `@/`.

## 4. Pages and state

### Addresses

All addresses come from `paths` in `shared/lib/paths.js`. Do not write them by hand in a feature. `app/routes.jsx` mirrors this list. A proposal keeps its address: `/reviewer/proposals/<id>/analysis`.

`RoleLayout` checks the session and the role. `CaseLayout` loads the proposal. Screens below it read both:

```jsx
const { proposal, session } = useOutletContext();
```

Other screens below a role layout use `useSession()`.

### Where state lives

| State | Place |
| --- | --- |
| Records that are stored | TanStack Query, through a hook of the feature |
| Filters, order, tab, version to show | The address |
| Open or closed, text that is being typed | `useState` in the component |
| Drafts that must survive a reload | The feature's draft functions in `api.js` |
| Who is signed in | `useSession()` |

There is no global store. Do not copy loaded data into `useState`. The exception is a form that starts from a draft: it keeps its first values, so that saving does not reset it.

### Queries and mutations

- A query key starts with a word for the data, then the account: `['proposals', accountId, 'case', id]`. Without the account, one person could see what was loaded for another.
- After a change, the hook refreshes what it touched. Everything about a proposal uses `invalidateQueries({ queryKey: ['proposals'] })`.
- Saves that follow each other quickly, such as drafts, **must** have a `scope`, so that an older one never wins.

## 5. Demo and backend

Put these in `.env.development.local`. Only `npm run dev` reads that file, so builds and tests keep the default. Git ignores it.

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_DATA_MODE` | `mock` | `live` sends every action to the backend |
| `VITE_API_URL` | `/api/v1` | Address of the backend |

The switch is for the whole app. There is none for a single feature. The values end up in the public files, so never put a secret in a `VITE_` variable.

A function in `api.js` looks like this:

```js
const mock = () => import('./mock.js');

export const listPeople = async (session) => (isMock
  ? (await mock()).listPeople(session)
  : request('/people', { schema: peopleSchema }));
```

- Both versions **must** take the same input and give the same shape. Document it in `types.js`.
- A backend answer that a screen relies on **must** have a schema.
- A failed backend call **must** show an error. Never fall back to sample data.
- Controls and texts that exist only in the demo **must** be behind `isMock`. Controls also go in a `DemoNote`.

What `request()` expects from the backend:

| Case | Answer |
| --- | --- |
| Success with data | JSON in the shape of the schema |
| Success without data | Status `204` and no body. An empty `200` or `201` counts as an error |
| Does not exist, or belongs to someone else | `404` |
| Other error | `{ "message": "..." }` as one plain sentence. The person on the screen reads it |
| Nobody is signed in | `GET /session` returns `null` or `404`. A `401` on another request only shows its message today, it does not lead to the sign-in page |

The session is a cookie. Commands and submissions send an `Idempotency-Key` header.

### Demo storage

| Data | Place |
| --- | --- |
| Records | localStorage, `grab-demo/<name>/v<version>`, through `createStore` |
| Session of a tab | sessionStorage, with the last one in localStorage |
| PDF files | IndexedDB `grab-demo-files`, through `fileDb` |

If you change the shape of stored records or the sample data, raise the version in `createStore(name, version, seed)`. Otherwise people keep their old data and the app can break.

The demo day is always 26 December 2026. For the current time use `now()` and `today()` from `shared/lib`, never `new Date()` or `Date.now()`, or the sample dates stop making sense.

## 6. A proposal is a history

This is the most important idea in the app. A proposal is a record with a list of entries, called events. Everything else follows from the list.

```text
command -> one new event -> deriveCase() -> stage, offers, score state, tasks
                                         -> thread, queue, notifications
```

- `commitCaseEvent` is the only way to change a submitted proposal. Components use `useCaseCommand(session, proposalId)`.
- **Never** store a stage, a count or a label. Work it out in `features/proposals/model.js`.
- Events are never changed or removed. A new offer is a new version, and the old one stays readable.
- `ALLOWED` in `model.js` says which role may do what at which stage. A hidden button is not a rule.
- Every command has a `commandId`. A double click or a retry counts once.

| Event | By | New stage |
| --- | --- | --- |
| `sent` | organizer | `new` |
| `asked` | reviewer | `asked` |
| `replied` | organizer | `replied` |
| `offer` | reviewer | `offer` |
| `changes` | organizer | `changes` |
| `accepted` | organizer | `accepted` |
| `declined` | both | `declined` |
| `message`, `task` | both | stays |
| `analysis`, `approval`, `note`, `assign` | reviewer | stays, **private** |

### Private data

`viewFor` removes the private events, the analysis, the assigned reviewer, the approval and unsent offers before an organizer gets a proposal. If you add something that only Grab may see, add it to `PRIVATE` or `PRIVATE_FIELDS` in `model.js`, and to the test for it.

In live mode the backend **must** do the same and check every request. Checks in the browser are for convenience, they protect nothing.

### Scores

A score of `0` is a score. Compare with `== null` and never with `!score`.

| State | Meaning |
| --- | --- |
| `pending` | Never analyzed |
| `missing` | Analyzed, but not enough evidence for a score |
| `scored` | Has a score from 0 to 100 |
| `stale` (next to one of the above) | New answers or a new PDF arrived later |

## 7. Interface

The parts are shadcn/ui in the Grab colours. `design-prototype-v2/` in the project root shows what belongs on each page, not how the parts look.

**Styles**
- Colors and shadows come from `shared/styles/tokens.css`, and the gap between cards is `--gap`. Other spacing is in px, in steps of 4 where possible. A color that belongs to one part only, such as a score band or the sidebar, is a variable in the CSS file of that part. No other hex values, except white.
- One CSS file per feature, imported by its components. Styles for parts in `shared/ui` go in `ui.css`, for the frame of the app in `app.css`.
- CSS is global. Start class names in a feature with a word that belongs to it, and search for the name before you use it.
- `shared/ui/shadcn/` holds the shadcn/ui parts. They are ours to change, but only the wrappers in `shared/ui/` import them. `theme.css` gives our colours to their names.
- Our CSS files are stronger than Tailwind classes. Never name a class like a Tailwind one, such as `grid`. A unit test checks this.
- No other UI library and no inline styles, except for a value that is calculated.

**Parts to reuse**

| Need | Use |
| --- | --- |
| Button, or a link that looks like one | `Button`, `ButtonLink` |
| Form with checks | `Form`, `Field`, `ChoiceGroup`, `Checkbox` |
| Question before an action | `Dialog` |
| Card | `Card`, with `as={Form}` when it is a form |
| Button with an icon only | `IconButton` |
| Nothing to show | `EmptyState`, or `EmptyCard` in a card of its own |
| Main card of a page | `WideTicket` |
| Loading or failed query | `ReadState` |
| Failed action | `ActionError`, next to the button |
| Short confirmation | `useToast` |
| Text that a person typed | `Lines` |
| Icon | `Icon`, add new ones to `Icon.jsx` |

`ReadState` shows its loading text only after a short moment. Give it a `label` that says what is loading, such as `Loading your proposals`, and for a whole page `page="home"`, `"list"` or `"case"`, the shape of its skeleton. It tells apart being offline, a server that cannot be reached and an error that the server explains.

**Every page must**
- work with the keyboard, with a visible focus
- use a link to go somewhere and a button to do something
- have one `h1` and call `usePageTitle`
- have a label for each field, and say an error in words next to it
- never use color alone, for example always write the name of a score band
- fit 320 px without scrolling sideways
- show a loading, an empty and an error state
- move the focus to the result after an action that changes the page: `focusResult()` and `data-result` on the heading

**Safety and data loss**
- Never use `dangerouslySetInnerHTML`. React escapes text, keep it that way.
- A failed action keeps what the person entered.
- Remove an old file only after the new one is stored.
- Check every file with `checkPdf`: name, size and first bytes.

**Words**: short, plain and in sentence case. No full stop at the end of a label or a single short line.

## 8. Code style

- Function components and hooks, plain `.jsx`. Files with components end in `.jsx`, others in `.js`.
- Components and their files are written `LikeThis`, hooks `useLikeThis`, other files `likeThis`.
- Imports include the file ending: `'@/shared/ui/index.js'`.
- A file that exports components exports nothing else. The linter checks this.
- Comments say why, not what.
- Throw `AppError(code, message)` when a person can read the message. All other errors show a general text.
- Ask the team before you add a package. A few lines of our own are better than a small package.

## 9. Common tasks

### Add a page
1. Add the address to `paths`.
2. Write the screen in `app/screens/`. Call `usePageTitle`.
3. Add it to `app/routes.jsx` under the right role.
4. Link to it. For the menu, add `[address, icon, name]` to `MENU` in `app/layouts/Sidebar.jsx`. The icon must exist in `shared/ui/Icon.jsx`, an unknown name breaks the page.
5. Add it to the list `PAGES` in `tests/e2e/pages.spec.js`, which opens it directly and checks 320 px.

### Add an action on a proposal
Example: a note, a message. If the action also creates a new stage, do the next list too.

1. `features/proposals/types.js`: describe the event and add it to `EventType`.
2. `schema.js`: add it to `commandSchemas`.
3. `model.js`: add it to `ALLOWED`. Add it to `MOVES` if it leads to another stage, to `PRIVATE` if organizers must not see it, to `NEWS` if the other side should hear about it.
4. `mock.js`: only if the action needs an extra check or stores a file in a new way.
5. `features/discussion/components/Thread.jsx`: draw it. Unknown events are not shown.
6. Call it from a screen: `command.mutateAsync({ type, data })`.
7. Unit tests: who may do it, at which stage, that it counts once, and what the organizer sees.
8. Add it to the table in section 6 of this page.

### Add a stage
A new stage touches many places, and only some of them crash when you forget them. Search `src` for `declined` or another similar stage and decide at each hit. These are the ones to expect:

| File | What to do |
| --- | --- |
| `features/proposals/model.js` | `STAGES` (labels, or lists crash), `MOVES`, `nextStepPath`, `ALLOWED` of every action that is still possible. `OPEN` or `isClosed`: a stage in `isClosed` also ends a pending approval |
| `features/proposals/nextStep.js` | The next step for the organizer, or the overview crashes |
| `features/proposals/schema.js`, `types.js` | The list in `proposalSchema` and the type `Stage`. The demo does not use this schema, so no test tells you. In live mode the whole list of proposals would fail |
| `features/proposals/components/` | `OrganizerHome` (order), `OrganizerCase` (progress and history), `ReviewerHome` (stages and coming events), `DecisionBar`, `DeclineProposal` |
| `features/offers/components/` | `OrganizerOffer` and `ReviewerOffer`: what stands next to the offer |
| `app/screens/` | `OrganizerScreens` and `ReviewerScreens` (is writing still possible), `GeneralScreens` (explanation of the stage) |

Then open a proposal in the new stage on every tab, as both roles.

### Add a feature
1. Create `features/<name>/` with an `index.js` and the files it needs.
2. Export only what a screen uses.
3. Connect it in `app/screens/`. Run `npm run lint`.

### Connect an action to the backend
Live mode switches all features at once. Build `GET`, `POST` and `DELETE /session` first, or no page opens. Requests without an endpoint show an error until they exist.

1. Agree on the endpoint and the answer. The expected ones are in each `api.js`, the general contract is in section 5.
2. Compare the answer with the schema, `types.js` **and the function in `mock.js`**. The order of a list, empty values and date formats are part of the contract. Write what is missing in `types.js`.
3. The backend checks the session, the owner, the stage and the approval limits again. It treats a repeated `Idempotency-Key` as one command.
4. Connect the development server: add a `server.proxy` for `/api` to `vite.config.js`, with the address of the backend (`http://localhost:3001` with the `.env.example` of the backend). Every endpoint of the backend is under `/api/v1`, and the proxy keeps that path. Without a proxy Vite answers with `index.html`, and the app says that it cannot read the answer.
5. Set `VITE_DATA_MODE=live` in `.env.development.local` and test success, no access, an error and no connection.
6. Keep the mock working. The tests always run on it.

## 10. Tests

| Command | Checks |
| --- | --- |
| `npm run lint` | Code and import rules |
| `npm test` | Rules and demo data, without a browser |
| `npm run test:e2e` | Whole flows in Chromium, against the production build. First time: `npx playwright install chromium` |

- A rule in `model.js` or `mock.js` gets a unit test. A flow that a person clicks through gets a browser test.
- A fixed bug gets a test that failed before the fix.
- Find elements by role, label or text, as a person would. Use a class name only if there is no other way.
- Before you assert that something is absent, wait for something that proves the page has loaded.
- Stop `npm run preview` before `npm run test:e2e`. Vite allows one preview per project.

## 11. Before you open a pull request

- [ ] `npm run lint`, `npm test`, `npm run test:e2e` and `npm run build` pass
- [ ] The page works at 390, 1024 and 1440 px, and with the keyboard
- [ ] Loading, empty and error states are there
- [ ] Organizers see nothing private
- [ ] New rules live in `model.js` and have a test
- [ ] The storage version is raised if stored data or sample data changed
- [ ] No secrets and no real proposals in the code, the samples or the tests
- [ ] This page is up to date

## Related pages

- [`agent.md`](../agent.md): short guide for the whole project, with the backend
- [`partnership-schemes.md`](partnership-schemes.md): business rules for offers
- [`frontend-migration.md`](frontend-migration.md): differences from the prototype, known gaps, what the backend needs
