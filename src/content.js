/*
 * Hide Experimental Rust APIs — content script
 *
 * Rust's std docs mark unstable/experimental items with a badge that carries
 * both the `stab` and `unstable` classes. This shows up in a few shapes:
 *
 *   - Module/crate index listings (an inline "Experimental" badge):
 *       <dl class="item-table">
 *         <dt><a class="fn" href="...">name</a><span class="stab unstable">Experimental</span></dt>
 *         <dd>description</dd>
 *       </dl>
 *
 *   - Individual methods / associated items on a type or trait page (a
 *     "🔬 This is a nightly-only experimental API" box), usually wrapped in a
 *     collapsible toggle:
 *       <details class="toggle method-toggle">
 *         <summary><section id="method.foo" class="method">...</section></summary>
 *         <div class="docblock">
 *           <span class="item-info"><div class="stab unstable">🔬 ...</div></span>
 *           ...description...
 *         </div>
 *       </details>
 *
 * The sidebar navigation and "All Items" page can also contain experimental
 * entries. This script tags experimental rows and classifies API declarations
 * as safe or unsafe, then toggles filtering classes on <html> based on the
 * stored settings.
 */
(function () {
  "use strict";

  const ROOT_CLASS = "hide-experimental-rust-api";
  const TAG_CLASS = "her-experimental";
  const STORAGE_KEY = "hideExperimental";
  const UNSAFE_ROOT_CLASS = "hide-unsafe-rust-api";
  const UNSAFE_TAG_CLASS = "her-unsafe-api";
  const UNSAFE_STORAGE_KEY = "hideUnsafe";
  const SAFE_ROOT_CLASS = "hide-safe-rust-api";
  const SAFE_TAG_CLASS = "her-safe-api";
  const SAFE_STORAGE_KEY = "hideSafe";

  const rootEl = document.documentElement;

  // --- Apply / remove the global hide state ------------------------------

  function setHidden(hidden) {
    rootEl.classList.toggle(ROOT_CLASS, !!hidden);
  }

  function setUnsafeHidden(hidden) {
    rootEl.classList.toggle(UNSAFE_ROOT_CLASS, !!hidden);
  }

  function setSafeHidden(hidden) {
    rootEl.classList.toggle(SAFE_ROOT_CLASS, !!hidden);
  }

  // --- Detect and tag experimental items ---------------------------------

  // An item is "experimental" if it (or its row) contains a
  // `span.stab.unstable` badge. We do NOT touch `.stab.deprecated`.
  function isExperimentalBadge(el) {
    return (
      el.classList &&
      el.classList.contains("stab") &&
      el.classList.contains("unstable")
    );
  }

  // Item "section" elements used for individual methods / associated items.
  const ITEM_SECTION_SELECTOR =
    "section.method, section.associatedtype, section.associatedconstant, section.trait-impl";

  // Given an experimental badge, find the "row" that should be hidden and
  // tag it (plus any paired description element).
  function tagRowForBadge(badge) {
    // Case 1: item-table listing -> <dt> + following <dd>
    const dt = badge.closest("dt");
    if (dt) {
      dt.classList.add(TAG_CLASS);
      const dd = dt.nextElementSibling;
      if (dd && dd.tagName === "DD") {
        dd.classList.add(TAG_CLASS);
      }
      return;
    }

    // Case 2: individual item on a type/trait page wrapped in a collapsible
    // toggle (methods, associated types/consts). Hiding the whole <details>
    // removes both the signature and its description. We intentionally match
    // only the innermost `method-toggle`, never the `implementors-toggle`
    // that wraps an entire impl block.
    const methodToggle = badge.closest("details.method-toggle");
    if (methodToggle) {
      methodToggle.classList.add(TAG_CLASS);
      return;
    }

    // Case 3: individual item rendered as a bare <section> (toggles disabled,
    // or items without their own toggle). Tag the section plus the trailing
    // description nodes (item-info / docblock) up to the next item.
    const section = badge.closest(ITEM_SECTION_SELECTOR);
    if (section) {
      section.classList.add(TAG_CLASS);
      let sib = section.nextElementSibling;
      while (
        sib &&
        sib.tagName !== "SECTION" &&
        sib.tagName !== "DETAILS" &&
        !(sib.classList && sib.classList.contains("impl"))
      ) {
        sib.classList.add(TAG_CLASS);
        sib = sib.nextElementSibling;
      }
      return;
    }

    // Case 4: older/newer list layouts -> <li>
    const li = badge.closest("li");
    if (li) {
      li.classList.add(TAG_CLASS);
      return;
    }

    // Case 5: legacy "item-row" div layout
    const row = badge.closest(".item-row, div[class*='item']");
    if (row) {
      row.classList.add(TAG_CLASS);
      return;
    }
  }

  // Sidebar links to unstable items don't carry a badge, so tag by the
  // known set of experimental item hrefs collected from the main content.
  function tagSidebar(experimentalHrefs) {
    if (!experimentalHrefs.size) return;
    const links = document.querySelectorAll(".sidebar a[href]");
    links.forEach((a) => {
      const href = a.getAttribute("href");
      if (!href) return;
      // Normalise: strip leading ../ and trailing anchors for comparison
      const key = href.replace(/^(\.\.\/)+/, "").split("#")[0];
      if (experimentalHrefs.has(key)) {
        const li = a.closest("li");
        if (li) li.classList.add(TAG_CLASS);
      }
    });
  }

  // On type/trait pages the sidebar links to items on the same page via a
  // fragment (e.g. "#method.try_map"). Tag those whose anchor matches a known
  // experimental item's section id.
  function tagSidebarAnchors(experimentalAnchors) {
    if (!experimentalAnchors.size) return;
    const links = document.querySelectorAll(".sidebar a[href]");
    links.forEach((a) => {
      const href = a.getAttribute("href");
      if (!href) return;
      const hashIndex = href.indexOf("#");
      if (hashIndex === -1) return;
      const anchor = href.slice(hashIndex + 1);
      if (anchor && experimentalAnchors.has(anchor)) {
        const li = a.closest("li");
        if (li) li.classList.add(TAG_CLASS);
        else a.classList.add(TAG_CLASS);
      }
    });
  }

  function tagSafetyItems() {
    const unsafeAnchors = new Set();
    const safeAnchors = new Set();
    const sections = document.querySelectorAll(ITEM_SECTION_SELECTOR);

    sections.forEach((section) => {
      const item = section.closest("details.method-toggle") || section;
      const isUnsafe = /\bunsafe\b/.test(section.textContent || "");

      item.classList.toggle(UNSAFE_TAG_CLASS, isUnsafe);
      item.classList.toggle(SAFE_TAG_CLASS, !isUnsafe);

      if (section.id) {
        (isUnsafe ? unsafeAnchors : safeAnchors).add(section.id);
      }
    });

    document
      .querySelectorAll(
        `.sidebar .${UNSAFE_TAG_CLASS}, .sidebar .${SAFE_TAG_CLASS}`
      )
      .forEach((item) => {
        item.classList.remove(UNSAFE_TAG_CLASS, SAFE_TAG_CLASS);
      });

    document.querySelectorAll(".sidebar a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (!href) return;
      const hashIndex = href.indexOf("#");
      if (hashIndex === -1) return;
      const anchor = href.slice(hashIndex + 1);
      const item = link.closest("li") || link;

      if (unsafeAnchors.has(anchor)) {
        item.classList.add(UNSAFE_TAG_CLASS);
      } else if (safeAnchors.has(anchor)) {
        item.classList.add(SAFE_TAG_CLASS);
      }
    });
  }

  function scanAndTag() {
    const badges = document.querySelectorAll(".stab.unstable");
    const experimentalHrefs = new Set();
    const experimentalAnchors = new Set();

    badges.forEach((badge) => {
      if (!isExperimentalBadge(badge)) return;
      tagRowForBadge(badge);

      // Record the item's href so we can match sidebar entries on index pages.
      const container = badge.closest("dt, li, .item-row") || badge.parentElement;
      if (container) {
        const link = container.querySelector("a[href]");
        if (link) {
          const href = link.getAttribute("href");
          if (href) {
            experimentalHrefs.add(href.replace(/^(\.\.\/)+/, "").split("#")[0]);
          }
        }
      }

      // Record the item's own anchor id (method.foo, associatedtype.Bar, ...)
      // so we can match same-page sidebar links on type/trait pages.
      const itemEl =
        badge.closest("details.method-toggle") ||
        badge.closest(ITEM_SECTION_SELECTOR);
      if (itemEl) {
        const sec = itemEl.matches("section[id]")
          ? itemEl
          : itemEl.querySelector("section[id]");
        if (sec && sec.id) {
          experimentalAnchors.add(sec.id);
        }
      }
    });

    tagSidebar(experimentalHrefs);
    tagSidebarAnchors(experimentalAnchors);
    tagSafetyItems();
  }

  // --- Observe DOM changes (sidebar loads asynchronously) ----------------

  let scanScheduled = false;
  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      scanAndTag();
    });
  }

  function startObserver() {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length) {
          scheduleScan();
          return;
        }
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  // --- Init --------------------------------------------------------------

  function init() {
    // Read stored preference and apply immediately.
    try {
      chrome.storage.sync.get(
        {
          [STORAGE_KEY]: false,
          [UNSAFE_STORAGE_KEY]: false,
          [SAFE_STORAGE_KEY]: false,
        },
        (res) => {
          setHidden(res[STORAGE_KEY]);
          setUnsafeHidden(res[UNSAFE_STORAGE_KEY]);
          setSafeHidden(res[SAFE_STORAGE_KEY]);
        }
      );
    } catch (e) {
      // storage may be unavailable in some contexts; default to visible.
    }

    scanAndTag();
    startObserver();
  }

  // React to changes made from the popup.
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && changes[STORAGE_KEY]) {
        setHidden(changes[STORAGE_KEY].newValue);
      }
      if (area === "sync" && changes[UNSAFE_STORAGE_KEY]) {
        setUnsafeHidden(changes[UNSAFE_STORAGE_KEY].newValue);
      }
      if (area === "sync" && changes[SAFE_STORAGE_KEY]) {
        setSafeHidden(changes[SAFE_STORAGE_KEY].newValue);
      }
    });

    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg && msg.type === "HER_GET_COUNT") {
        scanAndTag();
        const experimentalCount = document.querySelectorAll(
          "dt.her-experimental, li.her-experimental, .item-row.her-experimental, details.her-experimental, section.her-experimental"
        ).length;
        const unsafeCount = document.querySelectorAll(
          "details.her-unsafe-api, section.her-unsafe-api"
        ).length;
        const safeCount = document.querySelectorAll(
          "details.her-safe-api, section.her-safe-api"
        ).length;
        const methods = Array.from(document.querySelectorAll("section.method"));
        const functionRows = Array.from(
          new Set(
            Array.from(document.querySelectorAll("a.fn"))
              .map((link) => link.closest("dt"))
              .filter(Boolean)
          )
        );
        const countImplementations = (listId) => {
          const list = document.getElementById(listId);
          return list ? list.querySelectorAll("section.impl").length : 0;
        };

        sendResponse({
          experimentalCount,
          unsafeCount,
          safeCount,
          methodCount: methods.length,
          unsafeMethodCount: methods.filter((method) =>
            /\bunsafe\b/.test(method.textContent || "")
          ).length,
          functionCount: functionRows.length,
          unsafeFunctionCount: functionRows.filter((row) =>
            row.querySelector('sup[title="unsafe function"]')
          ).length,
          inherentImplementationCount: countImplementations(
            "implementations-list"
          ),
          traitImplementationCount: countImplementations(
            "trait-implementations-list"
          ),
          autoTraitImplementationCount: countImplementations(
            "synthetic-implementations-list"
          ),
          blanketImplementationCount: countImplementations(
            "blanket-implementations-list"
          ),
        });
      }
      return true;
    });
  } catch (e) {
    // Ignore if runtime APIs are unavailable.
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
    // Also apply hide state ASAP to avoid a flash before DOMContentLoaded.
    try {
      chrome.storage.sync.get(
        {
          [STORAGE_KEY]: false,
          [UNSAFE_STORAGE_KEY]: false,
          [SAFE_STORAGE_KEY]: false,
        },
        (res) => {
          setHidden(res[STORAGE_KEY]);
          setUnsafeHidden(res[UNSAFE_STORAGE_KEY]);
          setSafeHidden(res[SAFE_STORAGE_KEY]);
        }
      );
    } catch (e) {}
  } else {
    init();
  }
})();
