import '@ird/component/iron-remote-desktop.svelte';
import {
    Backend,
    init,
    displayControl,
    legacyGraphics,
    desktopScaleFactor,
    deviceScaleFactor,
    performanceFlags,
    timezoneInfo,
    RdpFileTransferProvider,
    type DroppedFile,
} from '@ird/rdp';
import { initAppearance, t } from './settings';
import { classifyError, classifyTermination, type ClassifiedError } from './errors';
import { browserTimezone, performanceFlagsFor, type ConnectionSpeed } from './connection';
import { filesFromPaste, isRemotePasteShortcut } from './file-transfer';

initAppearance();

const form = document.getElementById('login-form') as HTMLFormElement;
const loginView = document.getElementById('login')!;
const screenView = document.getElementById('screen')!;
const usernameInput = document.getElementById('username') as HTMLInputElement;
const passwordInput = document.getElementById('password') as HTMLInputElement;
const dynamicResolutionInput = document.getElementById('dynamic-resolution') as HTMLInputElement;
const scaleModeInput = document.getElementById('scale-mode') as HTMLSelectElement;
const graphicsModeInput = document.getElementById('graphics-mode') as HTMLSelectElement;
const connectionSpeedInput = document.getElementById('connection-speed') as HTMLSelectElement;
const connectBtn = document.getElementById('connect-btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLDivElement;
const securityNotice = document.getElementById('security-notice')!;
const sessionTools = document.getElementById('session-tools')!;
const sessionReveal = document.querySelector<HTMLElement>('.session-reveal')!;
const pinToggle = document.getElementById('pin-toggle') as HTMLButtonElement;
const connectionName = document.getElementById('connection-name')!;
const secureIcon = document.getElementById('secure-icon')!;
const limitedIcon = document.getElementById('limited-icon')!;
const fullscreenToggle = document.getElementById('fullscreen-toggle') as HTMLButtonElement;
const fullscreenLabel = document.getElementById('fullscreen-label')!;
const fullscreenEnterIcon = document.getElementById('fullscreen-enter-icon')!;
const fullscreenExitIcon = document.getElementById('fullscreen-exit-icon')!;
const clipboardOpen = document.getElementById('clipboard-open') as HTMLButtonElement;
const clipboardDialog = document.getElementById('clipboard-dialog') as HTMLDialogElement;
const clipboardText = document.getElementById('clipboard-text') as HTMLTextAreaElement;
const clipboardStatus = document.getElementById('clipboard-status') as HTMLParagraphElement;
const clipboardSend = document.getElementById('clipboard-send') as HTMLButtonElement;
const clipboardReceive = document.getElementById('clipboard-receive') as HTMLButtonElement;
const clipboardClose = document.getElementById('clipboard-close') as HTMLButtonElement;
const fileUploadOpen = document.getElementById('file-upload-open') as HTMLButtonElement;
const filePicker = document.getElementById('file-picker') as HTMLInputElement;
const fileTransferPanel = document.getElementById('file-transfer')!;
const fileTransferMessage = document.getElementById('file-transfer-message')!;
const fileTransferProgress = document.getElementById('file-transfer-progress') as HTMLProgressElement;
const fileTransferCancel = document.getElementById('file-transfer-cancel') as HTMLButtonElement;
const fileTransferDismiss = document.getElementById('file-transfer-dismiss') as HTMLButtonElement;
const fileTransferHint = document.getElementById('file-transfer-hint')!;
const notificationToast = document.getElementById('notification-toast')!;
const notificationToastMessage = document.getElementById('notification-toast-message')!;
const reconnectOverlay = document.getElementById('reconnect-overlay')!;
const reconnectTitle = reconnectOverlay.querySelector('h2')!;
const reconnectAttempt = document.getElementById('reconnect-attempt')!;
const settingsDialog = document.getElementById('settings-dialog') as HTMLDialogElement;
const settingsForm = document.getElementById('settings-form') as HTMLFormElement;
const settingsConnectionHint = document.getElementById('settings-connection-hint')!;
const toolbarPositionInput = document.getElementById('toolbar-position') as HTMLSelectElement;

const UPLOAD_IDLE_CLOSE_MS = 1000;
const TRANSPORT_HEALTH_INTERVAL_MS = 1500;
const TRANSPORT_HEALTH_TIMEOUT_MS = 1500;
const TRANSPORT_HEALTH_FAILURE_LIMIT = 3;

interface ActiveUpload {
    id: number;
    totalFiles: number;
    totalBytes: number;
    bytesByFile: Map<number, number>;
    completedFiles: Set<number>;
    failedFiles: Set<number>;
    pastePending: boolean;
    remoteStarted: boolean;
    idleTimer?: number;
}

let userInteraction: any = null;
let wasmReady: Promise<void> | null = null;
let resizeTimer: number | undefined;
let transportWatchdog: number | undefined;
let transportWatchdogGeneration = 0;
let toolbarTimer: number | undefined;
let sessionActive = false;
let sessionDynamicResolution = true;
let remoteClipboardReady = false;
let toolbarPinned = localStorage.getItem('pageway.pinBar') !== 'false';
let toolbarHovered = false;
let displayedError: ClassifiedError | null = null;
let fileTransferProvider: RdpFileTransferProvider | null = null;
let activeUpload: ActiveUpload | null = null;
let uploadSequence = 0;
let pendingPaste: { timer: number } | null = null;
let warningToastTimer: number | undefined;
let reconnectedTimer: number | undefined;
let disconnectRequested = false;
let reconnecting = false;
let reconnectAttemptNumber = 0;
let reconnectMaximumAttempts = 5;
type ToolbarPosition = 'top' | 'bottom' | 'left' | 'right';
const storedToolbarPosition = localStorage.getItem('pageway.toolbarPosition');
let toolbarPosition: ToolbarPosition = ['top', 'bottom', 'left', 'right'].includes(storedToolbarPosition || '')
    ? (storedToolbarPosition as ToolbarPosition)
    : 'top';

function restoreConnectionSettings() {
    dynamicResolutionInput.checked = localStorage.getItem('pageway.dynamicResolution') !== 'false';
    const storedScale = localStorage.getItem('pageway.scale');
    scaleModeInput.value = storedScale === 'fit' || storedScale === 'full' ? storedScale : 'real';
    graphicsModeInput.value = localStorage.getItem('pageway.graphics') === 'compressed' ? 'compressed' : 'lossless';
    const storedSpeed = localStorage.getItem('pageway.connectionSpeed');
    connectionSpeedInput.value = storedSpeed === 'broadband' || storedSpeed === 'low' ? storedSpeed : 'lan';
    toolbarPositionInput.value = toolbarPosition;
}

function updateConnectionSettingsAvailability() {
    dynamicResolutionInput.disabled = sessionActive;
    scaleModeInput.disabled = sessionActive;
    graphicsModeInput.disabled = sessionActive;
    connectionSpeedInput.disabled = sessionActive;
    const messageKey = sessionActive ? 'settingsSessionLocked' : 'settingsNextConnection';
    settingsConnectionHint.dataset.i18n = messageKey;
    settingsConnectionHint.textContent = t(messageKey);
}

usernameInput.value = localStorage.getItem('pageway.username') || '';
restoreConnectionSettings();
sessionTools.dataset.position = toolbarPosition;
document.body.dataset.toolbarPosition = toolbarPosition;
securityNotice.hidden = window.isSecureContext;
document.getElementById('connection-host')!.textContent = window.location.hostname;

function updatePinButton() {
    const label = t(toolbarPinned ? 'unpinBar' : 'pinBar');
    pinToggle.setAttribute('aria-pressed', `${toolbarPinned}`);
    pinToggle.setAttribute('aria-label', label);
    pinToggle.title = label;
}

function updateFullscreenButton() {
    const label = t(document.fullscreenElement ? 'exitFullscreen' : 'fullscreen');
    fullscreenLabel.textContent = label;
    fullscreenToggle.setAttribute('aria-label', label);
    fullscreenToggle.title = label;
    fullscreenEnterIcon.toggleAttribute('hidden', Boolean(document.fullscreenElement));
    fullscreenExitIcon.toggleAttribute('hidden', !document.fullscreenElement);
}

function updateConnectionSecurity() {
    secureIcon.toggleAttribute('hidden', !window.isSecureContext);
    limitedIcon.toggleAttribute('hidden', window.isSecureContext);
    connectionName.title = t(window.isSecureContext ? 'secureConnection' : 'limitedMode');
}

updatePinButton();
updateFullscreenButton();
updateConnectionSecurity();
document.addEventListener('pageway:translated', () => {
    updatePinButton();
    updateFullscreenButton();
    updateConnectionSecurity();
    renderError();
    if (reconnecting) {
        reconnectTitle.textContent = t('reconnecting');
        renderReconnectAttempt();
    }
});

function ensureWasm(): Promise<void> {
    if (!wasmReady) {
        wasmReady = init('DEBUG');
    }
    return wasmReady;
}

function formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function clearWarningToast() {
    window.clearTimeout(warningToastTimer);
    warningToastTimer = undefined;
    notificationToast.hidden = true;
}

function showWarningToast(message: string) {
    clearWarningToast();
    notificationToastMessage.textContent = message;
    notificationToast.hidden = false;
    warningToastTimer = window.setTimeout(clearWarningToast, 3000);
}

function setActiveUpload(upload: ActiveUpload | null) {
    if (activeUpload && activeUpload !== upload) {
        window.clearTimeout(activeUpload.idleTimer);
    }
    activeUpload = upload;
    fileUploadOpen.disabled = upload !== null;
    if (!upload) {
        clearWarningToast();
    }
}

function scheduleUploadIdleClose(upload: ActiveUpload) {
    window.clearTimeout(upload.idleTimer);
    upload.idleTimer = window.setTimeout(() => {
        if (activeUpload?.id === upload.id && upload.remoteStarted) {
            fileTransferProvider?.settleUpload();
        }
    }, UPLOAD_IDLE_CLOSE_MS);
}

function showFileTransfer(message: string, inProgress: boolean) {
    fileTransferPanel.hidden = false;
    fileTransferMessage.textContent = message;
    fileTransferProgress.hidden = !inProgress;
    fileTransferCancel.hidden = !inProgress || Boolean(activeUpload?.remoteStarted);
    fileTransferDismiss.hidden = inProgress;
    fileTransferHint.hidden = !inProgress || !activeUpload?.remoteStarted;
}

function renderUploadProgress() {
    const upload = activeUpload;
    if (!upload) {
        return;
    }

    const transferred = Array.from(upload.bytesByFile.values()).reduce((sum, bytes) => sum + bytes, 0);
    if (upload.totalBytes > 0 && transferred > 0) {
        fileTransferProgress.max = upload.totalBytes;
        fileTransferProgress.value = transferred;
    } else {
        fileTransferProgress.removeAttribute('value');
    }
    fileTransferMessage.textContent = `${t('fileUploading')} · ${upload.completedFiles.size}/${upload.totalFiles} · ${formatBytes(transferred)} / ${formatBytes(upload.totalBytes)}`;
}

function configureFileTransfer(provider: RdpFileTransferProvider) {
    provider.on('format-list-response', (accepted) => {
        const upload = activeUpload;
        if (!accepted || !upload?.pastePending) {
            return;
        }
        upload.pastePending = false;
        fileTransferMessage.textContent = t('fileUploadWaiting');
        userInteraction?.ctrlV();
    });
    provider.on('upload-started', () => {
        const upload = activeUpload;
        if (!upload || upload.remoteStarted) {
            return;
        }
        upload.remoteStarted = true;
        fileTransferCancel.hidden = true;
        fileTransferHint.hidden = false;
        scheduleUploadIdleClose(upload);
    });
    provider.on('upload-progress', (progress) => {
        const upload = activeUpload;
        if (!upload) {
            return;
        }
        upload.bytesByFile.set(progress.fileIndex, Math.min(progress.bytesTransferred, progress.totalBytes));
        renderUploadProgress();
        scheduleUploadIdleClose(upload);
    });
    provider.on('upload-complete', (_file, index) => {
        activeUpload?.completedFiles.add(index);
        renderUploadProgress();
    });
    provider.on('error', (error) => {
        if (error.direction === 'upload' && error.fileIndex !== undefined) {
            activeUpload?.failedFiles.add(error.fileIndex);
        }
    });
}

function startFileUpload(files: File[] | DroppedFile[]) {
    const provider = fileTransferProvider;
    if (!sessionActive || !provider || files.length === 0) {
        return;
    }

    if (activeUpload) {
        showWarningToast(t('fileUploadBusy'));
        return;
    }

    const upload: ActiveUpload = {
        id: ++uploadSequence,
        totalFiles: files.filter((file) => !('isDirectory' in file && file.isDirectory)).length,
        totalBytes: files.reduce((sum, file) => sum + file.size, 0),
        bytesByFile: new Map(),
        completedFiles: new Set(),
        failedFiles: new Set(),
        pastePending: true,
        remoteStarted: false,
    };
    setActiveUpload(upload);
    showFileTransfer(t('fileUploadPreparing'), true);
    fileTransferProgress.removeAttribute('value');

    let completion: Promise<void>;
    try {
        completion = provider.uploadFiles(files).completion;
    } catch (error) {
        if (activeUpload?.id === upload.id) {
            setActiveUpload(null);
            showFileTransfer(t('fileUploadFailed'), false);
        }
        console.error('File upload failed', error);
        return;
    }

    void completion.then(
        () => {
            if (activeUpload?.id !== upload.id) {
                return;
            }
            const partial = upload.failedFiles.size > 0;
            setActiveUpload(null);
            if (partial) {
                showFileTransfer(t('fileUploadPartial'), false);
            } else {
                fileTransferPanel.hidden = true;
            }
        },
        (error) => {
            if (activeUpload?.id !== upload.id) {
                return;
            }
            setActiveUpload(null);
            const cancelled = error instanceof Error && error.name === 'AbortError';
            if (cancelled) {
                fileTransferPanel.hidden = true;
            } else {
                showFileTransfer(t('fileUploadFailed'), false);
                console.error('File upload failed', error);
            }
        },
    );
}

function clearPendingPaste() {
    if (pendingPaste) {
        window.clearTimeout(pendingPaste.timer);
        pendingPaste = null;
    }
}

function renderReconnectAttempt() {
    reconnectAttempt.textContent = t('reconnectAttempt')
        .replace('{attempt}', `${reconnectAttemptNumber}`)
        .replace('{maximum}', `${reconnectMaximumAttempts}`);
}

function stopTransportWatchdog() {
    transportWatchdogGeneration++;
    window.clearTimeout(transportWatchdog);
    transportWatchdog = undefined;
}

function startTransportWatchdog() {
    stopTransportWatchdog();
    const interaction = userInteraction;
    if (!sessionActive || !interaction) {
        return;
    }

    const generation = transportWatchdogGeneration;
    let failures = 0;
    const check = async () => {
        if (generation !== transportWatchdogGeneration || !sessionActive || userInteraction !== interaction) {
            return;
        }

        try {
            const response = await fetch('/pageway/ping', {
                cache: 'no-store',
                signal: AbortSignal.timeout(TRANSPORT_HEALTH_TIMEOUT_MS),
            });
            failures = response.ok ? 0 : failures + 1;
        } catch {
            failures++;
        }

        if (generation !== transportWatchdogGeneration || !sessionActive || userInteraction !== interaction) {
            return;
        }
        if (failures >= TRANSPORT_HEALTH_FAILURE_LIMIT) {
            console.warn('[Pageway] Transport health check failure limit reached; aborting the current transport.');
            stopTransportWatchdog();
            interaction.abort();
            return;
        }
        transportWatchdog = window.setTimeout(check, TRANSPORT_HEALTH_INTERVAL_MS);
    };

    transportWatchdog = window.setTimeout(check, TRANSPORT_HEALTH_INTERVAL_MS);
}

function showReconnecting(attempt: number, maximumAttempts: number) {
    console.info(`[Pageway] Reconnect attempt ${attempt} of ${maximumAttempts}.`);
    stopTransportWatchdog();
    window.clearTimeout(reconnectedTimer);
    reconnecting = true;
    reconnectAttemptNumber = attempt;
    reconnectMaximumAttempts = maximumAttempts;
    reconnectTitle.textContent = t('reconnecting');
    renderReconnectAttempt();
    reconnectOverlay.hidden = false;
    sessionTools.hidden = true;
    clearPendingPaste();
    fileTransferProvider?.cancelUpload();
    setActiveUpload(null);
    fileTransferPanel.hidden = true;
    filePicker.value = '';
    clearWarningToast();
    clipboardDialog.close();
    settingsDialog.close();
    remoteClipboardReady = false;
    clipboardOpen.classList.remove('has-update');
}

function showReconnected() {
    console.info('[Pageway] Reconnect succeeded.');
    reconnecting = false;
    reconnectTitle.textContent = t('reconnected');
    reconnectAttempt.textContent = '';
    reconnectedTimer = window.setTimeout(() => {
        reconnectOverlay.hidden = true;
    }, 600);
    sessionTools.hidden = false;
    showToolbar();
    startTransportWatchdog();
}

function mountComponent(): HTMLElement {
    const el = document.createElement('iron-remote-desktop');
    el.setAttribute('scale', scaleModeInput.value);
    el.setAttribute('flexcenter', 'true');
    (el as any).module = Backend;
    el.addEventListener('ready', (e: Event) => {
        userInteraction = (e as CustomEvent).detail.irgUserInteraction;
        fileTransferProvider = new RdpFileTransferProvider({
            chunkSize: 64 * 1024,
        });
        configureFileTransfer(fileTransferProvider);
        userInteraction.enableFileTransfer(fileTransferProvider);
        userInteraction.onReconnectingCallback(showReconnecting);
        userInteraction.onReconnectedCallback(showReconnected);
        userInteraction.onClipboardRemoteUpdateCallback(() => {
            remoteClipboardReady = true;
            clipboardOpen.classList.add('has-update');
            if (clipboardDialog.open) {
                setClipboardStatus(t('clipboardRemoteReady'));
            }
        });
    });
    screenView.appendChild(el);
    return el;
}

function setStatus(message: string) {
    displayedError = null;
    statusEl.hidden = false;
    statusEl.removeAttribute('role');
    statusEl.removeAttribute('data-tone');
    statusEl.textContent = message;
}

function setError(error: unknown) {
    displayedError = classifyError(error);
    renderError();
}

function renderError() {
    if (!displayedError) {
        return;
    }

    const message = document.createElement('p');
    message.className = 'status-message';
    message.textContent = t(displayedError.messageKey);

    const details = document.createElement('details');
    details.className = 'status-details';
    const summary = document.createElement('summary');
    summary.textContent = t('errorDetails');
    const raw = document.createElement('pre');
    raw.textContent = displayedError.details;
    details.append(summary, raw);

    statusEl.replaceChildren(message, details);
    statusEl.dataset.tone = 'error';
    statusEl.setAttribute('role', 'alert');
    statusEl.hidden = false;
}

function setClipboardStatus(message: string) {
    clipboardStatus.textContent = message;
}

function gatewayAddress(): string {
    const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
    return `${scheme}://${window.location.host}/rdp`;
}

function displayScale() {
    const ratio = window.devicePixelRatio || 1;
    return {
        desktop: Math.min(500, Math.max(100, Math.round(ratio * 100))),
        device: ratio >= 1.8 ? 180 : ratio >= 1.4 ? 140 : 100,
    };
}

function desktopSize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.floor(window.innerWidth * ratio);
    return {
        width: Math.min(8192, Math.max(200, width - (width % 2))),
        height: Math.min(8192, Math.max(200, Math.floor(window.innerHeight * ratio))),
    };
}

function resizeSession() {
    if (!sessionActive || !sessionDynamicResolution) {
        return;
    }
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
        const size = desktopSize();
        console.info(`[Pageway] Resize requested: ${size.width}x${size.height}.`);
        userInteraction?.resize(size.width, size.height, displayScale().desktop);
    }, 200);
}

window.addEventListener('resize', resizeSession);

function scheduleToolbarHide() {
    window.clearTimeout(toolbarTimer);
    if (!sessionActive || toolbarPinned || toolbarHovered || clipboardDialog.open || settingsDialog.open) {
        return;
    }
    toolbarTimer = window.setTimeout(() => {
        if (!toolbarPinned && !toolbarHovered && !clipboardDialog.open && !settingsDialog.open) {
            sessionTools.classList.add('auto-hidden');
        }
    }, 3000);
}

function showToolbar() {
    sessionTools.classList.remove('auto-hidden');
    scheduleToolbarHide();
}

pinToggle.addEventListener('click', () => {
    toolbarPinned = !toolbarPinned;
    localStorage.setItem('pageway.pinBar', `${toolbarPinned}`);
    updatePinButton();
    showToolbar();
});

sessionTools.addEventListener('mouseenter', () => {
    toolbarHovered = true;
    window.clearTimeout(toolbarTimer);
});
sessionTools.addEventListener('mouseleave', () => {
    toolbarHovered = false;
    scheduleToolbarHide();
});

sessionReveal.addEventListener('mouseenter', showToolbar);

document.querySelectorAll<HTMLButtonElement>('.open-settings').forEach((button) => {
    button.addEventListener('click', () => {
        restoreConnectionSettings();
        updateConnectionSettingsAvailability();
        showToolbar();
        settingsDialog.showModal();
    });
});

settingsForm.addEventListener('submit', (event) => {
    event.preventDefault();
    localStorage.setItem('pageway.dynamicResolution', `${dynamicResolutionInput.checked}`);
    localStorage.setItem('pageway.scale', scaleModeInput.value);
    localStorage.setItem('pageway.graphics', graphicsModeInput.value);
    localStorage.setItem('pageway.connectionSpeed', connectionSpeedInput.value);
    toolbarPosition = toolbarPositionInput.value as ToolbarPosition;
    localStorage.setItem('pageway.toolbarPosition', toolbarPosition);
    sessionTools.dataset.position = toolbarPosition;
    document.body.dataset.toolbarPosition = toolbarPosition;
    settingsDialog.close();
    showToolbar();
});

document.getElementById('settings-close')!.addEventListener('click', () => settingsDialog.close());
settingsDialog.addEventListener('close', () => {
    restoreConnectionSettings();
    scheduleToolbarHide();
});
settingsDialog.addEventListener('keydown', (event) => event.stopPropagation());
settingsDialog.addEventListener('keyup', (event) => event.stopPropagation());

async function updateKeyboardLock() {
    const keyboard = (navigator as any).keyboard;
    if (!keyboard || !window.isSecureContext) {
        return;
    }
    try {
        if (document.fullscreenElement) {
            await keyboard.lock(['MetaLeft', 'MetaRight', 'AltLeft', 'AltRight', 'Tab', 'Escape']);
        } else {
            keyboard.unlock();
        }
    } catch (error) {
        console.warn('Keyboard lock unavailable', error);
    }
}

document.addEventListener('fullscreenchange', () => {
    updateFullscreenButton();
    showToolbar();
    updateKeyboardLock();
    resizeSession();
});

fullscreenToggle.addEventListener('click', async () => {
    if (document.fullscreenElement) {
        await document.exitFullscreen();
    } else {
        await document.documentElement.requestFullscreen();
    }
});

document.getElementById('ctrl-alt-del')!.addEventListener('click', () => userInteraction?.ctrlAltDel());
document.getElementById('windows-key')!.addEventListener('click', () => userInteraction?.metaKey());

function disconnectSession() {
    disconnectRequested = true;
    stopTransportWatchdog();
    userInteraction?.shutdown();
}

document.getElementById('disconnect')!.addEventListener('click', disconnectSession);
document.getElementById('reconnect-disconnect')!.addEventListener('click', disconnectSession);

clipboardOpen.addEventListener('click', () => {
    showToolbar();
    setClipboardStatus(remoteClipboardReady ? t('clipboardRemoteReady') : '');
    clipboardDialog.showModal();
    clipboardText.focus();
});

clipboardClose.addEventListener('click', () => clipboardDialog.close());
clipboardDialog.addEventListener('close', scheduleToolbarHide);
clipboardDialog.addEventListener('keydown', (event) => event.stopPropagation());
clipboardDialog.addEventListener('keyup', (event) => event.stopPropagation());

clipboardSend.addEventListener('click', async () => {
    if (!clipboardText.value) {
        setClipboardStatus(t('clipboardEmpty'));
        return;
    }
    try {
        await userInteraction.sendClipboardText(clipboardText.value);
        setClipboardStatus(t('clipboardSent'));
    } catch (error) {
        setClipboardStatus(t('clipboardFailed'));
        console.error('Clipboard operation failed', error);
    }
});

clipboardReceive.addEventListener('click', () => {
    const text = userInteraction.remoteClipboardText();
    if (!text) {
        setClipboardStatus(t('clipboardNoRemote'));
        return;
    }
    remoteClipboardReady = false;
    clipboardOpen.classList.remove('has-update');
    clipboardText.value = text;
    clipboardText.focus();
    clipboardText.select();
    setClipboardStatus(t(document.execCommand('copy') ? 'clipboardCopied' : 'clipboardCopyManual'));
});

fileUploadOpen.addEventListener('click', () => {
    showToolbar();
    filePicker.click();
});

filePicker.addEventListener('change', () => {
    const files = Array.from(filePicker.files ?? []);
    filePicker.value = '';
    startFileUpload(files);
});

fileTransferCancel.addEventListener('click', () => {
    const upload = activeUpload;
    if (!upload || !fileTransferProvider || upload.remoteStarted) {
        return;
    }

    fileTransferProvider.cancelUpload();
    setActiveUpload(null);
    fileTransferPanel.hidden = true;
});

fileTransferDismiss.addEventListener('click', () => {
    fileTransferPanel.hidden = true;
});

window.addEventListener(
    'keydown',
    (event) => {
        if (
            !sessionActive ||
            clipboardDialog.open ||
            !event.composedPath().includes(screenView) ||
            !isRemotePasteShortcut(event)
        ) {
            return;
        }

        event.stopImmediatePropagation();
        if (event.repeat) {
            event.preventDefault();
            return;
        }

        clearPendingPaste();
        const pending = { timer: 0 };
        pendingPaste = pending;
        pending.timer = window.setTimeout(() => {
            if (pendingPaste === pending) {
                pendingPaste = null;
                userInteraction?.ctrlV();
            }
        }, 0);
    },
    true,
);

window.addEventListener('paste', (event) => {
    if (!pendingPaste) {
        return;
    }
    clearPendingPaste();

    const { files, hasFiles } = filesFromPaste(event.clipboardData);
    if (!hasFiles) {
        userInteraction?.ctrlV();
        return;
    }

    event.preventDefault();
    if (activeUpload) {
        showWarningToast(t('fileUploadBusy'));
    } else if (files.length > 0) {
        startFileUpload(files);
    } else {
        fileTransferProvider?.cancelUpload();
        setActiveUpload(null);
        showFileTransfer(t('filePasteUnavailable'), false);
    }
});

screenView.addEventListener('dragover', (event) => {
    if (sessionActive && Array.from(event.dataTransfer?.types ?? []).includes('Files')) {
        if (activeUpload) {
            event.preventDefault();
            if (event.dataTransfer) {
                event.dataTransfer.dropEffect = 'none';
            }
            return;
        }
        fileTransferProvider?.handleDragOver(event);
    }
});

screenView.addEventListener('drop', async (event) => {
    const provider = fileTransferProvider;
    if (!sessionActive || !provider) {
        return;
    }
    if (activeUpload) {
        event.preventDefault();
        showWarningToast(t('fileUploadBusy'));
        return;
    }

    try {
        const files = await provider.handleDrop(event);
        if (files.length > 0) {
            startFileUpload(files);
        }
    } catch (error) {
        console.error('Failed to read dropped files', error);
        showFileTransfer(t('fileUploadFailed'), false);
    }
});

function finishSession() {
    stopTransportWatchdog();
    sessionActive = false;
    reconnecting = false;
    window.clearTimeout(reconnectedTimer);
    reconnectOverlay.hidden = true;
    clearPendingPaste();
    setActiveUpload(null);
    fileTransferProvider?.dispose();
    fileTransferProvider = null;
    fileTransferPanel.hidden = true;
    filePicker.value = '';
    window.clearTimeout(toolbarTimer);
    sessionTools.classList.remove('auto-hidden');
    sessionTools.hidden = true;
    remoteClipboardReady = false;
    clipboardOpen.classList.remove('has-update');
    clipboardDialog.close();
    settingsDialog.close();
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    }
    screenView.replaceChildren();
    screenView.hidden = true;
    userInteraction = null;
    loginView.hidden = false;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    connectBtn.disabled = true;
    disconnectRequested = false;
    sessionDynamicResolution = dynamicResolutionInput.checked;
    setStatus(t('connecting'));
    localStorage.setItem('pageway.username', usernameInput.value);
    localStorage.setItem('pageway.dynamicResolution', `${dynamicResolutionInput.checked}`);
    localStorage.setItem('pageway.scale', scaleModeInput.value);
    localStorage.setItem('pageway.graphics', graphicsModeInput.value);
    localStorage.setItem('pageway.connectionSpeed', connectionSpeedInput.value);

    try {
        await ensureWasm();

        if (!userInteraction) {
            mountComponent();
            await new Promise<void>((resolve, reject) => {
                const timeout = window.setTimeout(() => {
                    window.clearInterval(timer);
                    reject(
                        new Error(
                            'PAGEWAY_COMPONENT_INIT_TIMEOUT|Remote desktop component initialization timed out after 15 seconds',
                        ),
                    );
                }, 15000);
                const timer = window.setInterval(() => {
                    if (userInteraction) {
                        window.clearTimeout(timeout);
                        window.clearInterval(timer);
                        resolve();
                    }
                }, 50);
            });
        }

        const scale = displayScale();
        const config = userInteraction
            .configBuilder()
            .withUsername(usernameInput.value)
            .withPassword(passwordInput.value)
            .withDestination('pageway')
            .withProxyAddress(gatewayAddress())
            .withServerDomain('')
            // RDCleanPath requires a non-empty proxy_auth value, but Pageway does not authenticate it.
            .withAuthToken('pageway')
            .withDesktopSize(desktopSize())
            .withExtension(displayControl(true))
            .withExtension(legacyGraphics(graphicsModeInput.value === 'lossless'))
            .withExtension(desktopScaleFactor(scale.desktop))
            .withExtension(deviceScaleFactor(scale.device))
            .withExtension(performanceFlags(performanceFlagsFor(connectionSpeedInput.value as ConnectionSpeed)))
            .withExtension(timezoneInfo(browserTimezone()))
            .build();

        const sessionInfo = await userInteraction.connect(config);

        loginView.hidden = true;
        screenView.hidden = false;
        sessionTools.hidden = false;
        clipboardOpen.hidden = window.isSecureContext && userInteraction.supportsAutomaticClipboard();
        sessionActive = true;
        setStatus(t('connected'));
        userInteraction.setVisibility(true);
        showToolbar();
        startTransportWatchdog();

        const termination = await sessionInfo.run();
        const terminationStatus = classifyTermination(termination);
        finishSession();
        if (terminationStatus.messageKey === 'sessionEnded') {
            setStatus(t('sessionEnded'));
        } else {
            displayedError = terminationStatus;
            renderError();
        }
        console.info('[Pageway] RDP session ended', {
            reason: termination.reason(),
            errorCode: termination.errorCode(),
        });
    } catch (error) {
        finishSession();
        if (disconnectRequested) {
            setStatus(t('sessionEnded'));
        } else {
            setError(error);
        }
    } finally {
        connectBtn.disabled = false;
    }
});
