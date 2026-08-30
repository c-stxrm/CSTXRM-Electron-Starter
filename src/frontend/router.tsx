/**
 * @file src/frontend/router.tsx
 * @author c-stxrm
 *
 * @description
 * Application route configuration.
 * Orchestrates layout, administrative overlays, and core view routing.
 *
 * Uses hash-based routing because the application is packaged as an
 * Electron desktop application and may be loaded from a local file:// URL.
 * Browser-based routing would incorrectly interpret the Windows filesystem
 * path (for example C:/...) as the application pathname.
 *
 * New routes are registered in the APP_ROUTES array below.
 */

import React from "react";
import {
    createHashRouter,
    type RouteObject,
} from "react-router-dom";

//root layout & error boundary
import { RootLayout } from "./components/layout/RootLayout";
import  ErrorBoundaryPage from "./components/layout/ErrorBoundaryPage";
// application pages
import Index  from "./pages/Index";
/**
 * Interface defining the minimal requirement for a route entry.
 *
 * Index routes intentionally do not define a path.
 */
interface AppRoute {
    path?: string;
    element: React.ReactNode;
    index?: boolean;
}

/**
 * Configuration registry for application routes.
 *
 * Simply add new route objects to this array to register them.
 */
const APP_ROUTES: AppRoute[] = [
    // Main application
    { index: true, element: <Index /> },
];

/**
 * Creates the RouteObject array consumed by the renderer.
 *
 * The application uses hash-based routing so that React Router operates
 * independently from Electron's local filesystem URL.
 *
 * Example packaged URLs:
 *
 *   file:///C:/.../index.html#/
 *   file:///C:/.../index.html#/actions
 *   file:///C:/.../index.html#/invoices
 */
const getRoutes = (): RouteObject[] => [
    {
        path: "/",
        element: <RootLayout />,
        errorElement: <ErrorBoundaryPage />,
        children: [
            ...APP_ROUTES.map((route) => {
                if (route.index) {
                    return {
                        index: true,
                        element: route.element,
                    };
                }

                return {
                    path: route.path,
                    element: route.element,
                };
            }),

            // Unknown application route
            {
                path: "*",
                element: <ErrorBoundaryPage />,
            },
        ],
    },
];

/**
 * Hash routing is intentional for the Electron production build.
 *
 * createBrowserRouter() is unsuitable here because Electron loads the
 * renderer from a file:// URL. BrowserRouter can therefore interpret
 * the Windows filesystem path as location.pathname, resulting in values
 * such as "C:" being treated as an application route.
 */
const router = createHashRouter(getRoutes());

export default router;