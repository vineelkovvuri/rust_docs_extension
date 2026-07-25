"use strict";

const STORAGE_KEY = "hideExperimental";

const toggle = document.getElementById("toggle");
const statusEl = document.getElementById("status");

function setStatus(text) {
  statusEl.textContent = text;
}

// Ask the active tab's content script how many experimental items it found.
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
      const n = res.count || 0;
      const state = toggle.checked ? "hidden" : "shown";
      setStatus(`${n} experimental item${n === 1 ? "" : "s"} on this page (${state}).`);
    });
  });
}

// Load stored preference.
chrome.storage.sync.get({ [STORAGE_KEY]: false }, (res) => {
  toggle.checked = !!res[STORAGE_KEY];
  refreshCount();
});

// Persist changes; content scripts react via chrome.storage.onChanged.
toggle.addEventListener("change", () => {
  chrome.storage.sync.set({ [STORAGE_KEY]: toggle.checked }, () => {
    refreshCount();
  });
});
