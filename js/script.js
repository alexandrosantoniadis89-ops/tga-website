// js/script.js — shared behaviour: mobile menu + background boundary + copy email
(function () {
  // Copy email button support (if present)
  const copyBtn = document.getElementById("copyEmailBtn");
  if (copyBtn) {
    const email = copyBtn.getAttribute("data-email") || copyBtn.getAttribute("data-copy") || "nayacarpentry@gmail.com";
    copyBtn.addEventListener("click", async () => {
      const setCopied = () => {
        const prev = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => (copyBtn.textContent = prev), 1200);
      };
      try {
        await navigator.clipboard.writeText(email);
        setCopied();
      } catch {
        const ta = document.createElement("textarea");
        ta.value = email;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopied();
      }
    });
  }

  // Mobile navigation controller (CSS uses body.menu-open)
  const body = document.body;
  const root = document.documentElement;
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const backdrop = document.querySelector(".nav-backdrop");

  const isOpen = () => body.classList.contains("menu-open");
  const openMenu = () => {
    body.classList.add("menu-open");
    root.classList.add("menu-open");
    if (navToggle) navToggle.setAttribute("aria-expanded", "true");
  };
  const closeMenu = () => {
    body.classList.remove("menu-open");
    root.classList.remove("menu-open");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
  };
  const toggleMenu = () => (isOpen() ? closeMenu() : openMenu());

  if (navToggle && nav) {
    navToggle.addEventListener("click", (e) => {
      e.preventDefault();
      toggleMenu();
    });
  }
  if (backdrop) {
    backdrop.addEventListener("click", (e) => {
      e.preventDefault();
      closeMenu();
    });
  }
  if (nav) {
    nav.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (a) closeMenu();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) closeMenu();
  });
  const mq = window.matchMedia("(min-width: 721px)");
  const handleMq = () => { if (mq.matches) closeMenu(); };
  if (mq.addEventListener) mq.addEventListener("change", handleMq);
  else mq.addListener(handleMq);

  // Background bounded to footer top (reference: footer strip)
  const setBgHeightToFooter = () => {
    const footer = document.querySelector("footer.footer");
    if (!footer) return;
    const h = Math.max(0, footer.offsetTop);
    document.documentElement.style.setProperty("--bg-height", h + "px");
  };
  setBgHeightToFooter();
  window.addEventListener("resize", setBgHeightToFooter);
  window.addEventListener("load", setBgHeightToFooter);
  setTimeout(setBgHeightToFooter, 60);

  // Language switcher (in footer, right side)
    
  const LANG_SET = new Set(LANGS.map(l => l.code));
  const STORAGE_KEY = "tga_lang";

  const getPathLang = () => {
    const parts = window.location.pathname.split("/").filter(Boolean);
    // If we're inside /el/ folder, treat as Greek
    return (parts.length && parts[parts.length - 2] === "el") ? "el" : (parts.length && parts[0] === "el" ? "el" : null);
  };

  const getPreferredLang = () => {
    const stored = (localStorage.getItem(STORAGE_KEY) || "").toLowerCase();
    if (LANG_SET.has(stored)) return stored;
    const pathLang = getPathLang();
    if (pathLang) return pathLang;
    const navLang = (navigator.language || "").toLowerCase();
    const primary = navLang.split("-")[0];
    if (LANG_SET.has(primary)) return primary;
    return "en";
  };

  const applyLangToDocument = (code) => {
    document.documentElement.setAttribute("lang", code);
    document.documentElement.setAttribute("dir", "ltr");
  };

  const getFilename = () => {
    const path = window.location.pathname;
    const fname = path.split("/").pop() || "index.html";
    return fname;
  };

  const buildRelativePath = (targetCode) => {
    const fname = getFilename();
    const path = window.location.pathname;
    const insideEl = path.split("/").includes("el");
    const current = insideEl ? "el" : "en";

    if (targetCode === current) return null;

    if (targetCode === "el" && current === "en") return "el/" + fname;
    if (targetCode === "en" && current === "el") return "../" + fname;

    return null;
  };

  const setLang = (code) => {
    const c = (code || "en").toLowerCase();
    if (!LANG_SET.has(c)) return;
    localStorage.setItem(STORAGE_KEY, c);
    applyLangToDocument(c);

    const rel = buildRelativePath(c);
    if (!rel) return;

    // Use relative navigation for file://, localhost and GitHub Pages
    window.location.href = rel + window.location.search + window.location.hash;
  };

  const currentLang = getPreferredLang();
  applyLangToDocument(currentLang);


  const injectSwitcher = () => {
    const existing = document.querySelector("#langSwitch.lang-switcher") || document.querySelector(".lang-switcher");
    if (existing) {
      const wrap = existing;
      const btn = wrap.querySelector("#langBtn") || wrap.querySelector(".lang-fab");
      const menu = wrap.querySelector("#langMenu") || wrap.querySelector(".lang-menu");
      if (btn && menu) {
        // Ensure current language highlight
        wrap.querySelectorAll(".lang-item").forEach((it) => {
          const code = (it.getAttribute("data-lang") || "").toLowerCase();
          if (code === currentLang) it.setAttribute("aria-current","true");
          else it.removeAttribute("aria-current");
          it.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); setLang(code); });
        });

        const closeMenu = () => {
          wrap.classList.remove("open");
          btn.setAttribute("aria-expanded", "false");
        };
        const openMenuUI = () => {
          wrap.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
        };
        const toggleMenuUI = () => (wrap.classList.contains("open") ? closeMenu() : openMenuUI());

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleMenuUI();
        });
        document.addEventListener("click", () => closeMenu());
        menu.addEventListener("click", (e) => e.stopPropagation());
      }
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "lang-switcher";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-fab";
    btn.setAttribute("aria-label", "Language");
    btn.setAttribute("aria-expanded", "false");

    // Use an SVG icon so the button doesn't render as a blue emoji on some platforms.
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
      + '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"/>'
      + '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M3 12h18"/>'
      + '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M12 3c2.8 2.7 2.8 15.3 0 18"/>'
      + '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M12 3c-2.8 2.7-2.8 15.3 0 18"/>'
      + '</svg>';

    const menu = document.createElement("div");
    menu.className = "lang-menu";
    menu.setAttribute("role", "menu");

    LANGS.forEach((l) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "lang-item";
      item.setAttribute("role", "menuitem");
      item.setAttribute("data-lang", l.code);
      item.textContent = l.label;
      if (l.code === currentLang) item.setAttribute("aria-current", "true");
      item.addEventListener("click", () => setLang(l.code));
      menu.appendChild(item);
    });

    const closeMenu = () => {
      wrap.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    };
    const openMenuUI = () => {
      wrap.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
    };
    const toggleMenuUI = () => (wrap.classList.contains("open") ? closeMenu() : openMenuUI());

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMenuUI();
    });

    document.addEventListener("click", (e) => {
      if (!wrap.contains(e.target)) closeMenu();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });

    wrap.appendChild(btn);
    wrap.appendChild(menu);

    // Place next to footer links (LinkedIn / Privacy Policy). Fallback to body if not found.
    const footlinks = document.querySelector("footer .footlinks");
    if (footlinks) {
      footlinks.appendChild(wrap);
    } else {
      document.body.appendChild(wrap);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectSwitcher);
  else injectSwitcher();

  
})();
