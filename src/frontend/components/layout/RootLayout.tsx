/**
 * @file src/frontend/components/layout/RootLayout.tsx
 * @author cstxrm
 * @description Global layout orchestrator. Integrates the WindowBar, TopBar, and main content routing.
 */

import React from "react";
import { Outlet } from "react-router-dom";
import WindowBar from "./WindowBar";
import TopBar from "./TopBar";

export function RootLayout(): React.JSX.Element {
	return (
		<div className="flex h-screen min-h-0 flex-col overflow-hidden">
			<div className="shrink-0">
				<WindowBar />
			</div>

			<div className="shrink-0">
				<TopBar />
			</div>

			<main className="min-h-0 flex-1 overflow-hidden">
				<Outlet />
			</main>
		</div>
	);
}