export function isRemotePasteShortcut(
    event: Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey'>,
): boolean {
    return event.code === 'KeyV' && event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey;
}

export function filesFromPaste(data: DataTransfer | null): { files: File[]; hasFiles: boolean } {
    if (!data) {
        return { files: [], hasFiles: false };
    }

    const items = Array.from(data.items ?? []);
    const files = Array.from(data.files ?? []);
    if (files.length === 0) {
        for (const item of items) {
            if (item.kind === 'file') {
                const file = item.getAsFile();
                if (file) {
                    files.push(file);
                }
            }
        }
    }

    return {
        files,
        hasFiles: Array.from(data.types ?? []).includes('Files') || items.some((item) => item.kind === 'file'),
    };
}
