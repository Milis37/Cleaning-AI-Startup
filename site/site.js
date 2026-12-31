// When you have a working inbox, write it between the quotes. It then appears on every page.
const EMAIL = '';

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
const titles = { lt: document.title, en: document.documentElement.dataset.titleEn };
function setLang(lang) {
  document.documentElement.lang = lang;
  document.title = titles[lang];
  texts.forEach((t) => { t.el.textContent = t[lang]; });
  document.querySelectorAll('[data-lang]').forEach((b) => { b.hidden = b.dataset.lang === lang; });
  if ($('language')) $('language').value = lang;
  try { localStorage.setItem('lang', lang); } catch {}
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
let saved = new URLSearchParams(location.search).get('lang');
try { saved ||= localStorage.getItem('lang'); } catch {}
setLang(saved === 'en' ? 'en' : 'lt');

// ---- Registration: one short step at a time ----
const form = $('form');
if (form) {
  const steps = [...form.querySelectorAll('.step')];
  const role = $('role');
  const current = () => steps.find((s) => !s.hidden);
  const stepFor = (n) => steps.find((s) => s.dataset.step === String(n) && (!s.dataset.for || s.dataset.for === role.value));

  function show(n, focus = true) {
    steps.forEach((s) => { s.hidden = s !== stepFor(n); });
    document.body.classList.toggle('in-form', n > 1);
    if (!focus) return;
    window.scrollTo(0, 0);
    const target = n > 1 ? current().querySelector('h2') : current().querySelector('button');
    target.focus({ preventScroll: true });
  }
  // The phone's own back button returns to the previous step.
  const go = (n) => { history.pushState({ step: n }, ''); show(n); };
  history.replaceState({ step: 1 }, '');
  addEventListener('popstate', (e) => { if (!form.hidden) show(role.value ? e.state?.step || 1 : 1); });

  const valid = () => [...current().querySelectorAll('input')].every((input) => {
    if (input.type !== 'radio' && input.type !== 'checkbox' && input.type !== 'email') input.value = input.value.trim();
    return input.reportValidity();
  });

  form.querySelectorAll('[data-role]').forEach((b) => b.addEventListener('click', () => { role.value = b.dataset.role; go(2); }));
  form.querySelectorAll('[data-next]').forEach((b) => b.addEventListener('click', () => { if (valid()) go(3); }));
  form.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => history.back()));

  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    const inputs = [...current().querySelectorAll('input')];
    const next = inputs[inputs.indexOf(e.target) + 1];
    if (next && !['radio', 'checkbox'].includes(next.type)) next.focus();
    else current().querySelector('.btn').click();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!valid()) return;
    const step = current();
    const button = step.querySelector('.btn');
    const error = step.querySelector('.error');
    error.hidden = true;
    button.disabled = true;
    // Send only the answers that belong to this person's role.
    const data = new URLSearchParams();
    new FormData(form).forEach((value, name) => {
      const box = form.elements[name];
      const owner = (box.closest ? box : box[0]).closest('[data-for]');
      if (!owner || owner === step) data.append(name, value);
    });
    const times = data.getAll('laikas');
    if (times.length > 1) data.set('laikas', times.join(', '));
    const post = (url) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: data.toString() });
    try {
      // Save to the database. If it cannot be reached, send to Netlify Forms so that nobody is lost.
      let res = await post('/api/register').catch(() => null);
      if (!res || res.status === 404 || res.status >= 500) res = await post('/');
      if (!res.ok) throw new Error(res.status);
      $('sent-to').textContent = data.get('el-pastas');
      form.hidden = true;
      $('done').hidden = false;
      window.scrollTo(0, 0);
      $('done').focus({ preventScroll: true });
    } catch {
      error.hidden = false;
    }
    button.disabled = false;
  });
}
