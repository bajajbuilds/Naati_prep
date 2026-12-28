// The languages in NAATI's CCL list, checked on 26 December 2026. "packs" says which dialogues are written in each language.
import PACKS from '../content/packs.js';
const rows = `ar Arabic العربية rtl
bn Bangla বাংলা
bs Bosnian Bosanski
bg Bulgarian Български
my Burmese မြန်မာ
yue Cantonese 廣東話 zh-HK
hr Croatian Hrvatski
cs Czech Čeština
prs Dari دری rtl fa-AF
nl Dutch Nederlands
dz Dzongkha རྫོང་ཁ
fil Filipino Filipino
fi Finnish Suomi
fr French Français
de German Deutsch
el Greek Ελληνικά
gu Gujarati ગુજરાતી
haz Hazaragi هزارگی rtl fa-AF
hi Hindi हिन्दी hi-IN
hu Hungarian Magyar
id Indonesian Indonesia
ig Igbo Igbo
it Italian Italiano
ja Japanese 日本語 ja-JP
kn Kannada ಕನ್ನಡ
km Khmer ខ្មែរ
ko Korean 한국어 ko-KR
mk Macedonian Македонски
ms Malay Melayu
ml Malayalam മലയാളം
zh Mandarin 普通话 zh-CN
mr Marathi मराठी
ne Nepali नेपाली
or Odia ଓଡ଼ିଆ
ps Pashto پښتو rtl
fa Persian فارسی rtl fa-IR
pl Polish Polski
pt Portuguese Português
pa Punjabi ਪੰਜਾਬੀ pa-IN
ro Romanian Română
ru Russian Русский
sr Serbian Српски
si Sinhalese සිංහල
so Somali Soomaali
es Spanish Español
sw Swahili Kiswahili
ta Tamil தமிழ்
te Telugu తెలుగు
th Thai ไทย
tr Turkish Türkçe
uk Ukrainian Українська
ur Urdu اردو rtl
vi Vietnamese Tiếng_Việt
yo Yoruba Yorùbá
af Afrikaans Afrikaans`;
export const LANGS = rows.split('\n').map((r) => { const [code, name, native, a, b] = r.split(' '); const rtl = a === 'rtl'; return { code, name, native: native.replace('_', ' '), dir: rtl ? 'rtl' : 'ltr', speech: (rtl ? b : a) || code, pack: PACKS[code]?.dialogues || [], audio: !!PACKS[code]?.audio, words: !!PACKS[code]?.words }; }).sort((x, y) => x.name.localeCompare(y.name));
export const langOf = (code) => LANGS.find((l) => l.code === code) || null;
/** Full test: both directions are written. Half: only the English lines, which work for every language. */
export const isFull = (code) => (langOf(code)?.pack.length || 0) >= 2;
