# Partnership Schemes & Special Cases

This document explains what a Grab partnership offer can include **within the standard schemes**, and which organizer requests are treated as **special cases** that fall outside them and need separate approval.

The AI Draft Proposal (admin → *Provide Offer* → *AI Draft Proposal*) applies these rules automatically:

- Requests that match a standard scheme become toggleable **Promo Scheme** cards.
- Requests outside the schemes are listed in the **Outside Standard Schemes** card, each with an AI suggestion on how to handle it.
- When nothing is outside the schemes, the proposal shows **"All requests fit within standard schemes"**.

> The rules live in code at [`frontend/src/data/partnershipSchemes.js`](../frontend/src/data/partnershipSchemes.js). Scheme sizing (discounts, caps, redemptions) lives in `generatePromoSchemes` in [`frontend/src/components/admin/AdminReview.jsx`](../frontend/src/components/admin/AdminReview.jsx). If you change a rule, update this document too.

---

## 1. Partnership levels

The level is chosen from the AI score. Each level also sets how much **cash** can be offered within the standard scheme.

| Level | AI score | Cash included in standard scheme |
|---|---|---|
| **Premium** | 75 – 100 | up to **$5,000** |
| **Standard** | 55 – 74 | up to **$3,000** |
| **Basic** | 0 – 54 | none (in-kind only) |

---

## 2. Standard schemes (within scheme)

These can be offered without extra approval. The AI turns them on or off based on event size and score; the admin can toggle and edit them.

| Scheme | When it is suggested | What it covers |
|---|---|---|
| **GrabRide** | Always | % discount on rides to/from the event, with a per-ride cap and a redemption limit (~60% of attendees). Deeper discount for higher scores. |
| **GrabFood** | 300+ attendees, or score 60+ (on by default at 60+) | % discount on food orders, valid 7 days around the event. |
| **GrabExpress** | 1,000+ attendees (off by default) | Free delivery on first order for vendors/attendees. |
| **In-App Visibility** | Always (on by default at score 65+) | Geo-targeted home-feed banner and push notification near the venue. |
| **Cash Sponsorship** | Organizer asks for cash **and** the amount is within the level's cap | Cash contribution paid after the event against agreed deliverables (logo placement, social posts). |

Requests that map to these schemes, such as *ride vouchers*, *promo codes*, *GrabFood credits*, *GrabMart / delivery promotions*, or *merchant vouchers*, are **within scheme**.

---

## 3. Special cases (outside the standard schemes)

A request becomes a special case when it matches one of these rules:

| Special case | Triggered when the organizer's ask… | Why it is outside the schemes | Default AI suggestion |
|---|---|---|---|
| **Cash above cap** | asks for more cash than the level allows (or any cash at Basic) | Cash beyond the cap needs budget-owner approval | Offer up to the cap, tied to deliverables; escalate the remainder only if justified |
| **Co-branded merchandise** | mentions *merchandise* | Needs brand-team sign-off and a production budget | Confirm quantity and cost; route to the brand team |
| **Recruitment booth** | mentions *recruitment* | Owned by HR, not the partnerships budget | Loop in HR/recruitment |
| **Venue, training or catering** | mentions *training*, *facility*, *refreshments*, *catering*, *starter kits* | Operational costs aren't part of any promo scheme | Agree a fixed cap, or offer vouchers instead |
| **Logistics support** | mentions *logistics* | Physical logistics aren't covered; GrabExpress only partly helps | Offer GrabExpress credits, or quote separately |
| **Merchant / vendor partnerships** | mentions *vendor partnerships* or *merchant onboarding/partnership* | Handled by the merchant team, not event promos | Introduce the organizer to the merchant team |
| **Budget above limit** | requested budget reaches **$50,000** or more | Above the standard partnership limit | Leadership approval before sending an offer |

---

## 4. How the sample applications are classified

| Application | Score | Level | Result |
|---|---|---|---|
| University Tech Festival | 74 | Standard | ✅ Within schemes: $3,000 cash fits the Standard cap |
| Campus GrabFood Day | 82 | Premium | ✅ Within schemes: $2,000 cash fits the Premium cap |
| Community Ride Day | 28 | Basic | ✅ Within schemes: promo codes only |
| Local Market Day | 32 | Basic | ✅ Within schemes: GrabMart delivery promotion |
| Merchant Workshop – BKK1 | 56 | Standard | ⚠️ Logistics support |
| Tech Startup Summit | 65 | Standard | ⚠️ Recruitment booth |
| Regional Food Expo | 76 | Premium | ⚠️ Food vendor partnerships ($5,000 cash itself is within cap) |
| Driver Onboarding | 81 | Premium | ⚠️ Training facility, refreshments and starter kits |
| National Youth Festival | 89 | Premium | ⚠️ $10,000 cash (over $5,000 cap), co-branded merchandise, $50,000 budget |
