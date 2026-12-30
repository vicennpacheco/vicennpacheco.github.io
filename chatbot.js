(() => {
  "use strict";

  // Single place to configure the Cloudflare Worker endpoint (e.g.
  // "https://ask-the-lighthouse.<subdomain>.workers.dev/ask").
  // Leave empty until deployed; also add its origin to connect-src in index.html CSP.
  const WORKER_URL = "https://ask-the-lighthouse.vicennpacheco.workers.dev/ask";

  const CONTACT_EMAIL = "vpa.2007.vpa@gmail.com";
  const CONTACT_MAILTO = "mailto:" + CONTACT_EMAIL;
  const MAX_QUESTION_CHARS = 300;
  const REQUEST_TIMEOUT_MS = 12000;

  // Fixed client-side URL allowlist matching the server allowlist.
  const ALLOWED_URLS = new Set([
    CONTACT_MAILTO,
    "https://github.com/vicennpacheco",
    "https://www.linkedin.com/in/vicente-pacheco-aguilera-89a660393",
    "https://github.com/vicennpacheco/esa-adb-audit",
    "https://github.com/vicennpacheco/AST-Navigator-MCP",
    "https://github.com/vicennpacheco/baby-tracker",
    "https://github.com/vicennpacheco/QA-Bot",
  ]);

  // Preset answers run 100% locally in the browser with no network calls.
  const PRESETS = [
    {
      id: "availability",
      label: "Summer 2027 availability",
      cards: [
        {
          text: "Vicente Pacheco Aguilera is a second-year Software Engineering student at Universidad de Málaga, based in Málaga, Spain. He is available for a full-time internship in summer 2027.",
          link: { url: CONTACT_MAILTO, label: "Email Vicente (" + CONTACT_EMAIL + ")" },
        },
      ],
    },
    {
      id: "esa",
      label: "Why did ESA-ADB Audit fail?",
      cards: [
        {
          text: "ESA-ADB Audit failed its own final test by one fault. It avoided 13 of 17 repeated alerts, when the goal was at least 9. But it hid 2 of 36 real faults, and the limit was 1. The rules were set before the test, which ran just once.",
          link: {
            url: "https://github.com/vicennpacheco/esa-adb-audit",
            label: "View ESA-ADB Audit on GitHub",
          },
        },
        {
          text: "The idea for the memory system was Vicente's, and AI agents wrote the code under his supervision. It is an independent student project, not affiliated with or endorsed by ESA.",
          link: null,
        },
      ],
    },
    {
      id: "ast",
      label: "What does AST-Navigator-MCP do?",
      cards: [
        {
          text: "AST-Navigator-MCP helps AI agents find their way through JavaScript and TypeScript repositories. It follows the syntax tree, so the agent reads only the lines it needs instead of whole files.",
          link: {
            url: "https://github.com/vicennpacheco/AST-Navigator-MCP",
            label: "View AST-Navigator-MCP on GitHub",
          },
        },
        {
          text: "It is an MCP server written in TypeScript. Its tools are read-only, access is isolated and it has 71 tests.",
          link: null,
        },
      ],
    },
    {
      id: "nidly-qa",
      label: "Nidly & QA-Bot in brief",
      cards: [
        {
          text: "Nidly is an app for families to log their baby’s day. What one person logs shows up on everyone else’s phone. The MVP has been in production since October 2026, and one family uses it on iOS and Android.",
          link: {
            url: "https://github.com/vicennpacheco/baby-tracker",
            label: "View Nidly (baby-tracker) on GitHub",
          },
        },
        {
          text: "QA-Bot is a command-line tool that crawls websites, including pages behind a login. It flags console errors, broken links and forms that fail.",
          link: {
            url: "https://github.com/vicennpacheco/QA-Bot",
            label: "View QA-Bot on GitHub",
          },
        },
      ],
    },
    {
      id: "education-contact",
      label: "Studies, skills & contact",
      cards: [
        {
          text: "B.Eng. in Software Engineering at Universidad de Málaga (2025 to 2029), accepted to Warsaw University of Technology via Erasmus+ (2027 to 2028), after a 4.0/4.0 GPA US High School Diploma at Patoka High School, Illinois (May 2025).",
          link: null,
        },
        {
          text: "Native Spanish and C1 English (Aptis ESOL, British Council, October 2026). Works with Python, TypeScript, JavaScript, Java, C, SQL, R, Playwright, Node.js, Git, pandas, scikit-learn, Streamlit, Azure Data Explorer, MCP servers and Claude Code.",
          link: {
            url: "https://github.com/vicennpacheco",
            label: "GitHub (@vicennpacheco)",
          },
        },
        {
          text: "Reach Vicente at " + CONTACT_EMAIL + " or on LinkedIn.",
          link: {
            url: "https://www.linkedin.com/in/vicente-pacheco-aguilera-89a660393",
            label: "LinkedIn profile",
          },
        },
      ],
    },
  ];

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  }

  function buildLighthouseIcon() {
    const svg = svgEl("svg", {
      class: "lh-icon",
      viewBox: "0 0 40 40",
      "aria-hidden": "true",
      focusable: "false",
    });

    // Twin golden light beams (visible when panel is open)
    const beams = svgEl("g", { class: "lh-beams" });
    beams.append(
      svgEl("path", { d: "M16 11 2 4v14Z", fill: "#ffcf69", opacity: "0.85" }),
      svgEl("path", { d: "M24 11 38 4v14Z", fill: "#ffcf69", opacity: "0.85" }),
    );
    svg.append(beams);

    // Base sea wave & stone plinth
    svg.append(
      svgEl("path", {
        d: "M7 35q6-3 13 0t13 0",
        stroke: "#8ee0d8",
        "stroke-width": "2.4",
        "stroke-linecap": "round",
        fill: "none",
      }),
      svgEl("rect", { x: "12", y: "30", width: "16", height: "4", rx: "1.5", fill: "#d9c79b" }),
      // White coastal tower body (La Farola style)
      svgEl("path", { d: "M15 30 16.6 15h6.8L25 30Z", fill: "#fff7dd" }),
      // Terracotta band
      svgEl("path", { d: "M15.8 23.5h8.4l.3 3.2h-9Z", fill: "#e35b32" }),
      // Gallery deck
      svgEl("rect", { x: "14.5", y: "13.5", width: "11", height: "2.2", rx: "1", fill: "#ffbf44" }),
      // Lantern glass room
      svgEl("rect", {
        class: "lh-glass",
        x: "16.8",
        y: "8.2",
        width: "6.4",
        height: "5.3",
        rx: "1",
      }),
      // Cupola dome & finial
      svgEl("path", { d: "M16 8.5q4-4.5 8 0Z", fill: "#e35b32" }),
      svgEl("circle", { cx: "20", cy: "4.6", r: "1.2", fill: "#ffbf44" }),
    );

    return svg;
  }

  function isSafeWorkerUrl(url) {
    if (typeof url !== "string" || !url.trim()) return false;
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol === "https:") return true;
      if (
        parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  function cleanClientText(str, maxLen) {
    if (typeof str !== "string") return "";
    return str.replace(/[\u0000-\u001f\u007f-\u009f]+/g, " ").trim().slice(0, maxLen);
  }

  function createSafeLink(linkObj) {
    if (!linkObj || typeof linkObj.url !== "string" || !ALLOWED_URLS.has(linkObj.url)) {
      return null;
    }
    const label =
      linkObj.url === CONTACT_MAILTO
        ? CONTACT_EMAIL
        : cleanClientText(linkObj.label, 64) || linkObj.url;
    const anchor = el("a", "lh-card-link", label);
    anchor.setAttribute("href", linkObj.url);
    if (linkObj.url.startsWith("https://")) {
      anchor.setAttribute("target", "_blank");
      anchor.setAttribute("rel", "noopener noreferrer");
    }
    return anchor;
  }

  function renderCards(container, cards) {
    const list = el("div", "lh-cards");
    for (const card of cards) {
      if (!card) continue;
      const safeText = cleanClientText(card.text, 600);
      if (!safeText) continue;
      const box = el("div", "lh-card");
      box.append(el("p", "", safeText));
      const safeLink = createSafeLink(card.link);
      if (safeLink) box.append(safeLink);
      list.append(box);
    }
    container.append(list);
  }

  function mount() {
    if (!document.body) return;

    const root = el("aside", "lh-root");
    root.setAttribute("aria-label", "Ask the lighthouse assistant");

    const panel = el("section", "lh-panel");
    panel.id = "lh-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", "lh-title");
    panel.setAttribute("aria-describedby", "lh-subtitle");
    panel.hidden = true;

    // Header
    const header = el("div", "lh-header");
    const headMain = el("div", "lh-head-main");
    headMain.append(buildLighthouseIcon());
    const headText = el("div");
    const title = el("h2", "lh-title", "Ask the lighthouse");
    title.id = "lh-title";
    title.tabIndex = -1;
    const subtitle = el("p", "lh-subtitle", "Verified facts from Vicente's portfolio.");
    subtitle.id = "lh-subtitle";
    headText.append(title, subtitle);
    headMain.append(headText);

    const closeBtn = el("button", "lh-close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close assistant");
    closeBtn.textContent = "×";
    header.append(headMain, closeBtn);

    // Body
    const body = el("div", "lh-body");
    const log = el("div", "lh-log");
    log.setAttribute("aria-live", "polite");
    log.setAttribute("aria-relevant", "additions text");

    // Initial welcome card
    const welcome = el("div", "lh-entry");
    renderCards(welcome, [
      {
        text: "Pick a quick question below for an instant answer, without leaving your browser.",
        link: null,
      },
    ]);
    log.append(welcome);

    // Preset chips
    const presetsWrap = el("div", "lh-presets-wrap");
    presetsWrap.append(el("p", "lh-presets-label", "Quick questions"));
    const presetsGroup = el("div", "lh-presets");
    presetsGroup.setAttribute("role", "group");
    presetsGroup.setAttribute("aria-label", "Quick questions");

    const presetButtons = [];
    for (const preset of PRESETS) {
      const btn = el("button", "lh-preset", preset.label);
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      btn.dataset.preset = preset.id;
      btn.addEventListener("click", () => {
        for (const other of presetButtons) {
          other.setAttribute("aria-pressed", String(other === btn));
        }
        const entry = el("div", "lh-entry");
        entry.append(el("p", "lh-question-tag", preset.label));
        renderCards(entry, preset.cards);
        log.replaceChildren(entry);
        body.scrollTop = 0;
      });
      presetButtons.push(btn);
      presetsGroup.append(btn);
    }
    presetsWrap.append(presetsGroup);
    body.append(log, presetsWrap);
    panel.append(header, body);

    // Optional live Worker form — only shown when WORKER_URL is configured
    const endpoint = isSafeWorkerUrl(WORKER_URL) ? WORKER_URL.trim() : "";
    let inputEl = null;

    if (endpoint) {
      const formWrap = el("div", "lh-form-wrap");
      const form = el("form", "lh-form");
      form.setAttribute("novalidate", "");

      const inputLabel = el("label", "sr", "Ask a question about Vicente");
      inputLabel.setAttribute("for", "lh-input");

      inputEl = el("input", "lh-input");
      inputEl.id = "lh-input";
      inputEl.type = "text";
      inputEl.enterKeyHint = "send";
      inputEl.maxLength = MAX_QUESTION_CHARS;
      inputEl.autocomplete = "off";
      inputEl.placeholder = "Ask about projects, skills, dates...";
      inputEl.setAttribute("aria-describedby", "lh-notice");

      const sendBtn = el("button", "lh-send", "Ask");
      sendBtn.type = "submit";

      const notice = el(
        "p",
        "lh-notice",
        "AI chooses among pre-written answers and can pick the wrong one. Questions are processed via Cloudflare Workers AI; please don't enter personal data.",
      );
      notice.id = "lh-notice";

      let busy = false;
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (busy) return;

        // Normalize whitespace to single spaces and strip characters the Worker rejects.
        const raw = inputEl.value
          .normalize("NFC")
          .replace(/[\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, "")
          .replace(/[\u0000-\u001f\u007f-\u009f]+/g, " ")
          .trim();
        if (!raw) {
          const entry = el("div", "lh-entry");
          const st = el("p", "lh-status", "Write a short question first, or pick one of the quick questions.");
          st.setAttribute("role", "status");
          entry.append(st);
          log.replaceChildren(entry);
          inputEl.focus();
          return;
        }
        const question = Array.from(raw).slice(0, MAX_QUESTION_CHARS).join("");

        for (const btn of presetButtons) btn.setAttribute("aria-pressed", "false");
        busy = true;
        inputEl.blur();
        sendBtn.disabled = true;
        inputEl.disabled = true;

        const loadingEntry = el("div", "lh-entry");
        loadingEntry.append(el("p", "lh-question-tag", question));
        const loadingStatus = el("p", "lh-status", "Checking Vicente's notes...");
        loadingStatus.dataset.tone = "loading";
        loadingStatus.setAttribute("role", "status");
        loadingEntry.append(loadingStatus);
        log.replaceChildren(loadingEntry);
        body.scrollTop = 0;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question }),
            credentials: "omit",
            cache: "no-store",
            referrerPolicy: "no-referrer",
            signal: controller.signal,
          });

          const answerEntry = el("div", "lh-entry");
          answerEntry.append(el("p", "lh-question-tag", question));

          if (res.status === 429) {
            const st = el(
              "p",
              "lh-status",
              "Rate limit reached for now. Please wait a bit, use the quick questions below, or email Vicente directly.",
            );
            st.dataset.tone = "error";
            st.setAttribute("role", "status");
            answerEntry.append(st);
            const mail = createSafeLink({ url: CONTACT_MAILTO, label: CONTACT_EMAIL });
            if (mail) answerEntry.append(mail);
            log.replaceChildren(answerEntry);
            return;
          }

          if (!res.ok) {
            throw new Error("HTTP_" + res.status);
          }

          const data = await res.json();
          if (data && data.ok === true && Array.isArray(data.cards) && data.cards.length > 0) {
            renderCards(answerEntry, data.cards.slice(0, 3));
          } else {
            const fallbackText =
              data && data.lang === "es"
                ? "No tengo eso apuntado. Puedes escribir directamente a Vicente."
                : "I don't have that written down. You can write to Vicente directly.";
            renderCards(answerEntry, [
              {
                text: fallbackText,
                link: { url: CONTACT_MAILTO, label: CONTACT_EMAIL },
              },
            ]);
          }
          log.replaceChildren(answerEntry);
          inputEl.value = "";
        } catch {
          const errEntry = el("div", "lh-entry");
          errEntry.append(el("p", "lh-question-tag", question));
          const st = el(
            "p",
            "lh-status",
            "The live assistant is unavailable right now. Quick questions still work below, or you can email Vicente directly.",
          );
          st.dataset.tone = "error";
          st.setAttribute("role", "status");
          errEntry.append(st);
          const mail = createSafeLink({ url: CONTACT_MAILTO, label: CONTACT_EMAIL });
          if (mail) errEntry.append(mail);
          log.replaceChildren(errEntry);
        } finally {
          clearTimeout(timer);
          busy = false;
          sendBtn.disabled = false;
          inputEl.disabled = false;
          body.scrollTop = 0;
        }
      });

      form.append(inputLabel, inputEl, sendBtn);
      formWrap.append(form, notice);
      panel.append(formWrap);
    }

    // Launcher button (compact circular lighthouse icon; aria-label + hover tooltip)
    const launcher = el("button", "lh-launcher");
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Ask the lighthouse");
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "lh-panel");
    launcher.setAttribute("aria-haspopup", "dialog");
    const tip = el("span", "lh-launcher-tip", "Ask the lighthouse");
    tip.setAttribute("aria-hidden", "true");
    launcher.append(buildLighthouseIcon(), tip);

    // Phones draw the keyboard over fixed elements, so fit the panel into the part still visible.
    const touch = matchMedia("(pointer: coarse)");
    const view = window.visualViewport;
    function fitAboveKeyboard() {
      const covered = document.documentElement.clientHeight - view.height;
      const typing = !panel.hidden && document.activeElement === inputEl && view.scale < 1.05 && covered > 120;
      root.classList.toggle("lh-typing", typing);
      panel.style.setProperty("--lh-top", view.offsetTop + "px");
      panel.style.setProperty("--lh-height", view.height + "px");
    }
    if (inputEl && view && touch.matches) {
      view.addEventListener("resize", fitAboveKeyboard);
      view.addEventListener("scroll", fitAboveKeyboard);
      inputEl.addEventListener("focus", fitAboveKeyboard);
      inputEl.addEventListener("blur", () => root.classList.remove("lh-typing"));
    }

    function setOpen(open, restoreFocus) {
      panel.hidden = !open;
      launcher.setAttribute("aria-expanded", String(open));
      if (open) {
        // On a phone, focusing the field would open the keyboard before the visitor asks for it.
        if (inputEl && !touch.matches) inputEl.focus();
        else title.focus();
      } else if (restoreFocus) {
        launcher.focus();
      }
    }

    launcher.addEventListener("click", () => {
      setOpen(panel.hidden, false);
    });

    closeBtn.addEventListener("click", () => {
      setOpen(false, true);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) {
        event.preventDefault();
        setOpen(false, true);
      }
    });

    root.append(panel, launcher);
    document.body.append(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
