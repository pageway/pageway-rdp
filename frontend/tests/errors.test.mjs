import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
    configFile: false,
    root: fileURLToPath(new URL('..', import.meta.url)),
    optimizeDeps: { noDiscovery: true },
    resolve: {
        alias: {
            '@ird/component': fileURLToPath(
                new URL('../../IronRDP/web-client/iron-remote-desktop/src', import.meta.url),
            ),
        },
    },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});
const { classifyError } = await vite.ssrLoadModule('/src/errors.ts');

after(() => vite.close());

const pagewayCases = [
    ['PAGEWAY_COMPONENT_INIT_TIMEOUT', 'componentInitTimeout'],
    ['PAGEWAY_HOST_GROUP_POLICY', 'errorHostGroupPolicy'],
    ['PAGEWAY_HOST_DETECTION_FAILED', 'errorHostDetection'],
    ['PAGEWAY_HOST_UNAVAILABLE', 'errorHostUnavailable'],
    ['PAGEWAY_HOST_INVALID_PORT', 'errorHostInvalidPort'],
    ['PAGEWAY_HOST_PORT_MISMATCH', 'errorHostPortMismatch'],
    ['PAGEWAY_HOST_SERVICE_STOPPED', 'errorHostServiceStopped'],
    ['PAGEWAY_HOST_NOT_LISTENING', 'errorHostNotListening'],
    ['PAGEWAY_RDP_CONNECT_TIMEOUT', 'errorRdpConnectTimeout'],
    ['PAGEWAY_RDP_CONNECT_FAILED', 'errorRdpConnectFailed'],
    ['PAGEWAY_RDP_NEGOTIATION_FAILED', 'errorRdpNegotiationFailed'],
    ['PAGEWAY_RDP_TLS_FAILED', 'errorRdpTlsFailed'],
];

test('maps every Pageway error code and preserves technical details', () => {
    for (const [code, messageKey] of pagewayCases) {
        const error = new Error(`${code}|original detail`);
        assert.deepEqual(classifyError(error), {
            messageKey,
            details: `${code}|original detail`,
        });
    }
});

const ironCases = [
    [1, 'errorWrongPassword'],
    [2, 'errorLogonFailure'],
    [3, 'errorAccessDenied'],
    [4, 'errorGatewayProtocol'],
    [5, 'errorGatewayUnavailable'],
    [6, 'errorRdpNegotiationFailed'],
];

test('maps IronRDP error kinds without matching display text', () => {
    for (const [kind, messageKey] of ironCases) {
        const error = { kind: () => kind, backtrace: () => `upstream ${kind}` };
        assert.deepEqual(classifyError(error), {
            messageKey,
            details: `upstream ${kind}`,
        });
    }
});

test('prefers a specific gateway code over the general IronRDP proxy kind', () => {
    const error = {
        kind: () => 5,
        backtrace: () => 'PAGEWAY_HOST_GROUP_POLICY|disabled by policy',
    };
    assert.deepEqual(classifyError(error), {
        messageKey: 'errorHostGroupPolicy',
        details: 'PAGEWAY_HOST_GROUP_POLICY|disabled by policy',
    });
});

test('uses the proxy fallback for future unstructured gateway errors', () => {
    const error = {
        kind: () => 5,
        backtrace: () => 'PAGEWAY_FUTURE_ERROR|new gateway detail',
    };
    assert.deepEqual(classifyError(error), {
        messageKey: 'errorGatewayUnavailable',
        details: 'PAGEWAY_FUTURE_ERROR|new gateway detail',
    });
});

test('keeps unknown errors visible with a generic localized message', () => {
    assert.deepEqual(classifyError('unexpected upstream failure'), {
        messageKey: 'errorConnectionFailed',
        details: 'unexpected upstream failure',
    });
});
