<p align="center">
  <img src="icon.svg" alt="Color Picker" width="112" height="112">
</p>

<h1 align="center">Color Picker</h1>

<p align="center">
  <strong>Grab any color on your screen from the menu bar. It lands on your clipboard as HEX.</strong><br>
  A mini app for <a href="https://github.com/devnonla/nonla-desk">Nonla Desk</a>.
</p>

<p align="center">
  <a href="https://github.com/devnonla/nonladesk-color-picker/releases/latest"><img src="https://img.shields.io/github/v/release/devnonla/nonladesk-color-picker?style=flat-square&color=ffa333" alt="Release"></a>
  <img src="https://img.shields.io/badge/macOS-12%2B-1a1a1a?style=flat-square&logo=apple&logoColor=white" alt="macOS 12+">
  <img src="https://img.shields.io/badge/Nonla%20Desk-0.7.0%2B-ffa333?style=flat-square" alt="Nonla Desk 0.7.0+">
  <img src="https://img.shields.io/badge/network-none-2e7d32?style=flat-square" alt="No network access">
</p>

<p align="center">
  <a href="#-what-is-nonla-desk">What is Nonla Desk?</a> ·
  <a href="#-install">Install</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-how-to-use">How to use</a> ·
  <a href="#-privacy">Privacy</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/devnonla/nonladesk-color-picker/main/docs/hero.png" alt="Open Color Picker from the menu bar, click any pixel, paste the HEX anywhere (illustration)" width="100%">
</p>

---

## 👒 What is Nonla Desk?

<table>
  <tr>
    <td width="96" align="center">
      <a href="https://github.com/devnonla/nonla-desk"><img src="https://raw.githubusercontent.com/devnonla/nonla-desk/main/src-tauri/icons/icon.png" alt="Nonla Desk" width="72" height="72"></a>
    </td>
    <td>
      <a href="https://github.com/devnonla/nonla-desk"><strong>Nonla Desk</strong></a> is a free, open-source Mac app that holds your own small tools, called <strong>mini apps</strong>.
      Each one opens as a window, can sit in the menu bar, and can even get its own Dock icon.
      Ask your coding agent (Claude Code, Cursor, Codex) for a tool and it builds it for you, or install one like this.
    </td>
  </tr>
</table>

- 🧩 **Tools on demand**: describe what you need, get a working mini app.
- 🏠 **Local and private**: code and data stay on your Mac. No account, no API key.
- 🍎 **Feels like a Mac app**: menu bar panel, windows and Dock icons.

<p align="center">
  <img src="https://raw.githubusercontent.com/devnonla/nonla-desk/main/docs/images/desktop.webp" alt="The Nonla Desk desktop with one icon per mini app" width="100%">
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/devnonla/nonla-desk/main/docs/images/menu-bar-panel.webp" alt="The Nonla Desk menu bar panel" width="320">
  <br><sub>Quick tools, one click away in the menu bar</sub>
</p>

---

## 📦 Install

**1.** [Download Nonla Desk](https://github.com/devnonla/nonla-desk/releases/latest) and open it.

**2.** Add Color Picker:

```bash
nonladesk import devnonla/nonladesk-color-picker
nonladesk enable color-picker
```

Nothing else to install: no Xcode, no extra packages.

## ✨ Features

| | |
|---|---|
| 🎯 **Pick from screen** | The macOS color sampler (magnifier cursor). A small "Copied #HEX" bubble shows next to the cursor. |
| 📋 **Auto copy** | The picked color is on your clipboard right away. |
| 🕘 **History** | Your last 12 colors, in the menu bar panel and the main window. Click one to copy it again. |
| 🎨 **Full picker** | Saturation and brightness area, hue and R/G/B sliders, random color. |
| 🔢 **HEX · RGB · HSL** | Copy any format with one click. |
| ❤️ **Saved colors** | Keep your favorites, or start from the presets. |
| 🪟 **Liquid glass** | Follows Nonla Desk's light or dark theme. |

## 🚀 How to use

1. Open the **Nonla Desk** menu bar panel and choose **Color Picker**.
2. Press **Pick from screen**.
3. Click any pixel. Paste the HEX anywhere with `⌘V`.

## 🔒 Privacy

- No network access.
- Reads only the one pixel you click, using macOS's own color sampler.
- Runs a small script with the built-in `osascript`, saved as `~/.nonla-desk/cache/color-picker/sampler.js`.
- Writes the picked HEX to your clipboard.
- Keeps the current color, history and saved colors in the app's local storage.

## 🔄 Update

```bash
nonladesk outdated
nonladesk import color-picker
```
