/* eslint-disable @typescript-eslint/no-inferrable-types */

/**
 * @file src/frontend/components/layout/UserMenu.tsx
 * @author c-stxrm
 *
 * @description
 * Development placeholder for the application user menu.
 *
 * This component intentionally preserves the existing interaction model:
 * - Click toggles the menu.
 * - Shift toggles the menu globally.
 * - Delete toggles the deletion guard globally.
 * - ArrowUp / ArrowDown navigate menu items.
 * - Enter activates the focused item.
 * - Escape closes the menu.
 * - Clicking outside closes the menu.
 *
 * The menu is currently stockified for development and does not perform
 * application navigation. Menu entries are represented as declarative
 * section / route placeholders.
 */

import React, {
    useState,
    useRef,
    useEffect,
} from "react";

import {
    useTranslation,
} from "react-i18next";

import {
    useDeletionGuard,
} from "../../providers/DeletionGuardProvider";

type MenuItemVariant =
    | "default"
    | "destructive";

interface KeyboardManagedItem {
    id: string;
    type: "button";
    label: string;
    onClick?: () => void;
}

export default function UserMenu(): React.JSX.Element {
    const [
        open,
        setOpen,
    ] = useState<boolean>(
        false,
    );

    const [
        focusIndex,
        setFocusIndex,
    ] = useState<number>(
        -1,
    );

    const menuRef =
        useRef<HTMLDivElement>(
            null,
        );

    const itemsContainerRef =
        useRef<HTMLDivElement>(
            null,
        );

    const { t } =
        useTranslation();

    const {
        isDeletionEnabled,
        toggleDeletion,
        countdown,
    } = useDeletionGuard();

    /**
     * Keyboard order:
     *
     *     0 -> Section 1 / Route 1
     *     1 -> Section 1 / Route 2
     *     2 -> Section 2 / Route 1
     *     3 -> Section 3 / Route 1
     *
     * All entries are intentionally non-navigational placeholders.
     */
    const accessibleItems: KeyboardManagedItem[] = [
        {
            id: "section1-route1",
            type: "button",
            label: "Section 1 / Route 1",
        },
        {
            id: "section1-route2",
            type: "button",
            label: "Section 1 / Route 2",
        },
        {
            id: "section2-route1",
            type: "button",
            label: "Section 2 / Route 1",
        },
        {
            id: "section3-route1",
            type: "button",
            label: "Section 3 / Route 1",
            onClick: toggleDeletion,
        },
    ];

    useEffect(() => {
        if (!open) {
            setFocusIndex(
                -1,
            );

            return;
        }

        itemsContainerRef.current?.focus();
    }, [
        open,
    ]);

    useEffect(() => {
        if (
            focusIndex >= 0 &&
            itemsContainerRef.current
        ) {
            const focusableNodes =
                itemsContainerRef.current.querySelectorAll<
                    HTMLButtonElement
                >(
                    '[data-menu-item="true"]',
                );

            if (
                focusableNodes[focusIndex]
            ) {
                focusableNodes[
                    focusIndex
                ].focus();
            }
        }
    }, [
        focusIndex,
    ]);

    useEffect(() => {
        function handleClickOutside(
            event: MouseEvent,
        ): void {
            if (
                menuRef.current &&
                !menuRef.current.contains(
                    event.target as Node,
                )
            ) {
                setOpen(
                    false,
                );
            }
        }

        document.addEventListener(
            "mousedown",
            handleClickOutside,
        );

        return () =>
            document.removeEventListener(
                "mousedown",
                handleClickOutside,
            );
    }, []);

    useEffect(() => {
        function handleKeyDown(
            event: KeyboardEvent,
        ): void {
            const target =
                event.target as HTMLElement;

            if (
                target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.isContentEditable
            ) {
                return;
            }

            if (
                event.key === "Shift"
            ) {
                event.preventDefault();

                setOpen(
                    (prev) => !prev,
                );

                return;
            }

            if (
                event.key === "Delete" ||
                event.key === "Del"
            ) {
                event.preventDefault();

                toggleDeletion();
            }
        }

        window.addEventListener(
            "keydown",
            handleKeyDown,
        );

        return () =>
            window.removeEventListener(
                "keydown",
                handleKeyDown,
            );
    }, [
        toggleDeletion,
    ]);

    const handleMenuContainerKeyDown = (
        event: React.KeyboardEvent<HTMLDivElement>,
    ): void => {
        if (!open) {
            return;
        }

        if (
            event.key === "ArrowDown"
        ) {
            event.preventDefault();

            setFocusIndex(
                (prev) =>
                    (
                        prev + 1
                    ) %
                    accessibleItems.length,
            );

            return;
        }

        if (
            event.key === "ArrowUp"
        ) {
            event.preventDefault();

            setFocusIndex(
                (prev) =>
                    (
                        prev -
                        1 +
                        accessibleItems.length
                    ) %
                    accessibleItems.length,
            );

            return;
        }

        if (
            event.key === "Escape"
        ) {
            event.preventDefault();

            setOpen(
                false,
            );

            return;
        }

        if (
            event.key === "Enter" &&
            focusIndex >= 0
        ) {
            event.preventDefault();

            const currentItem =
                accessibleItems[
                    focusIndex
                ];

            if (
                currentItem.onClick
            ) {
                currentItem.onClick();
            }
        }
    };

    const renderItem = (
        label: string,
        iconPath: string,
        index: number,
        variant: MenuItemVariant = "default",
        shortcut: string = "",
    ): React.JSX.Element => {
        const isDestructive =
            variant === "destructive";

        const isFocused =
            focusIndex === index;

        return (
            <button
                type="button"
                onClick={() => {
                    const item =
                        accessibleItems[index];

                    item.onClick?.();
                }}
                data-menu-item="true"
                tabIndex={
                    open
                        ? 0
                        : -1
                }
                className={`
                    w-full
                    flex
                    items-center
                    justify-between
                    px-2.5
                    py-1.5
                    text-xs
                    font-medium
                    rounded
                    transition-all
                    group
                    outline-none
                    cursor-pointer
                    ${
                        isFocused
                            ? isDestructive
                                ? "bg-danger-soft text-danger"
                                : "bg-surface-hover text-text"
                            : isDestructive
                                ? "text-danger hover:bg-danger-soft"
                                : "text-text-muted hover:text-text hover:bg-surface-hover"
                    }
                `}
            >
                <div className="
                    flex
                    items-center
                    gap-2.5
                ">
                    <svg
                        className={`
                            w-3.5
                            h-3.5
                            transition-colors
                            ${
                                isDestructive
                                    ? "text-danger group-hover:text-danger"
                                    : "text-text-subtle group-hover:text-text-muted"
                            }
                            ${
                                isFocused &&
                                isDestructive
                                    ? "text-danger"
                                    : ""
                            }
                            ${
                                isFocused &&
                                !isDestructive
                                    ? "text-text-muted"
                                    : ""
                            }
                        `}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="square"
                            d={iconPath}
                        />
                    </svg>

                    <span>
                        {label}
                    </span>
                </div>

                {shortcut && (
                    <span className={`
                        text-[9px]
                        font-mono
                        tracking-normal
                        transition-colors
                        pl-2
                        ${
                            isFocused
                                ? "text-text-muted"
                                : "text-text-subtle group-hover:text-text-muted"
                        }
                    `}>
                        {shortcut}
                    </span>
                )}
            </button>
        );
    };

    return (
        <div
            className="
                h-full
                flex
                items-center
                relative
            "
            ref={menuRef}
        >
            <button
                type="button"
                onClick={() => {
                    setOpen(
                        (prev) => !prev,
                    );
                }}
                aria-expanded={open}
                className={`
                    h-full
                    px-3
                    flex
                    items-center
                    gap-2
                    transition-all
                    duration-150
                    outline-none
                    ${
                        open
                            ? "bg-surface-hover text-text"
                            : "text-text-muted hover:bg-surface-hover hover:text-text"
                    }
                `}
            >
                <div className="
                    relative
                    w-4
                    h-4
                    bg-text
                    rounded-sm
                    flex
                    items-center
                    justify-center
                    shadow-sm
                ">
                    <span className="
                        text-[9px]
                        font-black
                        font-mono
                        text-text-inverse
                    ">
                        X
                    </span>

                    <span
                        className={`
                            absolute
                            -bottom-0.5
                            -right-0.5
                            w-1.5
                            h-1.5
                            rounded-full
                            border
                            border-surface
                            transition-colors
                            duration-300
                            ${
                                isDeletionEnabled
                                    ? "bg-danger animate-pulse"
                                    : "bg-success"
                            }
                        `}
                    />
                </div>

                <span className="
                    text-xs
                    font-semibold
                    tracking-wide
                    font-mono
                    hidden
                    md:inline
                ">
                    Local_Sys\
                </span>

                <svg
                    className={`
                        w-3
                        h-3
                        text-text-subtle
                        transition-transform
                        duration-200
                        ${
                            open
                                ? "rotate-180 text-text-muted"
                                : ""
                        }
                    `}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                >
                    <path
                        d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                        strokeLinecap="square"
                    />
                </svg>
            </button>

            <div
                className="
                    absolute
                    right-0
                    top-[calc(100%+8px)]
                    w-56
                    z-50
                    flex
                    flex-col
                    gap-3
                    pointer-events-none
                "
                onKeyDown={
                    handleMenuContainerKeyDown
                }
            >
                {open && (
                    <div
                        ref={itemsContainerRef}
                        tabIndex={0}
                        className="
                            w-full
                            bg-surface
                            border
                            border-border
                            shadow-lg
                            p-1.5
                            rounded
                            pointer-events-auto
                            animate-in
                            fade-in
                            slide-in-from-top-1
                            duration-100
                            origin-top
                            outline-none
                        "
                    >
                        {/* ============================================================
                            🚧 USER MENU WORK AREA

                            Edit:
                            src/frontend/components/layout/UserMenu.tsx

                            Stack:
                            React + TypeScript + Tailwind CSS

                            ============================================================ */}

                        {/* Construction warning bands */}
                        <div
                            className="
                                absolute
                                inset-0
                                pointer-events-none
                                z-0
                                opacity-15
                                rounded
                                overflow-hidden
                            "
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

                        {/* Construction header */}
                        <div className="
                            relative
                            z-10
                            px-2.5
                            py-2
                            mb-1
                            bg-surface
                            border
                            border-yellow-500/30
                            rounded
                            flex
                            items-center
                            justify-between
                            gap-2
                        ">
                            <div className="
                                flex
                                items-center
                                gap-2
                                min-w-0
                            ">
                                <span
                                    className="text-sm"
                                    aria-hidden="true"
                                    title="Work in progress"
                                >
                                    🚧
                                </span>

                                <div className="
                                    flex
                                    flex-col
                                    leading-none
                                    min-w-0
                                ">
                                    <span className="
                                        font-mono
                                        font-bold
                                        text-[9px]
                                        text-yellow-500
                                        uppercase
                                        tracking-wider
                                    ">
                                        Work in progress
                                    </span>

                                    <span className="
                                        font-mono
                                        text-[8px]
                                        text-text-muted
                                        truncate
                                    ">
                                        UserMenu.tsx
                                    </span>
                                </div>
                            </div>

                            <span
                                className="
                                    text-yellow-500
                                    text-[11px]
                                    shrink-0
                                "
                                aria-hidden="true"
                            >
                                ⚠
                            </span>
                        </div>

                        {/* Environment */}
                        <div className="
                            relative
                            z-10
                            px-2.5
                            py-1.5
                            mb-1
                            bg-surface-muted
                            rounded
                            border
                            border-border-muted
                            flex
                            items-center
                            justify-between
                        ">
                            <span className="
                                text-[9px]
                                font-mono
                                uppercase
                                tracking-wider
                                text-text-subtle
                            ">
                                {t(
                                    "userMenu.environment",
                                    "Environment",
                                )}
                            </span>

                            <span className="
                                text-[9px]
                                font-mono
                                bg-surface-active
                                px-1
                                py-0.5
                                rounded
                                text-text-muted
                                font-bold
                            ">
                                HOST_LOCAL\
                            </span>
                        </div>

                        {/* Section 1 */}
                        <div className="
                            relative
                            z-10
                            space-y-px
                        ">
                            {renderItem(
                                "Section 1 / Route 1",
                                "M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 3.75v3.75m-16.5-3.75v3.75",
                                0,
                                "default",
                                "⌥1",
                            )}

                            {renderItem(
                                "Section 1 / Route 2",
                                "M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5h10.5a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0017.25 4.5H6.75A2.25 2.25 0 004.5 6.75v10.5A2.25 2.25 0 006.75 19.5z",
                                1,
                            )}
                        </div>

                        <div className="
                            relative
                            z-10
                            my-1
                            border-t
                            border-border-muted
                        " />

                        {/* Section 2 */}
                        <div className="
                            relative
                            z-10
                            space-y-px
                        ">
                            {renderItem(
                                "Section 2 / Route 1",
                                "M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0m-9 5.25h.008v.008H12v-.008z",
                                2,
                            )}
                        </div>

                        <div className="
                            relative
                            z-10
                            my-1
                            border-t
                            border-border-muted
                        " />

                        {/* Section 3 / Deletion */}
                        <div className="
                            relative
                            z-10
                            space-y-px
                        ">
                            <button
                                type="button"
                                onClick={
                                    toggleDeletion
                                }
                                data-menu-item="true"
                                tabIndex={
                                    open
                                        ? 0
                                        : -1
                                }
                                className={`
                                    w-full
                                    flex
                                    items-center
                                    justify-between
                                    px-2.5
                                    py-1.5
                                    text-xs
                                    font-medium
                                    rounded
                                    transition-all
                                    group
                                    cursor-pointer
                                    outline-none
                                    ${
                                        focusIndex === 3
                                            ? "bg-danger-soft text-danger"
                                            : isDeletionEnabled
                                                ? "bg-danger-soft text-danger"
                                                : "text-danger hover:bg-danger-soft"
                                    }
                                `}
                            >
                                <div className="
                                    flex
                                    items-center
                                    gap-2.5
                                ">
                                    <svg
                                        className={`
                                            w-3.5
                                            h-3.5
                                            transition-colors
                                            ${
                                                focusIndex === 3 ||
                                                isDeletionEnabled
                                                    ? "text-danger animate-pulse"
                                                    : "text-danger"
                                            }
                                        `}
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="square"
                                            d="M14.74 9l-.34 9m-4.72 0l-.34-9m9.96-3.204l-1.359 13.52a2.25 2.25 0 01-2.247 2.118H8.822a2.25 2.25 0 01-2.247-2.118L5.22 5.796m14.03 0A5.022 5.022 0 0013.34 3h-2.68c-1.95 0-3.693 1.185-4.32 3M18.8 5.796c.026-.5.034-1.006.024-1.512M5.22 5.796c-.026-.5-.034-1.006-.024-1.512"
                                        />
                                    </svg>

                                    <span>
                                        Section 3 / Route 1
                                    </span>
                                </div>

                                <div className="
                                    flex
                                    items-center
                                    gap-2
                                ">
                                    <span className="
                                        text-[8px]
                                        font-mono
                                        bg-surface-muted
                                        text-text-subtle
                                        border
                                        border-border
                                        px-1
                                        rounded
                                        uppercase
                                        tracking-wide
                                        group-hover:bg-surface-active
                                        transition-colors
                                    ">
                                        SUPPR
                                    </span>

                                    <div
                                        className={`
                                            w-7
                                            h-4
                                            flex
                                            items-center
                                            rounded-full
                                            p-0.5
                                            transition-all
                                            duration-200
                                            ${
                                                isDeletionEnabled
                                                    ? "bg-danger"
                                                    : "bg-border-strong"
                                            }
                                        `}
                                    >
                                        <div
                                            className={`
                                                bg-surface
                                                w-3
                                                h-3
                                                rounded-full
                                                shadow-sm
                                                transform
                                                transition-all
                                                duration-200
                                                ${
                                                    isDeletionEnabled
                                                        ? "translate-x-3"
                                                        : "translate-x-0"
                                                }
                                            `}
                                        />
                                    </div>
                                </div>
                            </button>
                        </div>
                    </div>
                )}

                {isDeletionEnabled && (
                    <div className="
                        w-full
                        bg-danger
                        border
                        border-danger
                        p-2.5
                        rounded
                        shadow-lg
                        text-white
                        flex
                        flex-col
                        gap-2
                        pointer-events-auto
                        transition-all
                        duration-200
                        ease-in-out
                        animate-in
                        fade-in
                        slide-in-from-top-2
                    ">
                        <div className="
                            flex
                            items-center
                            justify-between
                            font-mono
                            text-[10px]
                        ">
                            <span className="
                                tracking-wider
                                font-bold
                                opacity-90
                                animate-pulse
                            ">
                                {t(
                                    "userMenu.purgeCountdown",
                                    "⚠️ PURGE COUNTDOWN",
                                )}
                            </span>

                            <span className="
                                font-bold
                                bg-black/30
                                px-2
                                py-0.5
                                rounded
                                text-xs
                                tabular-nums
                                text-white
                                border
                                border-white/20
                            ">
                                {countdown}s
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation();
                                toggleDeletion();
                            }}
                            className="
                                w-full
                                py-1.5
                                text-center
                                font-mono
                                text-[10px]
                                font-bold
                                uppercase
                                tracking-wider
                                bg-surface
                                text-danger
                                rounded
                                shadow-sm
                                hover:bg-surface-hover
                                active:bg-surface-active
                                transition-colors
                                cursor-pointer
                                select-none
                            "
                        >
                            {t(
                                "userMenu.stopNow",
                                "STOP NOW",
                            )}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

