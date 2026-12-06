/* =========================================================
   AMORA — chat page (چت با آرمو)
   Fully client-side conversation with contextual replies,
   typing indicator, quick replies and history backup.
   Not a production chatbot backend; replies are local rules.
   ========================================================= */

(() => {
  "use strict";

  const MESSAGES_KEY = "amora-chat-backup-v1";

  const messagesEl = document.querySelector("#chat-messages");
  const formEl = document.querySelector("#chat-form");
  const inputEl = document.querySelector("#chat-input");
  const sendBtn = document.querySelector("#chat-send");
  const quickEl = document.querySelector("#chat-quick");
  const backupBtn = document.querySelector("#chat-backup-btn");
  const clearBtn = document.querySelector("#chat-clear-btn");

  const state = { messages: [], typing: false, timer: null };

  /* ---------------- helpers ---------------- */

  const formatTime = (stamp) => {
    const date = stamp ? new Date(stamp) : new Date();
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
  };

  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  const avatarMarkup = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>
      <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>
    </svg>
  `;

  function saveHistory() {
    try {
      window.localStorage.setItem(
        MESSAGES_KEY,
        JSON.stringify({ messages: state.messages, updatedAt: Date.now() })
      );
    } catch (error) {
      /* storage unavailable */
    }
  }

  function clearHistory() {
    try {
      window.localStorage.removeItem(MESSAGES_KEY);
    } catch (error) {
      /* storage unavailable */
    }
  }

  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(MESSAGES_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (Array.isArray(data && data.messages)) {
        state.messages = data.messages.filter(
          (m) => m && (m.role === "bot" || m.role === "user") && typeof m.text === "string"
        );
        return true;
      }
    } catch (error) {
      /* corrupted backup -> start fresh */
    }
    return false;
  }

  const scrollToBottom = () => {
    const el = messagesEl;
    if (el) el.scrollTop = el.scrollHeight;
  };

  /* ---------------- rendering ---------------- */

  const createAvatar = () => {
    const avatar = document.createElement("span");
    avatar.className = "msg-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML = avatarMarkup;
    return avatar;
  };

  const createEmptyState = () => {
    const empty = document.createElement("div");
    empty.className = "chat-empty";

    const orb = document.createElement("span");
    orb.className = "chat-empty-orb";
    orb.setAttribute("aria-hidden", "true");
    orb.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 2.8l2.1 6.1 6.1 2.1-6.1 2.1L12 19.2l-2.1-6.1L3.8 11l6.1-2.1z"/>
        <path d="M19 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>
      </svg>
    `;

    const title = document.createElement("h3");
    title.className = "chat-empty-title";
    title.textContent = "چطور می‌توانم کمکت کنم؟";

    const text = document.createElement("p");
    text.className = "chat-empty-text";
    text.textContent =
      "هر سؤالی درباره‌ی طراحی، توسعه یا پشتیبانی داری همین‌جا بنویس؛ آرمو در چند ثانیه پاسخ می‌دهد.";

    const tags = document.createElement("div");
    tags.className = "chat-empty-tags";
    for (const label of ["طراحی محصول", "توسعه‌ی نرم‌افزار", "مشاوره‌ی فنی"]) {
      const tag = document.createElement("span");
      tag.className = "chat-empty-tag";
      tag.textContent = label;
      tags.appendChild(tag);
    }

    empty.append(orb, title, text, tags);
    return empty;
  };

  const createBubble = (msg) => {
    const isBot = msg.role === "bot";

    const bubble = document.createElement("div");
    bubble.className = `bubble bubble--${isBot ? "bot" : "user"}`;
    bubble.textContent = msg.text;

    const meta = document.createElement("p");
    meta.className = "msg-meta";

    const author = document.createElement("span");
    author.textContent = isBot ? "آرمو" : "شما";

    const sep = document.createElement("span");
    sep.className = "msg-meta-sep";
    sep.setAttribute("aria-hidden", "true");

    const time = document.createElement("span");
    time.className = "msg-meta-time";
    time.textContent = formatTime(msg.at);

    meta.append(author, sep, time);

    const content = document.createElement("div");
    content.className = "msg-content";
    content.append(bubble, meta);

    const row = document.createElement("div");
    row.className = `msg msg--${isBot ? "bot" : "user"}`;

    if (isBot) row.appendChild(createAvatar());
    row.appendChild(content);
    return row;
  };

  const renderMessages = () => {
    if (!messagesEl) return;
    messagesEl.innerHTML = "";

    if (!state.messages.length) {
      messagesEl.appendChild(createEmptyState());
      return;
    }

    for (const msg of state.messages) {
      const node = createBubble(msg);
      node.classList.add("msg--no-anim");
      messagesEl.appendChild(node);
    }
    scrollToBottom();
  };

  const pushMessage = (msg) => {
    state.messages.push(msg);
    saveHistory();
    if (!messagesEl) return;

    const empty = messagesEl.querySelector(".chat-empty");
    if (empty) empty.remove();

    messagesEl.appendChild(createBubble(msg));
    scrollToBottom();
  };

  const showTyping = () => {
    if (!messagesEl) return;
    state.typing = true;
    if (sendBtn) sendBtn.disabled = true;

    const row = document.createElement("div");
    row.className = "msg msg--bot msg--typing";
    row.setAttribute("aria-live", "polite");

    const bubble = document.createElement("div");
    bubble.className = "bubble bubble--bot bubble--typing";
    bubble.setAttribute("aria-label", "آرمو در حال نوشتن است");
    for (let i = 0; i < 3; i += 1) {
      const dot = document.createElement("i");
      bubble.appendChild(dot);
    }

    const content = document.createElement("div");
    content.className = "msg-content";
    content.appendChild(bubble);

    row.appendChild(createAvatar());
    row.appendChild(content);
    messagesEl.appendChild(row);
    scrollToBottom();
  };

  const hideTyping = () => {
    state.typing = false;
    if (sendBtn) sendBtn.disabled = false;
    const typingRow = messagesEl && messagesEl.querySelector(".msg--typing");
    if (typingRow) typingRow.remove();
  };

  /* ---------------- bot brain ---------------- */

  const botReplyFor = (text) => {
    const t = String(text);
    const has = (...words) => words.some((w) => t.includes(w));

    if (has("سلام", "درود", "hi", "hello", "hey", "صبح بخیر", "عصر بخیر", "شب بخیر")) {
      return pick([
        "سلام! من آرمو هستم، دستیار گفتگوی AMORA. برای شروع، درباره‌ی خدمات ما بپرس یا از سؤال‌هایی مثل «قیمت» یا «فرایند» استفاده کن.",
        "درود! خوش آمدی. آرمو، دستیار هوشمند اینجاست؛ بفرمای تا درباره‌ی طراحی، توسعه یا پشتیبانی به تو کمک کنم."
      ]);
    }

    if (has("خدمات", "قیمت", "هزینه", "تعرفه", "تخفیف", "چند", "چندتایی")) {
      return pick([
        "AMORA سه خدمت اصلی دارد: طراحی وب و اپلیکیشن، توسعه نرم‌افزار سفارشی و مشاوره فنی. برای برآورد دقیق، نیازها و محدوده‌ی پروژه را با هماهنگی اولین قدم، مطرح کنی.",
        "برای برآورد هزینه، باید ابتدا ایده و نیاز کسب‌وکارت را روشن کنیم؛ هزینه بر اساس scope واقعی محاسبه می‌شود."
      ]);
    }

    if (has("فرایند", "مرحله", "مرحله‌ای", "پروژه", "گام", "تیم")) {
      return pick([
        "فرایند کاری ما چهار مرحله‌ای است: کشف و تحلیل، طراحی تجربه، توسعه و تست، و در پایان تحویل و پشتیبانی. جزئیات کامل در بخش «فرایند» هست.",
        "مسیر هر پروژه از ایده تا تحویل چهار مرحله می‌برد؛ توضیح کامل آن در صفحه‌ی «فرایند» خواندنی است."
      ]);
    }

    if (has("پشتیب", "نگهد", "تعمیر", "bug", "مشکل", "درخواست")) {
      return pick([
        "بخش پشتیبانی و نگهداری پس از تحویل است؛ به‌روزرسانی، پایش و پشتیبانی مداوم. اگر مشکلی داری، جزئیاتش را بنویس تا پیگیری شود.",
        "پشتیبانی پس از تحویل ادامه دارد؛ به‌روزرسانی و پایش مداوم بخش جدایی‌ناپذیر این خدمت است."
      ]);
    }

    if (has("مدیر", "تیم", "امیر", "همکار", "شرکت")) {
      return pick([
        "بخش مدیریت AMORA در صفحه‌ی «مدیریت» معرفی شده؛ امیر علی ابراهیم زاده هدایت بخش مدیریتی را بر عهده دارد.",
        "تیم AMORA از مدیریت بخش تا اجرای پروژه با هماهنگی و نظم پیش می‌رود."
      ]);
    }

    if (has("تشکر", "مرسی", "ممنون")) {
      return "خواهش می‌کنم! برای هر سوال تخصصی‌تر بفرمای تا دقیق‌تر راهنمایی‌کنم.";
    }

    if (has("خدانگ", "بای", "فعلا")) {
      return "خدانگهدار! هر وقت نیاز بود، من در خدمتت بودم؛ در صفحه‌ی «خدمات» هم می‌توانی جزئیات بیشتر ببینی.";
    }

    return pick([
      "این درخواست را ثبت کردم. برای راهنمایی دقیق‌تر، بخش «خدمات» یا «فرایند» را ببین یا پیام تخصصی‌تری بفرست.",
      "متوجه شدم سؤال بیشتری داری؛ جزئیات فنی را در بخش «خدمات» می‌توانی بخوانی یا همین‌جا بنویس."
    ]);
  };

  /* ---------------- actions ---------------- */

  const send = (raw) => {
    const text = String(raw || "").trim();
    if (!text || state.typing) return;

    pushMessage({ role: "user", text, at: Date.now() });
    inputEl.value = "";
    if (sendBtn) sendBtn.disabled = false;

    const reply = botReplyFor(text);
    showTyping();

    state.timer = window.setTimeout(() => {
      hideTyping();
      pushMessage({ role: "bot", text: reply, at: Date.now() });
    }, 900 + Math.random() * 900);
  };

  const onSubmit = (event) => {
    event.preventDefault();
    send(inputEl.value);
  };

  const onQuick = (event) => {
    const chip = event.target.closest(".chat-chip");
    if (!chip) return;
    send(chip.textContent);
  };

  const exportBackup = () => {
    const payload = {
      app: "AMORA",
      page: "chat",
      kind: "conversation-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      messages: state.messages
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `amora-chat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const clearChat = () => {
    window.clearTimeout(state.timer);
    state.typing = false;
    if (sendBtn) sendBtn.disabled = false;
    state.messages = [];
    clearHistory();
    renderMessages();
    if (inputEl) inputEl.focus();
  };

  /* ---------------- init ---------------- */

  const initQuickReplies = () => {
    if (!quickEl) return;
    const chips = [
      { text: "سلام", value: "سلام" },
      { text: "خدمات شما چیست؟", value: "خدمات شما چیست؟" },
      { text: "فرایند چطور است؟", value: "فرایند چطور است؟" },
      { text: "قیمت و هزینه", value: "قیمت و هزینه" },
      { text: "پشتیبانی", value: "پشتیبانی" }
    ];
    quickEl.innerHTML = "";
    for (const chip of chips) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chat-chip";

      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("class", "chat-chip-icon");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = `<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>`;

      const label = document.createElement("span");
      label.textContent = chip.text;

      button.append(icon, label);
      button.addEventListener("click", onQuick);
      quickEl.appendChild(button);
    }
  };

  const init = () => {
    if (loadHistory()) {
      renderMessages();
    } else {
      pushMessage({
        role: "bot",
        text: "سلام! من آرمو هستم، دستیار گفتگوی AMORA. برای شروع، بفرمای تا درباره‌ی خدمات، فرایند یا پشتیبانی به تو کمک کنم.",
        at: Date.now()
      });
    }

    formEl.addEventListener("submit", onSubmit);
    if (backupBtn) backupBtn.addEventListener("click", exportBackup);
    if (clearBtn) clearBtn.addEventListener("click", clearChat);
  };

  if (messagesEl && formEl && inputEl && sendBtn && quickEl && backupBtn && clearBtn) {
    initQuickReplies();
    init();
  }
})();
