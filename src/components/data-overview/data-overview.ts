import type { DataArea } from "../../models/data-overview";
import { getElement } from "../../utils/dom";
import  dataOverviewTemplate  from './data-overview-template.html?raw';

const VISIBLE_FIELDS = 5;

function buildFieldList(
    fields: string[],
    areaLabel: string,
    onPick: (field: string, areaLabel: string) => void
): HTMLUListElement {
    const list = document.createElement('ul');
    list.className = 'overview-fields';

    fields.forEach(field => {
        const item = document.createElement('li');
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'overview-field';
        button.textContent = field;
        button.addEventListener('click', () => onPick(field, areaLabel));

        item.append(button);
        list.append(item);
    });

    return list;
}

function buildCard(
    area: DataArea,
    onPick: (field: string, areaLabel: string) => void
): HTMLElement {
    const card = document.createElement('div');
    card.className = 'overview-card';

    const title = document.createElement('div');
    title.className = 'overview-card-title';
    title.textContent = area.label;
    card.append(title);

    card.append(buildFieldList(area.fields.slice(0, VISIBLE_FIELDS), area.label, onPick));

    const extraFields = area.fields.slice(VISIBLE_FIELDS);
    if (extraFields.length === 0) return card;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'overview-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = `Mostra altri ${extraFields.length}`;

    const panel = document.createElement('div');
    panel.className = 'overview-more';
    panel.hidden = true;
    panel.append(buildFieldList(extraFields, area.label, onPick));

    card.append(toggle, panel);

    const onOutsidePointer = (event: PointerEvent) => {
        if (!card.contains(event.target as Node)) close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') close();
    };

    function open() {
        panel.hidden = false;
        card.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
        toggle.textContent = 'Mostra meno';
        document.addEventListener('pointerdown', onOutsidePointer);
        document.addEventListener('keydown', onKeyDown);
    }

    function close() {
        panel.hidden = true;
        card.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = `Mostra altri ${extraFields.length}`;
        document.removeEventListener('pointerdown', onOutsidePointer);
        document.removeEventListener('keydown', onKeyDown);
    }

    toggle.addEventListener('click', () => {
        panel.hidden ? open() : close();
    });

    return card;
}

export function renderDataOverview(
    container: HTMLElement,
    areas: DataArea[],
    onPick: (field: string, areaLabel: string) => void
): void {
    container.innerHTML = dataOverviewTemplate;

    const grid = getElement(container, '.overview-grid');

    areas.forEach(area => grid.append(buildCard(area, onPick)));
}