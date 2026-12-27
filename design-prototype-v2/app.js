/* The frame of every page, dialogs, forms, and the pieces that several pages share.
   Each page calls page({ title, view, do }) with its own content. */

const $ = (s, from = document) => from.querySelector(s);
const $$ = (s, from = document) => [...from.querySelectorAll(s)];
const role = ['reviewer', 'organizer'].find((r) => document.body.classList.contains(r));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lines = (s) => esc(s).replace(/\n/g, '<br>');
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const time = (d) => `<time datetime="${d}">${day(d)}</time>`;

/* ---------- Who sees what, and where it is ---------- */
/* Organizers only ever get their own proposals */
const mine = () => proposals().filter((p) => role === 'reviewer' || p.own);
const FILES = {
  reviewer: { summary: 'summary.html', analysis: 'analysis.html', discussion: 'review-discussion.html', offer: 'review-offer.html', decline: 'decline.html' },
  organizer: { overview: 'proposal.html', offer: 'offer.html', discussion: 'discussion.html' },
};
const to = (p, tab, more = '') => `${FILES[role][tab]}?p=${encodeURIComponent(p.id)}${more}`;
/* A proposal opens at the place where the next step is */
const linkTo = (p) => to(p, role === 'reviewer'
  ? { new: 'analysis', replied: 'analysis', asked: 'discussion', declined: 'summary' }[p.pending ? 'offer' : p.stage] ?? 'offer'
  : { offer: 'offer', accepted: 'offer', changes: 'offer', asked: 'discussion' }[p.stage] ?? 'overview');
const YOUR_TURN = { reviewer: ['new', 'replied', 'changes'], organizer: ['offer', 'asked'] };
const statusOf = (p) => (role === 'reviewer' && p.pending ? ['Waiting for approval', '', 'hourglass'] : STAGES[p.stage][role]);
function tag(p) {
  const [text, kind, name] = statusOf(p);
  return `<span class="tag${kind ? ` tag-${kind}` : ''}">${icon(name)}${text}</span>`;
}

/* ---------- Messages ---------- */
const toast = $('.toast');
let timer;
function say(text) {
  toast.textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => { toast.textContent = ''; }, 5000);
}

/* ---------- The page: its content is written again after every change ---------- */
let def;
const asked = new URLSearchParams(location.search).get('p') || 'national-youth-festival';
const current = () => mine().find((p) => p.id === asked);
function page(d) {
  def = d;
  render();
  if (def.hash) addEventListener('hashchange', () => render(true));
}
function render(focus) {
  load();
  const main = $('#main');
  const p = def.tab && current();
  if (def.tab && !p) {
    main.innerHTML = `<section class="card empty"><h1>Proposal not found</h1><p>It may have been removed, or it belongs to someone else</p><a class="btn btn-main" href="${role === 'reviewer' ? 'proposals.html' : 'organizer.html'}">Back to proposals</a></section>`;
    document.title = 'Proposal not found | Grab Partnership';
  } else {
    main.innerHTML = def.view(p);
    document.title = `${def.title}${p ? `, ${p.name}` : ''} | Grab Partnership`;
    def.after?.(p);
  }
  frame();
  if (focus) $('[tabindex="-1"]', main)?.focus();
}
/* Another tab may have changed something. A form that is being filled in stays as it is */
const inUse = () => $('dialog[open]') || $$('#main input, #main textarea').some((f) => f.value !== f.defaultValue || f.checked !== f.defaultChecked);
addEventListener('storage', (e) => {
  if (!def || (e.key && e.key !== KEY)) return;
  load();
  if (inUse()) frame(); else render();
});
/* Back can show a page from memory, as it was before the last change */
addEventListener('pageshow', (e) => { if (e.persisted && def) render(); });

/* ---------- Frame: counts, notifications, search ---------- */
const NEWS = {
  reviewer: { sent: 'New proposal', replied: 'Reply received', changes: 'Changes requested', accepted: 'Offer accepted', declined: 'Offer declined', message: 'New message' },
  organizer: { offer: 'Grab sent you an offer', asked: 'Grab asked you questions', declined: 'Grab declined your proposal', message: 'New message from Grab' },
};
/* The newest entries by the other side. The first visit starts with a few that are unread */
function news() {
  const since = role === 'reviewer' ? TODAY : '2026-12-23';
  const items = mine().flatMap((p) => p.log.filter((e) => e.by !== role && NEWS[role][e.type]).map((e) => {
    const n = saved.log.indexOf(e);
    return { p, e, n: n >= 0 ? n + 2 : e.d >= since ? 1 : 0 };
  }));
  return items.sort((a, b) => b.e.d.localeCompare(a.e.d) || b.n - a.n).slice(0, 5);
}
function frame() {
  if (!role) return;
  const turn = mine().filter((p) => (role === 'reviewer' ? p.stage === 'new' : YOUR_TURN.organizer.includes(p.stage))).length;
  const count = $('.nav-count');
  count.hidden = !turn;
  count.innerHTML = `${turn}<span class="sr"> ${role === 'reviewer' ? 'to review' : turn === 1 ? 'needs your action' : 'need your action'}</span>`;

  const me = person(role);
  $('.person').innerHTML = `<span class="avatar" aria-hidden="true">${esc(initials(me.name))}</span><span><b>${esc(me.name)}</b><small>${role === 'reviewer' ? 'Reviewer' : esc(me.org)}</small></span>`;

  const items = news();
  const unread = items.filter((x) => x.n > (saved.seen[role] ?? 0)).length;
  $('.bell').innerHTML = `${icon('bell')}${unread ? `<span class="badge" aria-hidden="true">${unread}</span>` : ''}<span class="sr">Notifications${unread ? `, ${unread} unread` : ''}</span>`;
  $('#bell').innerHTML = `<h2>Notifications</h2>${items.map(({ p, e }) => `<a href="${e.type === 'message' ? to(p, 'discussion') : linkTo(p)}"><b>${e.type === 'asked' ? `Grab asked ${many(e.questions.length, 'question')}` : NEWS[role][e.type]}</b><small>${esc(p.name)}, ${day(e.d)}</small></a>`).join('') || '<p>Nothing new</p>'}`;
}
if (role) {
  $('#bell').addEventListener('toggle', (e) => {
    if (e.newState === 'open') { load(); saved.seen[role] = saved.log.length + 1; save(); } else frame();
  });

  const q = $('#q');
  const results = $('#results');
  const search = () => {
    const term = q.value.trim().toLowerCase();
    const found = term ? mine().filter((p) => `${p.name} ${role === 'reviewer' ? p.org : ''}`.toLowerCase().includes(term)) : [];
    results.innerHTML = found.slice(0, 6).map((p) => `<a href="${linkTo(p)}"><b>${esc(p.name)}</b><small>${statusOf(p)[0]}</small></a>`).join('') || '<p>No proposals match. Try the event name</p>';
    results.hidden = !term;
    $('#found').textContent = !term ? '' : found.length ? `Proposals found: ${found.length}` : 'No proposals match';
  };
  q.addEventListener('input', search);
  q.addEventListener('focus', search);
  q.form.addEventListener('submit', (e) => { e.preventDefault(); if (q.value.trim()) $('a', results)?.click(); });
  q.form.addEventListener('focusout', (e) => { if (!q.form.contains(e.relatedTarget)) results.hidden = true; });
  /* Safari does not focus a link on a press: keep the field focused, or the list closes before the click */
  results.addEventListener('mousedown', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && !results.hidden) {
      if (results.contains(document.activeElement)) q.focus();
      results.hidden = true;
    }
  });

  /* Icon sidebar: Escape hides the label until the pointer or the focus moves on */
  const side = $('.sidebar');
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') side.classList.add('no-labels'); });
  for (const type of ['mouseover', 'focusin']) side.addEventListener(type, () => side.classList.remove('no-labels'));

  /* Phone menu */
  const menu = $('.menu-btn');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', open);
    $('main').inert = open;
    if (open) $('.nav-item').focus();
  };
  menu.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  matchMedia('(min-width: 640px)').addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); menu.focus(); }
  });

  $('.skip').addEventListener('click', (e) => { e.preventDefault(); $('main').tabIndex = -1; $('main').focus(); });
}

/* ---------- Buttons, dialogs and forms ---------- */
/* The second click of a double click must not press a button that has just moved under the pointer */
for (const type of ['mousedown', 'click']) {
  document.addEventListener(type, (e) => {
    if (e.detail > 1 && e.target.closest('.btn')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}
function openDialog(dialog) {
  dialog.showModal();
  /* The second tap of a double tap must not answer the question that has just opened */
  dialog.style.pointerEvents = 'none';
  setTimeout(() => { dialog.style.pointerEvents = ''; }, 400);
}
document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-open]');
  if (opener) openDialog($(`#dialog-${opener.dataset.open}`));
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
  const button = e.target.closest('button[data-do]');
  if (button) def.do[button.dataset.do](button);
});

/* A field with a problem shows its own message. [data-one] is a group that needs one choice */
function setError(field, on) {
  $(`#${field.dataset.error}`).hidden = !on;
  field.classList.toggle('wrong', on);
  if (!field.matches('[data-one]')) field.toggleAttribute('aria-invalid', on);
  if (on && field.hasAttribute('aria-invalid')) field.setAttribute('aria-invalid', 'true');
  const about = [field.dataset.hint, on && field.dataset.error].filter(Boolean).join(' ');
  if (about) field.setAttribute('aria-describedby', about); else field.removeAttribute('aria-describedby');
}
const isWrong = (f) => (f.matches('[data-one]') ? !$('input:checked', f) : (f.required && !f.value.trim()) || !f.checkValidity());
document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.matches('[role="search"]')) return;
  e.preventDefault();
  const checked = $$('[data-error]', form).filter((f) => f.offsetParent);
  const wrong = checked.filter(isWrong);
  for (const f of checked) setError(f, wrong.includes(f));
  if (wrong.length) { (wrong[0].matches('[data-one]') ? $('input', wrong[0]) : wrong[0]).focus(); return; }
  form.closest('dialog')?.close();
  def.do[form.dataset.do](form, new FormData(form));
});
document.addEventListener('input', (e) => {
  const f = e.target.closest('.wrong');
  if (f && !isWrong(f)) setError(f, false);
});

/* A row that opens near the foot of the screen moves into view */
document.addEventListener('toggle', (e) => {
  if (e.target.open && e.target.contains(document.activeElement)) e.target.scrollIntoView({ block: 'nearest' });
}, true);

function field(id, label, o = {}) {
  const more = `id="${id}" name="${id}"${o.required === false ? '' : ' required'}${o.error ? ` data-error="${id}-error"` : ''}${o.hint ? ` data-hint="${id}-hint" aria-describedby="${id}-hint"` : ''}${o.more ? ` ${o.more}` : ''}`;
  const control = o.options
    ? `<select ${more}><option value="">Choose one</option>${o.options.map((x) => `<option${x === o.value ? ' selected' : ''}>${x}</option>`).join('')}</select>`
    : o.rows ? `<textarea ${more} rows="${o.rows}">${esc(o.value)}</textarea>` : `<input ${more} type="${o.type ?? 'text'}" value="${esc(o.value)}">`;
  return `<div class="field${o.cls ? ` ${o.cls}` : ''}">
    <label for="${id}">${label}</label>
    ${control}
    ${o.hint ? `<p class="muted" id="${id}-hint">${o.hint}</p>` : ''}
    ${o.error ? errorText(`${id}-error`, o.error) : ''}
  </div>`;
}
const errorText = (id, text) => `<p class="error" id="${id}" hidden>${icon('circle-alert')}${text}</p>`;
const checkbox = (name, value, label, on, more = '') => `<label class="check"><input type="checkbox" name="${name}" value="${value}"${on ? ' checked' : ''}${more}><span>${label}</span></label>`;

/* ---------- Pieces of a proposal page ---------- */
function head(p, tab, more = '') {
  const tabs = role === 'reviewer'
    ? [['summary', 'Summary'], ['analysis', 'AI analysis'], ['discussion', 'Discussion'], ['offer', 'Offer']]
    : [['overview', 'Overview'], ...(p.offer ? [['offer', 'Offer']] : []), ['discussion', 'Discussion']];
  const [href, text] = role === 'reviewer' ? ['proposals.html', 'Proposals'] : ['organizer.html', 'My proposals'];
  return `<div class="head">
    <div>
      <a class="back" href="${href}">${icon('arrow-left')}${text}</a>
      <div class="title"><h1>${esc(p.name)}</h1>${tag(p)}</div>
      <p>${[role === 'reviewer' ? esc(p.org) : '', p.date ? time(p.date) : '', role === 'organizer' ? esc(p.place) : ''].filter(Boolean).join(', ') || (role === 'organizer' ? esc(p.org) : '')}${more}</p>
    </div>
    <nav class="tabs" aria-label="${esc(p.name)}">${tabs.map(([k, name]) => `<a href="${to(p, k)}"${k === tab ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
  </div>`;
}

/* The dark ticket is always the next step: facts on the left, the answer on the stub */
const ticket = (left, right, name = 'Next step') => `<section class="card ticket ticket-wide" aria-label="${name}">
  <div class="facts-side">${left}</div><div class="tear" aria-hidden="true"></div><div class="stub dark">${right}</div>
</section>`;
const stub = (name, title, text, more = '') => `<div><span class="corner">${icon(name)}</span><h2 class="big-name" tabindex="-1">${title}</h2>${text ? `<p class="muted">${text}</p>` : ''}${more}</div>`;

/* Reviewers decide from every tab of a proposal. The main button follows the AI analysis */
function decide(p, tab, writing) {
  if (['accepted', 'declined'].includes(p.stage)) return '';
  const link = (href, text, kind = 'line') => `<a class="btn btn-${kind}" href="${href}">${text}</a>`;
  const decline = link(to(p, 'decline'), 'Decline', 'quiet');
  const question = tab === 'discussion' ? '' : link(to(p, 'discussion', '#ask'), 'Ask a question');
  const own = link(to(p, 'offer', '#own'), 'Write own offer');
  const talk = tab === 'discussion' ? '' : link(to(p, 'discussion'), 'Open discussion');
  const offer = tab === 'offer' ? '' : link(to(p, 'offer'), 'Open the offer', 'main');
  let side;
  let main;
  if (writing) [side, main] = [[decline, question], '<button class="btn btn-main" type="submit" form="terms">Check and send</button>'];
  else if (p.pending) [side, main] = [[decline, talk], offer];
  else if (p.stage === 'offer') [side, main] = [[talk], offer || link(to(p, 'offer', '#write'), 'Change offer')];
  else if (p.stage === 'asked') [side, main] = [[decline, own], talk.replace('btn-line', 'btn-main')];
  else if (p.stage === 'changes') [side, main] = [[decline, question], link(to(p, 'offer'), 'Write new offer', 'main')];
  else if (p.stale) [side, main] = [[decline, question, own], tab === 'analysis' ? '<button class="btn btn-main" type="button" data-do="rerun">Run the analysis again</button>' : link(to(p, 'analysis'), 'Open AI analysis', 'main')];
  else if (!p.scores) [side, main] = [[decline, own], tab === 'analysis' ? '<button class="btn btn-main" type="submit" form="questions">Ask the organizer</button>' : link(to(p, 'analysis'), 'Ask the organizer', 'main')];
  else {
    const { action } = analyse(p);
    [side, main] = action === 'decline'
      ? [[question, own], link(to(p, 'decline'), 'Decline proposal', 'main')]
      : [[decline, question, own], link(to(p, 'offer'), action === 'counter' ? 'Draft counter-offer' : 'Draft offer', 'main')];
  }
  side = side.filter(Boolean);
  main ||= side.pop() ?? '';
  return `<div class="decide">${side.length ? `<button class="btn btn-line more" type="button" popovertarget="more">More</button><div id="more" popover>${side.join('')}</div>` : ''}${main}</div>`;
}

const tile = (date) => {
  if (!date) return '<span class="date date-empty"><b aria-hidden="true">?</b> <span>No date</span></span>';
  const [year, month, day] = date.split('-');
  return `<time class="date" datetime="${esc(date)}"><b>${Number(day)}</b> <span>${MONTHS[Number(month) - 1]} ${esc(year)}</span></time>`;
};
const waits = (d) => (daysFrom(d) ? many(daysFrom(d), 'day') : 'Since today');
const ICONS = { stage: 'image', booth: 'store', mc: 'mic', social: 'share-2', codes: 'ticket-percent', extra: 'gift', cash: 'banknote', ride: 'car', food: 'utensils', app: 'smartphone', more: 'package' };
const wishes = (p) => [...(p.cash ? [['cash', `${usd(p.cash)} cash`]] : []), ...p.asks];
const iconList = (a) => (a.length ? `<ul class="duties">${a.map(([k, text]) => `<li><span class="round">${icon(ICONS[k])}</span>${esc(text)}</li>`).join('')}</ul>` : '<p class="muted none">Not given in the proposal</p>');

/* ---------- Organizer: what to do now, or who has it: [icon, title, text, button] ---------- */
function nextStep(p) {
  const button = (href, text) => `<a class="btn btn-white" href="${href}">${text}${icon('arrow-right')}</a>`;
  const gone = p.last('declined');
  return {
    new: () => ['hourglass', 'Grab is reviewing your proposal', 'You get a message when something changes'],
    replied: () => ['hourglass', 'Grab is reading your answers', 'You get a message when something changes'],
    changes: () => ['hourglass', 'Grab is working on a new offer', 'It takes your request into account'],
    asked: () => ['message-circle-question-mark', `Grab has ${many(p.questions.length, 'question')} for you`, 'The review continues when you have answered', button(to(p, 'discussion'), 'Answer questions')],
    offer: () => ['ticket', `Grab offers you ${usd(totalOf(p.offer))}`, 'Read the terms, then give your answer', button(to(p, 'offer'), 'Review offer')],
    accepted: () => ['circle-check', 'Your partnership is confirmed', `${tasks(p).filter((t) => t.done).length} of ${tasks(p).length} tasks are done`, button(to(p, 'offer'), 'Open tasks')],
    declined: () => ['circle-minus', gone.by === 'reviewer' ? 'Grab declined this proposal' : 'You declined the offer', gone.reasons ? list(gone.reasons.map(esc)) : 'You can send a new proposal for another event', button('new-proposal.html', 'New proposal')],
  }[p.stage]();
}

/* ---------- Offers ---------- */
function offerFacts(offer, title, links = '') {
  const parts = PARTS.filter(([k]) => offer[k]);
  const yours = role === 'organizer';
  const words = [
    offer.cash && `${usd(offer.cash.v)} cash${yours ? ' for you' : ''}`,
    (offer.ride || offer.food || offer.express) && `promo codes for ${yours ? 'your' : 'the'} guests`,
    offer.app && 'promotion in the Grab app',
  ].filter(Boolean);
  return `<h2>${title}</h2>
    <p class="num">${usd(totalOf(offer))}</p>
    <p class="muted">Estimated value: ${list(words)}</p>
    <div class="split" aria-hidden="true">${parts.map(([k, , c]) => `<span class="${c}" style="--v:${offer[k].v}"></span>`).join('')}</div>
    <ul class="parts">${parts.map(([k, name, c]) => `<li><span class="key ${c}"></span><h3>${name}</h3><p class="big-name">${usd(offer[k].v)}</p><p class="muted">${lines(offer[k].t)}</p></li>`).join('')}</ul>
    ${links ? `<div class="quiet">${links}</div>` : ''}`;
}
const dutyList = (offer) => `<ul class="duties">${offer.duties.map((k) => `<li><span class="round">${icon(DUTIES[k][0])}</span>${DUTIES[k][1]}</li>`).join('')}</ul>`;

/* The letter follows the terms, so the two can never disagree */
function letter(p, offer) {
  const small = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const rows = PARTS.filter(([k]) => offer[k]).map(([k, name]) => `<li>${name}: ${k === 'cash' ? [usd(offer.cash.v), esc(small(offer.cash.t))].filter(Boolean).join(', ') : esc(offer[k].t).replace(/\n/g, '. ')}</li>`);
  const less = p.cash > (offer.cash?.v ?? 0) ? `You asked for ${usd(p.cash)} in cash. This offer includes ${offer.cash ? usd(offer.cash.v) : 'no cash'}. ` : '';
  const left = p.asks.filter(([k, text]) => !offer[k] && !(offer.cash && /cash/i.test(text))).map(([, text]) => esc(small(text)));
  return `<p>Dear ${esc(p.contact.name)},</p>
    <p>Thank you for inviting Grab to be part of ${esc(p.name)}${p.date ? ` on ${day(p.date)}` : ''}${p.place ? ` at ${esc(p.place)}` : ''}. Our team has reviewed your proposal, and we are pleased to offer you a partnership for the event.</p>
    <h3>Why we want to support your event</h3>
    <p>${p.people ? `Your audience of ${esc(p.crowd)} matches the people who use Grab every day for rides, food and deliveries. With around ${num(p.people)} guests travelling to and from the venue, we can make getting there easier and more affordable.` : 'Your event brings many people to one place. We can make getting there and back easier and more affordable.'}</p>
    <h3>What Grab will provide</h3>
    <ul class="bullets">${rows.join('')}</ul>
    <p>Together, this package has an estimated value of ${usd(totalOf(offer))}.</p>
    ${offer.duties.length ? `<h3>What we ask in return</h3><ul class="bullets">${offer.duties.map((k) => `<li>${DUTIES[k][1]}</li>`).join('')}</ul>` : ''}
    ${less || left.length ? `<h3>About your other requests</h3><p>${less}${left.length ? `Not part of this offer: ${list(left)}.` : ''}</p>` : ''}
    ${offer.note ? `<h3>A note for you</h3><p>${lines(offer.note)}</p>` : ''}
    <h3>Next steps</h3>
    <p>The campaign runs from 2&nbsp;weeks before to 2&nbsp;weeks after the event. Once you accept, Grab sends the partnership agreement within 3&nbsp;working&nbsp;days. You then share the final event materials for logo and branding approval. You receive the promo codes and banners 7&nbsp;days before the event.</p>
    <p>Warm regards,<br>Grab Partnership Team</p>`;
}
const letterDialog = (p, offer) => `<dialog class="dialog letter" id="dialog-letter" aria-labelledby="t-letter">
    <div class="card-head"><h2 id="t-letter">Offer letter</h2><button class="icon-btn" type="button" data-close autofocus>${icon('x')}<span class="sr">Close</span></button></div>
    ${letter(p, offer)}
  </dialog>`;
const letterLinks = `<button type="button" data-open="letter">${icon('file-text')}Full letter</button><button type="button" data-do="print">${icon('printer')}Print or save</button>`;
/* Paper gets the letter only */
function printLetter() {
  const dialog = $('#dialog-letter');
  dialog.classList.add('on-paper');
  addEventListener('afterprint', () => dialog.classList.remove('on-paper'), { once: true });
  print();
}

/* After an offer was accepted, each side ticks its own tasks */
function taskCard(p) {
  const all = tasks(p);
  const done = all.filter((t) => t.done).length;
  return `<section class="card">
    <div class="card-head"><h2>Tasks</h2><span class="muted">${done} of ${all.length} done</span></div>
    <span class="track"><span style="--v:${done};--max:${all.length}"></span></span>
    <ul class="tasks">${all.map((t) => `<li class="${t.done ? 'is-done' : ''}">${t.who === role ? checkbox('task', t.n, t.text, t.done) : `<p class="check"><span class="dot${t.done ? ' done' : ''}"></span><span>${t.text}<span class="sr">, ${t.done ? 'done' : 'open'}</span></span></p>`}<span class="muted">${t.who === role ? 'You' : t.who === 'reviewer' ? 'Grab' : 'Organizer'}${t.due ? `, by ${day(t.due)}` : ''}</span></li>`).join('')}</ul>
  </section>`;
}
document.addEventListener('change', (e) => {
  if (e.target.name !== 'task') return;
  const n = +e.target.value;
  add(current(), 'task', { n, done: e.target.checked });
  render();
  $(`[name="task"][value="${n}"]`).focus();
});

/* ---------- Discussion ---------- */
const fileChip = (name) => `<span class="file">${icon('file-text')}${esc(name)}</span>`;
function bubble(p, e, body) {
  const ours = e.by === 'reviewer';
  const name = ours ? e.name ?? person('reviewer').name : p.contact.name;
  return `<li class="${e.by === role ? 'own' : ''}"><span class="avatar${ours ? '' : ' light'}" aria-hidden="true">${esc(initials(name))}</span><div class="bubble"><p class="who"><b>${esc(name)}</b><span class="muted">${ours ? 'Grab, ' : ''}${day(e.d)}</span></p>${body}${e.file && e.file !== true ? fileChip(e.file) : ''}</div></li>`;
}
function thread(p) {
  const note = (name, text, d, file) => `<li class="moment">${icon(name)}<span>${text}</span><span class="muted">${day(d)}</span>${file ? fileChip(file) : ''}</li>`;
  const numbered = (a) => `<ol class="asked">${a.map((x) => `<li>${lines(x)}</li>`).join('')}</ol>`;
  const draw = {
    sent: (e) => note('send', 'Proposal sent', e.d, p.pdf),
    asked: (e) => bubble(p, e, `${numbered(e.questions)}${e.file ? '<p>Please also send an updated PDF.</p>' : ''}`),
    replied: (e) => bubble(p, e, numbered(e.answers)),
    message: (e) => bubble(p, e, `<p>${lines(e.text)}</p>`),
    offer: (e) => {
      const n = p.offers.indexOf(e) + 1;
      return note('ticket', `Grab sent an offer, <a class="link" href="${to(p, 'offer', n < p.offers.length ? `&v=${n}` : '')}">${usd(totalOf(e.offer))}</a>`, e.d);
    },
    changes: (e) => bubble(p, e, `<p class="muted">Asks for changes to the offer</p><p>${lines(e.text)}</p>`),
    accepted: (e) => note('circle-check', 'Offer accepted', e.d),
    declined: (e) => note('circle-minus', e.by === 'reviewer' ? 'Grab declined the proposal' : 'Offer declined', e.d) + (e.text ? bubble(p, e, `<p>${lines(e.text)}</p>`) : ''),
  };
  return `<ol class="thread">${p.log.map((e) => draw[e.type]?.(e) ?? '').join('')}</ol>`;
}
const composer = (label = 'Message') => `<form class="compose" data-do="message" novalidate>
  ${field('text', label, { rows: 2, error: 'Write a message' })}
  <div class="actions"><label class="btn btn-line pick">${icon('paperclip')}<span>Add a file</span><input class="sr" type="file" name="file"></label><button class="btn btn-main">Send</button></div>
</form>`;
/* Only the name of a file is kept. The file itself never leaves the computer */
document.addEventListener('change', (e) => {
  if (e.target.matches('.pick input')) $('span', e.target.parentNode).textContent = e.target.files[0]?.name ?? 'Add a file';
});
function sendMessage(form, data) {
  add(current(), 'message', { text: data.get('text').trim(), file: data.get('file')?.name || undefined });
  render();
  say('Message sent');
  $('#text').focus();
}

/* ---------- The PDF viewer, and quotes that light up in it ---------- */
const marked = (s) => esc(s).replace(/\{(\w+)\|([^}]*)\}/g, '<mark id="q-$1">$2</mark>').replace(/\n/g, '<br>');
const block = (b) => (Array.isArray(b) ? `<ul>${b.map((x) => `<li>${marked(x)}</li>`).join('')}</ul>`
  : b.startsWith('# ') ? `<p class="page-big">${marked(b.slice(2))}</p>`
    : b.startsWith('## ') ? `<h3>${marked(b.slice(3))}</h3>` : `<p>${marked(b)}</p>`);
const downloadProposal = (p) => p.fileKey
  ? `<button type="button" class="link" data-download-pdf="${esc(p.fileKey)}">${esc(p.pdf)}</button>`
  : esc(p.pdf);
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-download-pdf]');
  if (!button) return;
  try {
    const file = await proposalFile(button.dataset.downloadPdf);
    if (!file) return say('The PDF is unavailable in this browser');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    const url = link.href;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch { say('The PDF could not be opened'); }
});
function viewer(p) {
  if (p.documentOnly) return `<section class="card"><h2>Proposal document</h2><p>${downloadProposal(p)}</p></section>`;
  const all = sheets(p);
  return `<section class="card doc" aria-labelledby="t-doc">
    <div class="card-head"><div><h2 id="t-doc">${esc(p.file)}</h2><p class="muted">Version ${p.version}, ${day(p.fileDate)}. <span id="page-now">Page 1 of ${all.length}</span></p></div></div>
    <div class="pages" tabindex="0" role="region" aria-label="${esc(p.file)}, sample text">${all.map((s) => `<article class="page">${s.map(block).join('')}</article>`).join('')}</div>
  </section>`;
}
function light(key) {
  $('.analysis-document').open = true;
  const pages = $('.pages');
  const mark = $(`#q-${key}`);
  for (const m of $$('.on', pages)) m.classList.remove('on');
  mark.classList.add('on');
  for (const b of $$('[data-q]')) b.setAttribute('aria-pressed', b.dataset.q === key);
  if (pages.scrollHeight > pages.clientHeight + 1) {
    const y = (n) => pages.scrollTop + n.getBoundingClientRect().top - pages.getBoundingClientRect().top;
    pages.scrollTo({ top: Math.max(y(mark.closest('.page')) - 16, y(mark) - pages.clientHeight * 0.6) });
  } else mark.scrollIntoView({ block: 'center' });
  mark.tabIndex = -1;
  mark.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const quote = e.target.closest('[data-q]');
  if (quote) light(quote.dataset.q);
});
/* The list of pages scrolls on wide screens, the window on small ones: both are heard here */
document.addEventListener('scroll', () => {
  const now = $('#page-now');
  const all = $$('.page');
  if (!now || !all[0].offsetParent) return;
  const n = all.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight / 2) + 1;
  const text = `Page ${n || 1} of ${all.length}`;
  if (now.textContent !== text) now.textContent = text;
}, true);
