(function () {
  "use strict";

  var data = window.NKPortfolioData;
  if (!data) {
    return;
  }

  var state = {
    activeFilter: "all",
    activeSkill: null,
    runTimers: [],
    toastTimer: null,
    supportsDisplayTransition: undefined
  };

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function highlightCode(rawCode, lang) {
    var tokenRegex = lang === "json"
      ? /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|\b(\d+(?:\.\d+)?)\b/g
      : /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|\b(public|private|protected|class|record|enum|delegate|interface|abstract|virtual|override|static|void|int|double|string|var|new|return|using|base|is|or|where|null|true|false)\b|\b(Developer|List|GraphicPoint|Dictionary|Operation|UserTextsMemento|IMemento|UserTexts|Memory|Stack|Information|PDF|SquareMatrix|MatrixsInfo|FileStream|XmlSerializer)\b|\b(\d+(?:\.\d+)?)\b/g;

    var result = "";
    var lastIndex = 0;
    var match;

    while ((match = tokenRegex.exec(rawCode)) !== null) {
      if (match.index > lastIndex) {
        result += escapeHtml(rawCode.slice(lastIndex, match.index));
      }

      if (lang === "json") {
        if (match[1]) {
          var cls = match[2] ? "tok-type" : "tok-str";
          result += '<span class="' + cls + '">' + escapeHtml(match[1]) + "</span>" + escapeHtml(match[2] || "");
        } else if (match[3]) {
          result += '<span class="tok-kw">' + escapeHtml(match[3]) + "</span>";
        } else if (match[4]) {
          result += '<span class="tok-num">' + escapeHtml(match[4]) + "</span>";
        }
      } else {
        if (match[1]) {
          result += '<span class="tok-com">' + escapeHtml(match[1]) + "</span>";
        } else if (match[2]) {
          result += '<span class="tok-str">' + escapeHtml(match[2]) + "</span>";
        } else if (match[3]) {
          result += '<span class="tok-kw">' + escapeHtml(match[3]) + "</span>";
        } else if (match[4]) {
          result += '<span class="tok-type">' + escapeHtml(match[4]) + "</span>";
        } else if (match[5]) {
          result += '<span class="tok-num">' + escapeHtml(match[5]) + "</span>";
        }
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < rawCode.length) {
      result += escapeHtml(rawCode.slice(lastIndex));
    }
    return result;
  }

  /* -------------------------------------------------------------------------
   * 1. Theme Manager
   * ---------------------------------------------------------------------- */
  function applyTheme(theme, persist) {
    var normalized = theme === "light" ? "light" : "dark";
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", normalized);
    }
    document.documentElement.dataset.theme = normalized;

    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      var isLight = normalized === "light";
      toggle.setAttribute("aria-pressed", String(isLight));
      toggle.setAttribute(
        "aria-label",
        isLight ? "Переключить на тёмную тему" : "Переключить на светлую тему"
      );
    }

    if (persist) {
      try {
        localStorage.setItem("color-scheme", normalized);
      } catch (e) {}
    }
  }

  function initTheme() {
    var current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    applyTheme(current, false);

    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        applyTheme(next, true);
      });
    }

    window.addEventListener("storage", function (event) {
      if (event.key === "color-scheme" && (event.newValue === "light" || event.newValue === "dark")) {
        applyTheme(event.newValue, false);
      }
    });
  }

  /* -------------------------------------------------------------------------
   * 2. Scroll Progress Fallback
   * ---------------------------------------------------------------------- */
  function initScrollProgressFallback() {
    var bar = document.getElementById("scroll-progress");
    if (!bar) return;
    if (window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll()")) {
      return;
    }

    function update() {
      var scrollable = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      bar.style.setProperty("--scroll-progress", String(ratio));
    }

    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* -------------------------------------------------------------------------
   * 3. Reveals & Active Navigation Tracking
   * ---------------------------------------------------------------------- */
  function initRevealsAndNavTracking() {
    document.documentElement.classList.add("js-ready");

    var revealEls = document.querySelectorAll("[data-reveal]");
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.remove("reveal-pending");
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
      );

      revealEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          el.classList.add("is-visible");
        } else {
          el.classList.add("reveal-pending");
          revealObserver.observe(el);
        }
      });
    }

    if ("IntersectionObserver" in window) {
      var sections = document.querySelectorAll("main section[id]");
      var navLinks = document.querySelectorAll("[data-section]");
      var navObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var id = entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle("is-active", link.dataset.section === id);
            });
          });
        },
        { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
      );
      sections.forEach(function (sec) {
        navObserver.observe(sec);
      });
    }
  }

  /* -------------------------------------------------------------------------
   * 4. Spotlight Hover Effect (Fine Pointer Only)
   * ---------------------------------------------------------------------- */
  function bindSpotlight(container) {
    if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || prefersReducedMotion()) {
      return;
    }

    var cards = container.querySelectorAll(".spotlight-card");
    cards.forEach(function (card) {
      if (card.dataset.spotlightBound === "1") return;
      card.dataset.spotlightBound = "1";
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mouse-x", event.clientX - rect.left + "px");
        card.style.setProperty("--mouse-y", event.clientY - rect.top + "px");
      });
    });
  }

  /* -------------------------------------------------------------------------
   * 5. Hero IDE Tabs & Simulated dotnet run
   * ---------------------------------------------------------------------- */
  function renderIdeTab(tabKey) {
    var tabData = data.IDE_TABS[tabKey];
    if (!tabData) return;

    var tabs = Array.prototype.slice.call(document.querySelectorAll(".ide-tab"));
    tabs.forEach(function (btn) {
      var isSelected = btn.dataset.tab === tabKey;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
      btn.setAttribute("tabindex", isSelected ? "0" : "-1");
      if (isSelected) {
        var panel = document.getElementById("ide-panel");
        if (panel) panel.setAttribute("aria-labelledby", btn.id);
      }
    });

    var codeEl = document.getElementById("ide-code");
    if (codeEl) {
      codeEl.className = "language-" + tabData.lang;
      codeEl.innerHTML = highlightCode(tabData.code, tabData.lang);
    }
  }

  function clearRunTimers() {
    state.runTimers.forEach(function (id) {
      clearTimeout(id);
    });
    state.runTimers = [];
  }

  function appendConsoleLine(container, line) {
    var span = document.createElement("span");
    span.className = "console-line tone-" + line.tone;
    span.textContent = line.text;
    container.appendChild(span);
  }

  function initHeroIde() {
    renderIdeTab("developer");

    var tabs = Array.prototype.slice.call(document.querySelectorAll(".ide-tab"));
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        renderIdeTab(tab.dataset.tab);
      });

      tab.addEventListener("keydown", function (event) {
        var nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;

        if (nextIndex !== null) {
          event.preventDefault();
          var target = tabs[nextIndex];
          renderIdeTab(target.dataset.tab);
          target.focus();
        }
      });
    });

    var runBtn = document.getElementById("ide-run-btn");
    var consoleEl = document.getElementById("ide-console");
    var statusEl = document.getElementById("ide-status");

    if (runBtn && consoleEl) {
      runBtn.addEventListener("click", function () {
        clearRunTimers();
        consoleEl.hidden = false;
        consoleEl.innerHTML = "";

        if (prefersReducedMotion()) {
          data.DOTNET_RUN_LINES.forEach(function (line) {
            appendConsoleLine(consoleEl, line);
          });
          if (statusEl) statusEl.textContent = "Completed (0 errors)";
          return;
        }

        if (statusEl) statusEl.textContent = "Building...";
        data.DOTNET_RUN_LINES.forEach(function (line, idx) {
          var timerId = setTimeout(function () {
            appendConsoleLine(consoleEl, line);
            if (idx === data.DOTNET_RUN_LINES.length - 1 && statusEl) {
              statusEl.textContent = "Completed (0 errors)";
            }
          }, idx * 140);
          state.runTimers.push(timerId);
        });
      });
    }
  }

  /* -------------------------------------------------------------------------
   * 6. Lightweight Inline SVG Previews for Project Cards
   * ---------------------------------------------------------------------- */
  function buildPreviewSvg(type) {
    if (type === "wpf-labs") {
      return (
        '<svg viewBox="0 0 400 225" aria-hidden="true">' +
        '<rect width="400" height="225" fill="#0B1324"/>' +
        '<rect x="16" y="16" width="368" height="193" rx="10" fill="#111C33" stroke="#334155"/>' +
        '<rect x="16" y="16" width="94" height="193" rx="10" fill="#0F172A"/>' +
        '<rect x="28" y="34" width="70" height="12" rx="4" fill="#7C3AED"/>' +
        '<rect x="28" y="56" width="64" height="9" rx="3" fill="#334155"/>' +
        '<rect x="28" y="74" width="64" height="9" rx="3" fill="#334155"/>' +
        '<rect x="28" y="92" width="64" height="9" rx="3" fill="#2563EB" fill-opacity="0.7"/>' +
        '<rect x="28" y="110" width="64" height="9" rx="3" fill="#334155"/>' +
        '<path d="M132 168 L175 138 L220 144 L268 94 L320 72 L362 46" fill="none" stroke="#60A5FA" stroke-width="3"/>' +
        '<path d="M132 164 Q240 124 362 52" fill="none" stroke="#A78BFA" stroke-width="2.5" stroke-dasharray="5 4"/>' +
        '<circle cx="175" cy="138" r="4.5" fill="#10B981"/><circle cx="268" cy="94" r="4.5" fill="#10B981"/><circle cx="320" cy="72" r="4.5" fill="#10B981"/>' +
        '<text x="132" y="40" fill="#94A3B8" font-family="monospace" font-size="11">WPF · ScottPlot · Labs 1–6</text>' +
        "</svg>"
      );
    }

    if (type === "matrix-calc") {
      return (
        '<svg viewBox="0 0 400 225" aria-hidden="true">' +
        '<rect width="400" height="225" fill="#0B1324"/>' +
        '<rect x="22" y="22" width="142" height="142" rx="12" fill="#111C33" stroke="#334155"/>' +
        '<rect x="236" y="22" width="142" height="142" rx="12" fill="#111C33" stroke="#334155"/>' +
        '<text x="200" y="98" text-anchor="middle" fill="#A78BFA" font-family="monospace" font-size="26" font-weight="700">×</text>' +
        '<g fill="#60A5FA" font-family="monospace" font-size="15" text-anchor="middle">' +
        '<text x="54" y="64">3</text><text x="93" y="64">-1</text><text x="132" y="64">4</text>' +
        '<text x="54" y="100">0</text><text x="93" y="100">5</text><text x="132" y="100">2</text>' +
        '<text x="54" y="136">7</text><text x="93" y="136">1</text><text x="132" y="136">6</text>' +
        "</g>" +
        '<g fill="#93C5FD" font-family="monospace" font-size="15" text-anchor="middle">' +
        '<text x="268" y="64">2</text><text x="307" y="64">4</text><text x="346" y="64">1</text>' +
        '<text x="268" y="100">8</text><text x="307" y="100">0</text><text x="346" y="100">3</text>' +
        '<text x="268" y="136">1</text><text x="307" y="136">5</text><text x="346" y="136">2</text>' +
        "</g>" +
        '<rect x="22" y="178" width="356" height="28" rx="8" fill="#1E293B"/>' +
        '<text x="200" y="196" text-anchor="middle" fill="#6EE7B7" font-family="monospace" font-size="12">SquareMatrix : MatrixsInfo · det(A) · Operators + - * /</text>' +
        "</svg>"
      );
    }

    if (type === "console-editor") {
      return (
        '<svg viewBox="0 0 400 225" aria-hidden="true">' +
        '<rect width="400" height="225" fill="#0B1324"/>' +
        '<rect x="20" y="18" width="360" height="189" rx="10" fill="#090F1D" stroke="#334155"/>' +
        '<rect x="20" y="18" width="360" height="28" rx="10" fill="#17233C"/>' +
        '<text x="34" y="36" fill="#94A3B8" font-family="monospace" font-size="11">Console Text Editor · .NET 5.0</text>' +
        '<text x="36" y="70" fill="#6EE7B7" font-family="monospace" font-size="12">Вводите команду:</text>' +
        '<text x="36" y="94" fill="#FACC15" font-family="monospace" font-size="12">O</text><text x="52" y="94" fill="#CBD5E1" font-family="monospace" font-size="12">- открыть файл</text>' +
        '<text x="36" y="114" fill="#FACC15" font-family="monospace" font-size="12">C</text><text x="52" y="114" fill="#CBD5E1" font-family="monospace" font-size="12">- создать файл</text>' +
        '<text x="36" y="134" fill="#FACC15" font-family="monospace" font-size="12">E</text><text x="52" y="134" fill="#CBD5E1" font-family="monospace" font-size="12">- редактировать</text>' +
        '<rect x="224" y="64" width="138" height="114" rx="8" fill="#111C33" stroke="#7C3AED" stroke-opacity="0.5"/>' +
        '<text x="293" y="86" text-anchor="middle" fill="#C4B5FD" font-family="monospace" font-size="11">IMemento Stack</text>' +
        '<rect x="242" y="98" width="102" height="20" rx="4" fill="#7C3AED" fill-opacity="0.28"/><text x="293" y="112" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="10">Snapshot #2</text>' +
        '<rect x="242" y="124" width="102" height="20" rx="4" fill="#2563EB" fill-opacity="0.25"/><text x="293" y="138" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="10">Snapshot #1</text>' +
        '<text x="293" y="166" text-anchor="middle" fill="#6EE7B7" font-family="monospace" font-size="10">XmlSerializer</text>' +
        "</svg>"
      );
    }

    return (
      '<svg viewBox="0 0 400 225" aria-hidden="true">' +
      '<rect width="400" height="225" fill="#0B1324"/>' +
      '<rect x="132" y="24" width="136" height="44" rx="10" fill="#7C3AED" fill-opacity="0.24" stroke="#A78BFA"/>' +
      '<text x="200" y="45" text-anchor="middle" fill="#F8FAFC" font-family="monospace" font-size="13" font-weight="700">Information</text>' +
      '<text x="200" y="60" text-anchor="middle" fill="#C4B5FD" font-family="monospace" font-size="9">virtual PrintValues()</text>' +
      '<path d="M200 68 V96 M56 96 H344 M56 96 V122 M128 96 V122 M200 96 V122 M272 96 V122 M344 96 V122" stroke="#475569" stroke-width="2" fill="none"/>' +
      '<g font-family="monospace" font-size="11" text-anchor="middle">' +
      '<rect x="26" y="122" width="60" height="36" rx="8" fill="#111C33" stroke="#60A5FA"/><text x="56" y="144" fill="#93C5FD">Word</text>' +
      '<rect x="98" y="122" width="60" height="36" rx="8" fill="#111C33" stroke="#60A5FA"/><text x="128" y="144" fill="#93C5FD">PDF</text>' +
      '<rect x="170" y="122" width="60" height="36" rx="8" fill="#111C33" stroke="#60A5FA"/><text x="200" y="144" fill="#93C5FD">Excell</text>' +
      '<rect x="242" y="122" width="60" height="36" rx="8" fill="#111C33" stroke="#60A5FA"/><text x="272" y="144" fill="#93C5FD">TXT</text>' +
      '<rect x="314" y="122" width="60" height="36" rx="8" fill="#111C33" stroke="#60A5FA"/><text x="344" y="144" fill="#93C5FD">HTML</text>' +
      "</g>" +
      '<text x="200" y="192" text-anchor="middle" fill="#6EE7B7" font-family="monospace" font-size="11">Наследование · override · List&lt;PDF&gt;</text>' +
      "</svg>"
    );
  }

  /* -------------------------------------------------------------------------
   * 7. Projects Grid, Filtering & Skill Cross-Highlighting
   * ---------------------------------------------------------------------- */
  function renderProjectCards() {
    var grid = document.getElementById("projects-grid");
    if (!grid) return;

    var highlightedIds = state.activeSkill ? data.SKILL_PROJECT_MAP[state.activeSkill] || [] : [];
    var filtered = data.PROJECTS.filter(function (project) {
      return state.activeFilter === "all" || project.categories.indexOf(state.activeFilter) !== -1;
    });

    grid.innerHTML = "";

    filtered.forEach(function (project) {
      var card = document.createElement("article");
      var isHighlighted = highlightedIds.indexOf(project.id) !== -1;
      card.className = "project-card spotlight-card" + (isHighlighted ? " is-highlighted" : "");
      card.dataset.projectId = project.id;
      card.style.viewTransitionName = "project-" + project.id;

      var stackHtml = project.stack
        .map(function (tech) {
          return '<span class="project-badge">' + escapeHtml(tech) + "</span>";
        })
        .join("");

      card.innerHTML =
        "<div>" +
          '<div class="project-preview">' + buildPreviewSvg(project.previewType) + "</div>" +
          '<div class="project-meta">' + stackHtml + "</div>" +
          "<h3>" + escapeHtml(project.title) + "</h3>" +
          '<p class="project-desc">' + escapeHtml(project.summary) + "</p>" +
        "</div>" +
        '<div class="project-actions">' +
          '<button type="button" class="btn btn-primary open-dialog-btn" data-project-id="' + escapeHtml(project.id) + '">Подробнее о коде</button>' +
          '<a href="' + escapeHtml(project.repoUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Смотреть на GitHub</a>' +
        "</div>";

      grid.appendChild(card);
    });

    bindSpotlight(grid);
  }

  function updateProjectsWithTransition() {
    if (document.startViewTransition && !prefersReducedMotion()) {
      document.startViewTransition(function () {
        renderProjectCards();
      });
    } else {
      renderProjectCards();
    }
  }

  function syncFilterButtons() {
    var btns = document.querySelectorAll(".filter-btn");
    btns.forEach(function (btn) {
      var active = btn.dataset.filter === state.activeFilter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function syncSkillHighlightUI() {
    var tags = document.querySelectorAll("button.skill-tag[data-skill]");
    tags.forEach(function (tag) {
      var active = tag.dataset.skill === state.activeSkill;
      tag.classList.toggle("is-active", active);
      tag.setAttribute("aria-pressed", String(active));
    });

    var banner = document.getElementById("skill-filter-banner");
    var nameEl = document.getElementById("active-skill-name");
    if (banner && nameEl) {
      if (state.activeSkill) {
        nameEl.textContent = state.activeSkill;
        banner.hidden = false;
      } else {
        banner.hidden = true;
      }
    }
  }

  function initProjectsAndSkills() {
    renderProjectCards();

    var filterBtns = document.querySelectorAll(".filter-btn");
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeFilter = btn.dataset.filter;
        syncFilterButtons();

        if (state.activeSkill) {
          var matchingIds = data.SKILL_PROJECT_MAP[state.activeSkill] || [];
          var visibleMatches = data.PROJECTS.filter(function (p) {
            return (
              matchingIds.indexOf(p.id) !== -1 &&
              (state.activeFilter === "all" || p.categories.indexOf(state.activeFilter) !== -1)
            );
          });
          if (visibleMatches.length === 0) {
            state.activeSkill = null;
            syncSkillHighlightUI();
          }
        }

        updateProjectsWithTransition();
      });
    });

    var skillTags = document.querySelectorAll("button.skill-tag[data-skill]");
    skillTags.forEach(function (tag) {
      tag.addEventListener("click", function () {
        var clicked = tag.dataset.skill;
        if (state.activeSkill === clicked) {
          state.activeSkill = null;
        } else {
          state.activeSkill = clicked;
          state.activeFilter = "all";
          syncFilterButtons();

          var projectsSection = document.getElementById("projects");
          if (projectsSection) {
            projectsSection.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start"
            });
          }
        }
        syncSkillHighlightUI();
        updateProjectsWithTransition();
      });
    });

    var resetBtn = document.getElementById("reset-skill-filter");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.activeSkill = null;
        syncSkillHighlightUI();
        updateProjectsWithTransition();
      });
    }

    var grid = document.getElementById("projects-grid");
    if (grid) {
      grid.addEventListener("click", function (event) {
        var btn = event.target.closest(".open-dialog-btn");
        if (!btn) return;
        openProjectDialog(btn.dataset.projectId);
      });
    }
  }

  /* -------------------------------------------------------------------------
   * 8. Native <dialog> Inspector with Top-Layer Exit & Closedby Fallbacks
   * ---------------------------------------------------------------------- */
  function canTransitionDisplay() {
    if (state.supportsDisplayTransition !== undefined) {
      return state.supportsDisplayTransition;
    }
    if (!window.CSS || !CSS.supports || !CSS.supports("transition-behavior", "allow-discrete") || !document.body) {
      state.supportsDisplayTransition = false;
      return false;
    }
    var probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    state.supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return state.supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS && CSS.supports && CSS.supports("overlay", "auto") && canTransitionDisplay());
  }

  function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;

    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      var animations = typeof dialog.getAnimations === "function" ? dialog.getAnimations({ subtree: true }) : [];
      if (animations.length > 0) {
        Promise.race([
          Promise.allSettled(
            animations.map(function (a) {
              return a.finished;
            })
          ),
          new Promise(function (resolve) {
            setTimeout(resolve, 600);
          })
        ]).then(function () {
          if (!dialog.hasAttribute("data-closing")) return;
          dialog.removeAttribute("data-closing");
          if (dialog.open) dialog.close();
        });
        return;
      }
      dialog.removeAttribute("data-closing");
    }

    dialog.close();
  }

  function openProjectDialog(projectId) {
    var project = data.PROJECTS.find(function (p) {
      return p.id === projectId;
    });
    var dialog = document.getElementById("project-dialog");
    if (!project || !dialog) return;

    dialog.removeAttribute("data-closing");

    var kicker = document.getElementById("dialog-kicker");
    var title = document.getElementById("dialog-title");
    var body = document.getElementById("dialog-body");

    if (kicker) kicker.textContent = project.repoName + " · " + project.stack.join(" · ");
    if (title) title.textContent = project.title;

    if (body) {
      var highlightsHtml = project.highlights
        .map(function (item) {
          return "<li>" + escapeHtml(item) + "</li>";
        })
        .join("");

      var gifSection = project.gifUrl
        ? '<div class="dialog-gif-box">' +
            '<div class="dialog-footer-actions">' +
              '<button type="button" id="dialog-load-gif-btn" class="btn btn-secondary">' + escapeHtml(project.gifLabel) + "</button>" +
            "</div>" +
            '<p id="dialog-gif-status" class="dialog-gif-status">GIF загружается по запросу, чтобы не замедлять открытие сайта.</p>' +
            '<div id="dialog-gif-frame" class="dialog-gif-frame" hidden></div>' +
          "</div>"
        : "";

      body.innerHTML =
        "<div>" +
          "<h3>Архитектура и структура</h3>" +
          "<p>" + escapeHtml(project.architecture) + "</p>" +
        "</div>" +
        "<div>" +
          "<h3>Что реализовано в коде</h3>" +
          '<ul class="dialog-list">' + highlightsHtml + "</ul>" +
        "</div>" +
        '<div class="dialog-code-box">' +
          '<div class="dialog-code-title">' + escapeHtml(project.codeTitle) + "</div>" +
          "<pre><code>" + highlightCode(project.codeSnippet, "csharp") + "</code></pre>" +
        "</div>" +
        gifSection +
        '<div class="dialog-footer-actions">' +
          '<a href="' + escapeHtml(project.repoUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Открыть репозиторий на GitHub →</a>' +
        "</div>";

      if (project.gifUrl) {
        var loadGifBtn = document.getElementById("dialog-load-gif-btn");
        var gifStatus = document.getElementById("dialog-gif-status");
        var gifFrame = document.getElementById("dialog-gif-frame");
        if (loadGifBtn && gifStatus && gifFrame) {
          loadGifBtn.addEventListener("click", function () {
            loadGifBtn.disabled = true;
            gifStatus.textContent = "Загрузка GIF-демо с GitHub...";
            var img = document.createElement("img");
            img.alt = "Демонстрация работы " + project.repoName;
            img.onload = function () {
              gifFrame.innerHTML = "";
              gifFrame.appendChild(img);
              gifFrame.hidden = false;
              gifStatus.textContent = "Демо загружено из репозитория " + project.repoName + ".";
              loadGifBtn.hidden = true;
            };
            img.onerror = function () {
              loadGifBtn.disabled = false;
              gifStatus.textContent = "Не удалось загрузить GIF-демо (проверьте сеть или откройте репозиторий на GitHub).";
            };
            img.src = project.gifUrl;
          });
        }
      }
    }

    dialog.showModal();
  }

  function initDialog() {
    var dialog = document.getElementById("project-dialog");
    var closeBtn = document.getElementById("dialog-close-btn");
    if (!dialog) return;

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        closeTopLayer(dialog);
      });
    }

    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    dialog.addEventListener("close", function () {
      dialog.removeAttribute("data-closing");
      dialog.returnValue = "";
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      var outside = function (event) {
        var rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      var pressedOutside = false;
      dialog.addEventListener("pointerdown", function (event) {
        pressedOutside = outside(event);
      });
      dialog.addEventListener("pointerup", function (event) {
        if (pressedOutside && outside(event)) {
          closeTopLayer(dialog);
        }
      });
    }
  }

  /* -------------------------------------------------------------------------
   * 9. Copy Buttons & Centralized Toast
   * ---------------------------------------------------------------------- */
  function showToast(message) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    if (state.toastTimer) clearTimeout(state.toastTimer);

    toast.textContent = message;
    toast.classList.add("is-visible");
    state.toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  function copyTextFallback(value) {
    var area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  function initCopyButtons() {
    var buttons = document.querySelectorAll(".copy-btn[data-copy]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.dataset.copy;
        var label = btn.dataset.label || "Скопировано!";

        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(text).then(
            function () {
              showToast(label);
            },
            function () {
              if (copyTextFallback(text)) {
                showToast(label);
              } else {
                showToast("Скопируйте вручную: " + text);
              }
            }
          );
        } else if (copyTextFallback(text)) {
          showToast(label);
        } else {
          showToast("Скопируйте вручную: " + text);
        }
      });
    });
  }

  /* -------------------------------------------------------------------------
   * Boot
   * ---------------------------------------------------------------------- */
  initTheme();
  initScrollProgressFallback();
  initRevealsAndNavTracking();
  bindSpotlight(document);
  initHeroIde();
  initProjectsAndSkills();
  initDialog();
  initCopyButtons();
})();
