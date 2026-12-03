import { createFromHtml, getElement } from "../../utils/dom";
import { assistantMessageTemplate, userMessageTemplate } from "./message-list-template";


export interface AssistantMessageView {
    content: HTMLElement;
    metadata: HTMLElement;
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
            metadata: getElement(element, '.message-metadata'),
            attachment: getElement(element, '.message-attachment')
        };
    }

    scrollToBottom(): void {
        this.container.scrollTo({
            top: this.container.scrollHeight,
            behavior: 'smooth'
        });
    }
}