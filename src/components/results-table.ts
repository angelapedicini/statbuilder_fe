import type { TableRow } from '../models/ask-result';
import {
    TabulatorFull as Tabulator,
    type ColumnDefinition
} from 'tabulator-tables';

const DECIMALS = 2;

function isNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/* ---------- Titoli leggibili ----------
   customers__company_name  ->  "Company name"
   Se due colonne finirebbero con lo stesso nome (customers__id, orders__id)
   si tiene anche la tabella: "Customers · Id", "Orders · Id". */

function humanize(text: string): string {
    const spaced = text.replace(/_+/g, ' ').trim();

    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function splitField(field: string): { table: string | null; name: string } {
    const index = field.indexOf('__');

    return index === -1
        ? { table: null, name: field }
        : { table: field.slice(0, index), name: field.slice(index + 2) };
}

function buildTitles(fields: string[]): Record<string, string> {
    const parts = fields.map(field => ({ field, ...splitField(field) }));

    const counts = new Map<string, number>();

    parts.forEach(({ name }) => {
        counts.set(name, (counts.get(name) ?? 0) + 1);
    });

    const titles: Record<string, string> = {};

    parts.forEach(({ field, table, name }) => {
        const isDuplicate = (counts.get(name) ?? 0) > 1;

        titles[field] = table && isDuplicate
            ? `${humanize(table)} · ${humanize(name)}`
            : humanize(name);
    });

    return titles;
}

/* ---------- Colonne ---------- */

function buildColumn(field: string, title: string, rows: TableRow[]): ColumnDefinition {
    const column: ColumnDefinition = {
        title,
        field,
        headerFilter: 'input' as const,
        headerFilterPlaceholder: 'Filtra...',
        headerTooltip: field
    };

    const values = rows
        .map(row => row[field])
        .filter(value => value !== null && value !== undefined);

    const isNumericColumn = values.length > 0 && values.every(isNumber);

    // Solo le colonne numeriche con almeno un decimale vengono formattate:
    // id, anni e conteggi (es. 1996) restano interi e senza separatori.
    const hasDecimals = isNumericColumn && values.some(value => !Number.isInteger(value));

    if (hasDecimals) {
        column.hozAlign = 'right';
        column.formatter = cell => {
            const value = cell.getValue();
            return isNumber(value) ? value.toFixed(DECIMALS) : '';
        };
    }

    return column;
}

export class ResultsTable {
    private tables: Tabulator[] = [];

    render(container: HTMLElement, rows: TableRow[]): void {
        container.replaceChildren();

        if (rows.length === 0) {
            return;
        }

        // Unione delle chiavi di tutte le righe, non solo della prima:
        // una colonna presente in una riga successiva non deve sparire.
        const fields = [...new Set(rows.flatMap(row => Object.keys(row)))];
        const titles = buildTitles(fields);

        const columns = fields.map(field => buildColumn(field, titles[field], rows));

        const table = new Tabulator(container, {
            data: rows,
            columns,
            layout: 'fitDataStretch',
            pagination: true,
            paginationSize: 10,
            paginationSizeSelector: [10, 25, 50, 100],
            movableColumns: true,
            placeholder: 'Nessun risultato disponibile.'
        });

        this.tables.push(table);
    }

    destroy(): void {
        this.tables.forEach(table => table.destroy());
        this.tables = [];
    }
}
