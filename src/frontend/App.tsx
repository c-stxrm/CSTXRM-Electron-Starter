/**
 * @file src/frontend/App.tsx
 * @author cstxrm
 *
 * @description
 * Root React application component and frontend composition root.
 *
 * ============================================================================
 * 🚧 FRONTEND DEVELOPMENT PLAYBOOK
 * ============================================================================
 *
 * Welcome, developer. 👋
 *
 * You are standing at the entry point of the entire frontend application.
 * Keep this file boring. Seriously.
 *
 * App.tsx is responsible for composing the application's global providers
 * and router. It is NOT a place for page logic, business logic, UI modules,
 * or feature-specific state.
 *
 * Follow the structure below when extending the frontend.
 *
 * ---------------------------------------------------------------------------
 * ^^ — START HERE
 * ---------------------------------------------------------------------------
 *
 * ^^^ src/frontend/App.tsx
 *     Entry point and composition root for the entire frontend application.
 *
 * ^^^ src/frontend/router.tsx
 *     Root router. Defines the application's page and layout routing tree.
 *
 * ^^^ src/frontend/pages/
 *     Page-level modules.
 *
 *     Each routed page owns its page composition and page-specific behavior.
 *     Pages should not become global component dumping grounds.
 *
 * ---------------------------------------------------------------------------
 * ?? — SHARED / STRUCTURAL CODE
 * ---------------------------------------------------------------------------
 *
 * ?? src/frontend/components/
 *     Shared React components.
 *
 *     ?? src/frontend/components/ui/<page_name>/
 *         UI components used by a specific page.
 *
 *         Each page is its own authority.
 *         A page may organize its components however it wishes beneath
 *         its own UI namespace.
 *
 *     ?? src/frontend/components/layout/
 *         Global application layout components.
 *
 *         Typical contents:
 *         - WindowBar
 *         - TopBar
 *         - Menus
 *         - Global notification/toast UI
 *         - Other application-shell components
 *
 *     ?? src/frontend/components/i18n/
 *         Internationalization integration and locale resources.
 *
 * ---------------------------------------------------------------------------
 * !— GLOBAL / SENSITIVE INFRASTRUCTURE
 * ---------------------------------------------------------------------------
 *
 * !! src/frontend/providers/
 *     Application-wide React providers and shared state infrastructure.
 *
 *     Providers belong here when state or behavior must cross page/component
 *     boundaries.
 *
 *     Potential responsibilities include:
 *
 *     - Notification provider
 *     - Inter-component refresh/signalling provider
 *     - Deletion guard provider
 *
 *     The deletion guard is intentionally global because sensitive operations
 *     may originate from multiple independent pages/components.
 *
 *     Current deletion guard contract:
 *         boolean state
 *         -> later controlled by the "suppr" key
 *         -> used to protect sensitive destructive operations
 *
 * !! src/frontend/components/layout/
 *     Also contains global guard components that participate in the
 *     application shell, such as:
 *
 *     - Activation guard
 *     - Code/PIN guard
 *
 * ---------------------------------------------------------------------------
 * ARCHITECTURAL RULES
 * ---------------------------------------------------------------------------
 *
 * 1. Keep App.tsx as the composition root.
 *
 * 2. Put routing decisions in router.tsx.
 *
 * 3. Put routed page composition in pages/.
 *
 * 4. Put page-specific UI in components/ui/<page_name>/.
 *
 * 5. Put reusable application-shell UI in components/layout/.
 *
 * 6. Put cross-cutting state and behavior in providers/.
 *
 * 7. Do not introduce a provider merely to avoid passing a prop.
 *    Global state has a maintenance cost. Earn it.
 *
 * 8. Do not move page-specific logic into global infrastructure.
 *    A component being reusable does not automatically make its state global.
 *
 * 9. Pages are authorities over their own internal UI organization.
 *    Do not create artificial global abstractions just to make directories
 *    look symmetrical.
 *
 * 10. Keep security/sensitivity boundaries obvious.
 *     Guards, activation state, PIN protection, and destructive-operation
 *     protection belong in clearly identifiable infrastructure.
 *
 * 11. Prefer boring composition over clever composition.
 *     The frontend should remain easy to navigate for the next developer
 *     who has to debug it at 2 AM.
 *
 * ============================================================================
 */

import React from "react";
import { RouterProvider } from "react-router-dom";

import "./components/i18n";
import router from "./router";

import { DeletionGuardProvider } from "./providers/DeletionGuardProvider";

/**
 * Root application component.
 *
 * This is the frontend composition root. Global providers should be composed
 * here only when their scope genuinely covers the complete application.
 *
 * Routing remains delegated to the root router.
 */
export function RootApp(): React.JSX.Element {
    return (
        <React.StrictMode>
            <DeletionGuardProvider>
                <RouterProvider router={router} />
            </DeletionGuardProvider>
        </React.StrictMode>
    );
}
/**
 * PLAYBOOK FOR FUTURE DEVELOPMENT
 *
 * ^src/frontend/App.tsx is entrypoint for the entire frontend application.
 * ^src/frontend/router.tsx is the root router for all pages.
 * ^src/frontend/pages/ is the directory of all PAGE shell modules.
 * ^src/frontend/providers/ is the directory of all PROVIDER modules.
 *      use state and all:
 *          ?? notification provider thing
 *          ?? inter-component refresh provider
 *          ?? delete guard provider
 *             (a boolean, later flipped by "suppr" key)
 *             that provides protection for sensitive operations
 * ^src/frontend/components/ is the directory of all COMPONENT modules.
 *      ?? components/ui/(page_name)/*
 *         is the directory of all UI components used inside pages.
 *         ! each page is its own authority and can organize its
 *           components however it wishes under there.
 *      ?? components/layout/ is the directory of global layout components.
 *         * windowbar
 *         * topbar
 *         * menu
 *         * notification toast (coupled to its provider)
 *         !! activation guard component
 *         !! code PIN guard component
 * ^src/frontend/components/i18n is where all i18n files are stored.
 */