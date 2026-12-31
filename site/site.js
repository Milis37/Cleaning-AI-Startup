// Contact address shown on every page. Temporary: change it here once the company has its own inbox.
const EMAIL = 'emilis.eriksonas@gmail.com';

const $ = (id) => document.getElementById(id);
if (EMAIL) document.querySelectorAll('[data-email]').forEach((el) => {
  el.hidden = false;
  const a = el.querySelector('a');
  a.textContent = EMAIL;
  a.href = `mailto:${EMAIL}`;
});

// Photos in img/emilis.jpg and img/gabrielius.jpg appear by themselves once the files exist.
document.querySelectorAll('[data-photo]').forEach((img) => {
  const show = () => { if (img.naturalWidth) img.hidden = false; };
  img.addEventListener('load', show);
  show();
});

// ---- Language. Add ?lang=en to a link to open the site in English. ----
const texts = [...document.querySelectorAll('[data-en]')].map((el) => ({ el, lt: el.textContent, en: el.dataset.en }));
const attrs = ['alt', 'content'].flatMap((name) => [...document.querySelectorAll(`[data-${name}-en]`)]
  .map((el) => ({ el, name, lt: el.getAttribute(name), en: el.getAttribute(`data-${name}-en`) })));
const titles = { lt: document.title, en: document.documentElement.dataset.titleEn };
function setLang(lang) {
  document.documentElement.lang = lang;
  document.title = titles[lang];
  texts.forEach((t) => { t.el.textContent = t[lang]; });
  attrs.forEach((a) => a.el.setAttribute(a.name, a[lang]));
  document.querySelectorAll('[data-lang]').forEach((b) => { b.hidden = b.dataset.lang === lang; });
  if ($('language')) $('language').value = lang;
  try { localStorage.setItem('lang', lang); } catch {}
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
let saved = new URLSearchParams(location.search).get('lang');
try { saved ||= localStorage.getItem('lang'); } catch {}
setLang(saved === 'en' ? 'en' : 'lt');

// Underline the current page in the menu.
document.querySelectorAll('header nav a').forEach((a) => { if (a.pathname === location.pathname) a.setAttribute('aria-current', 'page'); });

// ---- Registration ----
const form = $('form');
if (form) {
  const button = form.querySelector('.btn');
  const error = button.nextElementSibling;
  const pickTime = $('pick-time');
  const times = [...form.querySelectorAll('[name=laikas]')];
  times.forEach((box) => box.addEventListener('change', () => { pickTime.hidden = true; }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (times.length && !times.some((box) => box.checked)) {
      pickTime.hidden = false;
      times[0].focus();
      return;
    }
    error.hidden = true;
    button.disabled = true;
    const data = new URLSearchParams(new FormData(form));
    if (times.length) data.set('laikas', data.getAll('laikas').join(', '));
    const post = (url) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data.toString() });
    try {
      // Save to the database. If it cannot be reached, send to Netlify Forms so that nobody is lost.
      let res = await post('/api/register').catch(() => null);
      if (!res || res.status === 404 || res.status >= 500) res = await post('/');
      if (!res.ok) throw new Error(res.status);
      $('sent-to').textContent = data.get('el-pastas').trim();
      form.hidden = true;
      $('done').hidden = false;
      $('done').scrollIntoView({ block: 'center' });
      $('done').focus({ preventScroll: true });
    } catch {
      error.hidden = false;
    }
    button.disabled = false;
  });
}
