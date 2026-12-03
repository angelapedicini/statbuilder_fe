import type { FieldDescription } from "../../models/ask-result";
import { getElement } from "../../utils/dom";
import fieldDescriptionsTemplate from '././field-description-template.html?raw';


/** Raggruppa per tabella, nell'ordine in cui compaiono; scarta ciò che non è stato trovato. */
function groupByTable(items: FieldDescription[]): Map<string, FieldDescription[]> {
    const groups = new Map<string, FieldDescription[]>();

    for (const item of items) {
        if (!item.found || !item.tableLabel) continue;

        const group = groups.get(item.tableLabel) ?? [];
        group.push(item);
        groups.set(item.tableLabel, group);
    }

    return groups;
}

function addParagraph(parent: HTMLElement, className: string, text: string | null): void {
    if (!text) return;

    const paragraph = document.createElement('p');
    paragraph.className = className;
    paragraph.textContent = text;
    parent.append(paragraph);
}

function buildField(field: FieldDescription): HTMLElement {
    const item = document.createElement('li');
    item.className = 'field-description';

    const label = document.createElement('div');
    label.className = 'field-description-label';
    label.textContent = field.fieldLabel;
    item.append(label);

    addParagraph(item, 'field-description-text', field.description);
    addParagraph(item, 'field-description-note', field.notes);

    return item;
}

function buildGroup(tableLabel: string, items: FieldDescription[]): HTMLElement {
    const group = document.createElement('div');
    group.className = 'field-group';

    const title = document.createElement('div');
    title.className = 'field-group-title';
    title.textContent = tableLabel;
    group.append(title);

    // se si è chiesta la tabella intera, descrizione e note stanno sotto il titolo
    items
        .filter(item => !item.fieldLabel)
        .forEach(item => {
            addParagraph(group, 'field-description-text', item.description);
            addParagraph(group, 'field-description-note', item.notes);
        });

    const fields = items.filter(item => item.fieldLabel);

    if (fields.length > 0) {
        const list = document.createElement('ul');
        list.className = 'field-group-fields';
        fields.forEach(field => list.append(buildField(field)));
        group.append(list);
    }

    return group;
}

export function renderFieldDescriptions(
    container: HTMLElement,
    items: FieldDescription[]
): void {
    container.innerHTML = fieldDescriptionsTemplate;

    const root = getElement(container, '.field-descriptions');

    groupByTable(items).forEach((group, tableLabel) =>
        root.append(buildGroup(tableLabel, group))
    );
}