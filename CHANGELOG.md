# Changelog

**English** | [简体中文](CHANGELOG.zh-CN.md)

## [Unreleased]

- Upload local files by copying and pressing Ctrl+V over the remote screen, dragging files or directories onto it, or selecting multiple files with **Send files**. The client pastes automatically after the remote PC accepts the file list.
- Show actual byte and file progress. Cancel in the browser before the remote PC starts reading, or use the remote copy window's Cancel button after copying starts. Success or native remote cancellation dismisses the panel automatically; partial failures and errors remain visible.
- Read uploads in 64 KiB chunks. Allow one batch at a time, disable **Send files** while uploading, and show a separate transient warning for repeated paste or drop attempts without replacing the active upload.
- Handle read errors, session cleanup, and disconnection without changing text, HTML, or PNG clipboard behavior.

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
