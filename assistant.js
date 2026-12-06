/* =========================================================
   AMORA — assistant robot
   A playful on-page guide. Not a chatbot: no input, no chat.
   ========================================================= */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------- markup ---------------- */

  const root = document.createElement("div");
  root.className = "amora-assistant";
  root.dataset.open = "false";
  root.dataset.voiceReady = "false";

  root.innerHTML = `
    <div class="a-dock">
      <button class="a-bot-btn" type="button" aria-label="ربات دستیار آرمو؛ برای دریافت راهنمایی کلیک کن">
        <span class="a-bot-float">
          <span class="a-bot-hover">
            <svg class="a-svg" viewBox="0 0 140 150" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="aShell" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#343b60"/>
                  <stop offset=".55" stop-color="#1b2038"/>
                  <stop offset="1" stop-color="#0f1120"/>
                </linearGradient>
                <linearGradient id="aVisor" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#0b0e18"/>
                  <stop offset="1" stop-color="#05070d"/>
                </linearGradient>
                <linearGradient id="aEye" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#eaffa0"/>
                  <stop offset="1" stop-color="#b9f72a"/>
                </linearGradient>
                <radialGradient id="aJetFill" cx=".5" cy=".5" r=".5">
                  <stop offset="0" stop-color="#b9f72a" stop-opacity=".8"/>
                  <stop offset=".5" stop-color="#7c5cff" stop-opacity=".4"/>
                  <stop offset="1" stop-color="#7c5cff" stop-opacity="0"/>
                </radialGradient>
                <filter id="aGlow" x="-120%" y="-120%" width="340%" height="340%">
                  <feGaussianBlur stdDeviation="3.2" result="ab"/>
                  <feMerge>
                    <feMergeNode in="ab"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <ellipse class="a-jet" cx="70" cy="133" rx="27" ry="12" fill="url(#aJetFill)"/>

              <g class="a-arm a-arm-left">
                <rect x="17" y="78" width="12" height="27" rx="6" fill="#232945" stroke="#7f85a6" stroke-width="3"/>
              </g>
              <g class="a-arm a-arm-right">
                <rect x="111" y="78" width="12" height="27" rx="6" fill="#232945" stroke="#7f85a6" stroke-width="3"/>
              </g>

              <rect x="30" y="62" width="80" height="58" rx="20" fill="url(#aShell)" stroke="#7f85a6" stroke-width="3.5"/>
              <circle cx="70" cy="91" r="8" fill="#12162a" stroke="#454b68" stroke-width="2"/>
              <circle class="a-core" cx="70" cy="91" r="3.4" fill="#b9f72a" filter="url(#aGlow)"/>
              <path d="M56 108h28" stroke="#8a90b3" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>

              <g class="a-head">
                <rect x="14" y="37" width="10" height="14" rx="4" fill="#232945" stroke="#6e7394" stroke-width="2.5"/>
                <rect x="116" y="37" width="10" height="14" rx="4" fill="#232945" stroke="#6e7394" stroke-width="2.5"/>

                <rect x="24" y="14" width="92" height="56" rx="20" fill="url(#aShell)" stroke="#7f85a6" stroke-width="3.5"/>
                <rect x="33" y="23" width="74" height="38" rx="14" fill="url(#aVisor)" stroke="#3d4360" stroke-width="2.5"/>

                <g class="a-eyes">
                  <g class="a-eye">
                    <rect x="45" y="31" width="18" height="22" rx="8" fill="#151a2b"/>
                    <rect class="a-pupil" x="50" y="34" width="8" height="16" rx="4" fill="url(#aEye)" filter="url(#aGlow)"/>
                  </g>
                  <g class="a-eye">
                    <rect x="77" y="31" width="18" height="22" rx="8" fill="#151a2b"/>
                    <rect class="a-pupil" x="82" y="34" width="8" height="16" rx="4" fill="url(#aEye)" filter="url(#aGlow)"/>
                  </g>
                </g>

                <path class="a-mouth" d="M62 54q8 5 16 0" stroke="#b9f72a" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>

                <path d="M70 14V7" stroke="#8f94b5" stroke-width="3" stroke-linecap="round"/>
                <circle cx="70" cy="5" r="4" fill="#20243b" stroke="#858aa9" stroke-width="2"/>
                <circle class="a-antenna-light" cx="70" cy="5" r="2.2" fill="#b9f72a" filter="url(#aGlow)"/>
              </g>
            </svg>
          </span>
        </span>
      </button>

      <button class="a-voice" type="button" aria-pressed="true" aria-label="خاموش کردن صدای دستیار">
        <svg class="a-icon-on" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" fill="currentColor"/>
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <svg class="a-icon-off" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" fill="currentColor"/>
          <path d="m16 9 5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>

      <div class="a-bubble" aria-label="راهنمای ربات آرمو">
        <div class="a-bubble-head">
          <span class="a-live" aria-hidden="true"></span>
          <span class="a-name">آرمو · دستیار سایت</span>
          <button class="a-close" type="button" aria-label="بستن راهنمایی">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
          </button>
        </div>
        <p class="a-text" aria-hidden="true"></p>
        <span class="a-sr" aria-live="polite"></span>
      </div>
    </div>
  `;

  document.body.appendChild(root);

  const dock = root.querySelector(".a-dock");
  const botBtn = root.querySelector(".a-bot-btn");
  const bubble = root.querySelector(".a-bubble");
  const textEl = root.querySelector(".a-text");
  const srEl = root.querySelector(".a-sr");
  const closeBtn = root.querySelector(".a-close");
  const voiceBtn = root.querySelector(".a-voice");

  /* ---------------- copy ---------------- */

  const SECTION_HINTS = {
    "#home": "این بخش معرفی AMORA است؛ تیمی که ایده‌ی کسب‌وکارت را به وب‌سایت، اپلیکیشن و نرم‌افزار تبدیل می‌کند.",
    "#services": "خدمات ما: طراحی وب و اپلیکیشن، توسعه نرم‌افزار سفارشی، مشاوره فناوری و پشتیبانی و نگهداری.",
    "#process": "فرایند کار: کشف و تحلیل، طراحی تجربه، توسعه و تست، و در پایان تحویل و پشتیبانی.",
    "#about": "درباره AMORA: تمرکز روی کیفیت، شفافیت و ساختن محصولاتی که سال‌ها کار می‌کنند.",
    "#management": "بخش مدیریت AMORA؛ معرفی امیر علی ابراهیم زاده و مسئولیت هدایت کیفیت، هماهنگی پروژه‌ها و مسیر همکاری‌های تیم.",
    "#employees": "بخش اعضای تیم AMORA؛ جایی که در ادامه، کارکنان همراه با نام، سمت و معرفی کوتاه هرکدام نمایش داده می‌شوند."
  };

  const TIPS = [
    "روی هر کارت خدمات کلیک کن؛ جزئیات همان خدمت را برایت می‌گویم.",
    "بخش «فرایند» را ببین؛ نشان می‌دهد ایده‌ات چطور مرحله‌به‌مرحله به محصول تبدیل می‌شود.",
    "این سایت روی موبایل هم کامل کار می‌کند؛ منوی بالا را امتحان کن.",
    "نوار باریک بالای صفحه، میزان اسکرول تو را نشان می‌دهد.",
    "برای شروع همکاری، دکمه‌ی «شروع همکاری» در بالای صفحه سریع‌ترین راه است.",
    "من ربات راهنمای سایت هستم، نه چت‌بات؛ با کلیک روی بخش‌ها راهنمایی‌ات می‌کنم.",
    "طراحی این سایت اختصاصی است؛ هیچ قالب آماده‌ای استفاده نشده.",
    "فونت فارسی سایت «وزیرمتن» است؛ خوانایی‌اش را حس می‌کنی؟",
    "روی ربات بزرگ بخش خانه هم کلیک کن؛ او نسخه‌ی اولیه‌ی من است.",
    "با کلید Tab هم می‌توانی در سایت حرکت کنی؛ همه‌چیز برای کیبورد آماده است.",
    "بخش «مدیریت» را ببین؛ امیر علی ابراهیم زاده مسئول هدایت بخش مدیریتی AMORA است.",
    "در صفحهٔ مدیریت، عکس و معرفی مدیر کنار هم قرار گرفته‌اند تا تیم AMORA را بهتر بشناسیم."
  ];

  /* ---------------- helpers ---------------- */

  const text = (node) => (node ? node.textContent.replace(/\s+/g, " ").trim() : "");

  let lastTip = -1;

  function randomTip() {
    let index = Math.floor(Math.random() * TIPS.length);
    if (TIPS.length > 1 && index === lastTip) index = (index + 1) % TIPS.length;
    lastTip = index;
    return TIPS[index];
  }

  function hintFor(target) {
    if (!target || target.nodeType !== 1) return randomTip();

    const menuButton = target.closest(".menu-toggle");
    if (menuButton) {
      return menuButton.getAttribute("aria-expanded") === "true"
        ? "منو باز شد؛ از اینجا بین خانه، خدمات، فرایند، درباره ما و بخش مدیریت جابه‌جا شو."
        : "منو بسته شد. هر وقت خواستی دوباره بازش کن.";
    }

    if (target.closest(".management-portrait")) {
      return "این تصویر امیر علی ابراهیم زاده، مسئول بخش مدیریت AMORA است؛ او کیفیت، هماهنگی پروژه‌ها و ارتباط شفاف تیم را هدایت می‌کند.";
    }

    if (target.closest(".management-bio")) {
      return "امیر علی ابراهیم زاده بخش مدیریت AMORA را بر عهده دارد و با دقت و نظم، مسیر پروژه‌ها و همکاری‌های تیم را هدایت می‌کند.";
    }

    if (target.closest(".employee-empty-state")) {
      return "این بخش در انتظار معرفی اعضای تیم است؛ نام، سمت و توضیح هر کارمند در نسخه‌های بعدی به‌صورت حرفه‌ای نمایش داده می‌شود.";
    }

    if (target.closest("#employees")) {
      return "بخش اعضای تیم AMORA؛ در این قسمت کارکنان آینده کنار نام و نقش خود معرفی خواهند شد.";
    }

    if (target.closest("#management")) {
      return SECTION_HINTS["#management"];
    }

    if (target.closest("#robot-stage")) {
      return "این آرموی اصلی است؛ نسخه‌ی اولیه و آرام من. من نسخه‌ی کوچک و بازیگوشش هستم که همه‌جای سایت همراهت است.";
    }

    const card = target.closest(".service-card");
    if (card) {
      const title = text(card.querySelector("h3"));
      const desc = text(card.querySelector("p"));
      return `«${title}» — ${desc}`;
    }

    const step = target.closest(".process-step");
    if (step) {
      const index = text(step.querySelector(".process-index"));
      const title = text(step.querySelector("h3"));
      const desc = text(step.querySelector("p"));
      return `گام ${index}: «${title}» — ${desc}`;
    }

    const feature = target.closest(".about-features li");
    if (feature) return `یکی از مزیت‌های ما: ${text(feature)}.`;

    const trust = target.closest(".hero-trust li");
    if (trust) return `یکی از تعهدهای ما: ${text(trust)}.`;

    if (target.closest(".ticker")) {
      return "این نوار متحرک، چهار خدمت اصلی ما را نشان می‌دهد: طراحی وب و اپلیکیشن، نرم‌افزار سفارشی، مشاوره فناوری و پشتیبانی.";
    }

    if (target.closest(".back-top")) {
      return "برمی‌گردیم بالای صفحه! من هم همراهم.";
    }

    if (target.closest(".primary-button, .header-cta")) {
      return "این دکمه تو را مستقیم به بخش خدمات می‌برد؛ از آنجا می‌توانی هر خدمت را دقیق‌تر ببینی.";
    }

    if (target.closest(".brand")) {
      return "AMORA — با کلیک روی لوگو به بالای صفحه برمی‌گردی.";
    }

    if (target.closest(".scroll-cue")) {
      return "اسکرول کن پایین؛ خدمات و فرایند کار را نشانت می‌دهم.";
    }

    const image = target.closest("img");
    if (image && image.alt) return `این تصویر: ${image.alt}.`;

    const link = target.closest('a[href^="#"]');
    if (link) {
      const href = link.getAttribute("href");
      if (SECTION_HINTS[href]) return SECTION_HINTS[href];
      const section = href && href.length > 1 ? document.querySelector(href) : null;
      if (section) {
        const title = text(section.querySelector("h2")) || text(section.querySelector("h1"));
        if (title) return `می‌رویم به بخش «${title}».`;
      }
    }

    const section = target.closest("section, footer, header");
    if (section) {
      if (section.id && SECTION_HINTS[`#${section.id}`]) return SECTION_HINTS[`#${section.id}`];
      if (section.tagName === "FOOTER") {
        return "این پاورقی است؛ از لینک‌هایش می‌توانی سریع بین بخش‌های سایت جابه‌جا شوی.";
      }
      if (section.tagName === "HEADER") {
        return "منوی بالا؛ با آن بین خانه، خدمات، فرایند، درباره ما و مدیریت جابه‌جا می‌شوی.";
      }
      if (section.classList.contains("ticker")) {
        return "این نوار متحرک، خدمات اصلی ما را نشان می‌دهد.";
      }
    }

    return randomTip();
  }

  /* ---------------- bubble ---------------- */

  let hideTimer = null;
  let lastMessage = "";

  function renderWords(message) {
    textEl.textContent = "";
    const words = message.split(/\s+/).filter(Boolean);

    if (reduceMotion.matches || words.length > 46) {
      textEl.textContent = message;
      return;
    }

    words.forEach((word, index) => {
      const span = document.createElement("span");
      span.className = "a-word";
      span.textContent = word;
      span.style.setProperty("--d", `${Math.min(index * 42, 700)}ms`);
      textEl.appendChild(span);
      if (index < words.length - 1) textEl.appendChild(document.createTextNode(" "));
    });
  }

  function show(message, options) {
    const opts = options || {};
    lastMessage = message;
    renderWords(message);
    srEl.textContent = message;
    root.dataset.open = "true";
    clearTimeout(hideTimer);

    const hold = Math.max(5600, Math.min(15000, 4400 + message.length * 55));
    hideTimer = setTimeout(hide, hold);

    if (opts.speak !== false) speak(message);
  }

  function hide() {
    root.dataset.open = "false";
    clearTimeout(hideTimer);
    if (voice.supported) window.speechSynthesis.cancel();
    clearMood();
  }

  /* ---------------- speech ---------------- */

  const voice = {
    supported: typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined",
    fa: null,
    on: readVoicePref()
  };

  function readVoicePref() {
    try {
      const stored = window.localStorage.getItem("amora-assistant-voice");
      return stored === null ? true : stored === "1";
    } catch (error) {
      return true;
    }
  }

  function writeVoicePref(value) {
    try {
      window.localStorage.setItem("amora-assistant-voice", value ? "1" : "0");
    } catch (error) {
      /* private mode */
    }
  }

  function refreshVoices() {
    if (!voice.supported) return;
    const list = window.speechSynthesis.getVoices() || [];
    voice.fa =
      list.find((item) => /^fa[-_]?ir/i.test(item.lang)) ||
      list.find((item) => /^fa/i.test(item.lang)) ||
      null;

    root.dataset.voiceReady = voice.fa ? "true" : "false";
    voiceBtn.setAttribute("aria-pressed", String(Boolean(voice.fa) && voice.on));
    voiceBtn.setAttribute(
      "aria-label",
      voice.fa && voice.on ? "خاموش کردن صدای دستیار" : "روشن کردن صدای دستیار"
    );
  }

  function speak(message) {
    if (!voice.supported || !voice.on || !voice.fa) return;

    try {
      window.speechSynthesis.cancel();
      const clean = message
        .replace(/[«»]/g, "")
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "");
      const utterance = new window.SpeechSynthesisUtterance(clean);
      utterance.voice = voice.fa;
      utterance.lang = voice.fa.lang || "fa-IR";
      utterance.rate = 0.97;
      utterance.pitch = 1.05;
      utterance.onstart = () => setMood("talk", 0);
      utterance.onend = () => clearMood();
      utterance.onerror = () => clearMood();
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      /* speech is optional */
    }
  }

  if (voice.supported) {
    refreshVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
    setTimeout(refreshVoices, 700);
  }

  voiceBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!voice.supported) return;

    if (!voice.fa) {
      show("مرورگر تو صدای فارسی ندارد؛ من با زیرنویس فارسی همراهت هستم.", { speak: false });
      return;
    }

    voice.on = !voice.on;
    writeVoicePref(voice.on);
    refreshVoices();

    if (voice.on) {
      show("صدای من روشن شد.", { speak: true });
    } else {
      window.speechSynthesis.cancel();
      show("صدا خاموش شد؛ فقط زیرنویس نشانت می‌دهم.", { speak: false });
    }
  });

  /* ---------------- moods & motion ---------------- */

  let moodTimer = null;

  function setMood(name, duration) {
    delete dock.dataset.mood;
    void dock.offsetWidth;
    dock.dataset.mood = name;

    clearTimeout(moodTimer);
    if (duration) moodTimer = setTimeout(clearMood, duration);
  }

  function clearMood() {
    clearTimeout(moodTimer);
    delete dock.dataset.mood;
  }

  let hopAnimation = null;

  function hop(x, y) {
    if (reduceMotion.matches) return;

    const bounds = botBtn.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;

    const dx = Math.max(-60, Math.min(110, (x - centerX) * 0.28));
    const dy = Math.max(-70, Math.min(60, (y - centerY) * 0.26));

    if (hopAnimation) hopAnimation.cancel();

    hopAnimation = botBtn.animate(
      [
        { transform: "translate(0, 0) scale(1)", offset: 0 },
        { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 10}px) scale(0.94, 1.07)`, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.03, 0.97)`, offset: 0.55 },
        { transform: `translate(${dx * 0.28}px, ${dy * 0.28}px) scale(1)`, offset: 0.8 },
        { transform: "translate(0, 0) scale(1)", offset: 1 }
      ],
      { duration: 640, easing: "cubic-bezier(.3,.9,.25,1)" }
    );

    hopAnimation.onfinish = () => {
      hopAnimation = null;
      if (!reduceMotion.matches) setMood("happy", 900);
    };
  }

  function ping(x, y) {
    if (reduceMotion.matches) return;

    const dot = document.createElement("span");
    dot.className = "a-ping";
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 760);
  }

  /* eyes follow the pointer */

  let gazeFrame = null;

  window.addEventListener(
    "pointermove",
    (event) => {
      if (gazeFrame) return;
      gazeFrame = requestAnimationFrame(() => {
        gazeFrame = null;
        if (reduceMotion.matches) return;

        const bounds = root.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / 220));
        const ny = Math.max(-1, Math.min(1, (event.clientY - (bounds.top + bounds.height / 2)) / 220));

        root.style.setProperty("--gx", `${(nx * 3.2).toFixed(1)}px`);
        root.style.setProperty("--gy", `${(ny * 2.6).toFixed(1)}px`);
      });
    },
    { passive: true }
  );

  /* idle playfulness */

  let idleTimer = null;
  const idleMoods = ["wave", "peek", "happy"];

  function scheduleIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (document.hidden || root.dataset.open === "true" || reduceMotion.matches) {
        scheduleIdle();
        return;
      }

      const mood = idleMoods[Math.floor(Math.random() * idleMoods.length)];
      setMood(mood, 950);

      if (Math.random() < 0.35) {
        botBtn.animate(
          [
            { transform: "rotate(0deg)" },
            { transform: "rotate(-7deg)" },
            { transform: "rotate(7deg)" },
            { transform: "rotate(0deg)" }
          ],
          { duration: 900, easing: "ease-in-out" }
        );
      }

      scheduleIdle();
    }, 7000 + Math.random() * 7000);
  }

  scheduleIdle();

  /* ---------------- interactions ---------------- */

  let interacted = false;

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest(".amora-assistant")) return;

    interacted = true;

    const selection = window.getSelection();
    if (selection && String(selection).trim().length > 3) return;

    const hint = hintFor(target);
    if (!hint) return;

    const keyboard = event.detail === 0;

    if (!keyboard) {
      ping(event.clientX, event.clientY);
      hop(event.clientX, event.clientY);
    }

    show(hint);
  });

  botBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    interacted = true;
    setMood("wave", 950);
    show(randomTip());
  });

  closeBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    hide();
  });

  bubble.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  bubble.addEventListener("pointerleave", () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 3400);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && voice.supported) window.speechSynthesis.cancel();
  });

  /* ---------------- greeting ---------------- */

  /* The greeting waits until the visitor starts exploring the page
     when a live hero editor is on screen — opening it there would
     cover the code window. Other pages greet right away. */
  let greeted = false;

  const greet = () => {
    if (interacted || greeted) return;
    greeted = true;
    window.removeEventListener("scroll", onFirstScroll);
    setMood("wave", 1000);
    show(
      "سلام! من آرمو هستم، دستیار این سایت. هر جای صفحه کلیک کنی، همان بخش را برایت توضیح می‌دهم.",
      { speak: false }
    );
  };

  const scrollGate = () => Math.max(220, window.innerHeight * 0.5);

  const onFirstScroll = () => {
    if (window.scrollY < scrollGate()) return;
    greet();
  };

  const heroEditor = document.querySelector(".float-code");
  const heroEditorVisible =
    heroEditor && getComputedStyle(heroEditor).display !== "none";

  if (heroEditorVisible) {
    window.addEventListener("scroll", onFirstScroll, { passive: true });
    setTimeout(() => {
      if (window.scrollY >= scrollGate()) greet();
    }, 2400);
  } else {
    setTimeout(greet, 1600);
  }

  setTimeout(() => {
    if (interacted || !greeted) return;
    show("نکته: روی کارت‌های خدمات یا بخش «فرایند» کلیک کن؛ من توضیح می‌دهم.", { speak: false });
  }, 17000);

  /* ---------------- expose for tests ---------------- */

  window.amoraAssistant = {
    show,
    hide,
    hintFor,
    hasVoice: () => Boolean(voice.fa),
    isOpen: () => root.dataset.open === "true",
    getMessage: () => lastMessage
  };
})();
