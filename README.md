# Rust Docs Extension

A small Chrome extension that enhances the
[Rust standard library documentation](https://doc.rust-lang.org/std/index.html)
to make it easier to read and navigate.

The extension bundles a set of quality-of-life improvements for browsing
`doc.rust-lang.org`. **Hiding experimental (unstable) APIs** is one part of it —
more features can be layered on over time, all controlled from a single popup.

![Screenshot of the Rust Docs Extension](screenshot.jpg)

## Features

### Hide experimental APIs

Rust's docs mark unstable items with an `Experimental` badge but provide no way
to filter them out. With a single toggle, this extension hides those rows so you
only see stable, usable APIs.

Items marked with the `Experimental` badge are hidden on:

- **Crate / module index pages** — e.g. experimental modules, types, macros,
  and primitives on <https://doc.rust-lang.org/std/index.html>.
- **Module pages** — e.g. experimental functions/enums on
  <https://doc.rust-lang.org/std/hint/index.html>.
- Matching entries in the **sidebar** navigation.

It does **not** hide deprecated items (`Deprecation planned`), only experimental
(unstable) ones.

### Hide unsafe APIs

Enable **Hide unsafe APIs** to remove method and associated-item declarations
containing the Rust `unsafe` keyword, such as
`pub const unsafe fn as_ref_unchecked`. Matching sidebar links are hidden too.

The unsafe and experimental filters are independent. When both are enabled,
both unsafe and experimental APIs are hidden.

### Hide safe APIs

Enable **Hide safe APIs** to show only declarations containing the Rust
`unsafe` keyword. Safe API entries and their matching sidebar links are hidden.
If both safe and unsafe filters are enabled, all classified API entries are
hidden.

## Install (load unpacked)

1. Open `chrome://extensions` in Chrome (or any Chromium browser).
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder
   (`rust-stable-docs`).
4. The extension icon appears in the toolbar.

## Usage

1. Open any page under `doc.rust-lang.org`.
2. Click the extension icon.
3. Toggle **Hide experimental items**, **Hide unsafe APIs**, or
  **Hide safe APIs** on/off.

Settings are remembered across pages and browser sessions (synced via
`chrome.storage.sync`), so your preferences stay applied until you change them.

## How it works

- `src/content.js` scans the page for rustdoc markup (for example the badge
  `<span class="stab unstable">Experimental</span>`), then tags matching rows
  (the `<dt>` item, its paired `<dd>` description, sidebar `<li>`, etc.) with a
  `her-experimental` class. It also classifies method declarations by the
  `unsafe` keyword. A `MutationObserver` re-scans when rustdoc loads content
  asynchronously (e.g. the sidebar).
- `src/content.css` hides tagged elements only while the relevant toggle is on
  (the root `<html>` carries the corresponding filter class).
- `popup/` provides the on/off switches and a page summary covering safe and
  unsafe APIs, methods, free functions, inherent and trait implementations,
  auto and blanket implementations, and experimental items when present.

## Files

```
manifest.json          Extension manifest (MV3)
src/content.js         Detects & tags items; applies toggles
src/content.css        Hides tagged items when enabled
popup/popup.html       Toggle UI
popup/popup.css        Popup styling (light/dark aware)
popup/popup.js         Reads/writes settings, shows item count
icons/                 Toolbar icons (16/48/128)
```

## Package for publishing

Create a ZIP archive (with `manifest.json` at the root) to upload to the Chrome
Web Store. From the project root, run in PowerShell:

```powershell
Compress-Archive -Path manifest.json, README.md, icons, popup, src -DestinationPath rust_docs_extension.zip -Force
```
