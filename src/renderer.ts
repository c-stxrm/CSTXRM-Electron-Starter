/**
 * @file src/renderer.ts
 * @description Electron renderer process. Pure TS.
 * Explicitly separates mounting from the splash screen removal.
 */

import React from "react";
import ReactDOM from "react-dom/client";

import { RootApp } from "./frontend/App";

import "./index.css";

// 1. Identify the two distinct DOM nodes
const splashScreen =
    document.getElementById("splash-screen");

const appMount =
    document.getElementById("app-mount");

if (!appMount) {
    throw new Error(
        "Application mount '#app-mount' was not found."
    );
}


// 2. Initialize React Root
const root =
    ReactDOM.createRoot(appMount);


// 3. Render the complete application.
//
// RootApp owns the complete frontend hierarchy:
//
// RootApp
//   └── StrictMode
//        └── ActivationGuard
//             └── NotificationProvider
//                  └── DeletionGuardProvider
//                       ├── NotificationToastStack
//                       └── RouterProvider
//
// renderer.ts deliberately knows nothing about individual providers,
// guards, routes, or application components.
root.render(
    React.createElement(
        RootApp
    )
);


// 4. Teardown Splash Screen
//
// We wait for the next tick to ensure React has flushed the first render.
setTimeout(() => {

    if (splashScreen) {

        splashScreen.style.opacity = "0";
        splashScreen.style.transition =
            "opacity 0.3s ease";

        // Remove from DOM entirely after animation.
        setTimeout(() => {
            splashScreen.remove();
        }, 300);
    }

}, 500); // 500ms grace period for app to mount