const $ = (s) => document.querySelector(s);
const toast = $('.toast');
let timer;
function say(text) {
  toast.textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => { toast.textContent = ''; }, 5000);
}

// Links to screens that do not exist yet say so
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-soon]');
  if (!link) return;
  e.preventDefault();
  say(`Not built yet: ${link.dataset.soon}`);
});

// Search covers every proposal named on the page
const q = $('#q');
const results = $('#results');
const proposals = new Map([...document.querySelectorAll('[data-p]')].map((n) => [n.dataset.p, n.dataset.s]));
function search() {
  const term = q.value.trim().toLowerCase();
  results.replaceChildren();
  results.hidden = !term;
  if (!term) return;
  for (const [name, status] of proposals) {
    if (!name.toLowerCase().includes(term)) continue;
    const a = document.createElement('a');
    a.href = '#proposal';
    a.dataset.soon = 'The proposal page';
    const b = document.createElement('b');
    b.textContent = name;
    const s = document.createElement('small');
    s.textContent = status;
    a.append(b, s);
    results.append(a);
  }
  if (!results.children.length) {
    const p = document.createElement('p');
    p.textContent = 'No proposals match. Try the event name';
    results.append(p);
  }
}
q.addEventListener('input', search);
q.form.addEventListener('submit', (e) => { e.preventDefault(); results.querySelector('a')?.click(); });
q.form.addEventListener('focusout', (e) => { if (!q.form.contains(e.relatedTarget)) results.hidden = true; });
q.addEventListener('focus', search);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); }
  if (e.key === 'Escape') results.hidden = true;
});

// Phone menu
const menu = $('.menu-btn');
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', open);
  if (open) $('.nav-item').focus();
}
menu.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); menu.focus(); }
});

// Reply to the latest message
$('.reply')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const field = e.target.elements.reply;
  const text = field.value.trim();
  if (!text) { field.focus(); return; }
  const mine = document.createElement('p');
  mine.className = 'bubble bubble-me';
  mine.textContent = text;
  e.target.before(mine);
  e.target.remove();
  say('Reply sent to Grab');
});
