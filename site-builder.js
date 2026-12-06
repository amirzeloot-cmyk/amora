/* =========================================================
   AMORA — سایت‌ساز (offline mini-site generator)
   Everything runs in the browser: a small rule-based "brain"
   reads a Persian description, detects the business type,
   brand name, city and tone, then writes a complete
   one-file website. No network, no API, no model.

   Download / open-in-tab produce a standalone .html file
   with no external assets.
   ========================================================= */

(() => {
  "use strict";

  const form = document.querySelector("#builder-form");
  if (!form) return;

  const input = document.querySelector("#builder-input");
  const countOut = document.querySelector("#builder-count");
  const examplesEl = document.querySelector("#builder-examples");
  const submitBtn = document.querySelector("#builder-submit");
  const stepsEl = document.querySelector("#builder-steps");
  const canvas = document.querySelector("#builder-canvas");
  const frame = document.querySelector("#builder-frame");
  const placeholder = document.querySelector("#builder-placeholder");
  const insightsEl = document.querySelector("#builder-insights");
  const codeEl = document.querySelector("#builder-code");
  const codeBtn = document.querySelector("#builder-code-btn");
  const downloadBtn = document.querySelector("#builder-download-btn");
  const openBtn = document.querySelector("#builder-open-btn");
  const typeSelect = document.querySelector("#builder-type");
  const cityInput = document.querySelector("#builder-city");
  const palettesEl = document.querySelector("#builder-palettes");
  const errorEl = document.querySelector("#builder-error");
  const progressEl = document.querySelector("#builder-progress-bar");
  const statusEl = document.querySelector("#builder-status");
  const stage = document.querySelector("#builder-stage");
  const shell = document.querySelector(".builder-shell");
  const builderRoot = document.querySelector(".builder");
  const expandBtn = document.querySelector("#builder-expand-btn");
  const codeWrap = document.querySelector("#builder-code-wrap");
  const copyBtn = document.querySelector("#builder-copy-btn");
  const codeCloseBtn = document.querySelector("#builder-code-close");
  const clearBtn = document.querySelector("#builder-clear-btn");
  const toastEl = document.querySelector("#builder-toast");
  const submitLabel = document.querySelector("#builder-submit-label");
  const deviceBtns = [...document.querySelectorAll(".builder-devices [data-device]")];
  const MAX = 400;

  const state = {
    html: "",
    profile: null,
    building: false,
    codeOn: false,
    focus: false,
    paletteOverride: "",
    typeOverride: "",
    cityOverride: "",
    lastText: "",
    buildToken: 0,
    buildTimer: 0
  };

  /* ---------------- helpers ---------------- */

  const toFa = (value) =>
    String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

  const esc = (value) =>
    String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const ICONS = {
    cup: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z"/><path d="M17 10h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M6 4v2M10 4v2M14 4v2"/>',
    leaf: '<path d="M11 20C6 18 4 13 5 6c7-1 12 1 14 6 1 5-2 8-8 8Z"/><path d="M5 6c4 4 7 7 9 12"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    scissors: '<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8 8l12 10M20 6 8 16"/>',
    bag: '<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    tag: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9Z"/><circle cx="7.6" cy="7.6" r="1.4"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2V5Z"/><path d="M20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 0 2-2V5Z"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="m7 14 4-4 3 3 5-6"/>',
    dumbbell: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>',
    home: '<path d="m4 11 8-7 8 7"/><path d="M6 10v10h12V10"/>',
    key: '<circle cx="8" cy="8" r="4"/><path d="m11 11 9 9M17 17l2-2M14 14l2-2"/>',
    spark: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    heart: '<path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9Z"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    phone: '<path d="M7 3h3l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2Z"/>'
  };

  const icon = (name) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${
      ICONS[name] || ICONS.spark
    }</svg>`;

  /* ---------------- palettes ---------------- */

  const PALETTES = {
    warm: { label: "گرم و دنج", dark: false, bg: "#f6efe4", surface: "#fffaf2", ink: "#241a12", muted: "#6f5b49", accent: "#b4552b", onAccent: "#fff8f0", line: "#e6d8c6" },
    luxe: { label: "لوکس و تیره", dark: true, bg: "#0d0c0e", surface: "#17151c", ink: "#f5eddf", muted: "#a99f92", accent: "#d9b26a", onAccent: "#191307", line: "rgba(255,255,255,.11)" },
    soft: { label: "نرم و روشن", dark: false, bg: "#fbf5f3", surface: "#fffdfc", ink: "#2a1f22", muted: "#7b6a6d", accent: "#b9576f", onAccent: "#ffffff", line: "#ecdfe0" },
    fresh: { label: "تازه و مینیمال", dark: false, bg: "#f4f8f6", surface: "#ffffff", ink: "#10241f", muted: "#5d756e", accent: "#10775f", onAccent: "#ffffff", line: "#dbe8e3" },
    modern: { label: "مدرن و تیره", dark: true, bg: "#07070b", surface: "#101018", ink: "#f2f3f7", muted: "#9a9daa", accent: "#b9f72a", onAccent: "#0a1003", line: "rgba(255,255,255,.10)" },
    night: { label: "شبانه و نئون", dark: true, bg: "#0a0912", surface: "#14121f", ink: "#f0eefb", muted: "#a5a0bd", accent: "#8f7bff", onAccent: "#ffffff", line: "rgba(255,255,255,.10)" }
  };

  /* ---------------- business types ---------------- */

  const TYPES = [
    {
      id: "cafe",
      label: "کافه",
      keys: ["کافه", "کافی", "قهوه", "اسپرسو", "باریستا", "کیک", "دمنوش"],
      palette: "warm",
      name: "کافه نارنج",
      badge: "کافه‌ی تخصصی",
      h1a: "قهوه‌ی تازه،",
      h1b: "حالِ خوب",
      sub: "{name} فضایی دنج برای شروع صبح، گفت‌وگوی عصر و یک فنجان قهوه‌ی دست‌ساز است.",
      cta1: "دیدن منو",
      cta2: "رزرو میز",
      stats: [
        { v: "۷ صبح", l: "شروع روز" },
        { v: "۱۲+", l: "نوشیدنی دست‌ساز" },
        { v: "۴٫۹", l: "امتیاز مشتریان" }
      ],
      features: [
        { icon: "cup", t: "قهوه‌ی تک‌خاستگاه", d: "دانه‌ی تازه، رست هفتگی و عصاره‌گیری دقیق." },
        { icon: "leaf", t: "کیک خانگی", d: "هر روز صبح، با مواد اولیه‌ی ساده و طبیعی." },
        { icon: "clock", t: "فضای آرام", d: "میز کنار پنجره، وای‌فای و موسیقی ملایم." }
      ],
      itemsTitle: "منوی محبوب",
      itemsSub: "چند انتخاب از میان محبوب‌ترین‌های منو",
      items: [
        { n: "اسپرسو دوبل", d: "۱۸ گرم دانه، ۳۰ ثانیه", p: "۸۵٬۰۰۰" },
        { n: "فلت وایت", d: "شیر مخملی، تعادل کامل", p: "۱۱۰٬۰۰۰" },
        { n: "کیک هویج", d: "بادام و دارچین", p: "۹۵٬۰۰۰" },
        { n: "کولد برو", d: "۱۸ ساعت دم‌آوری سرد", p: "۱۲۰٬۰۰۰" }
      ],
      about: "از یک دستگاه کوچک شروع کردیم؛ حالا {name} جایی است که همسایه‌ها برای یک فنجان خوب برمی‌گردند. دانه‌ها را از رستری‌های کوچک می‌گیریم و هر دستور را خودمان تست می‌کنیم.",
      bullets: ["دانه‌ی تازه با رست هفتگی", "شیر گیاهی و گزینه‌ی بدون کافئین", "فضای مناسب کار و گفت‌وگو"],
      quote: { t: "بهترین فلت وایت محله؛ بی‌اغراق.", a: "سارا، مشتری همیشگی" },
      hours: "هر روز ۷:۰۰ تا ۲۳:۰۰",
      addr: "خیابان کریم‌خان، پلاک ۲۴"
    },
    {
      id: "restaurant",
      label: "رستوران",
      keys: ["رستوران", "فست‌فود", "فست فود", "غذا", "ناهار", "شام", "پیتزا", "کباب", "سفارش آنلاین"],
      palette: "warm",
      name: "خانه‌ی سفره",
      badge: "رستوران خانوادگی",
      h1a: "طعمِ خانه،",
      h1b: "روی میز",
      sub: "{name} غذاهای ایرانی و مدیترانه‌ای را با مواد تازه و دستورهای خانوادگی سرو می‌کند.",
      cta1: "دیدن منو",
      cta2: "سفارش آنلاین",
      stats: [
        { v: "۲۵+", l: "غذای روز" },
        { v: "۳۰ دقیقه", l: "ارسال در محدوده" },
        { v: "۱۴۰۰", l: "از سال" }
      ],
      features: [
        { icon: "leaf", t: "مواد تازه‌ی روز", d: "خرید روزانه از بازار و آشپزخانه‌ی باز." },
        { icon: "cup", t: "دستور خانوادگی", d: "همان دستورهایی که نسل به نسل رسیده‌اند." },
        { icon: "clock", t: "سرو سریع", d: "ناهار کاری در کمتر از ۱۵ دقیقه." }
      ],
      itemsTitle: "پیشنهاد سرآشپز",
      itemsSub: "محبوب‌ترین‌های منو در این فصل",
      items: [
        { n: "خورش بادمجان", d: "برنج ایرانی، ماست چکیده", p: "۳۲۰٬۰۰۰" },
        { n: "کباب کوبیده", d: "گوشت تازه، گوجه‌ی کبابی", p: "۳۸۰٬۰۰۰" },
        { n: "پاستا سبزیجات", d: "سس خانگی، پارمزان", p: "۲۹۰٬۰۰۰" },
        { n: "سالاد فصل", d: "روغن زیتون و لیمو", p: "۱۴۰٬۰۰۰" }
      ],
      about: "آشپزخانه‌ی {name} هر روز صبح باز می‌شود و تا آخر شب چیزی از تازگی کم نمی‌آورد. منو کوتاه است، چون ترجیح می‌دهیم هر غذا را درست انجام دهیم.",
      bullets: ["منوی فصلی و کوتاه", "گزینه‌ی گیاهی و بدون گلوتن", "رزرو گروهی و مراسم کوچک"],
      quote: { t: "خورش بادمجانش دقیقاً طعم خانه را دارد.", a: "امیر، مهمان هفتگی" },
      hours: "هر روز ۱۲:۰۰ تا ۲۳:۳۰",
      addr: "بلوار کشاورز، نبش کوچه‌ی هشتم"
    },
    {
      id: "salon",
      label: "سالن زیبایی",
      keys: ["آرایشگاه", "سالن", "زیبایی", "مو", "ناخن", "میکاپ", "رنگ مو", "پوست", "اسکین"],
      palette: "luxe",
      name: "استودیو آوا",
      badge: "سالن زیبایی",
      h1a: "زیبایی،",
      h1b: "با جزئیات",
      sub: "{name} با تیم متخصص مو، پوست و ناخن؛ تجربه‌ای آرام و دقیق برای وقتِ خودت.",
      cta1: "رزرو نوبت",
      cta2: "دیدن خدمات",
      stats: [
        { v: "۸ سال", l: "تجربه‌ی تیم" },
        { v: "۴٫۹", l: "رضایت مشتری" },
        { v: "۶ صندلی", l: "بدون معطلی" }
      ],
      features: [
        { icon: "scissors", t: "کوتاهی تخصصی", d: "بر اساس فرم صورت و جنس مو، نه مدل‌های تکراری." },
        { icon: "spark", t: "رنگ و لایت", d: "محصولات حرفه‌ای با کمترین آسیب به مو." },
        { icon: "heart", t: "مراقبت پوست", d: "فیشیال و پاکسازی با دستگاه‌های به‌روز." }
      ],
      itemsTitle: "خدمات پرطرفدار",
      itemsSub: "قیمت‌ها از پایه شروع می‌شود",
      items: [
        { n: "کوتاهی و براشینگ", d: "مشاوره‌ی فرم صورت", p: "۴۵۰٬۰۰۰" },
        { n: "رنگ و لایت", d: "تکنیک بالیاژ", p: "۱٬۸۰۰٬۰۰۰" },
        { n: "فیشیال تخصصی", d: "پاکسازی و آبرسانی", p: "۹۵۰٬۰۰۰" },
        { n: "مانیکور و پدیکور", d: "با ژل بادوام", p: "۶۲۰٬۰۰۰" }
      ],
      about: "{name} را با این ایده ساختیم که سالن زیبایی باید آرام باشد، نه شلوغ و عجله‌ای. هر نوبت با مشاوره شروع می‌شود و با یک نتیجه‌ی قابل تکرار تمام می‌شود.",
      bullets: ["مشاوره‌ی رایگان پیش از خدمات", "محصولات اورجینال و بهداشتی", "نوبت‌دهی آنلاین و بدون انتظار"],
      quote: { t: "برای اولین بار موهام دقیقاً همون شد که می‌خواستم.", a: "نگار، مشتری" },
      hours: "شنبه تا پنجشنبه، ۱۰:۰۰ تا ۲۰:۰۰",
      addr: "خیابان ولیعصر، برج نگین، طبقه‌ی ۲"
    },
    {
      id: "shop",
      label: "فروشگاه",
      keys: ["فروشگاه", "بوتیک", "لباس", "پوشاک", "اکسسوری", "کیف", "کفش", "خرید", "محصول"],
      palette: "soft",
      name: "بوتیک ماه",
      badge: "کالکشن فصل",
      h1a: "انتخاب‌های کم،",
      h1b: "اما درست",
      sub: "{name} کالکشنی محدود و باکیفیت از لباس و اکسسوری؛ برای کسانی که دنبال تکرار نبودن‌اند.",
      cta1: "دیدن کالکشن",
      cta2: "مشاوره‌ی استایل",
      stats: [
        { v: "۱۲۰+", l: "قطعه در کالکشن" },
        { v: "۴۸ ساعت", l: "ارسال سریع" },
        { v: "۷ روز", l: "مهلت تعویض" }
      ],
      features: [
        { icon: "bag", t: "کالکشن محدود", d: "از هر قطعه تعداد کمی موجود است." },
        { icon: "tag", t: "قیمت شفاف", d: "بدون تخفیف‌های الکی و قیمت‌های پنهان." },
        { icon: "spark", t: "مشاوره‌ی استایل", d: "ترکیب‌بندی رایگان روی واتساپ." }
      ],
      itemsTitle: "تازه‌های کالکشن",
      itemsSub: "چند قطعه از مجموعه‌ی این هفته",
      items: [
        { n: "کت پشمی", d: "برش اورسایز، ۳ رنگ", p: "۲٬۴۰۰٬۰۰۰" },
        { n: "پیراهن ابریشمی", d: "طرح اختصاصی", p: "۱٬۶۵۰٬۰۰۰" },
        { n: "کیف چرم دست‌دوز", d: "تولید محدود", p: "۳٬۲۰۰٬۰۰۰" },
        { n: "شال نخی", d: "۶ رنگ ملایم", p: "۴۸۰٬۰۰۰" }
      ],
      about: "{name} با یک قفسه شروع شد. حالا هم همان اصل را داریم: کمتر بخر، بهتر بخر. هر قطعه را قبل از اضافه‌شدن به کالکشن خودمان استفاده می‌کنیم.",
      bullets: ["کیفیت پارچه و دوخت بررسی‌شده", "بسته‌بندی هدیه‌ای", "تعویض بدون دردسر تا ۷ روز"],
      quote: { t: "کیفیت پارچه‌ها واقعاً بالاتر از قیمتش بود.", a: "مینا، مشتری" },
      hours: "هر روز ۱۱:۰۰ تا ۲۱:۰۰",
      addr: "خیابان شریعتی، پلاک ۱۱۰"
    },
    {
      id: "clinic",
      label: "کلینیک",
      keys: ["کلینیک", "دندان", "پزشک", "درمان", "سلامت", "مطب", "فیزیوتراپی", "پوست", "تزریق"],
      palette: "fresh",
      name: "کلینیک آرام",
      badge: "مرکز درمانی",
      h1a: "درمان دقیق،",
      h1b: "بدون استرس",
      sub: "{name} با تیم تخصصی و تجهیزات به‌روز؛ مراقبتی که با توضیح و آرامش همراه است.",
      cta1: "رزرو نوبت",
      cta2: "دیدن خدمات",
      stats: [
        { v: "۱۲+", l: "متخصص" },
        { v: "۹۸٪", l: "رضایت بیماران" },
        { v: "۱۵ سال", l: "سابقه" }
      ],
      features: [
        { icon: "shield", t: "استانداردهای بهداشتی", d: "استریل کامل و پایش روزانه‌ی تجهیزات." },
        { icon: "clock", t: "نوبت بدون معطلی", d: "زمان‌بندی دقیق و اطلاع‌رسانی پیامکی." },
        { icon: "heart", t: "توضیح کامل درمان", d: "پیش از هر اقدام، گزینه‌ها را می‌شنوی." }
      ],
      itemsTitle: "خدمات کلینیک",
      itemsSub: "بر اساس نیاز، برنامه‌ی درمانی اختصاصی",
      items: [
        { n: "معاینه و مشاوره", d: "بررسی کامل و طرح درمان", p: "۳۵۰٬۰۰۰" },
        { n: "دندان‌پزشکی", d: "ترمیم و جرم‌گیری", p: "از ۸۰۰٬۰۰۰" },
        { n: "فیزیوتراپی", d: "جلسه‌ی ۴۵ دقیقه‌ای", p: "۵۵۰٬۰۰۰" },
        { n: "مراقبت پوست", d: "درمان‌های غیرتهاجمی", p: "از ۱٬۲۰۰٬۰۰۰" }
      ],
      about: "{name} تصمیم گرفت وقت بیشتری برای هر بیمار بگذارد. به همین دلیل تعداد نوبت‌های روزانه محدود است و هر مراجعه با یک توضیح روشن تمام می‌شود.",
      bullets: ["تیم چندتخصصی زیر یک سقف", "پرونده‌ی الکترونیک و پیگیری", "پارکینگ و دسترسی آسان"],
      quote: { t: "همه‌چیز را قبل از درمان کامل توضیح دادند.", a: "رضا، مراجع" },
      hours: "شنبه تا چهارشنبه، ۹:۰۰ تا ۱۹:۰۰",
      addr: "میدان ونک، خیابان گاندی، پلاک ۱۲"
    },
    {
      id: "academy",
      label: "آموزشگاه",
      keys: ["آموزش", "آموزشگاه", "کلاس", "دوره", "مدرسه", "تدریس", "زبان", "کنکور", "کارگاه"],
      palette: "fresh",
      name: "آکادمی رشد",
      badge: "دوره‌های تخصصی",
      h1a: "یادگیری،",
      h1b: "قدم‌به‌قدم",
      sub: "{name} دوره‌های کوتاه و کاربردی با تمرین واقعی؛ برای مهارتی که همین امروز به کار بیاید.",
      cta1: "دیدن دوره‌ها",
      cta2: "مشاوره‌ی رایگان",
      stats: [
        { v: "۲۴", l: "دوره‌ی فعال" },
        { v: "۳٬۲۰۰", l: "دانش‌آموخته" },
        { v: "۹۴٪", l: "تکمیل دوره" }
      ],
      features: [
        { icon: "book", t: "تمرین محور", d: "هر جلسه یک خروجی واقعی دارد، نه فقط جزوه." },
        { icon: "chart", t: "مسیر مشخص", d: "پیشرفت هر هفته اندازه‌گیری می‌شود." },
        { icon: "spark", t: "مدرس حرفه‌ای", d: "افرادی که خودشان در همان حوزه کار می‌کنند." }
      ],
      itemsTitle: "دوره‌های محبوب",
      itemsSub: "ظرفیت هر گروه محدود است",
      items: [
        { n: "طراحی وب", d: "۱۲ جلسه، پروژه‌ی واقعی", p: "۴٬۸۰۰٬۰۰۰" },
        { n: "مکالمه‌ی انگلیسی", d: "۸ هفته، گروه‌های ۶ نفره", p: "۳٬۲۰۰٬۰۰۰" },
        { n: "دیجیتال مارکتینگ", d: "۱۰ جلسه + کارآموزی", p: "۵٬۵۰۰٬۰۰۰" },
        { n: "مهارت‌های نرم", d: "۴ کارگاه تعاملی", p: "۱٬۹۰۰٬۰۰۰" }
      ],
      about: "{name} با این باور ساخته شد که آموزش باید به خروجی برسد. هر دوره با یک پروژه‌ی کوچک شروع می‌شود و با یک نمونه‌کار قابل ارائه تمام می‌شود.",
      bullets: ["گروه‌های کوچک و بازخورد فردی", "دسترسی به جلسات ضبط‌شده", "معرفی به فرصت‌های شغلی"],
      quote: { t: "بعد از دوره، اولین پروژه‌ی فریلنسی‌ام را گرفتم.", a: "پویا، دانش‌آموخته" },
      hours: "شنبه تا پنجشنبه، ۹:۰۰ تا ۲۱:۰۰",
      addr: "خیابان انقلاب، ساختمان آفتاب، طبقه‌ی ۳"
    },
    {
      id: "agency",
      label: "آژانس دیجیتال",
      keys: ["آژانس", "استارتاپ", "شرکت", "تبلیغات", "مارکتینگ", "برندینگ", "دیجیتال", "نرم‌افزار", "طراحی سایت", "اپلیکیشن"],
      palette: "modern",
      name: "استودیو فردا",
      badge: "استودیو دیجیتال",
      h1a: "ایده‌ات را",
      h1b: "به محصول برسان",
      sub: "{name} برند، وب‌سایت و محصول دیجیتال می‌سازد؛ با تیمی کوچک، تمرکز بالا و تحویل شفاف.",
      cta1: "شروع پروژه",
      cta2: "دیدن نمونه‌کار",
      stats: [
        { v: "۶۰+", l: "پروژه‌ی تحویل‌شده" },
        { v: "۹", l: "متخصص" },
        { v: "۴ هفته", l: "میانگین تحویل" }
      ],
      features: [
        { icon: "spark", t: "برندینگ و هویت", d: "از نام و لوگو تا لحن و سیستم بصری." },
        { icon: "chart", t: "محصول و رشد", d: "وب و اپ با تمرکز بر تبدیل و نگهداری." },
        { icon: "shield", t: "کد تمیز", d: "کدی که سال بعد هم قابل توسعه باشد." }
      ],
      itemsTitle: "خدمات استودیو",
      itemsSub: "بسته‌های پروژه‌ای با محدوده‌ی روشن",
      items: [
        { n: "هویت برند", d: "لوگو، رنگ، تایپوگرافی", p: "از ۱۸٬۰۰۰٬۰۰۰" },
        { n: "وب‌سایت شرکتی", d: "طراحی اختصاصی، ۶ صفحه", p: "از ۴۵٬۰۰۰٬۰۰۰" },
        { n: "اپلیکیشن وب", d: "داشبورد و API", p: "از ۹۰٬۰۰۰٬۰۰۰" },
        { n: "مشاوره‌ی محصول", d: "جلسه‌ی ۹۰ دقیقه‌ای", p: "۴٬۵۰۰٬۰۰۰" }
      ],
      about: "{name} یک تیم کوچک است که پروژه‌های محدود می‌گیرد. باور داریم کیفیت از تمرکز می‌آید، نه از تعداد پروژه‌های همزمان. هر پروژه یک مسئول مستقیم دارد.",
      bullets: ["محدوده و زمان‌بندی مکتوب", "تحویل هفتگی و دموی زنده", "پشتیبانی سه‌ماهه پس از تحویل"],
      quote: { t: "از جلسه‌ی اول مشخص بود چه چیزی تحویل می‌گیریم.", a: "کیان، بنیان‌گذار استارتاپ" },
      hours: "شنبه تا چهارشنبه، ۱۰:۰۰ تا ۱۸:۰۰",
      addr: "خیابان جردن، کوچه‌ی ناهید، پلاک ۷"
    },
    {
      id: "gym",
      label: "باشگاه",
      keys: ["باشگاه", "ورزش", "فیتنس", "بدنسازی", "تمرین", "کراسفیت", "یوگا", "پیلاتس", "مربی"],
      palette: "modern",
      name: "باشگاه توان",
      badge: "باشگاه تخصصی",
      h1a: "بدنی که",
      h1b: "می‌سازیش",
      sub: "{name} با برنامه‌ی تمرینی اختصاصی و مربی همراه؛ پیشرفت قابل اندازه‌گیری، بدون آسیب.",
      cta1: "شروع تمرین",
      cta2: "دیدن برنامه‌ها",
      stats: [
        { v: "۲۴/۷", l: "دسترسی" },
        { v: "۱۴", l: "مربی حرفه‌ای" },
        { v: "۳۰۰+", l: "عضو فعال" }
      ],
      features: [
        { icon: "dumbbell", t: "برنامه‌ی اختصاصی", d: "بر اساس سطح، هدف و زمان آزاد تو." },
        { icon: "heart", t: "پایش پیشرفت", d: "اندازه‌گیری ماهانه و اصلاح برنامه." },
        { icon: "shield", t: "تمرین ایمن", d: "گرم‌کردن و فرم صحیح، از جلسه‌ی اول." }
      ],
      itemsTitle: "برنامه‌ها",
      itemsSub: "عضویت ماهانه و بدون قرارداد بلندمدت",
      items: [
        { n: "اشتراک آزاد", d: "دسترسی کامل به سالن", p: "۱٬۸۰۰٬۰۰۰" },
        { n: "تمرین با مربی", d: "۸ جلسه‌ی خصوصی", p: "۵٬۶۰۰٬۰۰۰" },
        { n: "کلاس گروهی", d: "هفته‌ای ۳ جلسه", p: "۲٬۴۰۰٬۰۰۰" },
        { n: "برنامه‌ی آنلاین", d: "تمرین + پیگیری", p: "۱٬۲۰۰٬۰۰۰" }
      ],
      about: "{name} را مربی‌هایی ساختند که از تمرینِ درست خسته نشده‌اند. اینجا کسی رها نمی‌شود؛ برنامه داری، پیشرفتت ثبت می‌شود و هر ماه بازبینی می‌شود.",
      bullets: ["تجهیزات به‌روز و فضای کافی", "کلاس‌های گروهی کوچک", "مشاوره‌ی تغذیه‌ی پایه"],
      quote: { t: "بعد از سه ماه، اولین بار بود که برنامه‌ام را کامل انجام دادم.", a: "حسین، عضو باشگاه" },
      hours: "شنبه تا جمعه، ۶:۰۰ تا ۲۳:۰۰",
      addr: "سعادت‌آباد، بلوار دریا، پلاک ۴۵"
    },
    {
      id: "estate",
      label: "مشاور املاک",
      keys: ["املاک", "مشاور املاک", "خانه", "آپارتمان", "اجاره", "خرید خانه", "مسکن", "برج"],
      palette: "luxe",
      name: "املاک دیدار",
      badge: "مشاور املاک",
      h1a: "خانه‌ای که",
      h1b: "دنبالش بودی",
      sub: "{name} با فایل‌های بررسی‌شده و مشاوره‌ی صادقانه؛ بدون بازدیدهای بی‌نتیجه.",
      cta1: "دیدن فایل‌ها",
      cta2: "مشاوره‌ی رایگان",
      stats: [
        { v: "۴۵۰+", l: "فایل فعال" },
        { v: "۱۲ سال", l: "سابقه" },
        { v: "۳ روز", l: "میانگین معامله" }
      ],
      features: [
        { icon: "home", t: "فایل بررسی‌شده", d: "سند و شرایط هر ملک قبل از بازدید کنترل می‌شود." },
        { icon: "key", t: "همراهی تا قرارداد", d: "از بازدید تا تنظیم سند، کنارت هستیم." },
        { icon: "shield", t: "مشاوره‌ی صادقانه", d: "اگر ملک مناسب نباشد، می‌گوییم." }
      ],
      itemsTitle: "فایل‌های منتخب",
      itemsSub: "نمونه‌ای از فایل‌های این هفته",
      items: [
        { n: "آپارتمان ۹۵ متری", d: "۲ خواب، نور عالی", p: "اجاره ۲۵ میلیون" },
        { n: "واحد ۱۴۰ متری", d: "کلیدنخورده، برج", p: "۱۲٫۵ میلیارد" },
        { n: "دفتر ۸۰ متری", d: "موقعیت اداری", p: "اجاره ۴۰ میلیون" },
        { n: "ویلا حومه", d: "۲۵۰ متر زمین", p: "۹ میلیارد" }
      ],
      about: "{name} روی فایل‌هایی کار می‌کند که خودمان دیده‌ایم. تعداد فایل‌ها کمتر از بقیه است، اما هر بازدید با احتمال واقعی انجام می‌شود.",
      bullets: ["بازدید هماهنگ و بدون اتلاف وقت", "بررسی سند و پایان‌کار", "مشاوره‌ی قیمت‌گذاری رایگان"],
      quote: { t: "سه بازدید کافی بود؛ همان اول خانه‌ی درست را نشان داد.", a: "فرزانه، خریدار" },
      hours: "شنبه تا پنجشنبه، ۱۰:۰۰ تا ۲۰:۰۰",
      addr: "بلوار فردوس، نبش خیابان هفتم"
    }
  ];

  const CITIES = [
    "تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "کرج", "رشت", "اهواز", "قم", "کیش",
    "یزد", "کرمان", "کرمانشاه", "بندرعباس", "بندر عباس", "ساری", "ارومیه", "زنجان",
    "همدان", "قزوین", "بوشهر", "سنندج", "گرگان", "کاشان", "شهرکرد", "بیرجند",
    "زاهدان", "سمنان", "اردبیل", "بجنورد", "ایلام", "یاسوج", "بندر انزلی", "انزلی",
    "چالوس", "نوشهر", "بابلسر", "رامسر", "قشم", "نجف‌آباد", "خمینی‌شهر"
  ];

  const TONE_RULES = [
    { palette: "luxe", words: ["لوکس", "لاکچری", "گران", "شیک", "طلا", "مجلل"] },
    { palette: "night", words: ["شبانه", "نئون", "دارک", "تیره", "شب"] },
    { palette: "modern", words: ["مدرن", "تکنولوژی", "استارتاپ", "دیجیتال", "مینیمال تیره"] },
    { palette: "soft", words: ["دخترانه", "عاشقانه", "صورتی", "نرم", "لطیف"] },
    { palette: "fresh", words: ["تمیز", "روشن", "سالم", "طبیعی", "مینیمال"] },
    { palette: "warm", words: ["دنج", "گرم", "خانوادگی", "سنتی", "صمیمی"] }
  ];

  const normalize = (text) =>
    String(text)
      .replace(/[ي]/g, "ی")
      .replace(/[ك]/g, "ک")
      .replace(/\u200c/g, " ")
      .toLowerCase();

  /* ---------------- the "brain" ---------------- */

  function analyze(raw, overrides = {}) {
    const text = String(raw || "").trim();
    const flat = normalize(text);

    let best = null;
    let bestScore = 0;

    for (const type of TYPES) {
      let score = 0;
      for (const key of type.keys) {
        if (flat.includes(normalize(key))) score += key.length > 3 ? 2 : 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = type;
      }
    }

    const forcedType = TYPES.find((t) => t.id === overrides.type);
    const type = forcedType || best || TYPES.find((t) => t.id === "agency");

    let palette = type.palette;
    for (const rule of TONE_RULES) {
      if (rule.words.some((w) => flat.includes(normalize(w)))) {
        palette = rule.palette;
        break;
      }
    }
    if (PALETTES[overrides.palette]) palette = overrides.palette;

    const forcedCity = String(overrides.city || "").trim().slice(0, 24);
    const detectedCity = CITIES.find((c) => flat.includes(normalize(c)));
    const city = forcedCity || detectedCity || "تهران";

    let name = "";
    const quoted = text.match(/[«"“'‘]([^»"”'’]{2,30})[»"”'’]/);
    if (quoted) name = quoted[1].trim();

    if (!name) {
      const named = text.match(/(?:به\s*اسم|به\s*نام|اسمش|نامش|برندم|برند)\s*[:\s]*([^\n،.,؛;]{2,32})/);
      if (named) name = named[1].trim();
    }

    name = name
      .replace(/\s+(?:در|با|برای|که|از)\s+.*$/u, "")
      .replace(/\s+(?:می‌?خواهم|می‌?خوام|هست|است|دارم|داشته\s*باشم)$/u, "")
      .replace(/[،.,؛;:!?]+$/u, "")
      .trim()
      .slice(0, 30);

    if (name.length < 2 || /^(?:یک|یه|سایت|وب\s*سایت)$/u.test(name)) name = type.name;

    const words = text.split(/\s+/).filter(Boolean).length;

    return {
      type,
      palette: PALETTES[palette],
      paletteKey: palette,
      name,
      city,
      words,
      text,
      detected: {
        type: best ? best.id : null,
        city: detectedCity || null
      }
    };
  }

  /* ---------------- the generated website ---------------- */

  function buildSite(p) {
    const pal = p.palette;
    const name = p.name;
    const t = p.type;
    const cleanName = name.replace(/[«»"“”'’]/g, " ").trim();
    const nameParts = cleanName.split(/\s+/).filter((part) => part.length > 1);
    const brandInitial = [...(nameParts[nameParts.length - 1] || cleanName || "A")][0] || "A";
    const fill = (value) => String(value).replace(/\{name\}/g, name);

    const itemCards = t.items
      .map(
        (item) => `
        <article class="item reveal">
          <h3>${esc(item.n)}</h3>
          <p>${esc(item.d)}</p>
          <div class="price">${esc(item.p)} <span>تومان</span></div>
        </article>`
      )
      .join("");

    const featureCards = t.features
      .map(
        (f) => `
        <article class="card reveal">
          ${icon(f.icon)}
          <h3>${esc(f.t)}</h3>
          <p>${esc(f.d)}</p>
        </article>`
      )
      .join("");

    const stats = t.stats
      .map((s) => `<div><b>${esc(s.v)}</b><span>${esc(s.l)}</span></div>`)
      .join("");

    const bullets = t.bullets
      .map(
        (b) =>
          `<li><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>${esc(
            b
          )}</li>`
      )
      .join("");

    const address = `${p.city}، ${t.addr}`;
    const phone = "۰۲۱ ۰۰۰ ۰۰ ۰۳۰";
    const tel = "+982100000030";

    const faqItems = [
      {
        q: `چطور می‌توانم ${t.cta2} را انجام دهم؟`,
        a: `کافی است با شماره‌ی ${phone} تماس بگیرید یا به ${address} مراجعه کنید. تیم ${name} در ${t.hours} پاسخگوی شماست.`
      },
      {
        q: "ساعت کاری شما چیست؟",
        a: `${t.hours}؛ پیش از مراجعه می‌توانید برای اطمینان تماس بگیرید.`
      },
      {
        q: "آدرس مجموعه کجاست؟",
        a: `${address}. دسترسی و پارکینگ نیز در نزدیکی مجموعه فراهم است.`
      },
      {
        q: "چرا این مجموعه را انتخاب کنم؟",
        a: `${t.bullets.join("، ")}.`
      }
    ];

    const faq = faqItems
      .map(
        (item, index) => `
        <details${index === 0 ? " open" : ""}>
          <summary>${esc(item.q)}</summary>
          <p>${esc(fill(item.a))}</p>
        </details>`
      )
      .join("");

    const nav = `<nav class="nav" id="site-nav" aria-label="منوی سایت">
        <a href="#items">${esc(t.itemsTitle)}</a>
        <a href="#about">درباره</a>
        <a href="#faq">سوالات</a>
        <a href="#contact">تماس</a>
      </nav>`;

    const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${pal.bg}"/><rect x="19" y="19" width="26" height="26" rx="6" transform="rotate(45 32 32)" fill="none" stroke="${pal.accent}" stroke-width="3"/><text x="32" y="42" text-anchor="middle" font-family="Tahoma" font-size="22" font-weight="bold" fill="${pal.accent}">${brandInitial}</text></svg>`;
    const favicon = `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`;

    const schema = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: name,
      description: fill(t.sub),
      address: {
        "@type": "PostalAddress",
        addressLocality: p.city,
        streetAddress: t.addr,
        addressCountry: "IR"
      },
      telephone: tel,
      areaServed: p.city,
      priceRange: "$$"
    };
    const schemaJson = JSON.stringify(schema).replace(/</g, "\\u003c");

    const css = `
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Vazirmatn","IRANSansX","Segoe UI",Tahoma,sans-serif;line-height:1.75;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
h1,h2,h3,p,ul,blockquote,figure{margin:0}
ul{padding:0;list-style:none}
summary{list-style:none}
summary::-webkit-details-marker{display:none}
:root{
  --bg:${pal.bg};--surface:${pal.surface};--ink:${pal.ink};--muted:${pal.muted};
  --accent:${pal.accent};--on-accent:${pal.onAccent};--line:${pal.line};
  --wrap:min(1080px,calc(100% - 40px));
  --header-h:70px;
}
.wrap{width:var(--wrap);margin-inline:auto}
.skip-link{position:fixed;inset-inline-start:16px;top:-64px;z-index:200;padding:10px 16px;border-radius:0 0 12px 12px;background:var(--accent);color:var(--on-accent);font-size:13px;font-weight:700;transition:top .2s ease}
.skip-link:focus{top:0}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
::selection{background:var(--accent);color:var(--on-accent)}
.top{position:sticky;top:0;z-index:30;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.top-in{position:relative;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:var(--header-h)}
.brand{display:flex;align-items:center;gap:10px;min-width:0;font-size:17px;font-weight:800;white-space:nowrap}
.brand-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.brand-mark{display:grid;width:32px;height:32px;flex:none;place-items:center;border-radius:10px;background:var(--accent);color:var(--on-accent);font-size:14px;font-weight:800}
.nav{display:flex;gap:20px;font-size:13px;color:var(--muted)}
.nav a{padding:4px 0;transition:color .2s ease}
.nav a:hover{color:var(--ink)}
.top-actions{display:flex;align-items:center;gap:8px}
.menu-btn{display:none;width:38px;height:38px;padding:0;border:1px solid var(--line);border-radius:11px;background:transparent;color:var(--ink);cursor:pointer;place-items:center}
.menu-btn span{display:block;width:16px;height:1.6px;margin:2.5px auto;border-radius:2px;background:currentColor;transition:transform .2s ease,opacity .2s ease}
.menu-btn[aria-expanded="true"] span:nth-child(1){transform:translateY(4.1px) rotate(45deg)}
.menu-btn[aria-expanded="true"] span:nth-child(2){opacity:0}
.menu-btn[aria-expanded="true"] span:nth-child(3){transform:translateY(-4.1px) rotate(-45deg)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 22px;border:1px solid transparent;border-radius:999px;background:var(--accent);color:var(--on-accent);font-size:13.5px;font-weight:700;transition:transform .2s ease,opacity .2s ease}
.btn:hover{transform:translateY(-1px);opacity:.92}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line)}
.btn.sm{padding:9px 16px;font-size:12.5px}
.hero{position:relative;overflow:hidden;padding:clamp(48px,7vw,84px) 0 clamp(36px,5vw,60px)}
.hero::before{content:"";position:absolute;inset:-30% -10% auto;height:70%;background:radial-gradient(45% 55% at 25% 30%,color-mix(in srgb,var(--accent) 22%,transparent),transparent 70%),radial-gradient(40% 50% at 85% 10%,color-mix(in srgb,var(--accent) 12%,transparent),transparent 72%);pointer-events:none}
.hero-grid{position:relative;display:grid;grid-template-columns:1.08fr .92fr;gap:clamp(24px,4vw,52px);align-items:center}
.hero-copy{min-width:0}
.badge{display:inline-flex;align-items:center;gap:8px;padding:6px 13px;border:1px solid var(--line);border-radius:999px;background:color-mix(in srgb,var(--surface) 70%,transparent);color:var(--muted);font-size:12px}
.badge i{width:6px;height:6px;border-radius:50%;background:var(--accent)}
h1{margin:18px 0 16px;font-size:clamp(2rem,4.6vw,3.5rem);font-weight:800;line-height:1.22}
h1 em{font-style:normal;color:var(--accent)}
.lead{max-width:52ch;color:var(--muted);font-size:clamp(.95rem,1.5vw,1.05rem)}
.hero-cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:38px;padding-top:24px;border-top:1px solid var(--line)}
.stats b{display:block;font-size:clamp(1.1rem,2vw,1.4rem);font-weight:800}
.stats span{display:block;margin-top:2px;color:var(--muted);font-size:11.5px}
.art{position:relative;display:grid;aspect-ratio:4/5;place-items:center;overflow:hidden;border:1px solid var(--line);border-radius:28px;background:linear-gradient(160deg,color-mix(in srgb,var(--accent) 26%,var(--surface)),var(--surface) 60%,var(--bg))}
.art::before,.art::after{content:"";position:absolute;border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);border-radius:50%}
.art::before{top:-14%;inset-inline-start:-16%;width:78%;aspect-ratio:1}
.art::after{bottom:-10%;inset-inline-end:-12%;width:56%;aspect-ratio:1;border-width:2px}
.art-mark{position:relative;z-index:1;font-size:clamp(2.4rem,5vw,3.6rem);font-weight:800;letter-spacing:-.02em}
.art-tag{position:absolute;bottom:18px;inset-inline-start:18px;z-index:2;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid var(--line);border-radius:999px;background:color-mix(in srgb,var(--bg) 72%,transparent);font-size:11.5px;backdrop-filter:blur(8px)}
.art-tag i{width:6px;height:6px;border-radius:50%;background:var(--accent)}
.sec{padding:clamp(40px,6vw,66px) 0;border-top:1px solid var(--line)}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap;margin-bottom:26px}
.sec-head h2{font-size:clamp(1.4rem,2.8vw,2rem);font-weight:800}
.sec-head p{margin-top:4px;color:var(--muted);font-size:13px}
.kicker{display:block;margin-bottom:6px;color:var(--accent);font-size:11.5px;font-weight:700;letter-spacing:.04em}
.grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.card{position:relative;padding:20px;border:1px solid var(--line);border-radius:18px;background:var(--surface);transition:transform .25s ease,border-color .25s ease}
.card:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--accent) 45%,var(--line))}
.card svg{width:22px;height:22px;color:var(--accent)}
.card h3{margin:12px 0 6px;font-size:15px;font-weight:700}
.card p{color:var(--muted);font-size:12.5px;line-height:1.8}
.item{display:flex;flex-direction:column;gap:8px;padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
.item h3{font-size:14px;font-weight:700}
.item p{color:var(--muted);font-size:12px}
.item .price{margin-top:auto;padding-top:10px;border-top:1px dashed var(--line);color:var(--accent);font-size:12.5px;font-weight:700}
.item .price span{color:var(--muted);font-weight:400}
.about{display:grid;grid-template-columns:.9fr 1.1fr;gap:clamp(22px,4vw,48px);align-items:center}
.about-art{display:grid;aspect-ratio:5/4;place-items:center;border:1px solid var(--line);border-radius:24px;background:radial-gradient(70% 70% at 30% 20%,color-mix(in srgb,var(--accent) 30%,transparent),transparent 70%),linear-gradient(150deg,var(--surface),var(--bg))}
.about-art span{color:color-mix(in srgb,var(--accent) 80%,var(--ink));font-size:clamp(2rem,4vw,3rem);font-weight:800}
.about h2{margin-bottom:12px;font-size:clamp(1.4rem,2.6vw,1.9rem);font-weight:800}
.about p{color:var(--muted);font-size:13.5px}
.checks{display:grid;gap:9px;margin-top:18px}
.checks li{display:flex;align-items:center;gap:9px;font-size:13px}
.checks svg{width:16px;height:16px;flex:none;color:var(--accent)}
.quote-sec{padding:clamp(36px,5vw,60px) 0;border-top:1px solid var(--line)}
blockquote{max-width:760px;margin-inline:auto;font-size:clamp(1.05rem,2.2vw,1.5rem);font-weight:600;line-height:1.7;text-align:center}
blockquote footer{margin-top:14px;color:var(--muted);font-size:12px;font-weight:400}
.faq{display:grid;max-width:820px;gap:10px}
.faq details{padding:0 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
.faq summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 0;font-size:14px;font-weight:700;cursor:pointer}
.faq summary::after{content:"+";color:var(--accent);font-size:19px;font-weight:400;line-height:1}
.faq details[open] summary::after{content:"−"}
.faq p{padding:0 0 16px;color:var(--muted);font-size:13px}
.contact{padding-bottom:clamp(44px,6vw,72px)}
.contact-card{display:grid;grid-template-columns:1.1fr .9fr;gap:28px;padding:clamp(22px,4vw,40px);border:1px solid var(--line);border-radius:24px;background:linear-gradient(150deg,color-mix(in srgb,var(--accent) 14%,var(--surface)),var(--surface) 65%)}
.contact-card h2{font-size:clamp(1.3rem,2.6vw,1.8rem);font-weight:800}
.contact-card > div > p{margin-top:8px;color:var(--muted);font-size:13px}
.info{display:grid;gap:12px;align-content:start}
.info li{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:12.5px}
.info svg{width:17px;height:17px;flex:none;color:var(--accent)}
.info b{color:var(--ink);font-weight:600}
.foot{padding:22px 0;border-top:1px solid var(--line)}
.foot-in{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;color:var(--muted);font-size:12px}
.demo-note{display:block;margin-top:3px;color:color-mix(in srgb,var(--muted) 80%,transparent);font-size:10.5px}
section[id]{scroll-margin-top:calc(var(--header-h) + 16px)}
.reveal{opacity:1}
.js .reveal{opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .6s ease}
.js .reveal.in{opacity:1;transform:none}
@supports not (color: color-mix(in srgb, red 50%, blue)){
  .top{background:var(--bg)}
  .hero::before{display:none}
  .badge{background:var(--surface)}
  .art{background:linear-gradient(160deg,var(--surface),var(--bg))}
  .art-tag{background:var(--bg)}
  .card:hover{border-color:var(--accent)}
  .about-art{background:linear-gradient(150deg,var(--surface),var(--bg))}
  .contact-card{background:var(--surface)}
}
@media (max-width:780px){
  .hero-grid,.about,.contact-card{grid-template-columns:1fr}
  .art{order:-1;aspect-ratio:16/10;max-height:320px}
  .grid4{grid-template-columns:repeat(2,minmax(0,1fr))}
  .about-art{max-height:300px}
}
@media (max-width:680px){
  .nav{display:none}
  .nav.open{display:flex;position:absolute;top:calc(100% + 8px);inset-inline:0;z-index:40;flex-direction:column;align-items:stretch;gap:2px;padding:8px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 24px 60px rgba(0,0,0,.35)}
  .nav a{padding:11px 12px;border-radius:10px;font-size:13.5px}
  .nav a:hover{background:color-mix(in srgb,var(--accent) 10%,transparent)}
  .menu-btn{display:grid}
  .top-cta{display:none}
  .grid3{grid-template-columns:1fr}
  .stats{gap:8px}
  .sec-head{flex-direction:column;align-items:flex-start}
  .hero-cta .btn{flex:1 1 auto}
}
@media (max-width:430px){
  .grid4{grid-template-columns:1fr}
  .hero-cta .btn{width:100%;flex:none}
  .stats{grid-template-columns:1fr;gap:10px}
  .stats > div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding-bottom:8px;border-bottom:1px dashed var(--line)}
  .foot-in{justify-content:center;text-align:center}
}
@media (prefers-reduced-motion:reduce){
  .reveal,.js .reveal{opacity:1;transform:none;transition:none}
  html{scroll-behavior:auto}
  .btn,.card,.menu-btn span{transition:none}
}
`;

    return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="${pal.bg}">
<meta name="color-scheme" content="${pal.dark ? "dark" : "light"}">
<meta name="description" content="${esc(fill(t.sub))}">
<meta property="og:title" content="${esc(name)} | ${esc(t.label)}">
<meta property="og:description" content="${esc(fill(t.sub))}">
<meta property="og:type" content="website">
<meta property="og:locale" content="fa_IR">
<meta name="generator" content="AMORA Site Builder — offline demo">
<title>${esc(name)} | ${esc(t.label)}</title>
<link rel="icon" href="${favicon}">
<script>document.documentElement.classList.add("js");</script>
<style>${css}</style>
<script type="application/ld+json">${schemaJson}</script>
</head>
<body>
<a class="skip-link" href="#top">پرش به محتوای اصلی</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="#top"><span class="brand-mark" aria-hidden="true">${esc(brandInitial)}</span><span class="brand-name">${esc(name)}</span></a>
    ${nav}
    <div class="top-actions">
      <a class="btn sm top-cta" href="#contact">${esc(t.cta1)}</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="باز کردن منو">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>

<main id="top">
  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <span class="badge"><i></i>${esc(t.badge)} · ${esc(p.city)}</span>
        <h1 id="hero-title">${esc(t.h1a)}<br><em>${esc(t.h1b)}</em></h1>
        <p class="lead">${esc(fill(t.sub))}</p>
        <div class="hero-cta">
          <a class="btn" href="#items">${esc(t.cta1)}</a>
          <a class="btn ghost" href="#contact">${esc(t.cta2)}</a>
        </div>
        <div class="stats">${stats}</div>
      </div>
      <div class="art" aria-hidden="true">
        <span class="art-mark">${esc(brandInitial)}</span>
        <span class="art-tag"><i></i>${esc(t.hours.split("،")[0])}</span>
      </div>
    </div>
  </section>

  <section class="sec" id="items" aria-labelledby="items-title">
    <div class="wrap">
      <div class="sec-head">
        <div><span class="kicker">${esc(p.city)}</span><h2 id="items-title">${esc(t.itemsTitle)}</h2><p>${esc(t.itemsSub)}</p></div>
        <a class="btn ghost sm" href="#contact">${esc(t.cta2)}</a>
      </div>
      <div class="grid4">${itemCards}</div>
    </div>
  </section>

  <section class="sec" id="features" aria-labelledby="features-title">
    <div class="wrap">
      <div class="sec-head"><div><span class="kicker">چرا ما</span><h2 id="features-title">${esc(name)} چه فرقی دارد؟</h2></div></div>
      <div class="grid3">${featureCards}</div>
    </div>
  </section>

  <section class="sec" id="about" aria-labelledby="about-title">
    <div class="wrap about">
      <div class="about-art" aria-hidden="true"><span>${esc(brandInitial)}</span></div>
      <div>
        <span class="kicker">درباره‌ی ما</span>
        <h2 id="about-title">داستان ${esc(name)}</h2>
        <p>${esc(fill(t.about))}</p>
        <ul class="checks">${bullets}</ul>
      </div>
    </div>
  </section>

  <section class="quote-sec" aria-label="نظر مشتری">
    <div class="wrap">
      <blockquote>«${esc(t.quote.t)}»<footer>${esc(t.quote.a)}</footer></blockquote>
    </div>
  </section>

  <section class="sec" id="faq" aria-labelledby="faq-title">
    <div class="wrap">
      <div class="sec-head"><div><span class="kicker">پاسخ‌های سریع</span><h2 id="faq-title">سوالات متداول</h2><p>چند پرسش پرتکرار درباره‌ی ${esc(name)}</p></div></div>
      <div class="faq">${faq}</div>
    </div>
  </section>

  <section class="sec contact" id="contact" aria-labelledby="contact-title">
    <div class="wrap">
      <div class="contact-card">
        <div>
          <span class="kicker">تماس</span>
          <h2 id="contact-title">${esc(t.cta2)}</h2>
          <p>${esc(fill(t.sub))}</p>
          <div class="hero-cta"><a class="btn" href="tel:${tel}">تماس تلفنی</a><a class="btn ghost" href="#top">بازگشت به بالا</a></div>
        </div>
        <ul class="info">
          <li>${icon("pin")}<span><b>آدرس:</b> ${esc(address)}</span></li>
          <li>${icon("clock")}<span><b>ساعت کاری:</b> ${esc(t.hours)}</span></li>
          <li>${icon("phone")}<span><b>تلفن:</b> ${esc(phone)}</span></li>
        </ul>
      </div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <span>© <span id="year">۱۴۰۵</span> ${esc(name)} — ${esc(t.label)}</span>
    <span>ساخته‌شده با سایت‌ساز آفلاین AMORA<span class="demo-note">اطلاعات تماس و قیمت‌ها نمایشی هستند.</span></span>
  </div>
</footer>

<script>
  (() => {
    const nav = document.querySelector("#site-nav");
    const toggle = document.querySelector(".menu-btn");

    if (nav && toggle) {
      const setMenu = (open) => {
        nav.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
      };

      toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
      nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") setMenu(false);
      });
      document.addEventListener("click", (event) => {
        if (!nav.classList.contains("open")) return;
        if (nav.contains(event.target) || toggle.contains(event.target)) return;
        setMenu(false);
      });
    }

    const reveals = [...document.querySelectorAll(".reveal")];
    if (!("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("in"));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        });
      }, { threshold: 0.12 });
      reveals.forEach((el) => io.observe(el));
    }

    const year = document.querySelector("#year");
    if (year) {
      try {
        year.textContent = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date());
      } catch (error) {
        /* keep the static fallback */
      }
    }
  })();
</script>
</body>
</html>`;
  }


  /* ---------------- ui ---------------- */

  const STEPS = [
    "متن را می‌خوانم و نوع کسب‌وکار را تشخیص می‌دهم",
    "نام، شهر و لحن را از جمله بیرون می‌کشم",
    "پالت رنگ و تایپوگرافی را انتخاب می‌کنم",
    "متن صفحه‌ها را می‌نویسم",
    "ساختار، استایل و کد نهایی را می‌سازم"
  ];

  const EXAMPLES = [
    { label: "کافه", text: "یک کافه‌ی دنج در تهران به اسم «نارنج» می‌خواهم با قهوه‌ی تخصصی و کیک خانگی" },
    { label: "رستوران", text: "رستوران خانوادگی در اصفهان به نام «سفره» با غذای ایرانی و سفارش آنلاین" },
    { label: "سالن زیبایی", text: "سالن زیبایی لوکس در مشهد به نام «آوا» برای مو و ناخن" },
    { label: "فروشگاه لباس", text: "فروشگاه لباس نرم و روشن به اسم «ماه» با کالکشن محدود" },
    { label: "کلینیک", text: "کلینیک دندان‌پزشکی در اصفهان به نام «آرام»" },
    { label: "آموزشگاه", text: "آموزشگاه برنامه‌نویسی مدرن در شیراز به اسم «رشد»" },
    { label: "باشگاه", text: "باشگاه بدنسازی شبانه و حرفه‌ای در کرج به نام «توان»" },
    { label: "املاک", text: "مشاور املاک لوکس در تهران به اسم «دیدار» برای خرید و اجاره" }
  ];

  const STORAGE_KEY = "amora.builder.v2";
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const setStatus = (message, tone = "") => {
    if (!statusEl) return;
    statusEl.textContent = message;
    if (tone) statusEl.dataset.tone = tone;
    else statusEl.removeAttribute("data-tone");
  };

  let toastTimer = 0;

  const toast = (message, tone = "") => {
    if (!toastEl) return;
    toastEl.textContent = message;
    if (tone) toastEl.dataset.tone = tone;
    else toastEl.removeAttribute("data-tone");
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  };

  const showError = (message) => {
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    if (input) {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
    }
  };

  const clearError = () => {
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = "";
    }
    if (input) {
      input.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
    }
  };

  const setBusy = (busy) => {
    state.building = busy;
    if (submitBtn) {
      submitBtn.disabled = busy;
      submitBtn.classList.toggle("is-loading", busy);
      submitBtn.setAttribute("aria-busy", String(busy));
    }
    if (form) form.setAttribute("aria-busy", String(busy));
    if (submitLabel) {
      submitLabel.textContent = busy ? "در حال ساخت…" : state.html ? "ساخت دوباره" : "ساخت سایت";
    }
  };

  function updateCount() {
    if (!countOut || !input) return;
    const length = input.value.length;
    const ratio = Math.min(1, length / MAX);
    const near = length >= MAX * 0.85 && length < MAX;
    const full = length >= MAX;

    countOut.textContent = `${toFa(length)} / ${toFa(MAX)}`;
    countOut.classList.toggle("is-near", near);
    countOut.classList.toggle("is-full", full);

    if (progressEl) {
      progressEl.style.width = `${(ratio * 100).toFixed(1)}%`;
      progressEl.classList.toggle("is-near", near);
      progressEl.classList.toggle("is-full", full);
    }
  }

  function persist() {
    if (!input) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          text: input.value,
          palette: state.paletteOverride,
          type: state.typeOverride,
          city: state.cityOverride
        })
      );
    } catch (error) {
      /* storage can be unavailable in private mode */
    }
  }

  function markExample(index) {
    if (!examplesEl) return;
    examplesEl.querySelectorAll(".builder-example").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.index) === index);
    });
  }

  function renderExamples() {
    if (!examplesEl) return;
    EXAMPLES.forEach((example, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "builder-example";
      btn.textContent = example.label;
      btn.title = example.text;
      btn.dataset.index = String(index);
      btn.addEventListener("click", () => {
        if (!input) return;
        input.value = example.text;
        updateCount();
        clearError();
        markExample(index);
        persist();
        build();
      });
      examplesEl.appendChild(btn);
    });
  }

  function renderTypeOptions() {
    if (!typeSelect) return;
    typeSelect.innerHTML = "";
    const auto = document.createElement("option");
    auto.value = "";
    auto.textContent = "تشخیص خودکار";
    typeSelect.appendChild(auto);
    TYPES.forEach((type) => {
      const option = document.createElement("option");
      option.value = type.id;
      option.textContent = type.label;
      typeSelect.appendChild(option);
    });
  }

  function syncPaletteState() {
    if (!palettesEl) return;
    palettesEl.querySelectorAll(".builder-palette").forEach((btn) => {
      const active = (btn.dataset.palette || "") === state.paletteOverride;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function renderPalettes() {
    if (!palettesEl) return;
    palettesEl.innerHTML = "";

    const auto = document.createElement("button");
    auto.type = "button";
    auto.className = "builder-palette";
    auto.dataset.palette = "";
    auto.innerHTML = '<span class="builder-palette-dot is-auto" aria-hidden="true"></span><span>خودکار</span>';
    auto.setAttribute("aria-pressed", "false");
    auto.addEventListener("click", () => {
      state.paletteOverride = "";
      syncPaletteState();
      persist();
      if (state.html && state.lastText) build();
      else setStatus("پالت خودکار انتخاب شد — سایت را بساز.", "info");
    });
    palettesEl.appendChild(auto);

    Object.entries(PALETTES).forEach(([key, palette]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "builder-palette";
      btn.dataset.palette = key;
      btn.setAttribute("aria-pressed", "false");

      const dot = document.createElement("span");
      dot.className = "builder-palette-dot";
      dot.setAttribute("aria-hidden", "true");
      dot.style.setProperty("--swatch", palette.accent);
      dot.style.setProperty("--swatch-bg", palette.bg);

      const label = document.createElement("span");
      label.textContent = palette.label;

      btn.append(dot, label);
      btn.addEventListener("click", () => {
        state.paletteOverride = key;
        syncPaletteState();
        persist();
        if (state.html && state.lastText) build();
        else setStatus(`پالت «${palette.label}» انتخاب شد — سایت را بساز.`, "info");
      });
      palettesEl.appendChild(btn);
    });

    syncPaletteState();
  }

  function syncControls() {
    if (typeSelect) typeSelect.value = state.typeOverride;
    if (cityInput) cityInput.value = state.cityOverride;
    syncPaletteState();
  }

  function restoreDraft() {
    if (!input) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved.text !== "string" || !saved.text.trim()) return;

      input.value = saved.text.slice(0, MAX);
      state.paletteOverride = PALETTES[saved.palette] ? saved.palette : "";
      state.typeOverride = TYPES.some((type) => type.id === saved.type) ? saved.type : "";
      state.cityOverride = typeof saved.city === "string" ? saved.city.slice(0, 24) : "";
      updateCount();
      syncControls();
      setStatus("پیش‌نویس قبلی بازیابی شد — می‌توانی ادامه بدهی.", "info");
    } catch (error) {
      /* ignore corrupted drafts */
    }
  }

  function setSteps(index) {
    if (!stepsEl) return;
    stepsEl.classList.add("is-live");
    stepsEl.innerHTML = "";
    STEPS.slice(0, index + 1).forEach((label, i) => {
      const li = document.createElement("li");
      li.textContent = label;
      li.style.animationDelay = `${i * 0.06}s`;
      if (i < index) li.classList.add("is-done");
      stepsEl.appendChild(li);
    });
  }

  function showInsights(profile) {
    if (!insightsEl) return;
    insightsEl.hidden = false;
    insightsEl.innerHTML = `
      <span>نوع <b>${esc(profile.type.label)}</b></span>
      <span>برند <b>${esc(profile.name)}</b></span>
      <span>پالت <b><span class="builder-swatch" style="--swatch:${profile.palette.accent};--swatch-bg:${profile.palette.bg}"></span>${esc(profile.palette.label)}</b></span>
      <span>شهر <b>${esc(profile.city)}</b></span>
      <span>${toFa(profile.words)} کلمه</span>
    `;
  }

  function build() {
    if (!input) return;
    const text = input.value.trim();

    if (text.length < 3) {
      showError("حداقل ۳ نویسه بنویس تا بتوانیم کسب‌وکار را تحلیل کنیم.");
      setStatus("برای ساخت سایت، یک توصیف کوتاه بنویس.", "error");
      input.focus();
      return;
    }

    clearError();
    state.lastText = text;
    state.buildToken += 1;
    const token = state.buildToken;
    window.clearTimeout(state.buildTimer);

    setBusy(true);
    setStatus("در حال خواندن توصیف و ساخت سایت…", "info");

    if (codeWrap) codeWrap.hidden = true;
    if (codeEl) codeEl.textContent = "";
    state.codeOn = false;
    if (codeBtn) {
      codeBtn.setAttribute("aria-pressed", "false");
      codeBtn.textContent = "کد";
    }
    if (insightsEl) insightsEl.hidden = true;

    const profile = analyze(text, {
      type: state.typeOverride,
      palette: state.paletteOverride,
      city: state.cityOverride
    });
    state.profile = profile;
    persist();

    let step = 0;
    setSteps(0);

    const tick = () => {
      if (token !== state.buildToken) return;

      step += 1;
      if (step < STEPS.length) {
        setSteps(step);
        state.buildTimer = window.setTimeout(tick, 210);
        return;
      }

      try {
        const html = buildSite(profile);
        state.html = html;

        if (frame) {
          frame.srcdoc = html;
          frame.hidden = false;
        }
        if (placeholder) placeholder.hidden = true;
        showInsights(profile);
        if (downloadBtn) downloadBtn.disabled = false;
        if (openBtn) openBtn.disabled = false;
        if (codeBtn) codeBtn.disabled = false;

        setBusy(false);
        setStatus("سایت آماده است — دانلود کن، کد را ببین یا در تب جدید باز کن.", "success");
        toast("سایت با موفقیت ساخته شد.");

        if (stepsEl) {
          state.buildTimer = window.setTimeout(() => {
            if (token !== state.buildToken) return;
            stepsEl.classList.remove("is-live");
            stepsEl.innerHTML = "";
          }, 1600);
        }
      } catch (error) {
        setBusy(false);
        showError("ساخت سایت کامل نشد. یک بار دیگر تلاش کن.");
        setStatus("خطا در ساخت سایت.", "error");
        toast("ساخت سایت انجام نشد.", "error");
      }
    };

    state.buildTimer = window.setTimeout(tick, 220);
  }

  function download() {
    if (!state.html) return;
    try {
      const blob = new Blob([state.html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `amora-site-${Date.now().toString(36)}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 20000);
      toast("فایل HTML آماده‌ی دانلود شد.");
    } catch (error) {
      toast("دانلود انجام نشد؛ دوباره تلاش کن.", "error");
    }
  }

  function openTab() {
    if (!state.html) return;
    try {
      const blob = new Blob([state.html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (!win) {
        toast("مرورگر پنجره‌ی جدید را مسدود کرد؛ اجازه بده و دوباره تلاش کن.", "error");
      } else {
        try {
          win.opener = null;
        } catch (error) {
          /* cross-origin opener is already isolated */
        }
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      toast("باز کردن تب جدید انجام نشد.", "error");
    }
  }

  function toggleCode(force) {
    if (!state.html || !codeWrap || !codeBtn) return;
    const show = typeof force === "boolean" ? force : !state.codeOn;
    state.codeOn = show;
    codeWrap.hidden = !show;
    codeBtn.setAttribute("aria-pressed", String(show));
    codeBtn.textContent = show ? "بستن کد" : "کد";

    if (show && codeEl) {
      codeEl.textContent = state.html;
      codeEl.scrollTop = 0;
      codeWrap.scrollIntoView({
        block: "nearest",
        behavior: prefersReduced.matches ? "auto" : "smooth"
      });
    }
  }

  function fallbackCopy(text) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "-1000px";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (copyError) {
      copied = false;
    }
    helper.remove();
    return copied;
  }

  async function copyCode() {
    if (!state.html) return;
    const text = state.html;
    let copied = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        copied = await Promise.race([
          navigator.clipboard.writeText(text).then(() => true).catch(() => false),
          new Promise((resolve) => window.setTimeout(() => resolve(false), 900))
        ]);
      } catch (error) {
        copied = false;
      }
    }

    if (!copied) copied = fallbackCopy(text);
    toast(copied ? "کد HTML کپی شد." : "مرورگر اجازه‌ی کپی نداد.", copied ? "" : "error");
  }

  function setDevice(mode) {
    if (!canvas) return;
    const next = ["desktop", "tablet", "mobile"].includes(mode) ? mode : "desktop";
    canvas.dataset.device = next;
    deviceBtns.forEach((btn) => {
      const active = btn.dataset.device === next;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function toggleFocus(force) {
    if (!stage || !shell) return;
    const on = typeof force === "boolean" ? force : !stage.classList.contains("is-focus");
    stage.classList.toggle("is-focus", on);
    shell.classList.toggle("has-focus", on);
    if (builderRoot) builderRoot.classList.toggle("has-focus", on);
    document.body.classList.toggle("builder-focus", on);
    state.focus = on;

    if (expandBtn) {
      expandBtn.setAttribute("aria-pressed", String(on));
      expandBtn.textContent = on ? "خروج" : "تمام‌صفحه";
      expandBtn.title = on ? "خروج از حالت تمام‌صفحه" : "نمایش تمام‌صفحه";
    }
    if (on) setStatus("حالت تمام‌صفحه — Esc برای خروج.", "info");
  }

  function clearAll() {
    state.buildToken += 1;
    window.clearTimeout(state.buildTimer);
    state.building = false;
    state.html = "";
    state.profile = null;
    state.lastText = "";
    state.paletteOverride = "";
    state.typeOverride = "";
    state.cityOverride = "";

    if (input) input.value = "";
    if (typeSelect) typeSelect.value = "";
    if (cityInput) cityInput.value = "";
    if (frame) {
      frame.hidden = true;
      frame.removeAttribute("srcdoc");
    }
    if (placeholder) placeholder.hidden = false;
    if (insightsEl) {
      insightsEl.hidden = true;
      insightsEl.innerHTML = "";
    }
    if (codeWrap) codeWrap.hidden = true;
    state.codeOn = false;
    if (codeBtn) {
      codeBtn.disabled = true;
      codeBtn.textContent = "کد";
      codeBtn.setAttribute("aria-pressed", "false");
    }
    if (downloadBtn) downloadBtn.disabled = true;
    if (openBtn) openBtn.disabled = true;
    if (stepsEl) {
      stepsEl.classList.remove("is-live");
      stepsEl.innerHTML = "";
    }
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove("is-loading");
      submitBtn.removeAttribute("aria-busy");
    }
    if (form) form.removeAttribute("aria-busy");
    if (submitLabel) submitLabel.textContent = "ساخت سایت";

    toggleFocus(false);
    clearError();
    updateCount();
    markExample(-1);
    syncPaletteState();
    persist();
    setStatus("آماده‌ی ساخت — منتظر توصیف تو هستیم.", "");
    toast("ورودی و پیش‌نمایش پاک شد.");
    if (input) input.focus();
  }

  /* ---------------- init ---------------- */

  if (input) input.maxLength = MAX;
  renderExamples();
  renderTypeOptions();
  renderPalettes();
  updateCount();
  setDevice("desktop");
  if (downloadBtn) downloadBtn.disabled = true;
  if (openBtn) openBtn.disabled = true;
  if (codeBtn) codeBtn.disabled = true;
  restoreDraft();

  if (input) {
    input.addEventListener("input", () => {
      updateCount();
      clearError();
      markExample(-1);
      persist();
      if (state.building) return;
      if (state.html && input.value.trim() !== state.lastText) {
        setStatus("متن تغییر کرد — برای به‌روزرسانی «ساخت دوباره» را بزن.", "info");
      } else if (!state.html) {
        setStatus("آماده‌ی ساخت — منتظر توصیف تو هستیم.");
      }
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        build();
      }
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    build();
  });

  deviceBtns.forEach((btn) => {
    const active = btn.classList.contains("is-active");
    btn.setAttribute("aria-pressed", String(active));
    btn.addEventListener("click", () => setDevice(btn.dataset.device));
  });

  if (typeSelect) {
    typeSelect.addEventListener("change", () => {
      state.typeOverride = typeSelect.value;
      persist();
      if (state.html && state.lastText) build();
      else setStatus("نوع کسب‌وکار انتخاب شد — سایت را بساز.", "info");
    });
  }

  if (cityInput) {
    cityInput.addEventListener("change", () => {
      state.cityOverride = cityInput.value.trim();
      persist();
      if (state.html && state.lastText) build();
      else setStatus("شهر انتخاب شد — سایت را بساز.", "info");
    });
  }

  if (codeBtn) codeBtn.addEventListener("click", () => toggleCode());
  if (codeCloseBtn) codeCloseBtn.addEventListener("click", () => toggleCode(false));
  if (copyBtn) copyBtn.addEventListener("click", copyCode);
  if (downloadBtn) downloadBtn.addEventListener("click", download);
  if (openBtn) openBtn.addEventListener("click", openTab);
  if (expandBtn) expandBtn.addEventListener("click", () => toggleFocus());
  if (clearBtn) clearBtn.addEventListener("click", clearAll);

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (state.codeOn) {
      toggleCode(false);
      return;
    }
    if (state.focus) toggleFocus(false);
  });
})();
