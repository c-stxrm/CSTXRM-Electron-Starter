/**
 * @file src/frontend/components/layout/WindowBar.tsx
 * @author c-stxrm
 *
 * @description
 * Native window chrome for the application shell.
 *
 * Provides:
 * - A draggable window region.
 * - Application/window work-area identification.
 * - Localized application metadata.
 * - A live local date/time indicator.
 * - Language switching.
 * - Native window minimize, maximize, and close controls.
 * - Deletion-mode visual state.
 *
 * The component intentionally contains no application navigation or
 * business-domain behavior. It is limited to window-level presentation
 * and controls.
 */

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppLanguage } from "../i18n";
import { useDeletionGuard } from "../../providers/DeletionGuardProvider";

/**
 * Native window operations exposed by the Electron preload layer.
 */
interface WindowControls {
    /** Minimizes the application window. */
    minimize: () => void;

    /** Toggles the application window maximized state. */
    maximize: () => void;

    /** Closes the application window. */
    close: () => void;
}

declare global {
    interface Window {
        /**
         * Native window controls exposed to the renderer process.
         */
        windowControls?: WindowControls;
    }
}

/**
 * Properties for a native window control button.
 */
interface ControlBtnProps {
    /** Action executed when the control is activated. */
    onClick: () => void;

    /** Accessible name for the control. */
    label: string;

    /** SVG content representing the control. */
    children: React.ReactNode;

    /** Whether deletion mode is currently active. */
    isDeletionEnabled: boolean;

    /** Whether the control represents the close action. */
    isCloseBtn?: boolean;
}

/**
 * Renders a single native-style window control.
 */
function ControlBtn({
    onClick,
    label,
    children,
    isDeletionEnabled,
    isCloseBtn = false,
}: ControlBtnProps): React.JSX.Element {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
            className={`group w-9 h-full flex items-center justify-center transition-all duration-150 ${
                isDeletionEnabled
                    ? isCloseBtn
                        ? "text-red-100 hover:bg-black hover:text-red-500"
                        : "text-red-100 hover:bg-red-700"
                    : isCloseBtn
                        ? "text-text-muted hover:text-white hover:bg-danger"
                        : "text-text-muted hover:text-text hover:bg-surface-hover"
            }`}
        >
            <svg
                className="w-2.5 h-2.5 transition-transform group-hover:scale-110"
                viewBox="0 0 10 10"
                aria-hidden="true"
            >
                {children}
            </svg>
        </button>
    );
}

/**
 * Application window bar.
 *
 * This component owns only window-level chrome. Application content,
 * routing, and navigation remain outside of the window bar.
 *
 * The outer container is configured as a Chromium draggable region,
 * while interactive controls explicitly opt out through
 * `WebkitAppRegion: "no-drag"`.
 */
export default function WindowBar(): React.JSX.Element {
    const [time, setTime] = useState("");
    const { t } = useTranslation();
    const { currentLang, toggleLanguage } = useAppLanguage();
    const { isDeletionEnabled } = useDeletionGuard();

    /**
     * Maintains the displayed local timestamp and handles the
     * Alt+Enter maximize shortcut.
     */
    useEffect(() => {
        /**
         * Formats the current local date/time using a stable
         * YYYY-MM-DD HH:mm:ss representation.
         */
        const formatTime = (): string => {
            const now = new Date();

            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, "0");
            const day = String(now.getDate()).padStart(2, "0");
            const hours = String(now.getHours()).padStart(2, "0");
            const minutes = String(now.getMinutes()).padStart(2, "0");
            const seconds = String(now.getSeconds()).padStart(2, "0");

            return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
        };

        setTime(formatTime());

        const timer = setInterval(() => {
            setTime(formatTime());
        }, 1000);

        /**
         * Provides the application-level maximize shortcut.
         */
        const handleKeyDown = (event: KeyboardEvent): void => {
            if (event.altKey && event.key === "Enter") {
                window.windowControls?.maximize();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            clearInterval(timer);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    return (
        <header
            className={`h-7 flex items-center justify-between pl-2.5 pr-0 border-b select-none relative transition-all duration-300 ${
                isDeletionEnabled
                    ? "bg-red-600 shadow-[inset_0_-10px_20px_rgba(0,0,0,0.15)] border-red-700 animate-[pulse_2s_infinite]"
                    : "bg-surface border-border-muted"
            }`}
            style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
        >
            {/* ================================================================
                🚧 WINDOW BAR WORK AREA
                Edit: src/frontend/components/layout/WindowBar.tsx
                Stack: React + TypeScript + Tailwind CSS
                ================================================================ */}

            {/* Construction warning bands */}
            <div
                className="absolute inset-0 pointer-events-none z-0 opacity-15"
                aria-hidden="true"
            >
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            "repeating-linear-gradient(-45deg, #eab308 0px, #eab308 10px, #18181b 10px, #18181b 20px)",
                    }}
                />
            </div>

            {/* Left Section */}
            <div className="relative z-10 flex items-center min-w-0 h-full">
                <div className="flex items-center gap-2 min-w-0">
                    <span
                        className="text-[11px]"
                        aria-hidden="true"
                        title="Work in progress"
                    >
                        🚧
                    </span>

                    <div className="flex flex-col justify-center leading-none min-w-0">
                        <span className="font-mono font-bold text-[8px] text-yellow-500 uppercase tracking-wider">
                            Work in progress
                        </span>

                        <span className="font-mono text-[7px] text-text-muted truncate">
                            WindowBar.tsx
                        </span>
                    </div>
                </div>
            </div>

            {/* Center telemetry */}
            <div
                className={`absolute left-1/2 -translate-x-1/2 pointer-events-none hidden lg:flex items-center space-x-3 text-[9px] font-mono tracking-widest uppercase whitespace-nowrap transition-colors duration-300 ${
                    isDeletionEnabled
                        ? "text-red-200/80"
                        : "text-text-subtle"
                }`}
            >
                <span>
                    {t(
                        "windowBar.developedBy",
                        'DEVELOPED BY AHMED CHTIOUI ALIAS "C-STXRM"'
                    )}
                </span>

                <span
                    className={
                        isDeletionEnabled
                            ? "text-red-400"
                            : "text-border-strong"
                    }
                >
                    •
                </span>

                <span>{t("version.version", "v1.0.0")}</span>
            </div>

            {/* Controls */}
            <div className="relative z-10 flex h-full items-center shrink-0">
                {/* Language selector */}
                <button
                    type="button"
                    onClick={() => void toggleLanguage()}
                    style={
                        { WebkitAppRegion: "no-drag" } as React.CSSProperties
                    }
                    className={`w-10 h-full flex items-center justify-center text-[10px] font-mono font-medium uppercase tracking-widest transition-all duration-150 ${
                        isDeletionEnabled
                            ? "text-red-100 hover:text-white hover:bg-red-700"
                            : "text-text-muted hover:text-text hover:bg-surface-hover"
                    }`}
                    aria-label="Switch language"
                >
                    {currentLang?.startsWith("fr") ? "FR" : "EN"}
                </button>

                <div
                    className={`w-px h-3 mx-0.5 ${
                        isDeletionEnabled
                            ? "bg-red-500"
                            : "bg-border-muted"
                    }`}
                    aria-hidden="true"
                />

                {/* Minimize */}
                <ControlBtn
                    onClick={() => window.windowControls?.minimize()}
                    label="Minimize"
                    isDeletionEnabled={isDeletionEnabled}
                >
                    <line
                        x1="1"
                        y1="5"
                        x2="9"
                        y2="5"
                        stroke="currentColor"
                        strokeWidth="1.2"
                    />
                </ControlBtn>

                {/* Maximize */}
                <ControlBtn
                    onClick={() => window.windowControls?.maximize()}
                    label="Maximize"
                    isDeletionEnabled={isDeletionEnabled}
                >
                    <rect
                        x="1.5"
                        y="1.5"
                        width="7"
                        height="7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                    />
                </ControlBtn>

                {/* Close */}
                <ControlBtn
                    onClick={() => window.windowControls?.close()}
                    label="Close"
                    isDeletionEnabled={isDeletionEnabled}
                    isCloseBtn
                >
                    <path
                        d="M1.5,1.5 L8.5,8.5 M8.5,1.5 L1.5,8.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                    />
                </ControlBtn>
            </div>
        </header>
    );
}