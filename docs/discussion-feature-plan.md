# Discussion Feature — Supabase Realtime

## Overview

A real-time discussion system between **organizers** and **Grab reviewers** on each proposal. Messages, clarification questions, answers, and internal notes appear instantly for both sides without refreshing.

Built on the existing `proposal_events` table and `CommandsService` pattern. Supabase Realtime is used only as the push transport — no Supabase-specific database logic.

---

## Current State

### What exists

| Layer | Status |
|-------|--------|
| **Frontend UI** | Complete in mock/demo mode — Thread, Composer, Clarification, Internal Notes, Answer Drafts |
| **Backend case system** | `proposal_events` table + `CommandsService` with idempotent command pattern |
| **Registered commands** | Only `assign` and `declined` so far |
| **Discussion backend** | Not built — no endpoints for messages, questions, answers, or notes |
| **Realtime** | Not integrated |

### Key files

**Frontend (mock-only):**
- `features/discussion/components/Thread.jsx` — event timeline
- `features/discussion/components/Composer.jsx` — free-text message form
- `features/discussion/components/Clarification.jsx` — Q&A rounds
- `features/discussion/components/Notes.jsx` — reviewer-only internal notes
- `features/discussion/api.js` — API layer with `isMock` switch
- `features/discussion/mock.js` — browser-side mock store

**Backend (existing infrastructure):**
- `proposals/event.entity.ts` — `proposal_events` table, supports all event types
- `proposals/commands.service.ts` — single entry point for case mutations
- `proposals/cases.service.ts` — read a case, lock a proposal, view history
- `proposals/history.ts` — `stageOf()`, `lastMove()` derive state from events

---

## Database Design

### `proposal_events` table (existing — no changes)

Already supports all needed event types. Each discussion action writes one row:

| Event type | By | `data` column stores |
|---|---|---|
| `message` | organizer or reviewer | `{ text: string }` |
| `asked` | reviewer | `{ questions: string[], wantsFile: boolean }` |
| `replied` | organizer | `{ answers: string[] }` |
| `note` | reviewer | `{ text: string }` |

The `documentId` column links an optional file attachment (e.g. updated PDF with answers).

### `answer_drafts` table (new)

Organizers save work-in-progress answers before submitting. One draft per proposal per user.

```sql
CREATE TABLE answer_drafts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id  UUID NOT NULL REFERENCES companies(id),
    proposal_id UUID NOT NULL REFERENCES proposals(id),
    owner_id    UUID NOT NULL REFERENCES users(id),
    asked_id    UUID,                        -- which question set this answers
    answers     JSONB NOT NULL DEFAULT '[]', -- array of strings
    document    JSONB,                       -- { id, name, size } or null
    saved_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (company_id, proposal_id, owner_id)
);

-- Row-level security (required for Supabase)
ALTER TABLE answer_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON answer_drafts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON answer_drafts TO grab_api;
```

---

## Backend Implementation

### 1. Register commands

In `CommandsService.onModuleInit()` or a dedicated `DiscussionCommandsService`:

```typescript
// organizer sends a free-text message
this.register({
    type: 'message',
    by: 'organizer',
    from: ['new', 'asked', 'replied', 'offer', 'changes'],
    schema: z.strictObject({
        text: z.string().trim().min(1).max(4000),
    }),
    run: async (_, data) => data,
});

// reviewer sends a free-text message
this.register({
    type: 'message',
    by: 'reviewer',
    from: ['new', 'asked', 'replied', 'offer', 'changes'],
    schema: z.strictObject({
        text: z.string().trim().min(1).max(4000),
    }),
    run: async (_, data) => data,
});

// reviewer asks clarification questions
this.register({
    type: 'asked',
    by: 'reviewer',
    from: ['new', 'replied'],
    schema: z.strictObject({
        questions: z.array(z.string().trim().min(1).max(2000)).min(1).max(20),
        wantsFile: z.boolean().default(false),
    }),
    run: async (_, data) => data,
});

// organizer replies to questions
this.register({
    type: 'replied',
    by: 'organizer',
    from: ['asked'],
    schema: z.strictObject({
        answers: z.array(z.string().trim().min(1).max(4000)).min(1),
    }),
    run: async (ctx, data) => {
        // delete the answer draft after submitting
        await ctx.em.getRepository(AnswerDraft).delete({
            companyId: ctx.user.companyId,
            proposalId: ctx.proposal.id,
            ownerId: ctx.user.userId,
        });
        return data;
    },
});

// reviewer adds an internal note (visible only to Grab staff)
this.register({
    type: 'note',
    by: 'reviewer',
    from: ALL_STAGES,
    schema: z.strictObject({
        text: z.string().trim().min(1).max(4000),
    }),
    run: async (_, data) => data,
});
```

### 2. Answer draft endpoints

Controller: `GET/PATCH/DELETE /api/v1/proposals/:id/answer-draft`

```
GET    → read the saved draft (or null)
PATCH  → upsert the draft { askedId, answers, document? }
DELETE → remove the draft
```

Organizer-only. Protected by the existing session guard.

### 3. Supabase Realtime broadcast service

A new `RealtimeBroadcastService` that wraps `@supabase/supabase-js`:

```typescript
@Injectable()
export class RealtimeBroadcastService {
    private supabase: SupabaseClient;

    constructor(@Inject(APP_CONFIG) config: AppConfig) {
        this.supabase = createClient(config.supabase.url, config.supabase.serviceKey);
    }

    async broadcastEvent(proposalId: string, event: BroadcastPayload) {
        await this.supabase
            .channel(`proposal:${proposalId}`)
            .send({
                type: 'broadcast',
                event: 'new_event',
                payload: {
                    type: event.type,
                    actorRole: event.actorRole,
                    at: event.at,
                },
            });
    }
}
```

**When to broadcast:** After `CommandsService.execute()` succeeds, fire-and-forget:

```typescript
const view = await this.cases.view(em, user, proposalId);
this.realtime.broadcastEvent(proposalId, { type, actorRole: by, at: new Date() })
    .catch(err => this.logger.warn('Broadcast failed', err));
return view;
```

### 4. Environment variables (backend)

```env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...   # service_role key, backend only
```

---

## Frontend Implementation

### 1. Install Supabase client

```bash
npm install @supabase/supabase-js
```

### 2. Supabase client singleton

`shared/lib/supabase.js`:

```javascript
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
);
```

### 3. Realtime hook

`features/discussion/hooks/useRealtimeThread.js`:

```javascript
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isMock } from '@/shared/api/index.js';
import { supabase } from '@/shared/lib/supabase.js';

export function useRealtimeThread(proposalId) {
    const queryClient = useQueryClient();

    useEffect(() => {
        if (isMock || !proposalId) return;

        const channel = supabase
            .channel(`proposal:${proposalId}`)
            .on('broadcast', { event: 'new_event' }, () => {
                // Invalidate the proposal query so thread re-renders
                queryClient.invalidateQueries({
                    queryKey: ['proposal', proposalId],
                });
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [proposalId, queryClient]);
}
```

Use in both `ReviewerScreens.jsx` and `OrganizerScreens.jsx` where the proposal is displayed.

### 4. Wire discussion API to live mode

Update `features/discussion/api.js`:

```javascript
// messages
export const sendMessage = async (session, proposalId, body) =>
    isMock
        ? (await mock()).sendMessage(session, proposalId, body)
        : request(`/proposals/${enc(proposalId)}/commands/message`, {
              method: 'POST',
              body,
              headers: { 'Idempotency-Key': crypto.randomUUID() },
          });

// questions (reviewer → organizer)
export const askQuestions = async (session, proposalId, body) =>
    isMock
        ? (await mock()).askQuestions(session, proposalId, body)
        : request(`/proposals/${enc(proposalId)}/commands/asked`, {
              method: 'POST',
              body,
              headers: { 'Idempotency-Key': crypto.randomUUID() },
          });

// answers (organizer → reviewer)
export const replyToQuestions = async (session, proposalId, body) =>
    isMock
        ? (await mock()).replyToQuestions(session, proposalId, body)
        : request(`/proposals/${enc(proposalId)}/commands/replied`, {
              method: 'POST',
              body,
              headers: { 'Idempotency-Key': crypto.randomUUID() },
          });

// internal notes (reviewer only)
export const addNote = async (session, proposalId, body) =>
    isMock
        ? (await mock()).addNote(session, proposalId, body)
        : request(`/proposals/${enc(proposalId)}/commands/note`, {
              method: 'POST',
              body,
              headers: { 'Idempotency-Key': crypto.randomUUID() },
          });
```

### 5. Environment variables (frontend)

```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

---

## Realtime Flow

```
Organizer                      Backend                      Reviewer
    │                             │                             │
    │── POST /commands/message ──>│                             │
    │                       write event                         │
    │                       broadcast to                        │
    │                       proposal:{id}                       │
    │                             │──── realtime push ─────────>│
    │                             │                    invalidate query
    │                             │                    thread re-renders
    │                             │                             │
    │                             │<── POST /commands/asked ────│
    │                       write event                         │
    │                       broadcast                           │
    │<──── realtime push ─────────│                             │
    │  invalidate query           │                             │
    │  thread re-renders          │                             │
    │  shows question form        │                             │
    │                             │                             │
    │── PATCH /answer-draft ─────>│  (auto-save as they type)   │
    │                             │                             │
    │── POST /commands/replied ──>│                             │
    │                       write event                         │
    │                       delete draft                        │
    │                       broadcast                           │
    │                             │──── realtime push ─────────>│
    │                             │                    answers appear
    │                             │                             │
    │                             │<── POST /commands/note ─────│
    │                       write event                         │
    │                       (no broadcast to                    │
    │                        organizer — notes                  │
    │                        are internal)                      │
```

---

## Permissions Matrix

| Action | Organizer | Reviewer | Stage requirement |
|--------|:---------:|:--------:|-------------------|
| Send message | Yes | Yes | Not `accepted` or `declined` |
| Ask questions | No | Yes | `new` or `replied` |
| Reply to questions | Yes | No | `asked` |
| Save answer draft | Yes | No | `asked` |
| Add internal note | No | Yes | Any stage |
| View internal notes | No | Yes | — |
| View thread | Yes (filtered) | Yes (full) | — |

Organizers never see `note` events — `viewFor` in `model.js` already filters them out.

---

## Implementation Order

### Phase 1: Backend commands (no realtime yet)

1. Register the 5 commands (`message` x2, `asked`, `replied`, `note`)
2. Create `AnswerDraft` entity + migration
3. Add answer draft controller endpoints
4. Wire frontend discussion API from mock → live
5. Test: messages and questions work via manual refresh

### Phase 2: Supabase Realtime

6. Add `@supabase/supabase-js` to backend
7. Create `RealtimeBroadcastService`
8. Hook it into `CommandsService` post-commit
9. Add `@supabase/supabase-js` to frontend
10. Create `useRealtimeThread` hook
11. Apply hook to proposal screens
12. Test: messages appear instantly without refresh

### Phase 3: Polish

13. Typing indicators (optional) — broadcast `typing` events on the channel
14. Read receipts (optional) — track last-seen event per user
15. Notification badges — update the notification bell count on new events

---

## Effort Estimate

| Task | Size | Time |
|------|------|------|
| Register 5 commands | Small | 1–2 hours |
| Answer draft entity + endpoints + migration | Small | 2–3 hours |
| Wire frontend discussion API (mock → live) | Medium | 2–3 hours |
| Supabase Realtime broadcast service | Medium | 2–3 hours |
| Frontend realtime hook + integration | Small | 1–2 hours |
| Testing & polish | Medium | 2–3 hours |
| **Total** | | **~1–2 days** |

---

## Dependencies

- Supabase project with Realtime enabled (it is by default)
- `SUPABASE_URL` and keys configured in both `.env` files
- Backend already has `DB_TARGET=supabase` switch for database connection

## Risks & Considerations

- **Fallback**: if Supabase Realtime is down, the app still works — users just need to refresh manually. The broadcast is fire-and-forget.
- **Security**: the broadcast payload contains only the event type and timestamp — no sensitive content. The frontend fetches the full event through the authenticated API.
- **Scale**: Supabase Realtime supports thousands of concurrent connections on the Pro plan. For higher scale, consider Supabase Realtime's server-side filtering.
- **Storage**: the `answer_drafts` table is the only new table. All discussion data lives in the existing `proposal_events` table.
