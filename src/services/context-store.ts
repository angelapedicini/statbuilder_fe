import type { ContextItem } from '../models/ask-result';

const STORAGE_KEY = 'statbuilder.context';

// Il server usa al massimo 3 report precedenti (MaxContextItems in AskService): inutile mandarne di più
const MAX_ITEMS = 3;

function isContextItem(value: unknown): value is ContextItem {
    if (typeof value !== 'object' || value === null) {
        return false;
    }

    const item = value as Partial<ContextItem>;

    return typeof item.message === 'string'
        && typeof item.request === 'object'
        && item.request !== null;
}

/** I report precedenti, dal più vecchio al più recente. */
export function loadContext(): ContextItem[] {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return [];
        }

        const parsed: unknown = JSON.parse(raw);

        return Array.isArray(parsed)
            ? parsed.filter(isContextItem).slice(-MAX_ITEMS)
            : [];
    } catch {
        // JSON rovinato o storage non disponibile: si riparte senza contesto
        return [];
    }
}

/** Aggiunge un report in coda; oltre MAX_ITEMS il più vecchio esce. */
export function addToContext(item: ContextItem): void {
    const items = [...loadContext(), item].slice(-MAX_ITEMS);

    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
        // storage pieno o bloccato: si prosegue, la prossima domanda sarà senza contesto
    }
}

export function clearContext(): void {
    try {
        sessionStorage.removeItem(STORAGE_KEY);
    } catch {
        // niente da fare
    }
}