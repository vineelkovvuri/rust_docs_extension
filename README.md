# Rust Docs Extension

A Chrome extension for filtering and summarizing the
[Rust standard library documentation](https://doc.rust-lang.org/std/index.html).
It can hide experimental, unsafe, or safe APIs and provides a compact overview
of the API surface on the current rustdoc page.

## Rustdoc Page

![Rust pointer documentation with stable and experimental API entries](screenshot1.jpg)

## Extension Popup

![Rust Docs Extension popup with API filters and page summary](screenshot2.jpg)

## Features

### Hide experimental APIs

Rustdoc marks unstable items with an `Experimental` badge. Enable **Hide
experimental items** to remove those entries from the page.

Items marked with the `Experimental` badge are hidden on:

- **Crate / module index pages** — e.g. experimental modules, types, macros,
  and primitives on <https://doc.rust-lang.org/std/index.html>.
- **Module pages** — e.g. experimental functions/enums on
  <https://doc.rust-lang.org/std/hint/index.html>.
- Matching entries in the **sidebar** navigation.

It does **not** hide deprecated items (`Deprecation planned`), only experimental
(unstable) ones.

### Filter by safety

Enable **Hide unsafe APIs** to remove method and associated-item declarations
containing the Rust `unsafe` keyword, such as
`pub const unsafe fn as_ref_unchecked`. Matching sidebar links are hidden too.

Enable **Hide safe APIs** to show only declarations containing the Rust
`unsafe` keyword. Safe API entries and their matching sidebar links are hidden.

All filters are independent and can be combined. Enabling both safety filters
hides all classified safe and unsafe API entries.

### Page summary

The popup summarizes the current rustdoc page and displays only relevant
categories. Depending on the page, it can report:

- Safe and unsafe API counts.
- Total methods and unsafe methods.
- Total free functions and unsafe free functions.
- Inherent implementation blocks.
- Trait, auto-trait, and blanket implementations.
- Experimental items.

## Install (load unpacked)

1. Open `chrome://extensions` in Chrome (or any Chromium browser).
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select the `rust_docs_extension` folder.
4. The extension icon appears in the toolbar.

## Usage

1. Open any page under `doc.rust-lang.org`.
2. Click the extension icon.
3. Toggle **Hide experimental items**, **Hide unsafe APIs**, or
  **Hide safe APIs** as needed.
4. Review the page summary below the filters.

Settings are remembered across pages and browser sessions (synced via
`chrome.storage.sync`), so your preferences stay applied until you change them.

## How it works

- `src/content.js` scans rustdoc markup, tags experimental entries, classifies
  declarations as safe or unsafe, and gathers page-level API metrics. A
  `MutationObserver` re-scans content that rustdoc loads asynchronously.
- `src/content.css` hides tagged elements only while the relevant toggle is on
  (the root `<html>` carries the corresponding filter class).
- `popup/` persists filter settings with `chrome.storage.sync`, sends messages
  to the active rustdoc tab, and renders the page summary.

## Files

```text
manifest.json          Extension manifest (MV3)
src/content.js         Detects & tags items; applies toggles
src/content.css        Hides tagged items when enabled
popup/popup.html       Toggle UI
popup/popup.css        Popup styling (light/dark aware)
popup/popup.js         Persists settings and renders page metrics
icons/                 Toolbar icons (16/48/128)
screenshot1.jpg        Rustdoc page example
screenshot2.jpg        Extension popup and summary
```

## Package for publishing

Create a ZIP archive (with `manifest.json` at the root) to upload to the Chrome
Web Store. From the project root, run in PowerShell:

```powershell
Compress-Archive -Path manifest.json, README.md, PRIVACY.md, icons, popup, src, screenshot1.jpg, screenshot2.jpg -DestinationPath rust_docs_extension.zip -Force
```
