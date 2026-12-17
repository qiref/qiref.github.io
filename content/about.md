---
title: "About Hugo Zen"
toc: true
---

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/qiref/hugo-zen/blob/master/LICENSE.md)
[![Hugo](https://img.shields.io/badge/Hugo-%E2%89%A50.172.0-ff4088.svg)](https://gohugo.io)

**Hugo Zen** is a calm, Swiss-editorial Hugo theme built for long-form technical writing, architecture essays, and personal notes. With zero frontend frameworks and no top navbar clutter, it pairs an uncluttered 660px prose measure with wide borderless code and diagram tracks, a piano-key scroll-spy sidebar TOC, an instant `⌘K` command palette, automatic light/dark modes, and a 5-year writing activity heatmap.

---

## ✨ Features

- **Swiss Editorial Grid & Distraction-Free Chrome**: No heavy top navigation bar—links live cleanly in the footer and the `⌘K` command palette, while archives, tags, and heatmaps share a crisp two-column margin rail (`110px` rail + fluid content).
- **Piano-Key Sidebar TOC**: On desktop (`≥ 1120px`), the left sidebar rests as an unobtrusive piano-key minimap that crossfades into the full H1/H2 table of contents on hover or focus, paired with a zero-jump sticky title and reading progress bar. On narrower screens, a compact frosted-glass sticky bar takes over.
- **Dual-Ink Borderless Source Code (`IBM Plex Mono`)**: Self-hosted Latin WOFF2 subsets of `IBM Plex Mono` paired with a high-contrast slate-ink Chroma syntax palette on the pure page canvas—zero boxes, zero visible scrollbars, rightward expansion up to `900px`, and a soft right-edge fade when horizontally scrollable.
- **Seamless SVG Diagrams & Compact Tables**: Standalone SVGs, images, and Markdown tables align flush-left with prose and expand naturally up to `900px` without frames or forced centering. Dark mode automatically softens white-canvas SVGs to prevent glare.
- **Light & Dark Modes (WCAG AA/AAA)**: Respects `prefers-color-scheme` with instant manual toggle, zero flash on load, and live theme synchronization for Utterances comments.
- **Instant `⌘K` / `Ctrl+K` Command Palette (Hugo Native Search)**: Powered out of the box by Hugo's built-in chunked search index (`site.SearchClient`) with BM25 ranking, language stemming, CJK tokenization, typo tolerance, quick-jump navigation, entity-safe match highlighting, IME-friendly debouncing, and full keyboard control (`↑` `↓` `↵` `ESC`).
- **5-Year Writing Activity Heatmap**: Borderless compact weekly heatmap on the homepage with clickable year jumps to the archive stream.
- **Built-in i18n & Extensibility**: Ships with English (`en`) and Chinese (`zh`) translations, native Google Analytics 4 (`gtag.js`), lazy-loaded Utterances comments with offline fallback, print stylesheet, and `head_custom.html` / `foot_custom.html` hooks.

---

## 🚀 Installation

### Option 1: Git Submodule (Recommended)

From the root of your Hugo site:

```bash
git submodule add https://github.com/qiref/hugo-zen.git themes/hugo-zen
```

Then set `theme: "hugo-zen"` in your `config.yaml` (or `hugo.yaml`).

To update later:

```bash
git submodule update --remote --merge themes/hugo-zen
```

### Option 2: Clone Directly

```bash
git clone https://github.com/qiref/hugo-zen.git themes/hugo-zen
```

### Running the Built-in Demo (`exampleSite`)

```bash
git clone https://github.com/qiref/hugo-zen.git
cd hugo-zen
hugo server -s exampleSite --themesDir ../..
```

---

## ⚙️ Configuration

Below is a complete `config.yaml` reference:

```yaml
baseurl: "https://example.com/"
locale: "en-US"
defaultContentLanguage: "en" # Built-in i18n: "en" or "zh"
title: "Hugo Zen"
theme: "hugo-zen"

# Optional: Google Analytics 4 Measurement ID
services:
  googleAnalytics:
    id: ""

enableEmoji: true
hasCJKLanguage: true
footnotereturnlinkcontents: "↩"

permalinks:
  post: "/post/:year/:month/:day/:slug/"
  note: "/note/:year/:month/:day/:slug/"

# Hugo native search is enabled out of the box via the theme's hugo.toml.
# Set search.enable = false (or params.enableSearch = false) to disable it.

menu:
  footer:
    - name: Posts
      url: "post/"
      weight: 1
    - name: Notes
      url: "note/"
      weight: 2
    - name: Tags
      url: "tags/"
      weight: 3
    - name: About
      url: "about/"
      weight: 4
    - name: RSS
      url: "index.xml"
      weight: 5
    - name: GitHub
      url: "https://github.com/qiref/hugo-zen"
      weight: 6

params:
  description: "A calm, Swiss-editorial Hugo theme for technical blogs and personal notes."
  since: 2017                  # Renders "© 2017 – {Year} Site Title" (or set custom `copyright`)
  # copyright: "&copy; 2017 – {Year} My Name"
  enableHeatmap: true          # Show 5-year writing activity heatmap on homepage
  enableSearch: true           # Enable Cmd+K / Ctrl+K command palette
  coreTagThreshold: 3          # Minimum post count for the "Core Topics" tier on /tags/
  utterances:
    repo: ""                   # e.g. "username/repo" (leave empty to disable comments)
    issueTerm: "pathname"
    label: "Comment"
    theme: "github-light"
    darkTheme: "github-dark"

markup:
  tableOfContents:
    startLevel: 2
    endLevel: 4
    ordered: false
  highlight:
    codeFences: true
    noClasses: false           # Required: use semantic Chroma CSS classes
    guessSyntax: false
    tabWidth: 4
  goldmark:
    renderer:
      unsafe: true
    extensions:
      passthrough:
        enable: true
        delimiters:
          block:
            - - \[
              - \]
            - - $$
              - $$
          inline:
            - - \(
              - \)
```

---

## 📝 Front Matter Parameters

```yaml
---
title: "Understanding Distributed Consensus"
date: 2026-01-15
author: "Your Name"
tags: ["Distributed Systems", "Go"]
categories: ["Architecture"]
toc: true      # Set to false to hide the sidebar TOC on a specific page
comments: true # Override Utterances visibility per page
---
```

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | Required | Article title |
| `date` | `date` | Required | Publication date (`YYYY-MM-DD`) |
| `author` | `string` | Optional | Author name displayed in article metadata |
| `tags` | `string[]` | `[]` | Tags displayed in metadata and `/tags/` |
| `categories` | `string[]` | `[]` | Categories displayed in metadata |
| `toc` | `boolean` | `true` | Toggle the piano-key sidebar TOC |
| `comments` | `boolean` | `true` on `post` | Override Utterances comments on a specific page |

---

## 🔌 Customization Hooks

**Hugo Zen** provides two clean partial hooks so you can inject custom styles, fonts, or scripts without modifying theme files:

- `layouts/partials/head_custom.html`: Injected right before `</head>`.
- `layouts/partials/foot_custom.html`: Injected right before `</body>`.

---

## 📄 License & Credits

Released under the [MIT License](https://github.com/qiref/hugo-zen/blob/master/LICENSE.md).

- Originally inspired by [Yihui Xie's hugo-xmin](https://github.com/yihui/hugo-xmin).
- Bundles a Latin WOFF2 subset of [IBM Plex Mono](https://github.com/IBM/plex) under the SIL Open Font License 1.1.
