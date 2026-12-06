import { getElement } from '../utils/dom';

// Deve combaciare con il max-height di .composer textarea in chat.css
const MAX_TEXTAREA_HEIGHT = 160;

export class Composer {
    private readonly form: HTMLFormElement;
    private readonly input: HTMLTextAreaElement;
    private readonly button: HTMLButtonElement;
    private readonly label: HTMLElement;
    private readonly arrow: HTMLElement;
    private readonly counter: HTMLElement;

    constructor(
        root: ParentNode,
        onSubmit: (message: string) => void | Promise<void>
    ) {
        this.form = getElement<HTMLFormElement>(root, '#ask-form');
        this.input = getElement<HTMLTextAreaElement>(root, '#question');
        this.button = getElement<HTMLButtonElement>(root, '#ask-button');
        this.label = getElement(root, '#ask-label');
        this.arrow = getElement(root, '#ask-arrow');
        this.counter = getElement(root, '#char-count');

        this.input.addEventListener('input', () => {
            this.updateCounter();
            this.resize();
        });

        this.form.addEventListener('submit', (event) => {
            event.preventDefault();

            const message = this.input.value.trim();

            if (!message || this.button.disabled) {
                return;
            }

            this.clear();
            void onSubmit(message);
        });
    }

    setLoading(isLoading: boolean): void {
        this.button.disabled = isLoading;
        this.label.textContent = isLoading ? 'Attendi...' : 'Invia';
        this.arrow.hidden = isLoading;
    }

    focus(): void {
        this.input.focus();
    }

    /** Testo corrente, senza spazi ai bordi. */
    getValue(): string {
        return this.input.value.trim();
    }

    /** Sostituisce il testo mantenendo le maiuscole e porta il cursore in fondo. */
    setValue(text: string): void {
        this.input.value = text.slice(0, this.input.maxLength);
        this.updateCounter();
        this.resize();
        this.input.focus();
        this.input.setSelectionRange(this.input.value.length, this.input.value.length);
    }

    private clear(): void {
        this.input.value = '';
        this.updateCounter();
        this.resize();
    }

    private updateCounter(): void {
        this.counter.textContent =
            `${this.input.value.length} / ${this.input.maxLength}`;
    }

    private resize(): void {
        this.input.style.height = 'auto';
        this.input.style.height =
            `${Math.min(this.input.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
    }
}