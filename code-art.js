/* =========================================================
   AMORA · code-art
   A tiny live-coding engine for the decorative code windows.

   - real tokenised syntax highlighting (HTML / CSS / JS / Python)
   - line numbers, active-line highlight, blinking caret
   - character-by-character typing with human pacing
   - starts only when the window scrolls into view
   - falls back to a complete static frame for reduced motion
   - each window has its own ending: compile bar, test chips,
     build log, or a live colour swatch
   ========================================================= */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finishers = [];

  const el = (tag, className) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  };

  /* ---------------------------------------------------------
     tokenisers
     Every one returns arrays of [text, className] so the DOM
     can be built once and then revealed character by character.
     --------------------------------------------------------- */

  function tokenizeHtml(line) {
    const out = [];
    const push = (text, cls) => {
      if (text) out.push([text, cls]);
    };

    let i = 0;
    while (i < line.length) {
      if (line.startsWith("<!--", i)) {
        const end = line.indexOf("-->", i + 4);
        if (end === -1) {
          push(line.slice(i), "tok-comment");
          break;
        }
        push(line.slice(i, end + 3), "tok-comment");
        i = end + 3;
        continue;
      }

      if (line[i] === "<") {
        const opening = line.slice(i).match(/^<\/?([a-zA-Z][\w-]*)/);
        if (!opening) {
          push("<", "tok-punc");
          i += 1;
          continue;
        }

        push(opening[0].startsWith("</") ? "</" : "<", "tok-punc");
        push(opening[1], "tok-tag");
        i += opening[0].length;

        while (i < line.length) {
          const rest = line.slice(i);

          if (rest.startsWith("/>")) {
            push("/>", "tok-punc");
            i += 2;
            break;
          }
          if (rest[0] === ">") {
            push(">", "tok-punc");
            i += 1;
            break;
          }

          const attr = rest.match(/^([a-zA-Z_:][\w:.-]*)/);
          if (attr) {
            push(attr[0], "tok-attr");
            i += attr[0].length;

            const equals = line.slice(i).match(/^\s*=\s*/);
            if (equals) {
              push(equals[0], "tok-punc");
              i += equals[0].length;

              const value = line.slice(i).match(/^("[^"]*"|'[^']*'|[^\s>]+)/);
              if (value) {
                push(value[0], "tok-str");
                i += value[0].length;
              }
            }
            continue;
          }

          const space = rest.match(/^\s+/);
          if (space) {
            push(space[0], "tok-text");
            i += space[0].length;
            continue;
          }

          push(rest[0], "tok-text");
          i += 1;
        }
        continue;
      }

      const nextTag = line.indexOf("<", i);
      const text = nextTag === -1 ? line.slice(i) : line.slice(i, nextTag);
      push(text, "tok-text");
      i += text.length;
    }

    return out;
  }

  function tokenizeByPattern(line, pattern, classes) {
    const out = [];
    let last = 0;
    let match;
    pattern.lastIndex = 0;

    while ((match = pattern.exec(line))) {
      if (match.index > last) out.push([line.slice(last, match.index), "tok-text"]);

      const groups = match.groups || {};
      let cls = "tok-text";
      for (const name of Object.keys(groups)) {
        if (groups[name] !== undefined) {
          cls = classes[name] || "tok-text";
          break;
        }
      }

      out.push([match[0], cls]);
      last = pattern.lastIndex;

      if (match[0].length === 0) pattern.lastIndex += 1;
    }

    if (last < line.length) out.push([line.slice(last), "tok-text"]);
    return out;
  }

  const JS_PATTERN =
    /(?<comment>\/\/.*$)|(?<block>\/\*[\s\S]*?\*\/)|(?<str>`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<kw>\b(?:const|let|var|function|return|if|else|for|of|in|while|new|class|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|this|switch|case|break|continue|do|delete|void|yield)\b)|(?<bool>\b(?:true|false|null|undefined|NaN)\b)|(?<num>\b\d+(?:\.\d+)?\b)|(?<fn>[A-Za-z_$][\w$]*)(?=\s*\()|(?<punc>[{}()[\].,;:=+\-*/<>!&|?]+)/g;

  const PY_PATTERN =
    /(?<comment>#.*$)|(?<str>"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<kw>\b(?:def|return|if|elif|else|for|in|while|import|from|as|with|class|try|except|finally|raise|pass|break|continue|and|or|not|is|lambda|yield|global|nonlocal|assert|del|async|await)\b)|(?<bool>\b(?:True|False|None)\b)|(?<num>\b\d+(?:\.\d+)?\b)|(?<fn>[A-Za-z_]\w*)(?=\s*\()|(?<punc>[{}()[\],.:=+\-*/<>!&|]+)/g;

  const JS_CLASSES = {
    comment: "tok-comment",
    block: "tok-comment",
    str: "tok-str",
    kw: "tok-kw",
    bool: "tok-bool",
    num: "tok-num",
    fn: "tok-fn",
    punc: "tok-punc"
  };

  const PY_CLASSES = {
    comment: "tok-comment",
    str: "tok-str",
    kw: "tok-kw",
    bool: "tok-bool",
    num: "tok-num",
    fn: "tok-fn",
    punc: "tok-punc"
  };

  function tokenizeCss(line) {
    const out = [];
    const push = (text, cls) => {
      if (text) out.push([text, cls]);
    };

    let i = 0;
    while (i < line.length) {
      const rest = line.slice(i);

      if (rest.startsWith("/*")) {
        const end = line.indexOf("*/", i + 2);
        if (end === -1) {
          push(line.slice(i), "tok-comment");
          break;
        }
        push(line.slice(i, end + 2), "tok-comment");
        i = end + 2;
        continue;
      }

      if (rest.startsWith("--")) {
        const variable = rest.match(/^--[\w-]+/);
        if (variable) {
          push(variable[0], "tok-var");
          i += variable[0].length;
          continue;
        }
      }

      const color = rest.match(/^#[0-9a-fA-F]{3,8}\b/);
      if (color) {
        push(color[0], "tok-num");
        i += color[0].length;
        continue;
      }

      const selector = rest.match(/^\.[\w-]+/);
      if (selector) {
        push(selector[0], "tok-sel");
        i += selector[0].length;
        continue;
      }

      const pseudo = rest.match(/^:[\w-]+/);
      if (pseudo) {
        push(pseudo[0], "tok-sel");
        i += pseudo[0].length;
        continue;
      }

      const atRule = rest.match(/^@[\w-]+/);
      if (atRule) {
        push(atRule[0], "tok-kw");
        i += atRule[0].length;
        continue;
      }

      if (rest[0] === '"' || rest[0] === "'") {
        const quote = rest[0];
        const end = rest.indexOf(quote, 1);
        const text = end === -1 ? rest : rest.slice(0, end + 1);
        push(text, "tok-str");
        i += text.length;
        continue;
      }

      if (/[{}();:,]/.test(rest[0])) {
        push(rest[0], "tok-punc");
        i += 1;
        continue;
      }

      if (/[0-9]/.test(rest[0])) {
        const number = rest.match(/^\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms|fr|deg)?/);
        push(number[0], "tok-num");
        i += number[0].length;
        continue;
      }

      const word = rest.match(/^[\w-]+/);
      if (word) {
        const after = line.slice(i + word[0].length);
        if (/^\s*\(/.test(after)) push(word[0], "tok-fn");
        else if (/^\s*:/.test(after)) push(word[0], "tok-prop");
        else push(word[0], "tok-text");
        i += word[0].length;
        continue;
      }

      const space = rest.match(/^\s+/);
      if (space) {
        push(space[0], "tok-text");
        i += space[0].length;
        continue;
      }

      push(rest[0], "tok-text");
      i += 1;
    }

    return out;
  }

  const TOKENIZERS = {
    html: tokenizeHtml,
    css: tokenizeCss,
    js: (line) => tokenizeByPattern(line, JS_PATTERN, JS_CLASSES),
    python: (line) => tokenizeByPattern(line, PY_PATTERN, PY_CLASSES)
  };

  /* ---------------------------------------------------------
     samples
     One distinct language and one distinct finish per section.
     --------------------------------------------------------- */

  const SAMPLES = {
    hero: {
      lang: "html",
      file: "index.html",
      variant: "hero",
      speed: 25,
      jitter: 20,
      linePause: 150,
      punctPause: 45,
      delay: 320,
      stateStart: "در حال ساخت",
      stateDone: "آماده",
      text: `<!-- AMORA · 2026 -->
<section class="hero">
  <h1>AMORA builds</h1>
  <a href="#start">Start</a>
</section>`
    },

    why: {
      lang: "js",
      file: "build.js",
      variant: "tests",
      speed: 22,
      jitter: 16,
      linePause: 120,
      punctPause: 50,
      delay: 140,
      stateStart: "در حال نوشتن",
      stateDone: "تست شد",
      tests: ["تست‌ها ۲۴/۲۴", "بدون خطا", "بیلد ۱.۲s"],
      text: `const ship = (idea) => ({
  design: refine(idea),
  code: test(build(idea)),
  live: true,
});

ship(idea);`
    },

    deploy: {
      lang: "python",
      file: "deploy.py",
      variant: "deploy",
      speed: 17,
      jitter: 15,
      linePause: 120,
      punctPause: 45,
      delay: 180,
      stateStart: "در حال اجرا",
      stateDone: "منتشر شد",
      log: [
        { after: 1, text: "ماژول‌ها بارگذاری شد" },
        { after: 4, text: "باندل ساخته شد" },
        { after: 5, text: "تست‌ها با موفقیت گذشت" },
        { after: 6, text: "انتشار روی سرور" },
        { after: 7, text: "سرویس فعال شد" }
      ],
      text: `from amora import build, test, ship

def deploy(target):
    bundle = build(target)
    if test(bundle):
        ship(bundle, region="fra")
        return "live"
    return "blocked"

deploy("edge")`
    },

    theme: {
      lang: "css",
      file: "theme.css",
      variant: "micro",
      gutter: false,
      speed: 34,
      jitter: 22,
      punctPause: 60,
      delay: 420,
      stateStart: "",
      stateDone: "",
      swatch: "#c9ff4f",
      text: `--accent: #c9ff4f;`
    }
  };

  /* ---------------------------------------------------------
     build one editor
     --------------------------------------------------------- */

  function initEditor(host) {
    if (host.dataset.caReady === "true") return;

    const config = SAMPLES[host.getAttribute("data-code-art")];
    if (!config) return;

    const tokenizer = TOKENIZERS[config.lang] || ((line) => [[line, "tok-text"]]);
    const tokenLines = config.text.replace(/\r/g, "").split("\n").map(tokenizer);

    const root = el("div", `ca ca--${config.variant} ca--${config.lang}`);
    root.setAttribute("dir", "ltr");

    let liveText = null;
    let progressBar = null;
    let swatch = null;
    let logItems = [];

    /* title bar */
    if (config.variant !== "micro") {
      const bar = el("div", "ca-bar");

      const traffic = el("span", "ca-traffic");
      traffic.append(el("i"), el("i"), el("i"));

      const file = el("span", "ca-file");
      file.textContent = config.file;

      const live = el("span", "ca-live");
      const dot = el("i");
      liveText = el("span", "ca-live-text");
      liveText.textContent = config.stateStart;
      live.append(dot, liveText);

      bar.append(traffic, file, live);
      root.appendChild(bar);
    } else {
      const label = el("span", "ca-micro-label");
      label.textContent = config.file;
      root.appendChild(label);
    }

    /* code body */
    const body = el("div", "ca-body");
    const scroll = el("div", "ca-scroll");
    const lineList = el("div", "ca-lines");
    const lineData = [];

    tokenLines.forEach((tokens, index) => {
      const line = el("div", "ca-line");

      if (config.gutter !== false) {
        const number = el("span", "ca-ln");
        number.textContent = String(index + 1);
        line.appendChild(number);
      }

      const source = el("span", "ca-src");
      const spans = tokens.map(([text, cls]) => {
        const span = el("span", cls || "tok-text");
        span.textContent = "";
        source.appendChild(span);
        return { node: span, text };
      });

      line.appendChild(source);
      lineList.appendChild(line);
      lineData.push({
        line,
        source,
        spans,
        full: tokens.map((token) => token[0]).join(""),
        rendered: -1
      });
    });

    scroll.appendChild(lineList);
    body.appendChild(scroll);

    if (config.variant === "deploy") {
      const split = el("div", "ca-split");
      const codePane = el("div", "ca-pane ca-pane--code");
      codePane.appendChild(body);

      const logPane = el("div", "ca-pane ca-pane--log");
      const logHead = el("div", "ca-log-head");
      logHead.textContent = "BUILD LOG";
      const logList = el("ul", "ca-log");

      config.log.forEach((item) => {
        const row = el("li");
        row.dataset.after = String(item.after);
        const mark = el("b");
        mark.textContent = "✓";
        const text = el("span");
        text.textContent = item.text;
        row.append(mark, text);
        logList.appendChild(row);
        logItems.push(row);
      });

      logPane.append(logHead, logList);
      split.append(codePane, logPane);
      root.appendChild(split);
    } else {
      root.appendChild(body);
    }

    /* finish treatments */
    if (config.variant === "hero") {
      const progress = el("div", "ca-progress");
      progressBar = el("i");
      progress.appendChild(progressBar);
      root.appendChild(progress);
    }

    if (config.variant === "tests") {
      const foot = el("div", "ca-foot ca-foot--tests");
      config.tests.forEach((label) => {
        const chip = el("span", "ca-test");
        const check = el("i");
        check.textContent = "✓";
        const text = el("span");
        text.textContent = label;
        chip.append(check, text);
        foot.appendChild(chip);
      });
      root.appendChild(foot);
    }

    if (config.variant === "micro") {
      swatch = el("span", "ca-swatch");
      root.appendChild(swatch);
    }

    /* caret */
    const caret = el("span", "ca-caret");

    const fullText = lineData.map((item) => item.full).join("\n");
    const lineStarts = [];
    let offset = 0;
    lineData.forEach((item) => {
      lineStarts.push(offset);
      offset += item.full.length + 1;
    });

    let cursor = 0;
    let activeLine = -1;
    let started = false;
    let done = false;
    let timer = 0;

    function lineAt(position) {
      let index = 0;
      while (index + 1 < lineStarts.length && position >= lineStarts[index + 1]) {
        index += 1;
      }
      return index;
    }

    function renderLine(index, count) {
      const data = lineData[index];
      if (!data) return;

      const limit = Math.max(0, Math.min(count, data.full.length));
      if (data.rendered === limit) return;

      let remaining = limit;
      for (const span of data.spans) {
        if (remaining >= span.text.length) {
          span.node.textContent = span.text;
          remaining -= span.text.length;
        } else if (remaining > 0) {
          span.node.textContent = span.text.slice(0, remaining);
          remaining = 0;
        } else {
          span.node.textContent = "";
        }
      }

      data.rendered = limit;
    }

    function setActive(index) {
      if (activeLine !== index) {
        lineData.forEach((data, i) => {
          data.line.classList.toggle("is-active", i === index);
        });
        activeLine = index;
      }
      if (lineData[index] && caret.parentNode !== lineData[index].source) {
        lineData[index].source.appendChild(caret);
      }
    }

    function setState(text) {
      if (liveText) liveText.textContent = text;
    }

    function updateProgress() {
      if (!progressBar) return;
      const ratio = fullText.length ? cursor / fullText.length : 1;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    function revealLog(lineNumber) {
      logItems.forEach((item) => {
        if (lineNumber >= Number(item.dataset.after)) item.classList.add("is-on");
      });
    }

    function finish() {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      cursor = fullText.length;

      lineData.forEach((data, index) => renderLine(index, data.full.length));
      setActive(lineData.length - 1);
      updateProgress();

      root.classList.remove("is-typing");
      root.classList.add("is-done");
      setState(config.stateDone);

      logItems.forEach((item) => item.classList.add("is-on"));

      if (swatch && config.swatch) {
        root.style.setProperty("--ca-swatch", config.swatch);
      }
    }

    function tick() {
      if (done) return;

      const before = cursor;
      const step = Math.random() < 0.42 ? 2 : 1;
      cursor = Math.min(fullText.length, cursor + step);

      const oldLine = lineAt(before);
      const newLine = lineAt(Math.min(cursor, fullText.length - 1));

      if (newLine !== oldLine) {
        for (let index = oldLine; index < newLine; index += 1) {
          renderLine(index, lineData[index].full.length);
        }
        setActive(newLine);
      }

      const column = cursor - lineStarts[newLine];
      renderLine(newLine, Math.min(column, lineData[newLine].full.length));
      updateProgress();
      revealLog(newLine + 1);

      if (cursor >= fullText.length) {
        finish();
        return;
      }

      const typed = fullText[cursor - 1] || "";
      let wait = config.speed + Math.random() * config.jitter;

      if (typed === "\n") wait += config.linePause;
      else if (typed === ";" || typed === "{" || typed === "}") wait += config.punctPause;
      else if (typed === " ") wait += 2;

      timer = window.setTimeout(tick, wait);
    }

    function start() {
      if (started) return;
      started = true;

      setActive(0);
      root.classList.add("is-typing");

      if (reduceMotion.matches) {
        finish();
        return;
      }

      timer = window.setTimeout(tick, config.delay || 0);
    }

    host.replaceChildren(root);
    host.dataset.caReady = "true";
    finishers.push(finish);

    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      start();
      return;
    }

    const observerTarget =
      config.variant === "micro" ? host.closest(".about-console") || host : host;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          start();
          return;
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
    );

    observer.observe(observerTarget);
  }

  document.querySelectorAll("[data-code-art]").forEach(initEditor);

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", (event) => {
      if (!event.matches) return;
      finishers.forEach((finish) => finish());
    });
  }
})();
