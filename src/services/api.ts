import type { AskRequest, AskResult } from '../models/ask-result';
import type { DataArea } from '../models/data-overview';

const API_URL = import.meta.env.VITE_API_URL;

export async function askStatBuilder(
    question: string,
    context?: AskRequest['context']
): Promise<AskResult> {
    const response = await fetch(`${API_URL}/api/ask`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ question, context })
    });

    const result = await response.json();

    // TODO: confermare con il BE il nome del campo di errore
    if (!response.ok) {
        throw new Error(result.error ?? 'Errore durante la richiesta.');
    }

    return result as AskResult;
}

export async function getDataOverview(): Promise<DataArea[]> {
    const response = await fetch(`${API_URL}/api/dataoverview`);

    if (!response.ok) {
        throw new Error('Impossibile caricare le aree di dati.');
    }

    return response.json();
}