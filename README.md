# Pageway RDP

**English** | [简体中文](README.zh-CN.md)

Self-hosted remote desktop for a Windows PC, delivered through its own web page. The gateway runs on the controlled PC; no central service, account system, or separate remote client is required.

**Everything is a page away.**

[![Release](https://img.shields.io/github/v/release/pageway/pageway-rdp)](https://github.com/pageway/pageway-rdp/releases)
[![Release workflow](https://github.com/pageway/pageway-rdp/actions/workflows/release.yml/badge.svg)](https://github.com/pageway/pageway-rdp/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## Features

- Runs directly on the controlled Windows PC and connects only to its local RDP service.
- Uses IronRDP in the browser for CredSSP/NLA, desktop decoding, and rendering.
- Supports dynamic resolution, HiDPI physical-pixel rendering, actual-size/fit/fill scaling, and 32-bit lossless or 16-bit compressed graphics.
- Enables RDP 6.1 bulk compression and offers LAN, broadband, and low-speed experience presets.
- Uploads local files through paste or the file picker, and files or directories through drag-and-drop, with progress and native remote cancellation.
- Automatically reconnects after network interruptions, with five visible rounds and immediate intentional disconnect.
- Provides fullscreen mode, Ctrl+Alt+Del, Windows key, clipboard integration, and a pinnable auto-hiding connection bar on any screen edge.
- Shares one settings dialog between sign-in and the remote screen, with Simplified Chinese and English interfaces and light, dark, and system themes.
- Reports localized connection errors with expandable original details, including sessions taken over by another connection.
- Ships x64 and ARM64 installers.

## Requirements

Pageway RDP supports Windows 10/11 Pro, Enterprise, and Education, and Windows Server 2016 or later. Windows Home does not include an RDP server and cannot be the controlled PC.

The installer checks for the native Windows RDP host components; it does not install or replace Windows components. The controlled PC needs no Rust, Node.js, Python, or additional runtime.

Use a current Chromium-based browser or Firefox on the connecting device.

## Install

Download the appropriate installer from [Releases](https://github.com/pageway/pageway-rdp/releases/latest):

| Architecture | File |
| --- | --- |
| x64 (AMD64) | `Pageway-RDP-Setup-1.1.0-windows-x64.exe` |
| ARM64 | `Pageway-RDP-Setup-1.1.0-windows-arm64.exe` |

The bilingual installer requires administrator approval and defaults to web port `7172`. It enables Remote Desktop, restores and starts a disabled TermService, detects the actual RDP listener, adds a firewall exception for Pageway RDP, and starts Pageway RDP after Windows sign-in. Setup stops with an explicit error if Group Policy prohibits Remote Desktop; it does not override the policy.

The last page of the installer lists this PC's addresses, for example:

```text
http://192.168.1.20:7172/
```

Open one of them in a browser on another device on the same LAN or private overlay network. If the PC's IP address changes, use the new address with the same port.

## Connect

Sign in with the Windows username and password of the controlled PC.

Pageway RDP remembers the last username and display preferences. It does not store the Windows password; password storage is left to the browser's password manager.

### First connection and certificate trust

When a device first connects over HTTP, Pageway RDP asks how to trust the PC's local certificate.

<img src="docs/images/first-trust.png" alt="Pageway RDP certificate identity confirmation" width="720">

- **Trust permanently and connect**: download the platform-specific trust file and follow the on-screen steps. On Windows, the same local root certificate works with Chrome, Edge, and Firefox 120 or later.
- **Continue this time only**: continue through the browser's certificate warning with **Advanced → Proceed**. Chrome and Edge normally ask again after about seven days.
- **Limited mode**: stay on HTTP without trusting the certificate. Clipboard transfer uses the manual text panel, and fullscreen system-key capture is unavailable.

Both trust options use HTTPS and WSS for the remote session. The local CA is restricted to the PC name and private-network addresses. Pageway RDP replaces the website certificate when local IP addresses change, without requiring the root certificate to be imported again.

> **Security:** do not expose the Pageway RDP port directly to the public internet. Use a trusted LAN or a private overlay network.

### During a session

The connection bar provides fullscreen, Ctrl+Alt+Del, Windows key, clipboard, file upload, settings, and disconnect controls. It is pinned by default. Unpin it to hide automatically after three seconds; move the pointer over the small indicator at the selected screen edge to reveal it again. On HTTPS, Chromium can capture Windows shortcuts in fullscreen mode.

The default display mode uses actual size, 32-bit lossless graphics, dynamic resolution, the LAN preset, and physical pixels matching the local display scale. Open **Settings** from the sign-in page or connection bar to change appearance, connection options, or the connection bar position (top, bottom, left, or right). Connection options apply on the next connection and are read-only during an active session; language, theme, and bar position remain adjustable.

The client sends the browser's time zone and daylight-saving rules. Remote Windows must support and allow time zone redirection; end-to-end validation is still pending, so this is not a verified feature of this release.

On HTTPS, Chromium can synchronize text, HTML, and PNG clipboard content automatically. Firefox and HTTP sessions use the clipboard panel for manual text transfer.

Copy files in the local file manager and press Ctrl+V over the remote screen, drag files or directories onto it, or click **Send files** to select multiple files. After the remote PC accepts the file list, the client pastes it into remote Explorer automatically. The upload panel shows actual progress. It can be cancelled in the browser before the remote PC starts reading; after that, use the Cancel button in the remote copy window. The panel closes automatically after full success or when a native remote cancellation stops the requests, and stays open for partial failures or errors. Only one upload batch can run at a time: **Send files** is disabled while uploading, and repeated paste or drop attempts show a transient warning without replacing the active upload. Uploads to the remote PC are supported; remote file download and local folder mapping are not.

### Network interruptions and errors

If the server provides auto-reconnect information, Pageway RDP automatically reconnects after a network interruption. It shows up to five rounds of about 20 seconds each. Each round starts connecting immediately; a failed connection is retried serially after five seconds. A connection still in progress may run past the round boundary. Resizing while disconnected is applied when the session recovers.

Click **Disconnect** to leave immediately, including during reconnection. If all rounds fail, the sign-in page reports the failure and keeps the last connection error under **Details**. A session taken over by another connection is reported separately and is not retried. Reconnect information stays in session memory and is not saved.

Audio, printing, and microphone redirection are not available yet; see the [Roadmap](#roadmap).

## Settings and uninstall

Run the installer again to change the web port. Pageway RDP detects the native RDP port during installation, at gateway startup, and before each new connection. Once an RDP port change takes effect in Windows, no Pageway reinstallation is needed. If the configured and listening ports differ, the connection reports that the change is still pending; Pageway does not restart Remote Desktop Services. It connects only to this PC's own RDP service and is not an intermediate RDP proxy.

Configuration, logs, and local certificates are stored in `%LOCALAPPDATA%\Pageway RDP`:

```text
config.json
gateway.log
tls\
```

Uninstall Pageway RDP from Windows **Installed apps**. The uninstaller can ask whether to keep configuration and logs. Silent uninstall removes them:

```powershell
& "$env:ProgramFiles\Pageway RDP\uninstall.exe" /S
```

Uninstalling does not disable Windows Remote Desktop, because it may have been enabled before installation or used by other software.

## Roadmap

Pageway RDP focuses on everyday remote desktop use, handling the capabilities below as closely as possible to the native Windows Remote Desktop client (mstsc). The foundation phase was completed in 1.0.0. Version 1.1.0 delivers RDP preparation, port detection, file upload, automatic reconnection, and connection experience settings; phase B is not complete yet. The remaining work is grouped into phases B and C and can be released incrementally after testing on real Windows hosts. The product boundary is unchanged: Pageway RDP connects only to the PC's own Remote Desktop service, has no central server, and installs no Windows components. Except for items marked as done, these are future goals rather than current features.

Items marked **HTTPS** need an HTTPS page. Browsers disable the APIs they rely on in limited mode.

### Phase 1 — Foundation (done in 1.0.0)

- IronRDP maintained as a forked submodule instead of build-time patches.
- HTTPS/WSS on the same port as HTTP, the first-trust prompt, and certificate downloads for each platform.
- HiDPI sharpness: the session uses physical pixels and a scale factor that follow the local display scale.
- Fullscreen, an mstsc-style connection bar, and Windows shortcut capture in fullscreen.
- Text, HTML, and image clipboard on HTTPS, with the manual text panel as the HTTP fallback.

### Phase 2 (B) — Connection reliability, file upload, and smoothness

RDP preparation, port detection, bulk compression, experience presets, file upload, and automatic reconnection are included in 1.1.0. Time zone redirection validation and graphics improvements remain.

- **RDP support checks (done)**: reject Windows editions without RDP hosting support at the start of installation. If a supported edition is missing host components, report that separately and stop; do not install or replace components.
- **Automatic RDP preparation (done)**: enable local Remote Desktop, restore a disabled TermService, and start it. Report an explicit Group Policy prohibition without overriding it. Do not report readiness when preparation fails.
- **Automatic RDP port detection (done)**: read and validate the port during installation, then read it again at gateway startup and before each new connection. Do not hard-code 3389 or require manual entry. Once an RDP port change takes effect, Pageway needs no reinstall. Report pending changes or listener failures without restarting RDP or adding public inbound rules for native RDP. System preparation runs only during administrator installation; the running gateway only checks state.
- **File upload (done)**: copy locally and press Ctrl+V over the remote screen, drag files or directories onto it, or select multiple files with **Send files**. The client pastes after remote acceptance and provides actual progress, cancellation, and failure reporting.
- **Bulk compression (done)**: enable RDP 6.1 bulk compression to reduce bandwidth.
- **Connection speed presets (done)**: LAN, broadband, and low-speed presets controlling desktop background, font smoothing, desktop composition, window contents while dragging, menu and window animation, and visual styles. LAN (everything on) is the default.
- **Time zone redirection (validation pending)**: send the browser's time zone and daylight-saving rules when connecting. Remote Windows must support and allow time zone redirection to apply them; end-to-end behavior is not verified yet.
- **Automatic reconnection (done)**: keep server-provided reconnect information only in session memory, reconnect after a network drop, and show up to five rounds. Intentional disconnect exits immediately and discards late connections.
- **Graphics pipeline (RDPGFX)**: start with Planar, ClearCodec, and RemoteFX Progressive, then add H.264 AVC420/AVC444 decoding through WebCodecs (HTTPS). The color-depth option then follows mstsc's "Highest quality (32-bit)" meaning.
- **Release check**: cover default and custom RDP ports, port changes, disabled services, policy restrictions, and missing components. Exercise upload, graphics negotiation, and reconnection, and compare image quality, smoothness, and bandwidth.

### Phase 3 (C) — Audio, printing, and mobile experience

Complete the remaining local resources and improve phone and tablet operation.

- **Remote audio**, with the same three options as mstsc:
  - *Play on this computer* (default): play remote sound in the browser, starting with PCM and then adding IMA-ADPCM to save bandwidth. Works on HTTP as well.
  - *Play on remote computer*: leave sound on the remote PC.
  - *Do not play*.
- **Printing**: enable a virtual printer based on the `Microsoft Print to PDF` driver by default. Receive the PDF in the browser for preview, download, or local printing.
- **Audio recording** (HTTPS): send the local microphone to the remote PC. Off by default and enabled through browser permission.
- **Touch input**: send touch gestures as RDP multi-touch input and verify tapping, dragging, and scrolling.
- **Native mobile keyboard**: use the phone or tablet's system keyboard and input method for Chinese composition, English text, deletion, and newlines. Adapt the visible area when the keyboard opens or closes; do not build a full custom keyboard. Add only common special keys and shortcuts such as Esc, Tab, arrow keys, Ctrl/Alt/Win combinations, and Ctrl+Alt+Del. Provide buttons for system-reserved keys rather than promising to capture them all.
- **Release check**: verify remote sound, PDF printing, and microphone recording. Exercise native keyboards, Chinese input methods, touch, shortcuts, and keyboard-open layouts on Android and iOS/iPadOS.

### Not planned

- Remote-file downloads, multiple monitors, camera redirection, and local-folder drive mapping.
- Smart cards, serial and parallel ports, USB, and other Plug and Play devices: browsers do not provide the device access these require. WebUSB covers only a few devices and remains a research item.
- RD Gateway, server redirection, and UDP transport: outside Pageway RDP's product boundary, or unavailable in browsers.

## Architecture

```text
Browser (IronRDP WASM) ── WebSocket / RDCleanPath ──> Pageway RDP gateway ── TLS ──> Local RDP service (auto-detected port)
```

The browser performs CredSSP/NLA, desktop decoding, and rendering. The Rust gateway handles protocol ingress, TLS termination, and bidirectional byte relay.

## Development

Build instructions, repository layout, checks, and the release process are in [CONTRIBUTING.md](CONTRIBUTING.md). User-facing changes are recorded in [CHANGELOG.md](CHANGELOG.md).

## License

Pageway RDP is available under the [MIT License](LICENSE).

Thanks to [Devolutions IronRDP](https://github.com/Devolutions/IronRDP) for the RDP protocol stack and web client. Pageway RDP's IronRDP changes are maintained in the fork referenced by the `IronRDP` submodule.
