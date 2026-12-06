// Render the authored recording in a fixed-size canvas fitted to the available space.
const viewport = document.querySelector('#viewport');
const frame = document.querySelector('#frame');
const control = document.querySelector('#play');
const icon = control.querySelector('path');
const { frames } = JSON.parse(document.querySelector('#recording').textContent);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const template = document.createElement('template');

function patch(element, snapshot) {
  for (let i = 0; i < snapshot.childNodes.length; i++) {
    const target = snapshot.childNodes[i];
    const current = element.childNodes[i];
    if (!current) {
      element.append(target.cloneNode(true));
    } else if (current.nodeName !== target.nodeName) {
      current.replaceWith(target.cloneNode(true));
    } else if (target.nodeType === Node.TEXT_NODE) {
      if (current.data !== target.data) current.data = target.data;
    } else {
      for (const { name } of Array.from(current.attributes)) {
        if (!target.hasAttribute(name)) current.removeAttribute(name);
      }
      for (const { name, value } of target.attributes) {
        if (current.getAttribute(name) !== value) current.setAttribute(name, value);
      }
      patch(current, target);
    }
  }
  while (element.childNodes.length > snapshot.childNodes.length) element.lastChild.remove();
}

new ResizeObserver(() => {
  frame.style.setProperty('--scale', Math.min(viewport.clientWidth / 960, viewport.clientHeight / 540));
}).observe(viewport);

let index = 0;
let visible = false;
let wantsPlayback = !reduced.matches;
let timer = null;
let due = 0;
let remaining = 0;

function paint() {
  template.innerHTML = frames[index][1];
  patch(frame, template.content);
  remaining = index + 1 < frames.length ? frames[index + 1][0] - frames[index][0] : 800;
}

function setControl(label, path) {
  control.setAttribute('aria-label', label);
  control.title = label;
  icon.setAttribute('d', path);
}

function syncPlayback() {
  const playing = wantsPlayback && visible && !document.hidden && !reduced.matches;
  if (!playing && timer !== null) {
    clearTimeout(timer);
    timer = null;
    remaining = Math.max(0, due - performance.now());
  }
  if (playing && timer === null) {
    due = performance.now() + remaining;
    timer = setTimeout(() => {
      timer = null;
      index = (index + 1) % frames.length;
      paint();
      syncPlayback();
    }, remaining);
  }
  if (reduced.matches) setControl('Next screen', 'M4 4l9 6-9 6z M14 4h2v12h-2z');
  else if (wantsPlayback) setControl('Pause demo', 'M5 4h3v12H5z M12 4h3v12h-3z');
  else setControl('Play demo', 'M6 3.5 16 10 6 16.5Z');
}

control.addEventListener('click', () => {
  if (reduced.matches) {
    index = (index + 1) % frames.length;
    paint();
    return;
  }
  wantsPlayback = !wantsPlayback;
  syncPlayback();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting && entry.intersectionRatio > 0;
  syncPlayback();
}, { threshold: [0, 0.01] }).observe(viewport);
document.addEventListener('visibilitychange', syncPlayback);
reduced.addEventListener('change', syncPlayback);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  const sheet = window.frameElement?.closest('dialog[open].case-sheet');
  if (sheet) {
    event.preventDefault();
    sheet.close();
  }
});
paint();
syncPlayback();
