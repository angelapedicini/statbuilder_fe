import { ResponseKind, type AskResult } from "../../models/ask-result";
import { askStatBuilder } from "../../services/api";
import { addToContext, loadContext } from "../../services/context-store";
import { getElement } from "../../utils/dom";
import { Composer } from "../composer";
import { renderDataOverview } from "../data-overview/data-overview";
import { renderFieldDescriptions } from "../field-description/field-description";
import { MessageList, type AssistantMessageView } from "../message-list/message-list";
import { ResultsTable } from "../results-table";
import appTemplate from './chat-app-template.html?raw';

export class ChatApp {
    // Frase con cui parte la richiesta di descrizione dei campi scelti nell'overview
    private static readonly DESCRIBE_PREFIX = 'Cosa contengono questi campi: ';

    private readonly messages: MessageList;
    private readonly composer: Composer;
    private readonly resultsTable = new ResultsTable();

    constructor(root: HTMLElement) {
        root.innerHTML = appTemplate;

        this.messages = new MessageList(getElement(root, '#conversation'));
        this.composer = new Composer(root, (message) => this.handleSubmit(message));

        this.setupSuggestions(root);
    }

    /** I suggerimenti della welcome message riempiono la casella di testo al click. */
    private setupSuggestions(root: HTMLElement): void {
        root.querySelectorAll<HTMLButtonElement>('[data-suggestion]').forEach(button => {
            button.addEventListener('click', () => {
                this.composer.setValue(button.textContent?.trim() ?? '');
            });
        });
    }

    private async handleSubmit(message: string): Promise<void> {
        this.messages.addUserMessage(message);

        const assistantMessage = this.messages.addAssistantMessage();

        this.composer.setLoading(true);
        this.messages.setBusy(true);

        try {
            const context = loadContext();

            const response = await askStatBuilder(
                message,
                context.length > 0 ? context : undefined
            );

            assistantMessage.content.textContent = response.llmText || 'Fatto.';

            this.renderResult(message, response, assistantMessage);
            this.messages.scrollToBottom();

        } catch (error) {
            assistantMessage.content.textContent =
                error instanceof Error
                    ? error.message
                    : 'Si è verificato un errore imprevisto.';

            assistantMessage.content.classList.add('error-message');

        } finally {
            this.messages.setBusy(false);
            this.composer.setLoading(false);
            this.composer.focus();
        }
    }

    /** Aggiunge alla casella di testo il campo scelto, con la tabella di provenienza. */
    private pickField(field: string, areaLabel: string): void {
        const item = `${field} (${areaLabel})`;
        const current = this.composer.getValue();

        // Già presente: evita il doppione senza tenere uno stato parallelo alla textarea.
        if (current.toLowerCase().includes(item.toLowerCase())) return;

        // Il prefisso ha senso solo se la casella è vuota: se l'utente ha già
        // scritto qualcosa, il campo si accoda alla sua frase.
        const next = current.length === 0
            ? `${ChatApp.DESCRIBE_PREFIX}${item}`
            : `${current}${/[,:]$/.test(current) ? ' ' : ', '}${item}`;

        this.composer.setValue(next);
    }

    private renderResult(
        message: string,
        response: AskResult,
        view: AssistantMessageView
    ): void {
        switch (response.kind) {
            case ResponseKind.Report: {
                const { request, result } = response.data;

                if (request) {
                    // Solo i report entrano nel contesto, e senza i dati delle righe
                    addToContext({ message, request });
                }

                if (result && result.length > 0) {
                    this.resultsTable.render(view.attachment, result);
                }
                break;
            }

            case ResponseKind.DataOverview:
                renderDataOverview(
                    view.attachment,
                    response.data,
                    (field, areaLabel) => this.pickField(field, areaLabel)
                );
                break;

            case ResponseKind.FieldDescriptions:
                renderFieldDescriptions(view.attachment, response.data);
                break;

            case ResponseKind.Clarification:
                // Basta llmText, già mostrato sopra
                break;

            default:
                throw new Error('Tipo di risposta non gestito.');
        }
    }
}