/**
 * @file src/main.ts
 * @author cstxrm
 *
 * @description
 * Electron main process entry point.
 *
 * Responsibilities:
 *
 * - Window lifecycle management.
 * - Native window controls IPC.
 * - Automatic backend service registry loading.
 * - Generic IPC dispatcher for backend services.
 *
 * Service discovery assumption:
 *
 * Every backend service MUST live under:
 *
 * src/backend/services/<ServiceName>/entrypoint.ts
 *
 * Example:
 *
 * src/backend/services/UserService/entrypoint.ts
 *
 * The entrypoint file MUST export a default object:
 *
 * export default {
 *     createUser,
 *     deleteUser,
 * };
 *
 * Service discovery is handled by:
 *
 * src/backend/services/index.ts
 *
 * using Vite import.meta.glob().
 *
 * This means:
 *
 * - No filesystem scanning at runtime.
 * - No dependency on .vite/build folder structure.
 * - Adding a service only requires creating the service folder.
 *
 * The frontend API is generated automatically:
 *
 * window.api.UserService.createUser(...)
 *
 * No manual IPC registration is required when adding services.
 */
//!! database bootstrap call source
import { initDatabase, closeDatabase } from "./backend/database/database";
import { initObjectStore } from "./backend/store/store";
import {
    app,
    BrowserWindow,	
    ipcMain,
} from "electron";

import path from "node:path";

import started from "electron-squirrel-startup";

import {
    services,
} from "./backend/services";



// =============================================================================
// SQUIRREL STARTUP HANDLER
// =============================================================================

/**
 * Prevents duplicate execution during
 * Windows installer lifecycle events.
 */
if (started) {
    app.quit();
}


// =============================================================================
// SERVICE IPC BRIDGE
// =============================================================================

/**
 * Exposes available backend service names
 * and their public methods to preload.
 *
 * Example response:
 *
 * {
 *     ExempleService: [
 *         "helloWorld",
 *         "addOnePlusOne"
 *     ]
 * }
 *
 * The renderer never receives the implementation.
 * Only the callable surface is exposed.
 */
ipcMain.handle(
    "__services__",
    async () => {

        const serviceMap: Record<
            string,
            string[]
        > = {};


        for (
            const [
                serviceName,
                service,
            ] of Object.entries(services)
        ) {

            serviceMap[serviceName] =
                Object.keys(service);
        }


        return serviceMap;
    }
);


/**
 * Generic backend service dispatcher.
 *
 * All frontend calls:
 *
 * window.api.<Service>.<method>()
 *
 * eventually reach here.
 *
 * Example:
 *
 * ipcRenderer.invoke(
 *     "__service__",
 *     "ExempleService",
 *     "helloWorld",
 *     []
 * )
 */
ipcMain.handle(
    "__service__",
    async (
        _event,
        serviceName: string,
        methodName: string,
        args: unknown[],
    ) => {

        const service =
            services[serviceName];


        if (!service) {
            throw new Error(
                `Unknown service: ${serviceName}`
            );
        }


        const method =
            service[methodName];


        if (typeof method !== "function") {
            throw new Error(
                `Unknown method: ${serviceName}.${methodName}`
            );
        }


        return await method(...args);
    }
);


// =============================================================================
// WINDOW MANAGEMENT
// =============================================================================

let mainWindow: BrowserWindow | null = null;


/**
 * Creates the main Electron window.
 *
 * Renderer communication is isolated through:
 *
 * src/preload.ts
 */
const createWindow = (): void => {

    mainWindow = new BrowserWindow({

        width: 1200,

        height: 800,

        frame: false,

        titleBarStyle: "hidden",

        show: false,


        webPreferences: {

            preload: path.join(
                __dirname,
                "preload.js"
            ),

        },

    });


    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {

        mainWindow.loadURL(
            MAIN_WINDOW_VITE_DEV_SERVER_URL
        );

    } else {

        mainWindow.loadFile(
            path.join(
                __dirname,
                `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`
            )
        );

    }


    mainWindow.once(
        "ready-to-show",
        () => mainWindow?.show()
    );
};


// =============================================================================
// WINDOW CONTROL IPC
// =============================================================================

ipcMain.on(
    "window-minimize",
    () => mainWindow?.minimize()
);


ipcMain.on(
    "window-maximize",
    () => {

        if (!mainWindow) return;


        mainWindow.isMaximized()
            ? mainWindow.restore()
            : mainWindow.maximize();

    }
);


ipcMain.on(
    "window-close",
    () => mainWindow?.close()
);


// =============================================================================
// APPLICATION LIFECYCLE
// =============================================================================

app.on(
    "ready",
    () => {
        initDatabase(); // !! db first
		initObjectStore(); // object store relies on it
        createWindow();

    }
);


app.on(
    "window-all-closed",
    () => {
		closeDatabase();
        if (process.platform !== "darwin") {
            app.quit();
        }

    }
);


app.on(
    "activate",
    () => {

        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }

    }
);