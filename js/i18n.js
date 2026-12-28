/* Languages. The English text in the code is the key; lang/*.js holds the translations.
   To add a language, copy lang/de.js, translate it, and load it in index.html. */
const LANGS = { en: { name: 'English', text: {} } };
let lang = 'en';

const fill = (text, values) => (values ? text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '') : text);
const tr = (text, values) => fill(LANGS[lang].text[text] || text, values);

/* Counted things: tn(3, '{n} item', '{n} items'). Languages with more plural forms list them by
   Intl.PluralRules name, such as {one, few, many, other}. */
const tn = (n, one, other, values) => {
  const found = LANGS[lang].text[other];
  const text = found ? (found[new Intl.PluralRules(lang).select(n)] ?? found.other ?? found) : n === 1 ? one : other;
  return fill(text, { n, ...values });
};
const NOUNS = {
  item: ['{n} item', '{n} items'],
  match: ['{n} match', '{n} matches'],
  piece: ['{n} piece', '{n} pieces'],
  photo: ['{n} photo', '{n} photos'],
  place: ['{n} storage place', '{n} storage places'],
  check: ['{n} thing to check', '{n} things to check'],
};
const plural = (n, noun) => tn(n, ...NOUNS[noun]);
const inline = name => (lang === 'en' ? name.toLowerCase() : name); // for a noun in the middle of a sentence
const meters = v => v.toLocaleString(lang, { maximumFractionDigits: 2 }) + ' m';
const centimeters = v => Math.max(0, Math.round(v * 100)) + ' cm';
const dateText = t => new Date(t).toLocaleDateString(lang);

const pickLanguage = () => {
  let saved = null;
  try {
    saved = localStorage.getItem('language');
  } catch (e) {
    /* storage may be blocked */
  }
  const wanted = [saved, ...(navigator.languages || [navigator.language])].filter(Boolean).map(l => l.slice(0, 2).toLowerCase());
  lang = wanted.find(l => LANGS[l]) || 'en';
};
const translatePage = () => {
  // the few texts that live in index.html
  document.documentElement.lang = lang;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = tr(e.dataset.t);
  for (const e of document.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', tr(e.dataset.tLabel));
};
