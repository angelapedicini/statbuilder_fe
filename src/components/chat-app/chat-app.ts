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

    // Campi scelti nell'overview ("Campo (Tabella)"), per non aggiungerli due volte
    private readonly pickedFields = new Set<string>();

    constructor(root: HTMLElement) {
        root.innerHTML = appTemplate;

        this.messages = new MessageList(getElement(root, '#conversation'));
        this.composer = new Composer(root, (message) => this.handleSubmit(message));

        this.setupSuggestions(root);
    }

    /** I suggerimenti della welcome message riempiono la casella di testo al click. */
    private setupSuggestions(root: HTMLElement): void {
        const textarea = getElement(root, '#question') as HTMLTextAreaElement;

        root.querySelectorAll<HTMLButtonElement>('[data-suggestion]').forEach(button => {
            button.addEventListener('click', () => {
                // il testo viene sostituito, quindi la selezione dell'overview non vale più
                this.pickedFields.clear();

                textarea.value = button.textContent?.trim() ?? '';
                // fa aggiornare contatore caratteri e altezza, se agganciati a "input"
                textarea.dispatchEvent(new Event('input', { bubbles: true }));
                textarea.focus();
                textarea.setSelectionRange(textarea.value.length, textarea.value.length);
            });
        });
    }

    private async handleSubmit(message: string): Promise<void> {
        this.messages.addUserMessage(message);

        // la selezione dell'overview vale per un solo messaggio
        this.pickedFields.clear();

        const assistantMessage = this.messages.addAssistantMessage();

        this.composer.setLoading(true);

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
            this.composer.setLoading(false);
            this.composer.focus();
        }
    }

    /** Aggiunge alla casella di testo il campo scelto, con la tabella di provenienza. */
    private pickField(field: string, areaLabel: string): void {
        const item = `${field} (${areaLabel})`;

        if (this.pickedFields.has(item)) return;

        const text = this.pickedFields.size === 0
            ? `${ChatApp.DESCRIBE_PREFIX}${item}`
            : `, ${item}`;

        this.pickedFields.add(item);
        this.composer.insertText(text);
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
        }
    }
}