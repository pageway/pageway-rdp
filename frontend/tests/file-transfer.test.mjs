import assert from 'node:assert/strict';
import { File } from 'node:buffer';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
    configFile: false,
    root: fileURLToPath(new URL('..', import.meta.url)),
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});
const { filesFromPaste, isRemotePasteShortcut } = await vite.ssrLoadModule('/src/file-transfer.ts');

after(() => vite.close());

test('intercepts only an unmodified remote Ctrl+V shortcut', () => {
    const base = { code: 'KeyV', ctrlKey: true, altKey: false, metaKey: false, shiftKey: false };
    assert.equal(isRemotePasteShortcut(base), true);
    assert.equal(isRemotePasteShortcut({ ...base, code: 'KeyC' }), false);
    assert.equal(isRemotePasteShortcut({ ...base, ctrlKey: false }), false);
    assert.equal(isRemotePasteShortcut({ ...base, altKey: true }), false);
    assert.equal(isRemotePasteShortcut({ ...base, metaKey: true }), false);
    assert.equal(isRemotePasteShortcut({ ...base, shiftKey: true }), false);
});

test('uses files exposed by the native paste event', () => {
    const files = [new File(['hello'], '说明.txt'), new File([], 'empty.bin')];
    const result = filesFromPaste({ files, items: [], types: ['Files'] });
    assert.equal(result.hasFiles, true);
    assert.deepEqual(result.files, files);
});

test('falls back to file items when the files list is empty', () => {
    const file = new File(['hello'], 'fallback.txt');
    const result = filesFromPaste({
        files: [],
        items: [{ kind: 'file', getAsFile: () => file }],
        types: ['Files'],
    });
    assert.equal(result.hasFiles, true);
    assert.deepEqual(result.files, [file]);
});

test('distinguishes text and an unavailable directory from real files', () => {
    assert.deepEqual(filesFromPaste({ files: [], items: [], types: ['text/plain'] }), {
        files: [],
        hasFiles: false,
    });
    assert.deepEqual(
        filesFromPaste({ files: [], items: [{ kind: 'file', getAsFile: () => null }], types: ['Files'] }),
        { files: [], hasFiles: true },
    );
    assert.deepEqual(filesFromPaste(null), { files: [], hasFiles: false });
});
