import { createFromHtml, getElement } from "../../utils/dom";
import { assistantMessageTemplate, userMessageTemplate } from "./message-list-template";


export interface AssistantMessageView {
    content: HTMLElement;
    attachment: HTMLElement;
}

export class MessageList {
    private readonly container: HTMLElement;

    constructor(container: HTMLElement) {
        this.container = container;
    }

    addUserMessage(text: string): void {
        const element = createFromHtml<HTMLDivElement>(userMessageTemplate);

        getElement(element, '.user-bubble').textContent = text;

        this.container.appendChild(element);
        this.scrollToBottom();
    }

    addAssistantMessage(): AssistantMessageView {
        const element = createFromHtml<HTMLElement>(assistantMessageTemplate);

        this.container.appendChild(element);
        this.scrollToBottom();

        return {
            content: getElement(element, '.message-content'),
            attachment: getElement(element, '.message-attachment')
        };
    }

    /** Espone lo stato di attesa agli screen reader. */
    setBusy(isBusy: boolean): void {
        if (isBusy) {
            this.container.setAttribute('aria-busy', 'true');
        } else {
            this.container.removeAttribute('aria-busy');
        }
    }

    scrollToBottom(): void {
        this.container.scrollTo({
            top: this.container.scrollHeight,
            behavior: 'smooth'
        });
    }
}