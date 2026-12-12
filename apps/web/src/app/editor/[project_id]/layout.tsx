import type { ReactNode } from "react";

// One prebuilt page for static (desktop) exports; the page reads the real
// project id from the URL. Web builds still render any id on demand.
export function generateStaticParams() {
	return [{ project_id: "_" }];
}

export default function EditorLayout({ children }: { children: ReactNode }) {
	return children;
}
