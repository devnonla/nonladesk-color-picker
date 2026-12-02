# Changelog

## [2.5.1] - 2026-12-02

- Pick from screen no longer needs Xcode Command Line Tools: the color sampler and the "Copied" HUD now run through macOS's built-in `osascript`, so there is nothing to install or compile, and the first pick is instant.
- Less see-through: the main window gets a 65% light or dark tint over the window glass, and the panel's button and history card get the same 65% fill, so the wallpaper no longer shows through so strongly.
- New icon: a white eyedropper on a Nonla orange glass tile.

## [2.5.0] - 2026-12-02

First release as its own repo.

- **Pick from screen** uses the macOS color sampler (the webview has no EyeDropper API). The picked HEX is copied to the clipboard right away, and a small "Copied #HEX" HUD shows next to the cursor (no system notification, so Focus can't hide it).
- **Menu bar panel**: a "Pick from screen" button and the pick history as a list. Click a row to copy that color; the history order stays the same.
- **Main window**: color card with contrast-aware text, saturation/brightness area, hue and R/G/B sliders, HEX/RGB/HSL with copy buttons, Saved and Presets tabs, and the same history list as the panel.
- Liquid-glass look: no background of its own (the tray and window glass show through), flat frosted cards and buttons, text follows Nonla Desk's light or dark theme.
- Rewritten on plain React with inline styles (no built-in UI kit, no Tailwind classes).
