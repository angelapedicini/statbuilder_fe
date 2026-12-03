export function getElement<T extends HTMLElement>(
    root: ParentNode,
    selector: string
): T {
    const element = root.querySelector<T>(selector);

    if (!element) {
        throw new Error(`Elemento ${selector} non trovato.`);
    }

    return element;
}

export function createFromHtml<T extends HTMLElement>(html: string): T {
    const template = document.createElement('template');
    template.innerHTML = html.trim();

    const element = template.content.firstElementChild;

    if (!element) {
        throw new Error('Template HTML vuoto.');
    }

    return element as T;
}
