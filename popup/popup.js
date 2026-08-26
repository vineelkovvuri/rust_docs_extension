"use strict";

const STORAGE_KEY = "hideExperimental";
const UNSAFE_STORAGE_KEY = "hideUnsafe";
const SAFE_STORAGE_KEY = "hideSafe";

const experimentalToggle = document.getElementById("experimental-toggle");
const unsafeToggle = document.getElementById("unsafe-toggle");
const safeToggle = document.getElementById("safe-toggle");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

// Ask the active tab's content script how many classified items it found.
function refreshCount() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.id) return;

    const url = tab.url || "";
    if (!url.includes("doc.rust-lang.org")) {
      setStatus("Open a page on doc.rust-lang.org to use this.");
      return;
    }

    chrome.tabs.sendMessage(tab.id, { type: "HER_GET_COUNT" }, (res) => {
      if (chrome.runtime.lastError || !res) {
        setStatus("Reload the docs page if nothing happens.");
        return;
      }
      const experimentalCount = res.experimentalCount || 0;
      const unsafeCount = res.unsafeCount || 0;
      const safeCount = res.safeCount || 0;
      setStatus(
        `${safeCount} safe API${safeCount === 1 ? "" : "s"}, ` +
          `${unsafeCount} unsafe API${unsafeCount === 1 ? "" : "s"}, ` +
          `${experimentalCount} experimental item${experimentalCount === 1 ? "" : "s"}.`
      );
    });
  });
}

// Load stored preference.
chrome.storage.sync.get(
  {
    [STORAGE_KEY]: false,
    [UNSAFE_STORAGE_KEY]: false,
    [SAFE_STORAGE_KEY]: false,
  },
  (res) => {
    experimentalToggle.checked = !!res[STORAGE_KEY];
    unsafeToggle.checked = !!res[UNSAFE_STORAGE_KEY];
    safeToggle.checked = !!res[SAFE_STORAGE_KEY];
    refreshCount();
  }
);

// Persist changes; content scripts react via chrome.storage.onChanged.
experimentalToggle.addEventListener("change", () => {
  chrome.storage.sync.set({ [STORAGE_KEY]: experimentalToggle.checked }, () => {
    refreshCount();
  });
});

unsafeToggle.addEventListener("change", () => {
  chrome.storage.sync.set({ [UNSAFE_STORAGE_KEY]: unsafeToggle.checked }, () => {
    refreshCount();
  });
});

safeToggle.addEventListener("change", () => {
  chrome.storage.sync.set({ [SAFE_STORAGE_KEY]: safeToggle.checked }, () => {
    refreshCount();
  });
});
