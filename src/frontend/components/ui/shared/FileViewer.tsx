/**
 * @file src/frontend/components/ui/shared/FileViewer.tsx
 * @author c-stxrm
 *
 * @summary
 * Modal inspector and preview surface for stored file attachments.
 *
 * @description
 * Provides a compact application-native interface for inspecting a stored
 * file, previewing supported formats, verifying file integrity, and exporting
 * the original file.
 *
 * The component is intentionally presentation-focused:
 *
 * - It does not perform file-system or network I/O.
 * - It does not resolve preview URLs.
 * - It does not calculate or perform integrity verification.
 * - It does not perform file export itself.
 * - It does not own persistence or attachment state.
 *
 * All side effects are delegated to the callbacks supplied by the parent.
 *
 * Supported inline previews:
 *
 * - Images whose MIME type starts with `image/`.
 * - PDF documents (`application/pdf`).
 *
 * Other file types receive a compact fallback state with an export action.
 *
 * @remarks
 * The component follows the application's enterprise dark design system.
 * Colors intentionally use the shared semantic Tailwind theme tokens rather
 * than component-specific zinc/gray palettes. This keeps the viewer visually
 * consistent with the rest of the application and makes future theme changes
 * centralized.
 */

import React from "react";
import { useTranslation } from "react-i18next";

/* ==========================================================================
 * Types
 * ========================================================================== */

/**
 * Metadata describing a persisted file.
 *
 * This interface intentionally contains metadata only. The viewer never
 * receives the file contents directly; preview resolution and file access
 * remain responsibilities of the parent/service layer.
 */
interface StoredFile {
    /**
     * Stable application-level identifier for the stored file.
     */
    id: string;

    /**
     * Original filename supplied when the file was stored.
     */
    original_name: string;

    /**
     * MIME type reported for the stored file.
     *
     * Examples:
     * - `image/png`
     * - `image/jpeg`
     * - `application/pdf`
     */
    mime_type: string;

    /**
     * File size in bytes.
     */
    size_bytes: number;

    /**
     * Integrity hash associated with the stored object.
     */
    hash: string;

    /**
     * Optional serialized metadata associated with the file.
     */
    metadata: string | null;

    /**
     * Creation timestamp of the stored file.
     */
    created_at: number;
}

/**
 * Props consumed by {@link FileViewer}.
 */
interface FileViewerProps {
    /**
     * Metadata for the file currently being inspected.
     */
    file: StoredFile;

    /**
     * Resolved URL used for inline previewing.
     *
     * `null` indicates that no preview URL is currently available. This is
     * treated as a loading/unavailable state by the presentation layer.
     */
    previewUrl: string | null;

    /**
     * Human-readable result of the most recent integrity verification.
     *
     * `null` means that no verification result is currently available.
     */
    fileStatus: string | null;

    /**
     * Closes the viewer without modifying the underlying file.
     */
    onClose: () => void;

    /**
     * Requests an integrity verification for the current file.
     *
     * The callback owns the actual verification process and any resulting
     * state update.
     */
    onVerify: () => void;

    /**
     * Requests export/download of the current file.
     *
     * The callback owns the actual file-export operation.
     */
    onExport: () => void;
}

/* ==========================================================================
 * Helpers
 * ========================================================================== */

/**
 * Formats a byte count into a compact human-readable representation.
 *
 * Units are selected using binary multiples:
 *
 * - B
 * - KB
 * - MB
 * - GB
 *
 * Values below 1 KB remain unscaled. Larger values are displayed with one
 * decimal place to keep the metadata row compact.
 *
 * @param bytes Number of bytes to format.
 * @returns Human-readable file size.
 *
 * @example
 * ```ts
 * formatFileSize(512);
 * // "512 B"
 *
 * formatFileSize(1536);
 * // "1.5 KB"
 * ```
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 ** 2) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    if (bytes < 1024 ** 3) {
        return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    }

    return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
};

/**
 * Determines whether a file can be displayed using the image preview.
 *
 * @param mimeType File MIME type.
 * @returns `true` when the MIME type represents an image.
 */
const isImageMimeType = (mimeType: string): boolean =>
    mimeType.startsWith("image/");

/**
 * Determines whether a file can be displayed using the browser PDF viewer.
 *
 * @param mimeType File MIME type.
 * @returns `true` when the MIME type is `application/pdf`.
 */
const isPdfMimeType = (mimeType: string): boolean =>
    mimeType === "application/pdf";

/* ==========================================================================
 * Component
 * ========================================================================== */

/**
 * Displays a stored file inside a modal application shell.
 *
 * @param props Viewer metadata, preview state, and parent-owned actions.
 * @returns Modal file viewer element.
 *
 * @example
 * ```tsx
 * <FileViewer
 *     file={file}
 *     previewUrl={previewUrl}
 *     fileStatus={fileStatus}
 *     onClose={handleClose}
 *     onVerify={handleVerify}
 *     onExport={handleExport}
 * />
 * ```
 *
 * @remarks
 * Preview behavior is deliberately conservative:
 *
 * 1. No preview URL → loading state.
 * 2. Image MIME type → constrained image preview.
 * 3. PDF MIME type → embedded PDF viewer.
 * 4. Anything else → unsupported-preview state with export action.
 *
 * The viewer does not attempt to infer file types from filenames or content.
 * MIME metadata supplied by the persistence layer is the source of truth.
 */
export default function FileViewer({
    file,
    previewUrl,
    fileStatus,
    onClose,
    onVerify,
    onExport,
}: FileViewerProps): React.JSX.Element {
    const { t } = useTranslation();

    const isImage = isImageMimeType(file.mime_type);
    const isPdf = isPdfMimeType(file.mime_type);

    const fileKind = isImage ? "IMG" : isPdf ? "PDF" : "FILE";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4 lg:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="file-viewer-title"
        >
            <div className="flex h-full max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-md border border-border bg-surface shadow-lg">
                {/* =================================================================
                 * Header
                 * ================================================================= */}

                <header className="flex min-h-10 shrink-0 items-center justify-between border-b border-border px-3 py-2 sm:px-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs border border-border bg-surface-muted font-mono text-[10px] font-semibold uppercase text-text-muted"
                            aria-hidden="true"
                        >
                            {fileKind}
                        </div>

                        <div className="min-w-0">
                            <h2
                                id="file-viewer-title"
                                className="truncate text-xs font-semibold text-text"
                                title={file.original_name}
                            >
                                {file.original_name}
                            </h2>

                            <p className="truncate font-mono text-[10px] text-text-subtle">
                                {file.mime_type}

                                <span className="px-1.5 text-text-disabled">
                                    ·
                                </span>

                                {formatFileSize(file.size_bytes)}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t(
                            "actions.fileViewer.close",
                            "Close file viewer",
                        )}
                        className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-lg leading-none text-text-muted outline-none hover:bg-surface-hover hover:text-text focus-visible:ring-1 focus-visible:ring-primary"
                    >
                        ×
                    </button>
                </header>

                {/* =================================================================
                 * Action toolbar
                 * ================================================================= */}

                <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-1.5 border-b border-border bg-surface-muted px-3 py-1.5">
                    <button
                        type="button"
                        onClick={onVerify}
                        className="rounded-sm border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-text-muted shadow-xs outline-none hover:border-border-strong hover:bg-surface-hover hover:text-text focus-visible:ring-1 focus-visible:ring-primary"
                    >
                        {t(
                            "actions.fileViewer.verify",
                            "Verify integrity",
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onExport}
                        className="rounded-sm border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-text-muted shadow-xs outline-none hover:border-border-strong hover:bg-surface-hover hover:text-text focus-visible:ring-1 focus-visible:ring-primary"
                    >
                        {t("actions.fileViewer.export", "Export")}
                    </button>

                    {fileStatus && (
                        <div
                            className="min-w-0 truncate px-1.5 font-mono text-[10px] text-text-muted"
                            title={fileStatus}
                            role="status"
                        >
                            {fileStatus}
                        </div>
                    )}
                </div>

                {/* =================================================================
                 * Preview surface
                 * ================================================================= */}

                <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-background p-3 sm:p-4">
                    {!previewUrl ? (
                        <div
                            className="flex flex-col items-center gap-1.5 text-center"
                            role="status"
                            aria-live="polite"
                        >
                            <div
                                className="h-1.5 w-1.5 animate-pulse rounded-full bg-text-subtle"
                                aria-hidden="true"
                            />

                            <span className="text-xs text-text-subtle">
                                {t(
                                    "actions.fileViewer.loading",
                                    "Loading preview…",
                                )}
                            </span>
                        </div>
                    ) : isImage ? (
                        <img
                            src={previewUrl}
                            alt={file.original_name}
                            className="max-h-full max-w-full object-contain"
                        />
                    ) : isPdf ? (
                        <iframe
                            src={previewUrl}
                            title={file.original_name}
                            className="h-full min-h-75 w-full border border-border bg-surface"
                        />
                    ) : (
                        <div className="max-w-sm px-4 text-center">
                            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-text-subtle">
                                {file.mime_type}
                            </div>

                            <p className="text-xs text-text-muted">
                                {t(
                                    "actions.fileViewer.noPreview",
                                    "No inline preview is available for this file type.",
                                )}
                            </p>

                            <button
                                type="button"
                                onClick={onExport}
                                className="mt-2 rounded-sm px-1 text-xs font-medium text-primary outline-none hover:text-primary-hover hover:underline focus-visible:ring-1 focus-visible:ring-primary"
                            >
                                {t(
                                    "actions.fileViewer.export",
                                    "Export",
                                )}
                            </button>
                        </div>
                    )}
                </div>

                {/* =================================================================
                 * Footer
                 * ================================================================= */}

                <footer className="flex min-h-10 shrink-0 items-center justify-between border-t border-border px-3 py-1.5">
                    <span className="hidden truncate font-mono text-[10px] text-text-subtle sm:block">
                        {file.mime_type}
                    </span>

                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto rounded-sm border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-text-muted shadow-xs outline-none hover:border-border-strong hover:bg-surface-hover hover:text-text focus-visible:ring-1 focus-visible:ring-primary"
                    >
                        {t("common.close", "Close")}
                    </button>
                </footer>
            </div>
        </div>
    );
}

