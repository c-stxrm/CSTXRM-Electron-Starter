/**
 * @file src/frontend/pages/Index.tsx
 * @author cstxrm
 *
 * @description
 * Default routed page — doubles as a live capability demonstrator for the
 * app's IPC service layer (`window.api`). Two tabs:
 *
 *   1. Records — QueryService + MutationService against `hello_world`,
 *      including full-text `search` and `startDate`/`endDate` range
 *      filtering via the real `QueryParams` contract.
 *   2. Objects — FileObjectService + DialogService local object store,
 *      searchable by name, inspected through the shared `FileViewer` modal.
 *
 * Deletion safety follows `ActionsTable.tsx`'s pattern: this page never
 * arms/disarms `DeletionGuardProvider`. It only reads `isDeletionEnabled`
 * to disable + gray out delete buttons; a disabled button never invokes
 * its handler.
 *
 * ID convention: every row created through this page generates its own
 * `id` client-side via `crypto.randomUUID()` before insert, per the
 * schema contract (app tables use app-generated TEXT UUIDs, never
 * SQLite-assigned identifiers). Omitting this causes every inserted row
 * to share a NULL id, which makes a single-row delete's `{ id }` filter
 * match — and remove — every row with a NULL id at once.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useDeletionGuard } from '../providers/DeletionGuardProvider';
import FileViewer from '../components/ui/shared/FileViewer';
import type { QueryParams } from '../../backend/services/QueryService/types';

interface HelloRow {
    id: string;
    message: string;
    created_at: string;
}

interface StoredFile {
    id: string;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    hash: string;
    metadata: string | null;
    created_at: number;
}

type DemoTab = 'records' | 'objects';

const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    txt: 'text/plain',
    csv: 'text/csv',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const inferMimeType = (fileName: string): string => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    return (extension && MIME_TYPES_BY_EXTENSION[extension]) || 'application/octet-stream';
};

function ErrorBoundaryTest(): React.JSX.Element {
    throw new Error('Intentional error boundary test.');
}

export default function Index(): React.JSX.Element {
    const location = useLocation();
    const [testError, setTestError] = useState(false);
    const [tab, setTab] = useState<DemoTab>('records');

    const { isDeletionEnabled } = useDeletionGuard();

    const focusRing =
        'outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:ring-offset-1';
    const inputCls =
        'border border-border/70 bg-background/30 px-3 py-1.5 font-mono text-[10px] rounded-sm';
    const btnCls = `px-3 py-1.5 border border-border/70 font-mono text-[9px] uppercase tracking-wider rounded-sm hover:bg-background/40 ${focusRing}`;

    // =========================================================================
    // RECORDS — QueryService / MutationService against `hello_world`
    // =========================================================================
    const [rows, setRows] = useState<HelloRow[]>([]);
    const [rowsTotal, setRowsTotal] = useState(0);
    const [message, setMessage] = useState('');
    const [rowsLoading, setRowsLoading] = useState(false);

    // Live query state — these map 1:1 onto QueryParams.
    const [rowSearch, setRowSearch] = useState('');
    const [rowStartDate, setRowStartDate] = useState('');
    const [rowEndDate, setRowEndDate] = useState('');

    const reloadRows = useCallback(
        async (overrides?: Partial<QueryParams>) => {
            setRowsLoading(true);
            try {
                const params: QueryParams = {
                    pageSize: 100,
                    sortBy: 'created_at',
                    sortOrder: 'DESC',
                    search: rowSearch || undefined,
                    startDate: rowStartDate || undefined,
                    endDate: rowEndDate || undefined,
                    ...overrides,
                };
                const result = await window.api.QueryService.queryTable(
                    'hello_world',
                    params
                );
                setRows(result.items as HelloRow[]);
                setRowsTotal(result.total);
            } finally {
                setRowsLoading(false);
            }
        },
        [rowSearch, rowStartDate, rowEndDate]
    );

    const applyRowFilters = () => void reloadRows();

    const clearRowFilters = () => {
        setRowSearch('');
        setRowStartDate('');
        setRowEndDate('');
        void reloadRows({ search: undefined, startDate: undefined, endDate: undefined });
    };

    const createRow = async () => {
        if (!message.trim()) return;
        // Client-generated UUID — required by the app-table ID convention.
        await window.api.MutationService.create('hello_world', {
            data: { id: crypto.randomUUID(), message },
        });
        setMessage('');
        await reloadRows();
    };

    const editMessage = async (id: string, next: string) => {
        await window.api.MutationService.update('hello_world', {
            filters: { id },
            data: { message: next },
        });
        await reloadRows();
    };

    /** Only ever invoked from a button disabled while `isDeletionEnabled` is false. */
    const deleteRow = async (id: string) => {
        if (!isDeletionEnabled) return;
        await window.api.MutationService.remove('hello_world', {
            filters: { id },
        });
        await reloadRows();
    };

    // =========================================================================
    // OBJECTS — FileObjectService / DialogService local object store
    // =========================================================================
    const [files, setFiles] = useState<StoredFile[]>([]);
    const [filesTotal, setFilesTotal] = useState(0);
    const [fileSearch, setFileSearch] = useState('');
    const [viewedFile, setViewedFile] = useState<StoredFile | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [fileStatus, setFileStatus] = useState<string | null>(null);

    const reloadFiles = useCallback(
        async (overrides?: Partial<QueryParams>) => {
            const params: QueryParams = {
                pageSize: 100,
                sortBy: 'created_at',
                sortOrder: 'DESC',
                search: fileSearch || undefined,
                ...overrides,
            };
            const result = await window.api.QueryService.queryTable(
                'file_objects',
                params
            );
            setFiles(result.items as StoredFile[]);
            setFilesTotal(result.total);
        },
        [fileSearch]
    );

    useEffect(() => {
        reloadRows();
        reloadFiles();
        // Intentionally mount-only: reloadRows/reloadFiles are re-triggered
        // explicitly by user actions (Apply/Search/Clear), not on every
        // filter-state change, so they're deliberately left out of deps.
    }, []);

    const uploadFile = async () => {
        const path = await window.api.DialogService.selectFile();
        if (!path) return;
        const buffer = await window.api.DialogService.readFile(path);
        const bytes = new Uint8Array(buffer);
        const filename = path.split(/[\\/]/).pop() ?? 'unknown';
        await window.api.FileObjectService.putObject({
            originalName: filename,
            mimeType: inferMimeType(filename),
            data: bytes,
            metadata: { importedFrom: path },
        });
        await reloadFiles();
    };

    const openFileViewer = async (file: StoredFile) => {
        setViewedFile(file);
        setFileStatus(null);
        setPreviewUrl(null);
        try {
            const buffer = await window.api.FileObjectService.getBuffer(file.id);
            const blob = new Blob([new Uint8Array(buffer)], {
                type: file.mime_type || 'application/octet-stream',
            });
            setPreviewUrl(URL.createObjectURL(blob));
        } catch (error) {
            console.error('Preview failed:', error);
            setFileStatus('Failed to load preview.');
        }
    };

    const closeFileViewer = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setViewedFile(null);
        setPreviewUrl(null);
        setFileStatus(null);
    };

    const verifyViewedFile = async () => {
        if (!viewedFile) return;
        const status = await window.api.FileObjectService.getStatus(viewedFile.id);
        setFileStatus(status);
    };

    const exportViewedFile = async () => {
        if (!viewedFile) return;
        const buffer = await window.api.FileObjectService.getBuffer(viewedFile.id);
        const savePath = await window.api.DialogService.selectSavePath(viewedFile.original_name);
        if (!savePath) return;
        const blob = new Blob([new Uint8Array(buffer)], { type: viewedFile.mime_type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = savePath.split(/[\\/]/).pop() ?? viewedFile.original_name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const manualVacuum = async () => {
        try {
            setFileStatus('Running vacuum...');
            await window.api.FileObjectService.vacuum({ verifyHashes: false });
            setFileStatus('Storage vacuum completed successfully.');
            await reloadFiles();
        } catch (error) {
            console.error('Vacuum failed:', error);
            setFileStatus('Vacuum failed.');
        }
    };

    /** Only ever invoked from a button disabled while `isDeletionEnabled` is false. */
    const deleteFile = async (id: string) => {
        if (!isDeletionEnabled) return;
        try {
            await window.api.FileObjectService.deleteObject(id);
            if (viewedFile?.id === id) closeFileViewer();
            await reloadFiles();
        } catch (error) {
            console.error('Delete failed:', error);
        }
    };

    if (testError) {
        return <ErrorBoundaryTest />;
    }

    return (
        <div className="h-full min-h-0 flex items-center justify-center p-4 sm:p-5 lg:p-6 overflow-hidden">
            <section className="w-full h-full max-w-350 border border-border/80 bg-surface rounded-sm shadow-sm overflow-hidden flex flex-col">
                {/* Header */}
                <header className="relative shrink-0 border-b border-border/80">
                    <div className="relative z-10 flex items-center justify-between px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                            <span className="text-sm" aria-hidden="true" title="Architecture demo">
                                🧩
                            </span>
                            <div className="flex flex-col leading-none">
                                <span className="font-mono font-bold text-[10px] text-primary uppercase tracking-wider">
                                    Architecture Demo
                                </span>
                                <span className="font-mono text-[8px] text-text-muted mt-1">Index.tsx</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[8px] text-text-subtle">
                            <span>ROUTED PAGE</span>
                            <span className="text-border-strong">•</span>
                            <span>{location.pathname}</span>
                        </div>
                    </div>
                </header>

                {/* Tabs */}
                <div className="shrink-0 flex items-center gap-1 px-4 pt-3 border-b border-border/60">
                    {(
                        [
                            { id: 'records' as const, label: 'Records', hint: 'QueryService / MutationService' },
                            { id: 'objects' as const, label: 'Objects', hint: 'FileObjectService / DialogService' },
                        ]
                    ).map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setTab(t.id)}
                            className={
                                'px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider border-t border-l border-r rounded-t-sm -mb-px transition-colors duration-150 ' +
                                (tab === t.id
                                    ? 'bg-background/30 border-border/70 text-text'
                                    : 'border-transparent text-text-subtle hover:text-text-muted')
                            }
                            title={t.hint}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* Body */}
                <div className="flex-1 min-h-0 p-5 flex flex-col overflow-y-auto">
                    {tab === 'records' && (
                        <div className="flex-1 min-h-0 flex flex-col gap-3">
                            <div className="flex items-center justify-between shrink-0">
                                <h2 className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                                    hello_world — schema-driven CRUD
                                </h2>
                                <span className="font-mono text-[8px] text-text-subtle">
                                    {rows.length} / {rowsTotal} row{rowsTotal === 1 ? '' : 's'}
                                </span>
                            </div>

                            {/* Create */}
                            <div className="flex gap-2 shrink-0">
                                <input
                                    className={`flex-1 ${inputCls}`}
                                    placeholder="New message..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') void createRow();
                                    }}
                                />
                                <button type="button" onClick={createRow} className={btnCls}>
                                    Create
                                </button>
                            </div>

                            {/* Search + date range — real QueryParams usage */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <input
                                    className={inputCls}
                                    placeholder="Search message..."
                                    value={rowSearch}
                                    onChange={(e) => setRowSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') applyRowFilters();
                                    }}
                                />
                                <input
                                    type="date"
                                    className={inputCls}
                                    value={rowStartDate}
                                    onChange={(e) => setRowStartDate(e.target.value)}
                                    title="startDate"
                                />
                                <span className="font-mono text-[8px] text-text-subtle">to</span>
                                <input
                                    type="date"
                                    className={inputCls}
                                    value={rowEndDate}
                                    onChange={(e) => setRowEndDate(e.target.value)}
                                    title="endDate"
                                />
                                <button type="button" onClick={applyRowFilters} className={btnCls}>
                                    {rowsLoading ? 'Loading...' : 'Apply'}
                                </button>
                                <button type="button" onClick={clearRowFilters} className={btnCls}>
                                    Clear
                                </button>
                            </div>

                            <div className="flex-1 min-h-0 border border-border/60 rounded-sm overflow-y-auto">
                                <table className="w-full border-collapse">
                                    <thead className="sticky top-0 bg-surface">
                                        <tr>
                                            <th className="border-b border-border/60 p-2 text-left font-mono text-[8px] uppercase text-text-subtle">
                                                Message
                                            </th>
                                            <th className="border-b border-border/60 p-2 text-left font-mono text-[8px] uppercase text-text-subtle">
                                                Created
                                            </th>
                                            <th className="w-24 border-b border-border/60 p-2 text-left font-mono text-[8px] uppercase text-text-subtle">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((row) => (
                                            <tr key={row.id} className="hover:bg-background/40">
                                                <td className="border-b border-border/40 p-2 font-mono text-[9px]">
                                                    <input
                                                        className="w-full bg-transparent outline-none"
                                                        value={row.message}
                                                        onChange={(e) =>
                                                            setRows((old) =>
                                                                old.map((x) =>
                                                                    x.id === row.id ? { ...x, message: e.target.value } : x
                                                                )
                                                            )
                                                        }
                                                        onBlur={(e) => void editMessage(row.id, e.target.value)}
                                                    />
                                                </td>
                                                <td className="border-b border-border/40 p-2 font-mono text-[8px] text-text-subtle">
                                                    {row.created_at}
                                                </td>
                                                <td className="border-b border-border/40 p-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (isDeletionEnabled) void deleteRow(row.id);
                                                        }}
                                                        disabled={!isDeletionEnabled}
                                                        title={
                                                            isDeletionEnabled
                                                                ? 'Delete record'
                                                                : 'Deletion is locked. Arm deletion from the system menu.'
                                                        }
                                                        className={`rounded px-2 py-1 text-[10px] font-medium transition-colors ${focusRing} ${
                                                            isDeletionEnabled
                                                                ? 'text-danger hover:bg-danger-soft hover:text-danger'
                                                                : 'cursor-not-allowed text-text-disabled'
                                                        }`}
                                                    >
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {rows.length === 0 && (
                                            <tr>
                                                <td colSpan={3} className="p-4 text-center font-mono text-[9px] text-text-subtle">
                                                    No records match the current filters.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {isDeletionEnabled && (
                                <div className="shrink-0 flex items-center gap-1.5 border border-danger-soft bg-danger-soft rounded-sm px-3 py-1.5 text-[10px] font-mono text-danger">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" />
                                    <span className="font-semibold uppercase tracking-wider">Deletion enabled</span>
                                </div>
                            )}
                        </div>
                    )}

                    {tab === 'objects' && (
                        <div className="flex-1 min-h-0 flex flex-col gap-3">
                            <div className="flex items-center justify-between shrink-0">
                                <h2 className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                                    file_objects — local object store
                                </h2>
                                <span className="font-mono text-[8px] text-text-subtle">
                                    {files.length} / {filesTotal} object{filesTotal === 1 ? '' : 's'}
                                </span>
                            </div>

                            <div className="flex flex-wrap gap-2 shrink-0">
                                <button type="button" onClick={uploadFile} className={btnCls}>
                                    Import File
                                </button>
                                <button type="button" onClick={manualVacuum} className={btnCls}>
                                    Vacuum
                                </button>
                                <input
                                    className={inputCls}
                                    placeholder="Search filename..."
                                    value={fileSearch}
                                    onChange={(e) => setFileSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') void reloadFiles();
                                    }}
                                />
                                <button type="button" onClick={() => void reloadFiles()} className={btnCls}>
                                    Search
                                </button>
                            </div>

                            <div className="flex-1 min-h-0 border border-border/60 rounded-sm overflow-y-auto">
                                <table className="w-full border-collapse">
                                    <thead className="sticky top-0 bg-surface">
                                        <tr>
                                            <th className="border-b border-border/60 p-2 text-left font-mono text-[8px] uppercase text-text-subtle">
                                                Name
                                            </th>
                                            <th className="border-b border-border/60 p-2 text-left font-mono text-[8px] uppercase text-text-subtle">
                                                Size
                                            </th>
                                            <th className="w-40 border-b border-border/60 p-2 text-left font-mono text-[8px] uppercase text-text-subtle">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {files.map((file) => (
                                            <tr key={file.id} className="hover:bg-background/40">
                                                <td className="border-b border-border/40 p-2 font-mono text-[9px] truncate max-w-px">
                                                    {file.original_name}
                                                </td>
                                                <td className="border-b border-border/40 p-2 font-mono text-[8px] text-text-subtle">
                                                    {file.size_bytes.toLocaleString()} B
                                                </td>
                                                <td className="border-b border-border/40 p-2">
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => void openFileViewer(file)}
                                                            className={`rounded px-2 py-1 text-[10px] font-medium text-primary transition-colors hover:bg-primary-soft hover:text-primary-hover ${focusRing}`}
                                                        >
                                                            View
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (isDeletionEnabled) void deleteFile(file.id);
                                                            }}
                                                            disabled={!isDeletionEnabled}
                                                            title={
                                                                isDeletionEnabled
                                                                    ? 'Delete object'
                                                                    : 'Deletion is locked. Arm deletion from the system menu.'
                                                            }
                                                            className={`rounded px-2 py-1 text-[10px] font-medium transition-colors ${focusRing} ${
                                                                isDeletionEnabled
                                                                    ? 'text-danger hover:bg-danger-soft hover:text-danger'
                                                                    : 'cursor-not-allowed text-text-disabled'
                                                            }`}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {files.length === 0 && (
                                            <tr>
                                                <td colSpan={3} className="p-4 text-center font-mono text-[9px] text-text-subtle">
                                                    No objects match the current filters.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {isDeletionEnabled && (
                                <div className="shrink-0 flex items-center gap-1.5 border border-danger-soft bg-danger-soft rounded-sm px-3 py-1.5 text-[10px] font-mono text-danger">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" />
                                    <span className="font-semibold uppercase tracking-wider">Deletion enabled</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <footer className="shrink-0 px-4 py-1.5 border-t border-border/60 bg-background/20 flex items-center justify-between">
                    <span className="font-mono text-[7px] text-text-subtle">OUTLET → {location.pathname}</span>
                    <button
                        type="button"
                        onClick={() => setTestError(true)}
                        className="font-mono text-[7px] uppercase tracking-wider text-danger/70 hover:text-danger transition-colors duration-150"
                    >
                        Test Error Boundary
                    </button>
                </footer>
            </section>

            {viewedFile && (
                <FileViewer
                    file={viewedFile}
                    previewUrl={previewUrl}
                    fileStatus={fileStatus}
                    onClose={closeFileViewer}
                    onVerify={() => void verifyViewedFile()}
                    onExport={() => void exportViewedFile()}
                />
            )}
        </div>
    );
}