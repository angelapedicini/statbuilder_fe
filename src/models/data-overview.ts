import type { PipelineRequest } from "./ask-result";

export type DataArea = { label: string; fields: string[] };


export type TableRow = Record<string, unknown>;

export type ResponseKind = 'text' | 'report' | 'dataOverview';

interface BaseResponse {
    success: boolean;
    answer?: string;
    steps: number;
    error?: string;
}

export interface TextResponse extends BaseResponse {
    kind: 'text';
}

export interface ReportResponse extends BaseResponse {
    kind: 'report';
    request: PipelineRequest;
    summary?: string;
    rows: TableRow[];
}

export interface DataOverviewResponse extends BaseResponse {
    kind: 'dataOverview';
    areas: DataArea[];
}

export type AskResponse = TextResponse | ReportResponse | DataOverviewResponse;