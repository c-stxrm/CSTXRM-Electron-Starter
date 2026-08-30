/**
 * Electron Forge build & packaging configuration.
 *
 * Defines: packager options (asar handling, extra resources), a post-copy
 * packaging hook that manually copies three native node modules into the
 * packaged app, the list of platform-specific installer "makers", and the
 * Vite + Electron Fuses plugins used at build time.
 */

import fs from 'fs';
import path from 'path';
import type { ForgeConfig } from '@electron-forge/shared-types';
//* Maker imports — each Maker class produces one installer/archive format for one or more target platforms.
import { MakerSquirrel } from '@electron-forge/maker-squirrel'; //* Windows installer (.exe via Squirrel.Windows)
import { MakerZIP } from '@electron-forge/maker-zip'; //* Plain .zip archive of the packaged app
import { MakerDeb } from '@electron-forge/maker-deb'; //* Debian/.deb package (Linux)
import { MakerRpm } from '@electron-forge/maker-rpm'; //* RedHat/.rpm package (Linux)
import { VitePlugin } from '@electron-forge/plugin-vite'; //* Runs Vite to build main/preload/renderer bundles as part of the Forge pipeline
import { FusesPlugin } from '@electron-forge/plugin-fuses'; //* Burns Electron "fuses" (compile-time security flags) into the packaged binary
import { FuseV1Options, FuseVersion } from '@electron/fuses'; //* Enum of available fuse flags + fuse schema version selector

/**
 * Root Forge configuration object, consumed by `@electron-forge/cli` at
 * `package` / `make` time.
 */
const config: ForgeConfig = {
  packagerConfig: {
    asar: {
      //* Modules listed below are excluded from asar compression and left as real files on disk inside `app.asar.unpacked`.
      //* Node's native addon loader (`process.dlopen`) requires a real filesystem path — it cannot load a `.node` binary from inside an asar archive.
      unpack: '**/node_modules/{better-sqlite3,bindings,file-uri-to-path}/**/*',
    },
    //!! Original file used a literal tab character here (inconsistent with the 2-space indentation used everywhere else) — normalized to 2 spaces. No functional change.
    //* Copies `src/backend/schema.sql` into the packaged app's `resources/` directory (accessible at runtime via `process.resourcesPath`, outside the asar archive).
    extraResource: [
		'./src/backend/database/schema.sql',
		'./src/security/public.key', // !! public key used to verify activation
		'./src/security/checker.exe' // !! binary that checks activation
	],
  },

  // ?? Empty object — accepts electron-rebuild's default behavior (rebuild native modules against the packaged Electron's ABI). No overrides are set here.
  rebuildConfig: {},

  hooks: {
    /**
     * Forge lifecycle hook: runs after Forge copies the app's files into the
     * staging build directory (`buildPath`), before that directory is placed
     * into the asar archive.
     *
     * Manually re-copies three specific packages from the project's root
     * `node_modules` into the staged app's `node_modules`, in addition to
     * whatever Forge's own dependency-pruning/copy step already includes.
     *
     * @param _forgeConfig - Full resolved Forge config (unused).
     * @param buildPath - Absolute path to the staging directory for this platform/arch build.
     */
    packageAfterCopy: async (_forgeConfig, buildPath) => {
      //!! Same three module names as `packagerConfig.asar.unpack` above — duplicated here as a separate literal string list instead of being derived from one shared source.
      const modulesToCopy = ['better-sqlite3', 'bindings', 'file-uri-to-path'];
      const srcNodeModules = path.join(__dirname, 'node_modules'); //* Source: this project's own node_modules (build machine)
      const destNodeModules = path.join(buildPath, 'node_modules'); //* Destination: node_modules inside the app's staging directory

      fs.mkdirSync(destNodeModules, { recursive: true }); // ?? Runs unconditionally even if destNodeModules already exists from Forge's own copy step — `recursive: true` makes this a no-op in that case rather than throwing.

      for (const mod of modulesToCopy) {
        const src = path.join(srcNodeModules, mod);
        const dest = path.join(destNodeModules, mod);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true }); //!! Overwrites `dest` if it already exists (fs.cpSync's default behavior is to overwrite files, not skip them).
          console.log(`[hook] copied ${mod} -> ${dest}`);
        } else {
          console.warn(`[hook] WARNING: ${mod} not found at ${src}`); //!! Non-fatal — a missing source module only logs a warning here and does not fail the build/packaging step.
        }
      }
    },
  },

  //* Installer/archive outputs produced by `electron-forge make`.
  makers: [
    new MakerSquirrel({}), // ?? Empty options object — uses MakerSquirrel defaults (app name/icon/etc. pulled from packagerConfig / package.json). Targets win32 only.
    new MakerZIP({}, ['darwin']), //* Second argument restricts this maker to the `darwin` (macOS) platform only.
    new MakerRpm({}), // ?? Empty options object — uses MakerRpm defaults. Targets linux only.
    new MakerDeb({}), // ?? Empty options object — uses MakerDeb defaults. Targets linux only.
    //!! As written: macOS produces only a .zip (no MakerDMG present → no .dmg), Windows produces only a Squirrel installer (no .zip on win32), Linux produces only .deb/.rpm (no .zip on linux).
  ],

  plugins: [
    new VitePlugin({
      build: [
        {
          entry: 'src/main.ts', //* Electron main process entry point
          config: 'vite.main.config.ts', //* Vite config used to build the main process bundle
          target: 'main',
        },
        {
          entry: 'src/preload.ts', //* Preload script entry point (runs in renderer context with Node access before web content loads)
          config: 'vite.preload.config.ts', //* Vite config used to build the preload bundle
          target: 'preload',
        },
      ],
      renderer: [
        {
          name: 'main_window', //* Identifier for this renderer target, referenced elsewhere (e.g. `MAIN_WINDOW_VITE_...` env vars injected by this plugin)
          config: 'vite.renderer.config.mts', //* Vite config used to build this renderer's bundle
        },
      ],
    }),
    new FusesPlugin({
      version: FuseVersion.V1, //* Selects the v1 fuse schema/format
      [FuseV1Options.RunAsNode]: false, //!! Disables launching the packaged Electron binary as a plain Node.js process (blocks the `ELECTRON_RUN_AS_NODE` env var escape hatch).
      [FuseV1Options.EnableCookieEncryption]: true, //* Encrypts cookies stored by the app on disk.
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false, //!! Disables the `NODE_OPTIONS` environment variable for the packaged app (blocks injecting arbitrary Node CLI flags at launch).
      [FuseV1Options.EnableNodeCliInspectArguments]: false, //!! Disables `--inspect` / `--inspect-brk` / `--remote-debugging-port` style CLI flags on the packaged app (blocks attaching a debugger to a shipped build).
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true, //* Validates the app's asar archive against an integrity hash embedded in the binary at build time; packaged app refuses to run a modified asar.
      [FuseV1Options.OnlyLoadAppFromAsar]: true, //* Restricts app loading to the asar archive only — disables the fallback that would otherwise let Electron load an unpacked `app`/`default_app` directory instead.
    }),
  ],
};

export default config;