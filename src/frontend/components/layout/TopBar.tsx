/**
 * @file src/frontend/components/layout/TopBar.tsx
 * @author c-stxrm
 * @description Application top bar placeholder.
 */

import React from 'react';

import UserMenu from './UserMenu';

/**
 * Application top bar.
 */
export default function TopBar(): React.JSX.Element {
	return (
		<>
			<header className="h-11 bg-surface border-b border-border/80 flex items-center justify-between px-3 select-none relative z-50 text-xs overflow-visible">

				{/* ================================================================
                    🚧 TOPBAR WORK AREA
                    Edit: src/frontend/components/layout/TopBar.tsx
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
								'repeating-linear-gradient(-45deg, #eab308 0px, #eab308 10px, #18181b 10px, #18181b 20px)',
						}}
					/>
				</div>

				{/* Left Section */}
				<div className="relative z-10 flex items-center min-w-0">
					<div className="flex items-center gap-2">
						<span
							className="text-base"
							aria-hidden="true"
							title="Work in progress"
						>
							🚧
						</span>

						<div className="flex flex-col leading-none">
							<span className="font-mono font-bold text-[10px] text-yellow-500 uppercase tracking-wider">
								Work in progress
							</span>

							<span className="font-mono text-[9px] text-text-muted">
								TopBar.tsx
							</span>
						</div>
					</div>
				</div>

				{/* Center Section */}
				<div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1 border border-yellow-500/30 bg-surface/95 rounded pointer-events-none z-10">
					<span
						className="text-yellow-500 text-[11px]"
						aria-hidden="true"
					>
						⚠
					</span>

					<span className="font-mono text-[9px] text-text-muted whitespace-nowrap">
						EDIT THIS TOPBAR →
						<span className="text-text ml-1">
							src/frontend/components/layout/TopBar.tsx
						</span>
					</span>

					<span
						className="text-yellow-500 text-[11px]"
						aria-hidden="true"
					>
						⚠
					</span>
				</div>

				{/* Right Section */}
				<div className="relative h-full flex items-center space-x-2 shrink-0 z-50"> 
					<div className="h-3.5 w-px bg-border/60" /> 
					<UserMenu /> 
				</div>
			</header>
		</>
	);
}