"use strict";

const STORAGE_KEY = "hideExperimental";
const UNSAFE_STORAGE_KEY = "hideUnsafe";
const SAFE_STORAGE_KEY = "hideSafe";

const experimentalToggle = document.getElementById("experimental-toggle");
const unsafeToggle = document.getElementById("unsafe-toggle");
const safeToggle = document.getElementById("safe-toggle");
const statusEl = document.getElementById("status");
const summaryEl = document.getElementById("summary");

function setStatus(text) {
  statusEl.textContent = text;
  statusEl.hidden = false;
  summaryEl.hidden = true;
}

function addSummaryRow(label, value) {
  const row = document.createElement("div");
  row.className = "summary-row";

  const term = document.createElement("dt");
  term.textContent = label;
  const description = document.createElement("dd");
  description.textContent = value;

  row.append(term, description);
  summaryEl.append(row);
}

function renderSummary(summary) {
  summaryEl.replaceChildren();

  const safeCount = summary.safeCount || 0;
  const unsafeCount = summary.unsafeCount || 0;
  if (safeCount || unsafeCount) {
    addSummaryRow("Safety", `${safeCount} safe / ${unsafeCount} unsafe`);
  }

  if (summary.methodCount) {
    addSummaryRow(
      "Methods",
      `${summary.methodCount} total / ${summary.unsafeMethodCount || 0} unsafe`
    );
  }

  if (summary.functionCount) {
    addSummaryRow(
      "Functions",
      `${summary.functionCount} total / ${summary.unsafeFunctionCount || 0} unsafe`
    );
  }

  if (summary.inherentImplementationCount) {
    addSummaryRow("Inherent impls", summary.inherentImplementationCount);
  }

  if (summary.traitImplementationCount) {
    addSummaryRow("Trait impls", summary.traitImplementationCount);
  }

  if (
    summary.autoTraitImplementationCount ||
    summary.blanketImplementationCount
  ) {
    addSummaryRow(
      "Other impls",
      `${summary.autoTraitImplementationCount || 0} auto / ` +
        `${summary.blanketImplementationCount || 0} blanket`
    );
  }

  if (summary.experimentalCount) {
    addSummaryRow("Experimental", summary.experimentalCount);
  }

  statusEl.hidden = true;
  summaryEl.hidden = false;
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
      renderSummary(res);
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
