import DOMPurify from 'dompurify';
import { secureURL } from './access.js';

const frames = new Set(['www.youtube.com','www.youtube-nocookie.com','player.vimeo.com',
  'drive.google.com','www.dailymotion.com','geo.dailymotion.com']);

// Parse in an inert template to retain table and select fragments. Never insert
// the unsanitized input into the live page or reparse the sanitized nodes.
export function renderMarkup(target, html, append = false) {
  const template = document.createElement('template');
  template.innerHTML = String(html ?? '');
  const root = document.createElement('div');
  root.append(template.content);
  DOMPurify.sanitize(root, {
    IN_PLACE:true, USE_PROFILES:{html:true},
    ADD_TAGS:['iframe'], ADD_ATTR:['allowfullscreen','allow','target'],
    FORBID_TAGS:['base','style','link','meta','object','embed','template','script'],
    FORBID_ATTR:['srcdoc','srcset','formaction','action','autofocus','ping','background']
  });
  for (const el of root.querySelectorAll('[href],[src],iframe')) {
    if (el.tagName === 'IFRAME') {
      const source = secureURL(el.getAttribute('src'));
      if (!source || !frames.has(new URL(source).host)) {
        const note = document.createElement('p');
        note.textContent = 'This source does not support embedded playback.';
        el.replaceWith(note);
        continue;
      }
      el.referrerPolicy = 'strict-origin-when-cross-origin';
    }
    if (el.hasAttribute('src') && !secureURL(el.getAttribute('src'))) el.removeAttribute('src');
    const href = el.getAttribute('href');
    if (href !== null && href !== '#' && !secureURL(href) && !/^#\//.test(href) && !/^tel:[+0-9 ()-]+$/.test(href)) el.removeAttribute('href');
    if (el.getAttribute('target') === '_blank') el.setAttribute('rel','noopener noreferrer');
  }
  if (append) target.append(...root.childNodes);
  else target.replaceChildren(...root.childNodes);
}
