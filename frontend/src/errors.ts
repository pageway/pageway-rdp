import { IronErrorKind, type IronError } from '@ird/component/interfaces/Error';
import type { SessionTerminationInfo } from '@ird/component/interfaces/SessionTerminationInfo';
import type { MessageKey } from './settings';

const RDP_DISCONNECTED_BY_OTHER_CONNECTION = 0x0000_0005;

const pagewayErrorMessages: ReadonlyMap<string, MessageKey> = new Map([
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
    ['IRON_AUTO_RECONNECT_FAILED', 'errorReconnectFailed'],
]);

const ironErrorMessages: ReadonlyMap<IronErrorKind, MessageKey> = new Map([
    [IronErrorKind.WrongPassword, 'errorWrongPassword'],
    [IronErrorKind.LogonFailure, 'errorLogonFailure'],
    [IronErrorKind.AccessDenied, 'errorAccessDenied'],
    [IronErrorKind.RDCleanPath, 'errorGatewayProtocol'],
    [IronErrorKind.ProxyConnect, 'errorGatewayUnavailable'],
    [IronErrorKind.NegotiationFailure, 'errorRdpNegotiationFailed'],
]);

export interface ClassifiedError {
    messageKey: MessageKey;
    details: string;
}

export function classifyError(error: unknown): ClassifiedError {
    const initialDetails = errorDetails(error);
    const code = errorCode(error, initialDetails);
    const details =
        code === 'IRON_AUTO_RECONNECT_FAILED' && error instanceof Error && error.cause !== undefined
            ? errorDetails(error.cause)
            : initialDetails;
    const pagewayMessage = pagewayErrorMessages.get(code);
    if (pagewayMessage) {
        return { messageKey: pagewayMessage, details };
    }

    if (isIronError(error)) {
        const ironMessage = ironErrorMessages.get(error.kind());
        if (ironMessage) {
            return { messageKey: ironMessage, details };
        }
    }

    return { messageKey: 'errorConnectionFailed', details };
}

export function classifyTermination(termination: SessionTerminationInfo): ClassifiedError {
    return {
        messageKey:
            termination.errorCode() === RDP_DISCONNECTED_BY_OTHER_CONNECTION ? 'sessionTakenOver' : 'sessionEnded',
        details: termination.reason(),
    };
}

function errorCode(error: unknown, details: string): string {
    const message = error instanceof Error ? error.message : details;
    const separator = message.indexOf('|');
    return separator > 0 ? message.slice(0, separator) : '';
}

function errorDetails(error: unknown): string {
    if (isIronError(error)) {
        return error.backtrace();
    }
    if (error instanceof Error) {
        return error.message;
    }
    return String(error);
}

function isIronError(error: unknown): error is IronError {
    return (
        typeof error === 'object' &&
        error !== null &&
        typeof (error as IronError).backtrace === 'function' &&
        typeof (error as IronError).kind === 'function'
    );
}
