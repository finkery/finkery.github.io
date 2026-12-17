'use strict';
const one = (selector, node = document) => node.querySelector(selector);
const all = (selector, node = document) => [...node.querySelectorAll(selector)];
const root = document.documentElement;
const nav = one('#links');
const menu = one('#hamburger');
const theme = one('#theme');
const chinese = () => root.lang === 'zh-CN';
const tr = (en, zh) => chinese() ? zh : en;
const remember = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const setLabel = (el, label) => { el.title = label; el.setAttribute('aria-label', label); };

function localize() {
  const dark = root.dataset.theme === 'dark';
  document.title = tr('Zhecheng Shi (史哲成) · Academic Homepage', '史哲成 · Zhecheng Shi 的学术主页');
  setLabel(theme, dark ? tr('Switch to light mode','切换至浅色模式') : tr('Switch to dark mode','切换至深色模式'));
  setLabel(menu, tr('Navigation menu','导航菜单'));
  setLabel(one('#language'),tr('切换至中文','Switch to English'));
  nav.setAttribute('aria-label', tr('Main navigation', '主导航'));
  all('[data-dismiss]').forEach(button => setLabel(button, tr('Close','关闭')));
  all('.paper, .preprint').forEach(article => {
    const title = one('h3',article).textContent;
    const figure = one('.thumb',article);
    if (figure) figure.setAttribute('aria-label',tr('Enlarge figure for ', '放大研究配图 · ') + title);
    one('.bib',article).setAttribute('aria-label',tr('BibTeX for ','引用 · ') + title);
  });
}
function toggleMenu(show) {
  nav.classList.toggle('open', show);
  menu.setAttribute('aria-expanded', String(show));
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!one('.sitebar').contains(e.target)) toggleMenu(false);
});
nav.addEventListener('click',e => {
  const link = e.target.closest('a');
  if (link && nav.classList.contains('open')) {
    const section = one(link.hash);
    section.tabIndex = -1;
    section.focus({preventScroll:true});
  }
});
const locations = all('#links a').map(a => ({a,section:one(a.hash)}));
let active;
function syncLocation() {
  const limit = one('.sitebar').getBoundingClientRect().height + 70;
  let next = locations[0];
  for (const pos of locations) if (pos.section.getBoundingClientRect().top <= limit) next = pos;
  if (window.innerHeight + scrollY >= root.scrollHeight - 3) {
    const target = locations.find(pos => pos.a.hash === location.hash);
    next = target && target.section.getBoundingClientRect().top >= limit - 80 ? target : locations[locations.length-1];
  }
  if (next !== active) {
    if (active) active.a.removeAttribute('aria-current');
    next.a.setAttribute('aria-current','location');
    active = next;
  }
}
let queued = false;
function update() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { syncLocation(); queued = false; });
}
window.addEventListener('scroll',update,{passive:true});
window.addEventListener('resize',update);
window.addEventListener('load',update);
window.addEventListener('hashchange',update);
one('#language').addEventListener('click', () => {
  const reachedEnd = window.innerHeight + scrollY >= root.scrollHeight - 3;
  const keep = scrollY > 50 && active && active.section;
  const before = keep && keep.getBoundingClientRect().top;
  root.lang = chinese() ? 'en' : 'zh-CN';
  remember('zs-lang',root.lang);
  localize();
  if (reachedEnd) window.scrollTo({top:root.scrollHeight,behavior:'instant'});
  else if (keep) window.scrollBy({top:keep.getBoundingClientRect().top - before,behavior:'instant'});
  update();
});
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  remember('zs-mode',root.dataset.theme);
  localize();
});
localize();
syncLocation();

const viewer = one('#viewer');
const cite = one('#citation');
const citeCopy = one('#copy-cite');
const citeLabel = citeCopy.innerHTML;
let copyTimer;
all('[data-full]').forEach(a => a.addEventListener('click',event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;
  event.preventDefault();
  one('#figure').src = a.href;
  one('#figure').alt = one('img',a).alt;
  one('#caption').replaceChildren(one('#'+a.dataset.caption).content.cloneNode(true));
  viewer.showModal();
}));
all('.bib').forEach(button => button.addEventListener('click',() => {
  const bib = one('#'+button.dataset.ref).content.textContent;
  one('#entry').textContent = bib;
  const file = button.closest('article').id + '.bib';
  one('#download').href = 'citations/' + file;
  one('#download').download = file;
  clearTimeout(copyTimer);
  citeCopy.innerHTML = citeLabel;
  cite.showModal();
}));
all('dialog').forEach(dialog => {
  one('[data-dismiss]',dialog).addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });
});
async function copyText(value, fallback) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(fallback);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      if (document.execCommand('copy')) {
        selection.removeAllRanges();
        return true;
      }
    } catch {}
    return false;
  }
}
const manual = () => tr('Text selected. Use Ctrl/Cmd + C', '已选中文字，请按 Ctrl/Cmd + C');
citeCopy.addEventListener('click',async () => {
  const ok = await copyText(one('#entry').textContent,one('#entry'));
  citeCopy.textContent = ok ? tr('Copied','已复制') : manual();
  clearTimeout(copyTimer);
  copyTimer = setTimeout(()=> {citeCopy.innerHTML = citeLabel;},2200);
});
let notice;
one('#copy-email').addEventListener('click',async e => {
  const ok = await copyText(e.currentTarget.dataset.value,one('.contact-line a'));
  one('#feedback').textContent = ok ? tr('Email copied','邮箱已复制') : manual();
  clearTimeout(notice);
  notice = setTimeout(() => {one('#feedback').textContent = '';},2400);
});

