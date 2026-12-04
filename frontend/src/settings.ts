export type Language = 'zh-CN' | 'en';
export type Theme = 'system' | 'light' | 'dark';

const messages = {
    'zh-CN': {
        appTitle: 'Pageway RDP',
        settings: '设置',
        language: '语言',
        theme: '外观',
        system: '跟随系统',
        light: '浅色',
        dark: '深色',
        windowsSignIn: 'Windows 登录',
        windowsAccountHint: '使用这台电脑的 Windows 账户',
        username: '用户名',
        password: '密码',
        usernamePlaceholder: 'Windows 用户名',
        passwordPlaceholder: 'Windows 密码',
        connectionSettings: '连接设置',
        toolbarSettings: '连接栏',
        toolbarPosition: '位置',
        toolbarTop: '上方',
        toolbarBottom: '下方',
        toolbarLeft: '左侧',
        toolbarRight: '右侧',
        settingsNextConnection: '连接选项将在下次连接时生效。',
        settingsSessionLocked: '当前会话的连接选项已锁定，断开连接后可修改。',
        save: '保存',
        dynamicResolution: '窗口大小变化时调整远程分辨率',
        scaleMode: '本地缩放',
        scaleReal: '原始大小（清晰）',
        scaleFit: '适应窗口',
        scaleFull: '填满窗口',
        graphicsMode: '画面与流量',
        graphicsLossless: '32 位无损（画质优先）',
        graphicsCompressed: '16 位压缩（节省流量）',
        connectionSpeed: '连接速度',
        speedLan: '局域网（全部视觉效果）',
        speedBroadband: '宽带（减少背景和动画）',
        speedLow: '低速（节省流量优先）',
        connect: '连接',
        connecting: '连接中…',
        connected: '已连接',
        reconnecting: '正在重新连接',
        reconnectAttempt: '第 {attempt} 次尝试，共 {maximum} 次',
        reconnected: '连接已恢复',
        componentInitTimeout: '远程组件初始化超时，请刷新页面后重试。',
        errorWrongPassword: 'Windows 用户名或密码不正确，请检查后重试。',
        errorLogonFailure: 'Windows 登录失败。请检查用户名、密码以及账户是否被锁定或禁用。',
        errorAccessDenied: '此账户没有远程桌面登录权限。请使用允许的账户，或联系 Windows 管理员。',
        errorGatewayUnavailable: '无法连接 Pageway 网关。请确认网关正在运行，并检查网络连接。',
        errorGatewayProtocol: '网关无法建立远程桌面通道。请检查网关配置，然后重试。',
        errorHostGroupPolicy: '远程桌面已被 Windows 组策略禁用。请联系 Windows 管理员启用；Pageway 不会覆盖组织策略。',
        errorHostDetection: '无法确认本机远程桌面的状态。请重新运行 Pageway 安装程序，或检查 Windows 远程桌面配置。',
        errorHostUnavailable: '未检测到可用的 Windows 远程桌面服务。请确认此版本支持远程桌面宿主，并重新运行安装程序。',
        errorHostInvalidPort: '远程桌面端口配置无效。请将端口设置为 1–65535，然后重试。',
        errorHostPortMismatch: '远程桌面新端口尚未生效。请在没有人使用远程桌面时重启 Remote Desktop Services，然后重试。',
        errorHostServiceStopped: 'Windows 远程桌面服务未运行。请重新运行 Pageway 安装程序，或启动 Remote Desktop Services。',
        errorHostNotListening: '远程桌面未在配置的端口上监听。请检查端口是否被占用，以及远程桌面服务是否正常。',
        errorRdpConnectTimeout: '连接本机远程桌面超时。请确认远程桌面服务正常，然后重试。',
        errorRdpConnectFailed: '无法连接本机远程桌面。请确认远程桌面服务正在运行，并检查端口配置。',
        errorRdpNegotiationFailed: '远程桌面未接受连接协商。请确认服务和端口配置正确，然后重试。',
        errorRdpTlsFailed: '与远程桌面建立安全通道失败。请检查 Windows 远程桌面安全配置，然后重试。',
        errorConnectionFailed: '无法连接远程桌面。请重试；如果问题持续，请展开详细信息排查。',
        errorReconnectFailed: '自动重连失败。请检查网络后重新连接。',
        errorDetails: '详细信息',
        sessionEnded: '会话已结束',
        sessionTakenOver: '当前会话已被另一个远程桌面连接接管。',
        securityNotice: '当前为受限模式。点此重新选择信任方式。',
        pinBar: '钉住连接栏',
        unpinBar: '取消钉住',
        secureConnection: '安全连接',
        limitedMode: '受限模式：剪贴板需手动收发，全屏组合键不可用',
        ctrlAltDel: 'Ctrl+Alt+Del',
        windowsKey: 'Win 键',
        fullscreen: '全屏',
        exitFullscreen: '退出全屏',
        disconnect: '断开',
        textClipboard: '剪贴板',
        clipboardTitle: 'HTTP 文本剪贴板',
        clipboardHelp: '在此粘贴本地文本并发送到远程，或复制远程最近发送的文本。',
        clipboardPlaceholder: '在此粘贴或输入文本',
        sendToRemote: '发送到远程',
        copyRemote: '复制远程文本',
        close: '关闭',
        clipboardSent: '文本已发送到远程。',
        clipboardEmpty: '请先粘贴或输入文本。',
        clipboardCopied: '远程文本已复制。',
        clipboardCopyManual: '已选中远程文本，请按 Ctrl+C 复制。',
        clipboardNoRemote: '尚未收到远程文本。',
        clipboardRemoteReady: '收到新的远程文本，点击“复制远程文本”获取。',
        clipboardFailed: '剪贴板操作失败',
        uploadFiles: '传文件',
        fileUploadPreparing: '正在发布文件列表…',
        fileUploadWaiting: '远程已接受文件列表，正在粘贴并等待接收…',
        fileUploading: '正在上传到远程',
        fileUploadRemoteCancel: '远程复制已开始。如需取消，请使用远程复制窗口的取消按钮。',
        fileUploadBusy: '已有文件正在上传，请等待完成或先取消当前上传。',
        fileUploadPartial: '部分文件上传失败，请重试失败的文件。',
        fileUploadFailed: '文件上传失败，请重试；也可以改用拖放或“传文件”按钮。',
        filePasteUnavailable: '浏览器未提供可读取的文件，请改用拖放或“传文件”按钮。',
        cancelUpload: '取消上传',
        dismissUpload: '关闭上传提示',
    },
    en: {
        appTitle: 'Pageway RDP',
        settings: 'Settings',
        language: 'Language',
        theme: 'Appearance',
        system: 'System',
        light: 'Light',
        dark: 'Dark',
        windowsSignIn: 'Windows sign-in',
        windowsAccountHint: 'Use the Windows account on this PC',
        username: 'Username',
        password: 'Password',
        usernamePlaceholder: 'Windows username',
        passwordPlaceholder: 'Windows password',
        connectionSettings: 'Connection',
        toolbarSettings: 'Connection bar',
        toolbarPosition: 'Position',
        toolbarTop: 'Top',
        toolbarBottom: 'Bottom',
        toolbarLeft: 'Left',
        toolbarRight: 'Right',
        settingsNextConnection: 'Connection options apply the next time you connect.',
        settingsSessionLocked: 'Connection options are locked during this session. Disconnect to change them.',
        save: 'Save',
        dynamicResolution: 'Resize the remote desktop with the window',
        scaleMode: 'Local scaling',
        scaleReal: 'Actual size (sharpest)',
        scaleFit: 'Fit to window',
        scaleFull: 'Fill window',
        graphicsMode: 'Image quality and bandwidth',
        graphicsLossless: '32-bit lossless (quality)',
        graphicsCompressed: '16-bit compressed (bandwidth)',
        connectionSpeed: 'Connection speed',
        speedLan: 'LAN (all visual effects)',
        speedBroadband: 'Broadband (reduced background and animation)',
        speedLow: 'Low speed (bandwidth first)',
        connect: 'Connect',
        connecting: 'Connecting…',
        connected: 'Connected',
        reconnecting: 'Reconnecting',
        reconnectAttempt: 'Attempt {attempt} of {maximum}',
        reconnected: 'Connection restored',
        componentInitTimeout: 'The remote component timed out during initialization. Refresh the page and try again.',
        errorWrongPassword: 'The Windows username or password is incorrect. Check them and try again.',
        errorLogonFailure: 'Windows sign-in failed. Check the username and password, and whether the account is locked or disabled.',
        errorAccessDenied: 'This account is not allowed to sign in through Remote Desktop. Use an authorized account or contact the Windows administrator.',
        errorGatewayUnavailable: 'Cannot connect to the Pageway gateway. Make sure it is running and check the network connection.',
        errorGatewayProtocol: 'The gateway could not establish a Remote Desktop channel. Check the gateway configuration and try again.',
        errorHostGroupPolicy: 'Remote Desktop is disabled by Windows Group Policy. Ask the Windows administrator to enable it; Pageway will not override organizational policy.',
        errorHostDetection: 'Cannot determine the local Remote Desktop status. Run the Pageway installer again or check the Windows Remote Desktop configuration.',
        errorHostUnavailable: 'No usable Windows Remote Desktop service was detected. Make sure this Windows edition supports hosting RDP, then run the installer again.',
        errorHostInvalidPort: 'The Remote Desktop port is invalid. Set a port from 1 to 65535 and try again.',
        errorHostPortMismatch: 'The new Remote Desktop port is not active yet. Restart Remote Desktop Services while no one is using RDP, then try again.',
        errorHostServiceStopped: 'Windows Remote Desktop Services is not running. Run the Pageway installer again or start Remote Desktop Services.',
        errorHostNotListening: 'Remote Desktop is not listening on its configured port. Check whether the port is occupied and the service is healthy.',
        errorRdpConnectTimeout: 'The connection to the local Remote Desktop service timed out. Check the service and try again.',
        errorRdpConnectFailed: 'Cannot connect to the local Remote Desktop service. Make sure it is running and check the port configuration.',
        errorRdpNegotiationFailed: 'Remote Desktop did not accept the connection negotiation. Check the service and port configuration, then try again.',
        errorRdpTlsFailed: 'Could not establish a secure channel with Remote Desktop. Check the Windows RDP security configuration and try again.',
        errorConnectionFailed: 'Cannot connect to Remote Desktop. Try again, or expand Details if the problem persists.',
        errorReconnectFailed: 'Automatic reconnection failed. Check the network and connect again.',
        errorDetails: 'Details',
        sessionEnded: 'Session ended',
        sessionTakenOver: 'This session was taken over by another Remote Desktop connection.',
        securityNotice: 'Limited mode. Select here to choose a trust method again.',
        pinBar: 'Pin connection bar',
        unpinBar: 'Unpin connection bar',
        secureConnection: 'Secure connection',
        limitedMode: 'Limited mode: clipboard transfer is manual and fullscreen shortcuts are unavailable',
        ctrlAltDel: 'Ctrl+Alt+Del',
        windowsKey: 'Windows key',
        fullscreen: 'Fullscreen',
        exitFullscreen: 'Exit fullscreen',
        disconnect: 'Disconnect',
        textClipboard: 'Clipboard',
        clipboardTitle: 'HTTP text clipboard',
        clipboardHelp: 'Paste local text to send it remotely, or copy the latest text received from the remote PC.',
        clipboardPlaceholder: 'Paste or enter text here',
        sendToRemote: 'Send to remote',
        copyRemote: 'Copy remote text',
        close: 'Close',
        clipboardSent: 'Text sent to the remote PC.',
        clipboardEmpty: 'Paste or enter some text first.',
        clipboardCopied: 'Remote text copied.',
        clipboardCopyManual: 'Remote text selected. Press Ctrl+C to copy it.',
        clipboardNoRemote: 'No remote text has been received yet.',
        clipboardRemoteReady: 'New remote text received. Select “Copy remote text” to retrieve it.',
        clipboardFailed: 'Clipboard operation failed',
        uploadFiles: 'Send files',
        fileUploadPreparing: 'Publishing the file list…',
        fileUploadWaiting: 'The remote PC accepted the file list. Pasting and waiting for it to receive the files…',
        fileUploading: 'Uploading to the remote PC',
        fileUploadRemoteCancel: 'Remote copying has started. To cancel, use the Cancel button in the remote copy window.',
        fileUploadBusy: 'A file upload is already in progress. Wait for it to finish or cancel it first.',
        fileUploadPartial: 'Some files failed to upload. Retry the failed files.',
        fileUploadFailed: 'File upload failed. Try again, or use drag and drop or “Send files”.',
        filePasteUnavailable: 'The browser did not expose readable files. Use drag and drop or “Send files” instead.',
        cancelUpload: 'Cancel upload',
        dismissUpload: 'Dismiss upload notification',
    },
};

export type MessageKey = keyof (typeof messages)['zh-CN'];

let language: Language = localStorage.getItem('pageway.language') === 'en' ? 'en' : 'zh-CN';
let theme: Theme = ['system', 'light', 'dark'].includes(localStorage.getItem('pageway.theme') || '')
    ? (localStorage.getItem('pageway.theme') as Theme)
    : 'system';

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

export function t(key: MessageKey): string {
    return messages[language][key];
}

function applyTheme() {
    const resolved = theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme;
    document.documentElement.dataset.theme = resolved;
}

function applyTranslations() {
    document.documentElement.lang = language;
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
        element.textContent = t(element.dataset.i18n as MessageKey);
    });
    document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach((element) => {
        element.placeholder = t(element.dataset.i18nPlaceholder as MessageKey);
    });
    document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((element) => {
        element.setAttribute('aria-label', t(element.dataset.i18nAria as MessageKey));
    });
    document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((element) => {
        element.title = t(element.dataset.i18nTitle as MessageKey);
    });
    document.querySelectorAll<HTMLSelectElement>('[data-appearance]').forEach((element) => {
        element.value = element.dataset.appearance === 'language' ? language : theme;
    });
    document.dispatchEvent(new Event('pageway:translated'));
}

export function initAppearance() {
    document.querySelectorAll<HTMLSelectElement>('[data-appearance]').forEach((select) => {
        select.addEventListener('change', () => {
            if (select.dataset.appearance === 'language') {
                language = select.value as Language;
                localStorage.setItem('pageway.language', language);
                applyTranslations();
            } else {
                theme = select.value as Theme;
                localStorage.setItem('pageway.theme', theme);
                applyTheme();
            }
        });
    });

    systemTheme.addEventListener('change', () => {
        if (theme === 'system') {
            applyTheme();
        }
    });
    applyTheme();
    applyTranslations();
}
