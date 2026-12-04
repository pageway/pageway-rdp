# Changelog

**English** | [简体中文](CHANGELOG.zh-CN.md)

## [1.1.0] - 2026-12-04

### Added

- Check native RDP hosting support, missing components, and Group Policy restrictions. Administrator setup enables Remote Desktop and restores and starts a disabled TermService without overriding policy or installing Windows components.
- Detect the local RDP port during installation, at gateway startup, and before each new connection. Report pending port changes and stopped or missing listeners; no Pageway reinstallation is needed after a port change takes effect.
- Upload local files by copying and pressing Ctrl+V over the remote screen, dragging files or directories onto it, or selecting multiple files with **Send files**. The client pastes automatically after the remote PC accepts the file list.
- Show actual byte and file progress using 64 KiB reads. Cancel in the browser before the remote PC starts reading, or use the remote copy window's Cancel button after copying starts. Success and native remote cancellation dismiss the panel automatically; partial failures and errors remain visible.
- Allow one upload batch at a time. Disable **Send files** while uploading and show a separate transient warning for repeated paste or drop attempts without replacing the active upload.
- Automatically reconnect using the server's session reconnect information, kept only in memory. Show up to five rounds of about 20 seconds each; start connecting immediately and retry serially five seconds after a failed connection. An in-flight connection is not interrupted at a round boundary.
- Enable RDP 6.1 bulk compression and add LAN, broadband, and low-speed experience presets.
- Share one settings dialog between sign-in and the remote screen. Combine appearance and connection options, keep next-connection options read-only during a session, and allow live language, theme, and connection-bar position changes.
- Position the connection bar at the top, bottom, left, or right. Reveal an auto-hidden bar only from its small edge indicator.

### Fixed

- Finish intentional disconnect immediately during an active session, a reconnect wait, or a pending connection. Discard late connections and callbacks instead of reopening the remote screen.
- Preserve the latest requested resolution through reconnection and resynchronize the canvas after RDP reactivation, including rapid window resizing.
- Detect stalled network transport, and report reconnect exhaustion consistently while retaining the last real connection failure in **Details**.
- Distinguish a session taken over by another connection from a normal session end. Localize connection errors and keep original protocol messages in expandable details.
- Match connection-bar colors to the selected theme, align dropdown hover and focus styles, and prevent settings and connection-bar layout overflow in small windows.
- Clean up upload state on read errors, cancellation, and disconnection without changing text, HTML, or PNG clipboard behavior.

### Known limitations

- The client sends the browser's time zone and daylight-saving rules, but end-to-end time zone redirection remains unverified.
- RDPGFX, audio, printing, microphone redirection, and mobile input improvements remain future work. Remote file download and local folder mapping are not included.

## [1.0.0] - 2026-11-13

First stable release.

- The Rust gateway connects the browser over WebSocket and RDCleanPath, terminates TLS to the local RDP service, and relays traffic in both directions.
- The IronRDP WASM web client supports CredSSP/NLA, dynamic resolution, 32-bit lossless or 16-bit compressed graphics, full clipboard on Chromium and a manual text clipboard on Firefox, Simplified Chinese and English, and light, dark, and system themes.
- Run the installer again to change the port. The RDP destination is fixed to this PC, and no separate gateway password is required.
- The bilingual NSIS installer checks the native RDP host components, configures Remote Desktop, the firewall, and startup after sign-in, and provides administrator installers for x64 and ARM64.
- The gateway links the Windows CRT statically, so target PCs need no build tools or extra runtimes.
- One web port serves both HTTPS/WSS and HTTP. On first remote access, a Remote Desktop-style identity prompt lets users continue once or permanently trust the local certificate (shared by Chrome, Edge, and Firefox on Windows). The root certificate is restricted to the PC name and private addresses, and the website certificate is reissued automatically when IP addresses change.
- Physical pixels and RDP scaling follow the browser's display scale, improving sharpness on HiDPI screens.
- The connection bar uses consistently sized icon buttons, can be pinned, auto-hidden, and revealed from the top edge, and provides fullscreen, Ctrl+Alt+Del, Windows key, clipboard, and disconnect controls. Fullscreen HTTPS sessions can capture system shortcuts.
- Pageway's IronRDP changes are maintained directly in the submodule source instead of being patched during the build.
