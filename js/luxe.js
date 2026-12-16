/*
 * Bayt Al Qahwa — luxe.js
 * Additive motion + effects layer. It never edits main.js behaviour: it only
 * observes the same DOM (classes, aria-*, [hidden]) and adds presentation.
 * Every module is wrapped so one failure cannot stop the others.
 */
(() => {
  "use strict";

  const doc = document.documentElement;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const make = (tag, className, html) => {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (html) {
      node.innerHTML = html;
    }
    return node;
  };

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const drawerQuery = window.matchMedia("(max-width: 1120px)");

  const THEME_KEY = "baq-theme";
  const SEEN_KEY = "baq-seen";
  const THEME_COLORS = { dark: "#08090d", light: "#f7f6f3" };

  const local = {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch (error) {
        return null;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch (error) {
        /* storage unavailable: preference lasts for this page only */
      }
    },
  };

  const session = {
    get(key) {
      try {
        return window.sessionStorage.getItem(key);
      } catch (error) {
        return null;
      }
    },
    set(key, value) {
      try {
        window.sessionStorage.setItem(key, value);
      } catch (error) {
        /* ignore */
      }
    },
  };

  const safe = (name, fn) => {
    try {
      fn();
    } catch (error) {
      console.warn(`[luxe] ${name} skipped:`, error);
    }
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const rand = (min, max) => min + Math.random() * (max - min);

  doc.classList.add("fx");

  /* ======================================================================
     Shared frame loop: one requestAnimationFrame for every continuous effect.
     It sleeps when nothing is busy and when the tab is hidden.
     ====================================================================== */
  const tasks = [];
  let frameId = 0;
  let lastTime = 0;

  function frame(now) {
    frameId = 0;
    const dt = Math.min(now - lastTime, 50);
    lastTime = now;
    let busy = false;
    for (const task of tasks) {
      if (task(now, dt)) {
        busy = true;
      }
    }
    if (busy && !document.hidden) {
      frameId = window.requestAnimationFrame(frame);
    }
  }

  function wake() {
    if (!frameId && !document.hidden) {
      lastTime = performance.now();
      frameId = window.requestAnimationFrame(frame);
    }
  }

  document.addEventListener("visibilitychange", () => {
    doc.classList.toggle("fx-paused", document.hidden);
    if (document.hidden) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    } else {
      wake();
    }
  });

  /* Shared pointer state (mouse and pen only) */
  const pointer = { x: -9999, y: -9999, has: false, dirty: false, target: null };

  function onPointerMove(event) {
    if (event.pointerType === "touch") {
      return;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.target = event.target;
    pointer.has = true;
    pointer.dirty = true;
    wake();
  }

  function onPointerLeave() {
    pointer.has = false;
    pointer.dirty = true;
    pointer.target = null;
    wake();
  }

  /* ======================================================================
     1. Theme: persistent, animated, circular reveal
     ====================================================================== */
  function currentTheme() {
    return doc.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme, persist) {
    doc.setAttribute("data-theme", theme);
    if (persist) {
      local.set(THEME_KEY, theme);
    }
    const meta = $('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", THEME_COLORS[theme]);
    }
    const button = $(".theme-toggle");
    if (button) {
      const next = theme === "dark" ? "light" : "dark";
      button.setAttribute("aria-label", `Switch to ${next} mode`);
      button.setAttribute("title", `Switch to ${next} mode`);
    }
    document.dispatchEvent(new CustomEvent("baq:themechange", { detail: { theme } }));
  }

  function initTheme() {
    const nav = $("#site-nav");
    const bar = $(".header-inner");
    if (!bar) {
      return;
    }
    const button = make(
      "button",
      "theme-toggle",
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        + '<mask id="tt-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">'
        + '<rect width="24" height="24" fill="#fff"/>'
        + '<circle class="tt-cut" cx="12" cy="12" r="7" fill="#000"/></mask>'
        + '<g mask="url(#tt-mask)"><circle class="tt-core" cx="12" cy="12" r="5" fill="currentColor"/></g>'
        + '<g class="tt-rays" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'
        + '<path d="M12 2.4v2.3"/><path d="M12 19.3v2.3"/><path d="M2.4 12h2.3"/><path d="M19.3 12h2.3"/>'
        + '<path d="m5.2 5.2 1.6 1.6"/><path d="m17.2 17.2 1.6 1.6"/><path d="m5.2 18.8 1.6-1.6"/><path d="m17.2 6.8 1.6-1.6"/>'
        + "</g></svg>"
    );
    button.type = "button";
    if (nav) {
      nav.after(button);
    } else {
      bar.append(button);
    }
    applyTheme(currentTheme(), false);

    button.addEventListener("click", (event) => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      const rect = button.getBoundingClientRect();
      const fromKeyboard = event.detail === 0 || (event.clientX === 0 && event.clientY === 0);
      const x = fromKeyboard ? rect.left + rect.width / 2 : event.clientX;
      const y = fromKeyboard ? rect.top + rect.height / 2 : event.clientY;

      if (reduce.matches) {
        applyTheme(next, true);
        return;
      }

      if (typeof document.startViewTransition === "function") {
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        const transition = document.startViewTransition(() => applyTheme(next, true));
        transition.ready.then(() => {
          doc.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 750, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
          );
        }).catch(() => { /* transition skipped: theme is already applied */ });
        return;
      }

      doc.classList.add("theme-fade");
      applyTheme(next, true);
      window.setTimeout(() => doc.classList.remove("theme-fade"), 600);
    });

    /* keep several open tabs in step */
    window.addEventListener("storage", (event) => {
      if (event.key === THEME_KEY && (event.newValue === "light" || event.newValue === "dark")) {
        applyTheme(event.newValue, false);
      }
    });
  }

  /* ======================================================================
     2. Preloader (fast, with failsafes) -> hero hand-off
     ====================================================================== */
  let initDone = false;
  let handedOff = false;

  function handOff() {
    if (handedOff) {
      return;
    }
    handedOff = true;
    doc.classList.add("is-ready");
    doc.classList.remove("is-loading");
    document.dispatchEvent(new Event("baq:ready"));
  }

  function initPreloader() {
    const preloader = $(".preloader");
    if (!preloader || !doc.classList.contains("is-loading")) {
      const wait = window.setInterval(() => {
        if (initDone) {
          window.clearInterval(wait);
          handOff();
        }
      }, 16);
      return;
    }

    const repeatVisit = session.get(SEEN_KEY) === "1";
    session.set(SEEN_KEY, "1");

    const minimum = reduce.matches ? 200 : repeatVisit ? 420 : 780;
    const hardCap = reduce.matches ? 450 : repeatVisit ? 700 : 1100;
    const bar = $(".pl-bar i", preloader);
    const start = performance.now();
    let pageLoaded = document.readyState === "complete";
    let fontsReady = !document.fonts || document.fonts.status === "loaded";
    let leaving = false;

    window.addEventListener("load", () => { pageLoaded = true; }, { once: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { fontsReady = true; });
    }

    const ease = (t) => 1 - Math.pow(1 - t, 3);

    function leave() {
      if (leaving) {
        return;
      }
      leaving = true;
      if (bar) {
        bar.style.transition = "transform 0.16s ease-out";
        bar.style.setProperty("--p", "1");
      }
      window.setTimeout(() => {
        preloader.classList.add("is-leaving");
        handOff();
        window.setTimeout(() => {
          preloader.classList.remove("is-leaving");
          preloader.hidden = true;
        }, reduce.matches ? 450 : 900);
      }, 150);
    }

    function tick(now) {
      if (leaving) {
        return;
      }
      const elapsed = now - start;
      if (bar) {
        bar.style.setProperty("--p", (ease(clamp(elapsed / minimum, 0, 1)) * 0.92).toFixed(3));
      }
      const ready = initDone && pageLoaded && fontsReady;
      if ((ready && elapsed >= minimum) || elapsed >= hardCap) {
        leave();
        return;
      }
      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        preloader.hidden = true;
        handOff();
      }
    });
  }

  /* ======================================================================
     3. Ambient background: mesh + canvas motes + grain + cursor glow
     ====================================================================== */
  function initAmbient() {
    const layer = make(
      "div",
      "fx-layer",
      '<div class="fx-mesh"></div><canvas class="fx-canvas"></canvas><div class="fx-glow"></div><div class="fx-grain"></div>'
    );
    layer.setAttribute("aria-hidden", "true");
    document.body.insertBefore(layer, document.body.firstChild);

    const canvas = $(".fx-canvas", layer);
    const glow = $(".fx-glow", layer);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let motes = [];
    let moteColor = "232, 190, 112";
    let moteAlpha = 0.5;
    let parallaxX = 0;
    let parallaxY = 0;

    const readPalette = () => {
      const style = getComputedStyle(doc);
      moteColor = style.getPropertyValue("--mote").trim() || moteColor;
      moteAlpha = parseFloat(style.getPropertyValue("--mote-alpha")) || moteAlpha;
    };

    const spawn = (anywhere) => ({
      x: rand(0, width),
      y: anywhere ? rand(0, height) : height + rand(10, 80),
      r: rand(0.6, 1.9),
      z: rand(0.35, 1),
      vy: rand(0.16, 0.5),
      amp: rand(6, 26),
      sway: rand(0.3, 0.9),
      phase: rand(0, Math.PI * 2),
      a: rand(0.25, 0.9),
      ox: 0,
      oy: 0,
    });

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = clamp(Math.round((width * height) / 24000), 14, 56);
      motes = Array.from({ length: count }, () => spawn(true));
      if (reduce.matches) {
        draw(0, true);
      }
    };

    function draw(dt, still) {
      ctx.clearRect(0, 0, width, height);
      const step = still ? 0 : dt / 16.7;
      const radius = 130;
      for (const m of motes) {
        if (!still) {
          m.y -= m.vy * step;
          m.phase += m.sway * 0.012 * step;
          m.ox *= Math.pow(0.94, step);
          m.oy *= Math.pow(0.94, step);
          if (m.y < -20) {
            Object.assign(m, spawn(false));
          }
        }
        let x = m.x + Math.sin(m.phase) * m.amp + parallaxX * m.z * 22 + m.ox;
        const y = m.y + parallaxY * m.z * 14 + m.oy;

        if (!still && pointer.has) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius && dist > 0.01) {
            const push = Math.pow(1 - dist / radius, 2) * 2.2;
            m.ox += (dx / dist) * push;
            m.oy += (dy / dist) * push;
          }
        }

        const edge = Math.min(y, height - y, 120) / 120;
        const twinkle = 0.65 + 0.35 * Math.sin(m.phase * 1.9);
        const alpha = clamp(m.a * twinkle * Math.max(edge, 0) * moteAlpha, 0, 1);
        if (alpha < 0.01) {
          continue;
        }
        x = ((x % width) + width) % width;
        if (m.r > 1.2) {
          ctx.fillStyle = `rgba(${moteColor}, ${(alpha * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, m.r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${moteColor}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    let glowX = 0;
    let glowY = 0;
    let glowArmed = false;

    tasks.push((now, dt) => {
      let busy = false;

      /* soft glow follows the cursor with a lerp */
      if (pointer.has && finePointer.matches) {
        if (!glowArmed) {
          glowX = pointer.x;
          glowY = pointer.y;
          glowArmed = true;
          glow.classList.add("is-on");
        }
        glowX += (pointer.x - glowX) * 0.075;
        glowY += (pointer.y - glowY) * 0.075;
        glow.style.translate = `${glowX.toFixed(1)}px ${glowY.toFixed(1)}px`;
        busy = Math.abs(pointer.x - glowX) + Math.abs(pointer.y - glowY) > 0.6;
      } else if (glowArmed) {
        glow.classList.remove("is-on");
        glowArmed = false;
      }

      /* motes pause entirely for reduced motion */
      if (!reduce.matches) {
        const tx = pointer.has ? pointer.x / width - 0.5 : 0;
        const ty = pointer.has ? pointer.y / height - 0.5 : 0;
        parallaxX += (tx - parallaxX) * 0.04;
        parallaxY += (ty - parallaxY) * 0.04;
        draw(dt, false);
        busy = true;
      }
      return busy;
    });

    readPalette();
    resize();
    document.addEventListener("baq:themechange", () => {
      readPalette();
      if (reduce.matches) {
        draw(0, true);
      }
    });

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 160);
    });

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    wake();
  }

  /* ======================================================================
     4. Entrance + scroll choreography, progress bar, condensing header
     ====================================================================== */
  function initChoreography() {
    /* hero stagger: first screen content on every page */
    const heroSet = new Set($$(".hero > div > *, .hero > img, main > h1, main > .lead, main > .search-field"));
    const heroList = Array.from(heroSet).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    heroList.forEach((node, index) => {
      node.setAttribute("data-hero", "");
      node.style.setProperty("--hi", String(index));
    });

    /* scroll reveals */
    const selector = [
      "main section:not(.hero) > h2",
      "main section > p",
      "main .card",
      "main .panel",
      "main .table-wrap",
      "main .today-special",
      "main .gallery-grid li",
      "main .disclosure-list",
      "main .filter-bar",
      "main form > fieldset",
      "main form > button",
      ".footer-inner > section",
    ].join(",");

    const targets = $$(selector).filter((node) => !heroSet.has(node) && !node.closest("[data-hero]") && !node.parentElement.closest(".reveal"));
    targets.forEach((node) => node.classList.add("reveal"));

    const reveal = (node, delay) => {
      node.style.setProperty("--rd", `${delay}ms`);
      node.classList.add("is-visible");
      window.setTimeout(() => {
        node.classList.remove("reveal", "is-visible");
        node.style.removeProperty("--rd");
      }, delay + 1300);
    };

    const pending = new Set();
    let observing = false;

    const startObserving = () => {
      if (!("IntersectionObserver" in window) || reduce.matches) {
        targets.forEach((node) => node.classList.remove("reveal"));
        return;
      }
      const observer = new IntersectionObserver((entries) => {
        const shown = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        shown.forEach((entry, index) => {
          observer.unobserve(entry.target);
          pending.delete(entry.target);
          reveal(entry.target, Math.min(index * 80, 400));
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      targets.forEach((node) => {
        pending.add(node);
        observer.observe(node);
      });
      observing = true;
      sweepAbove = () => {
        pending.forEach((node) => {
          if (node.getBoundingClientRect().bottom < 0) {
            observer.unobserve(node);
            pending.delete(node);
            reveal(node, 0);
          }
        });
      };
    };

    let sweepAbove = () => {};
    if (doc.classList.contains("is-ready")) {
      startObserving();
    } else {
      document.addEventListener("baq:ready", () => window.setTimeout(startObserving, 260), { once: true });
    }

    /* scroll progress bar + condensing header */
    const progress = make("div", "fx-progress");
    progress.setAttribute("aria-hidden", "true");
    document.body.append(progress);
    const header = $(".site-header");
    let ticking = false;

    const onScroll = () => {
      if (ticking) {
        return;
      }
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        if (observing && pending.size) {
          sweepAbove();
        }
        const max = doc.scrollHeight - window.innerHeight;
        progress.style.setProperty("--p", max > 0 ? clamp(window.scrollY / max, 0, 1).toFixed(4) : "0");
        if (header) {
          const condensed = header.classList.contains("is-condensed");
          if (!condensed && window.scrollY > 40) {
            header.classList.add("is-condensed");
          } else if (condensed && window.scrollY < 10) {
            header.classList.remove("is-condensed");
          }
        }
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }

  /* ======================================================================
     5. Navigation: sliding pill, hamburger morph, mobile drawer
     ====================================================================== */
  function initNav() {
    const nav = $("#site-nav");
    const toggle = $(".nav-toggle");
    const bar = $(".header-inner");
    if (!nav || !bar) {
      return;
    }

    /* --- sliding active pill (desktop) --- */
    const links = $$("a", nav);
    const current = $('a[aria-current="page"]', nav);
    const pill = make("span", "nav-pill");
    pill.setAttribute("aria-hidden", "true");
    nav.prepend(pill);

    const place = (link, animate) => {
      if (!link || drawerQuery.matches) {
        pill.classList.remove("is-on");
        return;
      }
      if (!animate) {
        pill.style.transition = "none";
      }
      pill.style.width = `${link.offsetWidth}px`;
      pill.style.height = `${link.offsetHeight}px`;
      pill.style.transform = `translate3d(${link.offsetLeft}px, ${link.offsetTop}px, 0)`;
      pill.classList.add("is-on");
      pill.classList.toggle("is-current", link === current);
      if (!animate) {
        void pill.offsetWidth;
        pill.style.transition = "";
      }
    };

    const home = (animate) => place(current, animate);
    links.forEach((link) => {
      link.addEventListener("pointerenter", () => place(link, true));
      link.addEventListener("focus", () => place(link, true));
    });
    nav.addEventListener("pointerleave", () => (current ? home(true) : pill.classList.remove("is-on")));
    nav.addEventListener("focusout", (event) => {
      if (!nav.contains(event.relatedTarget)) {
        if (current) {
          home(true);
        } else {
          pill.classList.remove("is-on");
        }
      }
    });
    home(false);
    window.addEventListener("resize", () => home(false));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => home(false));
    }

    /* --- hamburger + drawer --- */
    if (!toggle) {
      return;
    }
    toggle.innerHTML = '<span class="visually-hidden">Pages</span><span class="burger" aria-hidden="true"><i></i><i></i><i></i></span>';

    const backdrop = make("div", "nav-backdrop");
    backdrop.setAttribute("aria-hidden", "true");
    bar.append(backdrop);
    backdrop.addEventListener("click", () => {
      if (isOpen()) {
        toggle.click();
      }
    });

    const isOpen = () => drawerQuery.matches && toggle.getAttribute("aria-expanded") === "true";
    const lockTargets = [$("#main"), $(".site-footer")].filter(Boolean);
    let wasOpen = false;

    const sync = () => {
      const open = isOpen();
      doc.classList.toggle("nav-open", open);
      lockTargets.forEach((node) => { node.inert = open; });
      if (open && !wasOpen) {
        const first = $("a", nav);
        if (first) {
          window.setTimeout(() => first.focus({ preventScroll: true }), 120);
        }
      } else if (!open && wasOpen && nav.contains(document.activeElement)) {
        toggle.focus({ preventScroll: true });
      }
      wasOpen = open;
    };

    new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(sync).observe(toggle, { attributes: true, attributeFilter: ["aria-expanded"] });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        toggle.click();
        toggle.focus();
      }
    });

    drawerQuery.addEventListener("change", () => {
      if (!drawerQuery.matches && toggle.getAttribute("aria-expanded") === "true") {
        toggle.click();
      }
      sync();
      home(false);
    });
  }

  /* --- sliding pill for the menu category tabs --- */
  function initFilterPill() {
    const group = $(".filter-buttons");
    if (!group) {
      return;
    }
    const pill = make("span", "filter-pill");
    pill.setAttribute("aria-hidden", "true");
    group.prepend(pill);

    const place = (animate) => {
      const active = $('button[aria-pressed="true"]', group);
      if (!active) {
        return;
      }
      if (!animate) {
        pill.style.transition = "none";
      }
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.height = `${active.offsetHeight}px`;
      pill.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
      if (!animate) {
        void pill.offsetWidth;
        pill.style.transition = "";
      }
    };

    place(false);
    doc.classList.add("fx-pill-ready");
    new MutationObserver(() => place(true)).observe(group, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
    window.addEventListener("resize", () => place(false));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => place(false));
    }
  }

  /* --- table rows re-enter with a stagger whenever the menu filter changes --- */
  function initRowStagger() {
    const table = $("#menu-table");
    if (!table || !table.tBodies[0]) {
      return;
    }
    const body = table.tBodies[0];
    new MutationObserver(() => {
      if (reduce.matches) {
        return;
      }
      let index = 0;
      const rows = Array.from(body.rows);
      rows.forEach((row) => row.classList.remove("fx-row"));
      void body.offsetWidth;
      rows.forEach((row) => {
        if (!row.hidden) {
          row.style.setProperty("--ri", String(Math.min(index, 14)));
          row.classList.add("fx-row");
          index += 1;
        }
      });
    }).observe(body, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  }

  /* --- order total gives a small tick when the amount changes --- */
  function initTotalTick() {
    const output = $("#order-total");
    if (!output) {
      return;
    }
    let previous = output.textContent;
    new MutationObserver(() => {
      if (output.textContent === previous) {
        return;
      }
      previous = output.textContent;
      if (reduce.matches) {
        return;
      }
      output.classList.remove("fx-bump");
      void output.offsetWidth;
      output.classList.add("fx-bump");
    }).observe(output, { childList: true, characterData: true, subtree: true });
  }

  /* ======================================================================
     6. Micro-interactions: spotlight borders + magnetic buttons
     ====================================================================== */
  function initInteractions() {
    if (!finePointer.matches) {
      return;
    }
    const spotSelector = ".card, .panel, .disclosure-item, .today-special, .gallery-grid figure, .button.secondary";
    const magnetSelector = ".button, button.primary, .theme-toggle";
    const magnets = $$(magnetSelector);
    let spotHost = null;

    const setSpot = (host) => {
      if (host === spotHost) {
        return;
      }
      if (spotHost) {
        spotHost.style.setProperty("--so", "0");
      }
      spotHost = host;
      if (spotHost) {
        spotHost.style.setProperty("--so", "1");
      }
    };

    tasks.push(() => {
      if (!pointer.dirty) {
        return false;
      }
      pointer.dirty = false;

      /* spotlight */
      const host = pointer.has && pointer.target instanceof Element ? pointer.target.closest(spotSelector) : null;
      setSpot(host);
      if (host) {
        const rect = host.getBoundingClientRect();
        host.style.setProperty("--sx", `${(pointer.x - rect.left).toFixed(1)}px`);
        host.style.setProperty("--sy", `${(pointer.y - rect.top).toFixed(1)}px`);
      }

      /* magnetic pull: gentle, capped, only within a short reach */
      magnets.forEach((node) => {
        const rect = node.getBoundingClientRect();
        const reach = 38;
        const near = pointer.has
          && pointer.x > rect.left - reach && pointer.x < rect.right + reach
          && pointer.y > rect.top - reach && pointer.y < rect.bottom + reach;
        if (near && !reduce.matches) {
          const dx = pointer.x - (rect.left + rect.width / 2);
          const dy = pointer.y - (rect.top + rect.height / 2);
          node.style.setProperty("--mx", `${clamp(dx * 0.22, -9, 9).toFixed(1)}px`);
          node.style.setProperty("--my", `${clamp(dy * 0.28, -7, 7).toFixed(1)}px`);
          node.dataset.magnet = "1";
        } else if (node.dataset.magnet) {
          node.style.setProperty("--mx", "0px");
          node.style.setProperty("--my", "0px");
          delete node.dataset.magnet;
        }
      });
      return false;
    });

    if (!reduce.matches) {
      document.addEventListener("pointermove", onPointerMove, { passive: true });
    }
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
  }

  /* ======================================================================
     7. Custom cursor + click ripple with micro-sparks
     ====================================================================== */
  function initCursor() {
    if (!finePointer.matches) {
      return;
    }
    const wrap = make("div", "fx-cursor", '<div class="cur-ring"></div><div class="cur-dot"></div>');
    wrap.setAttribute("aria-hidden", "true");
    document.body.append(wrap);
    const dot = $(".cur-dot", wrap);
    const ring = $(".cur-ring", wrap);
    doc.classList.add("has-cursor");

    let ringX = 0;
    let ringY = 0;
    let started = false;
    let lastState = "";

    const states = [
      ["input", "input:not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]), textarea, select"],
      ["view", ".gallery-open"],
      ["button", "button, .button, [role=button], summary, input[type=checkbox], input[type=radio], label:has(input[type=checkbox]), label:has(input[type=radio])"],
      ["link", "a[href]"],
      ["card", ".card, .panel, .disclosure-item, .today-special, .gallery-grid figure, .table-wrap"],
    ];

    const detect = (target) => {
      if (!(target instanceof Element)) {
        return "";
      }
      for (const [name, selector] of states) {
        if (target.closest(selector)) {
          return name;
        }
      }
      return "";
    };

    tasks.push(() => {
      if (!pointer.has) {
        wrap.classList.remove("is-on");
        started = false;
        return false;
      }
      if (!started) {
        ringX = pointer.x;
        ringY = pointer.y;
        started = true;
        wrap.classList.add("is-on");
      }
      const ease = reduce.matches ? 1 : 0.2;
      ringX += (pointer.x - ringX) * ease;
      ringY += (pointer.y - ringY) * ease;
      dot.style.translate = `${pointer.x}px ${pointer.y}px`;
      ring.style.translate = `${ringX.toFixed(1)}px ${ringY.toFixed(1)}px`;

      const state = detect(pointer.target);
      if (state !== lastState) {
        lastState = state;
        if (state) {
          doc.setAttribute("data-cur", state);
        } else {
          doc.removeAttribute("data-cur");
        }
      }
      return Math.abs(pointer.x - ringX) + Math.abs(pointer.y - ringY) > 0.3;
    });

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch") {
        doc.setAttribute("data-press", "");
      }
    }, { passive: true });
    ["pointerup", "pointercancel", "dragend"].forEach((name) => {
      document.addEventListener(name, () => doc.removeAttribute("data-press"), { passive: true });
    });

    /* top-layer dialogs cover the custom cursor, so hand control back to the OS */
    const syncModal = () => {
      const open = Boolean($("dialog[open]"));
      doc.classList.toggle("cursor-native", open);
      wrap.style.display = open ? "none" : "";
    };
    new MutationObserver(syncModal).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    syncModal();
  }

  function initRipple() {
    if (reduce.matches) {
      return;
    }
    const spawn = (x, y) => {
      const host = $("dialog[open]") || document.body;
      if (host.querySelectorAll(".fx-ripple, .fx-spark").length > 36) {
        return;
      }
      const ripple = make("span", "fx-ripple");
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
      host.append(ripple);

      const count = 7;
      for (let i = 0; i < count; i += 1) {
        const spark = make("span", "fx-spark");
        const angle = (Math.PI * 2 * i) / count + rand(-0.35, 0.35);
        const distance = rand(20, 46);
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        host.append(spark);
        const animation = spark.animate(
          [
            { transform: "translate(0, 0) scale(1)", opacity: 1 },
            { transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(0)`, opacity: 0 },
          ],
          { duration: rand(420, 700), easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
        );
        animation.onfinish = () => spark.remove();
      }
    };

    document.addEventListener("pointerdown", (event) => {
      if (event.button === 0) {
        spawn(event.clientX, event.clientY);
      }
    }, { passive: true });
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  initPreloader();

  const boot = () => {
    safe("theme", initTheme);
    safe("ambient", initAmbient);
    safe("choreography", initChoreography);
    safe("nav", initNav);
    safe("filter pill", initFilterPill);
    safe("row stagger", initRowStagger);
    safe("total tick", initTotalTick);
    safe("interactions", initInteractions);
    safe("cursor", initCursor);
    safe("ripple", initRipple);
    initDone = true;
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
