const ALLOWED = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'SPAN', 'DIV', 'MARK']);

// Allowlist sanitizer for letters rendered on the organizer side.
function sanitizeHtml(html = '') {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const walk = node => {
    [...node.children].forEach(el => {
      if (!ALLOWED.has(el.tagName)) {
        el.replaceWith(...(['SCRIPT', 'STYLE', 'IFRAME'].includes(el.tagName) ? [] : el.childNodes));
        return;
      }
      const href = el.getAttribute('href');
      const bg = el.style?.backgroundColor;
      [...el.attributes].forEach(a => el.removeAttribute(a.name));
      if (el.tagName === 'A' && href && /^(https?:|mailto:)/i.test(href)) {
        el.setAttribute('href', href);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
      if (bg) el.style.backgroundColor = bg;
      walk(el);
    });
  };
  const root = doc.body.firstChild;
  walk(root);
  return root.innerHTML;
}

export default function RichText({ html, className = '' }) {
  return <div className={`rich-text ${className}`} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
