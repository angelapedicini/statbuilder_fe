import {
    ResponseKind,
    type AskRequest,
    type AskResult
} from '../models/ask-result';

const API_URL = import.meta.env.VITE_API_URL;

// Il backend può usare nomi diversi per il messaggio d'errore (il campo non è ancora confermato).
const ERROR_FIELDS = ['error', 'message', 'detail', 'title'] as const;

async function request(path: string, init?: RequestInit): Promise<Response> {
    if (!API_URL) {
        throw new Error('VITE_API_URL non configurata.');
    }

    try {
        return await fetch(`${API_URL}${path}`, init);
    } catch (error) {
        throw new Error('Impossibile contattare il server.', { cause: error });
    }
}

/** Legge il corpo come JSON; null se è vuoto o non è JSON (es. pagina di errore HTML). */
async function readJson(response: Response): Promise<unknown> {
    const text = await response.text();

    if (!text) {
        return null;
    }

    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

function errorMessage(body: unknown, status: number): string {
    if (typeof body === 'object' && body !== null) {
        for (const field of ERROR_FIELDS) {
            const value = (body as Record<string, unknown>)[field];

            if (typeof value === 'string' && value.trim()) {
                return value;
            }
        }
    }

    return `Errore durante la richiesta (${status}).`;
}

function isReportData(value: unknown): boolean {
    return typeof value === 'object'
        && value !== null
        && 'request' in value
        && 'result' in value;
}

function isAskResult(value: unknown): value is AskResult {
    if (typeof value !== 'object' || value === null) {
        return false;
    }

    const result = value as {
        kind?: unknown;
        userText?: unknown;
        llmText?: unknown;
        data?: unknown;
    };

    if (typeof result.kind !== 'string'
        || typeof result.userText !== 'string'
        || typeof result.llmText !== 'string') {
        return false;
    }

    switch (result.kind) {
        case ResponseKind.Report:
            return isReportData(result.data);
        case ResponseKind.DataOverview:
        case ResponseKind.FieldDescriptions:
            return Array.isArray(result.data);
        case ResponseKind.Clarification:
            return result.data === null || result.data === undefined;
        default:
            return false;
    }
}

export async function askStatBuilder(
    question: string,
    context?: AskRequest['context']
): Promise<AskResult> {
    const response = await request('/api/ask', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ question, context })
    });

    const body = await readJson(response);

    if (!response.ok) {
        throw new Error(errorMessage(body, response.status));
    }

    if (!isAskResult(body)) {
        throw new Error('Risposta non valida dal server.');
    }

    return body;
}
