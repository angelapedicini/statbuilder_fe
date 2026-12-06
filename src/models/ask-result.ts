// Un'area dati mostrata nella panoramica
export type DataArea = { label: string; fields: string[] };

// Una riga generica di un report
export type TableRow = Record<string, unknown>;

// Richiesta inviata al backend
export interface AskRequest {
    question: string;
    context?: ContextItem[];
}

// Contesto delle richieste precedenti
export interface ContextItem {
    message: string;
    request: PipelineRequest;
}

// Valori di Kind restituiti dal backend (ToolCatalog)
export const ResponseKind = {
    Report: "report",
    DataOverview: "overview",
    FieldDescriptions: "fieldDescriptions",
    Clarification: "clarification"
} as const;

export type ResponseKind =
    (typeof ResponseKind)[keyof typeof ResponseKind];

export interface PipelineTable {
    table: string;
    fields: string[];
}

export interface PipelineCalc {
    alias: string;
    op: string;
    args: string[];
}

export interface PipelineAggregation {
    func: string;
    column: string;
    alias: string;
}

export interface PipelineGroup {
    by: string[];
    aggregations: PipelineAggregation[];
}

// Struttura della richiesta di report (i campi opzionali arrivano come null)
export interface PipelineRequest {
    tables?: PipelineTable[] | null;
    calcs?: PipelineCalc[] | null;
    filters?: unknown[] | null;
    group?: PipelineGroup | null;
    postCalcs?: PipelineCalc[] | null;
    postFilters?: unknown[] | null;
    orderBy?: unknown | null;
    limit?: number | null;
}

// Data di un report: la richiesta eseguita e le righe in "result"
export interface ReportData {
    request: PipelineRequest | null;
    result: TableRow[] | null;
}

// Descrizione di una tabella o di un campo (FieldDescriptionDto C#).
// "name" è il nome logico e non va mostrato; all'utente servono le etichette.
export interface FieldDescription {
    name: string;
    found: boolean;
    tableLabel: string | null;
    fieldLabel: string | null;   // null se si è chiesta la tabella intera
    description: string | null;
    notes: string | null;
}

// Campi comuni (AskResponse C#)
interface BaseAskResult {
    userText: string;
    llmText: string;
}

export interface ReportAskResult extends BaseAskResult {
    kind: typeof ResponseKind.Report;
    data: ReportData;
}

export interface DataOverviewAskResult extends BaseAskResult {
    kind: typeof ResponseKind.DataOverview;
    data: DataArea[];
}

export interface FieldDescriptionsAskResult extends BaseAskResult {
    kind: typeof ResponseKind.FieldDescriptions;
    data: FieldDescription[];
}

export interface ClarificationAskResult extends BaseAskResult {
    kind: typeof ResponseKind.Clarification;
    data: null;
}

export type AskResult =
    | ReportAskResult
    | DataOverviewAskResult
    | FieldDescriptionsAskResult
    | ClarificationAskResult;