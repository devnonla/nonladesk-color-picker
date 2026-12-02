# Color Picker

A Nonla Desk mini app for picking colors: grab any color on screen from the menu bar, and it is on your clipboard as HEX.

## Features

- **Pick from screen**: the macOS color sampler (magnifier cursor). The HEX is copied right away and a small "Copied #HEX" HUD shows next to the cursor.
- **Menu bar panel**: one button to pick, and your pick history. Click a color to copy it again.
- **Main window**: saturation/brightness area, hue and R/G/B sliders, HEX/RGB/HSL values with copy buttons, saved colors (heart), presets, random color, and the same history.
- Liquid-glass look that follows Nonla Desk's light or dark theme.

## Requirements

- Nonla Desk 0.7.0 or later, on macOS. Nothing else to install.

## What it touches

- Runs a small script with macOS's built-in `osascript` (saved as `~/.nonla-desk/cache/color-picker/sampler.js`): it opens the system color sampler and the "Copied" HUD, and only reads the one pixel you click.
- Writes the picked HEX to the clipboard.
- Keeps the current color, history (last 12) and saved colors in the app's local storage.
- No network access.

## Install

```bash
nonladesk import devnonla/nonladesk-color-picker
nonladesk enable color-picker
```

Update later with `nonladesk import color-picker` (`nonladesk outdated` shows when a new version is out).
