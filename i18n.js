// English · اردو · Roman Urdu for the core, high-stress screens (Home, Mood Weather, Calm, Need help, Diary, Lock, navigation).
// Other screens stay in English for now. Urdu blocks are rendered right-to-left.
export const LANGS = [["en", "English"], ["ur", "اردو"], ["ru", "Roman Urdu"]];

const T = {
  home: ["Home", "ہوم", "Home"], study: ["Study", "پڑھائی", "Parhai"], do: ["Do", "کریں", "Karein"], read: ["Read", "پڑھیں", "Parhein"], safe: ["Stay safe", "محفوظ رہیں", "Mehfooz rahein"], me: ["Me", "میں", "Main"],
  salaam: ["Assalam-o-Alaikum{n}!", "السلام علیکم{n}!", "Assalam-o-Alaikum{n}!"],
  today: ["Today", "آج", "Aaj"],
  checkin: ["Check in my mood", "اپنا موڈ بتائیں", "Apna mood batayein"], checkin_sub: ["10 seconds · Mood Weather", "10 سیکنڈ · موڈ کا موسم", "10 second · Mood ka mausam"],
  calm: ["Calm down now", "ابھی پرسکون ہوں", "Abhi pursukoon hon"], calm_sub: ["Guided breathing, 1–3 minutes", "سانس کی مشق، 1 سے 3 منٹ", "Saans ki mashq, 1–3 minute"],
  talk: ["Talk to someone", "کسی سے بات کریں", "Kisi se baat karein"], talk_sub: ["Counselor or a trusted friend", "کاؤنسلر یا قابلِ اعتماد دوست", "Counselor ya bharosemand dost"],
  help: ["Need help now?", "ابھی مدد چاہیے؟", "Abhi madad chahiye?"],
  plant: ["Your Calm Plant", "آپ کا سکون پودا", "Aap ka Sukoon paudha"], plant_sub: ["Grows with every check-in. Missed days just pause it.", "ہر چیک اِن سے بڑھتا ہے۔ ناغہ ہو تو بس رک جاتا ہے۔", "Har check-in se barhta hai. Naagha ho to bas ruk jata hai."],
  pause_q: ["Reached for your phone? Take a 10-second pause", "فون اٹھایا؟ 10 سیکنڈ کا وقفہ لیں", "Phone uthaya? 10 second ka waqfa lein"],
  more: ["More for today", "آج کے لیے مزید", "Aaj ke liye aur"],
  pick_breath: ["Today: 2-min breathing", "آج: 2 منٹ سانس کی مشق", "Aaj: 2 minute saans ki mashq"],
  pick_walk: ["Today: a 5-min walk, no phone", "آج: فون کے بغیر 5 منٹ کی سیر", "Aaj: phone ke baghair 5 minute ki sair"],
  pick_wind: ["Tonight: wind down early", "آج رات: جلدی آرام کی تیاری", "Aaj raat: jaldi aaram ki tayyari"],
  pick_focus: ["Today: one 25-min focus round", "آج: 25 منٹ کی توجہ", "Aaj: 25 minute ka focus"],
  mood_q: ["What's your mood weather?", "آپ کے موڈ کا موسم کیسا ہے؟", "Aap ke mood ka mausam kaisa hai?"],
  stormy: ["Stormy", "طوفانی", "Toofani"], rainy: ["Rainy", "بارش", "Baarish"], cloudy: ["Cloudy", "بادل", "Baadal"], sunny: ["Sunny", "دھوپ", "Dhoop"],
  strength: ["How strong is this feeling?", "یہ احساس کتنا گہرا ہے؟", "Yeh ehsaas kitna gehra hai?"], little: ["A little", "تھوڑا", "Thora"], lot: ["A lot", "بہت زیادہ", "Bohat zyada"],
  save: ["Save", "محفوظ کریں", "Save karein"],
  saved_streak: ["Saved. {n} days in a row — well done!", "محفوظ ہو گیا۔ مسلسل {n} دن — شاباش!", "Save ho gaya. {n} din lagataar — shabaash!"],
  saved: ["Saved. Thanks for checking in 💚", "محفوظ ہو گیا۔ چیک اِن کا شکریہ 💚", "Save ho gaya. Check-in ka shukriya 💚"],
  heavy: ["That sounds heavy. Want to calm down for 2 minutes, or talk to someone?", "یہ مشکل لگ رہا ہے۔ کیا 2 منٹ سکون کی مشق کریں یا کسی سے بات کریں؟", "Yeh mushkil lag raha hai. 2 minute sukoon ki mashq karein ya kisi se baat?"],
  b_in: ["Breathe in", "سانس اندر", "Saans andar"], b_hold: ["Hold", "روکیں", "Rokein"], b_out: ["Breathe out", "سانس باہر", "Saans bahar"],
  start: ["Start", "شروع کریں", "Shuru karein"], stop: ["Stop", "روکیں", "Rokein"],
  calm_done: ["Well done. Your Calm Plant grew 🌱", "شاباش۔ آپ کا سکون پودا بڑھ گیا 🌱", "Shabaash. Aap ka Sukoon paudha barh gaya 🌱"],
  help_title: ["You're not alone", "آپ اکیلے نہیں ہیں", "Aap akele nahin hain"],
  help_breathe: ["Let's slow down together. Follow the circle.", "آئیں مل کر آہستہ سانس لیں۔ دائرے کے ساتھ چلیں۔", "Aayein mil kar aahista saans lein. Daire ke saath chalein."],
  help_connect: ["Talk to a real person now", "ابھی کسی سے بات کریں", "Abhi kisi insaan se baat karein"],
  call: ["Call", "کال کریں", "Call karein"], text: ["Text", "پیغام", "Message"],
  danger: ["If you are in immediate danger, call emergency services now.", "اگر آپ فوری خطرے میں ہیں تو ابھی ایمرجنسی پر کال کریں۔", "Agar aap foran khatre mein hain to abhi emergency par call karein."],
  diary: ["My Private Diary", "میری نجی ڈائری", "Meri Private Diary"], only_you: ["Only you can see this.", "یہ صرف آپ دیکھ سکتے ہیں۔", "Yeh sirf aap dekh sakte hain."],
  write: ["Write how you feel…", "اپنے احساسات لکھیں…", "Apne ehsaasaat likhein…"],
  keep_private: ["Keep private", "نجی رکھیں", "Private rakhein"], share_counselor: ["Share with counselor", "کاؤنسلر کو بھیجیں", "Counselor ko bhejein"],
  locked: ["سكون is locked", "سکون لاک ہے", "سكون lock hai"], enter_pin: ["Enter your PIN", "اپنا پن درج کریں", "Apna PIN likhein"], wrong_pin: ["That PIN didn't match. Try again.", "پن درست نہیں۔ دوبارہ کوشش کریں۔", "PIN sahi nahin. Dobara koshish karein."],
  bio: ["Use fingerprint / Face ID", "فنگر پرنٹ / فیس آئی ڈی", "Fingerprint / Face ID"],
  language: ["Language", "زبان", "Zaban"],
  st_seed: ["Seed", "بیج", "Beej"], st_sprout: ["Sprout", "کونپل", "Konpal"], st_growing: ["Growing", "بڑھ رہا ہے", "Barh raha hai"], st_leafy: ["Leafy", "ہرا بھرا", "Hara bhara"], st_strong: ["Strong", "مضبوط", "Mazboot"], st_blooming: ["Blooming", "کھل رہا ہے", "Khil raha hai"],
};
const IDX = { en: 0, ur: 1, ru: 2 };
export function makeT(getLang) {
  return (k, vars = {}) => { const row = T[k]; if (!row) return k; let s = row[IDX[getLang()] ?? 0] || row[0]; for (const [a, b] of Object.entries(vars)) s = s.split(`{${a}}`).join(b); return s; };
}
export const isRTL = lang => lang === "ur";
