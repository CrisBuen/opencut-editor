// Builds a static export of the editor for the desktop (Tauri) app.
// Routes that need a server (API, blog, landing pages...) are moved aside
// as private `_` folders during the build and always restored afterwards.
import { execSync } from "node:child_process";
import { existsSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appDir = path.join(root, "src", "app");
const EXCLUDE = [
	"api", "blog", "brand", "changelog", "contributors", "privacy", "roadmap",
	"sponsors", "terms", "rss.xml", "page.tsx", "robots.ts", "sitemap.ts",
];
const moved = [];
const hiddenName = (name) => `_desktop_excluded_${name.replace(/\.tsx?$/, (ext) => `${ext}.off`)}`;

try {
	for (const name of EXCLUDE) {
		const from = path.join(appDir, name);
		if (!existsSync(from)) continue;
		const to = path.join(appDir, hiddenName(name));
		renameSync(from, to);
		moved.push([to, from]);
	}
	rmSync(path.join(root, "out"), { recursive: true, force: true });
	// Stale route types from a regular web build reference the excluded pages.
	rmSync(path.join(root, ".next"), { recursive: true, force: true });
	execSync("bunx next build", {
		cwd: root,
		stdio: "inherit",
		env: { ...process.env, NEXT_OUTPUT: "export", NEXT_TELEMETRY_DISABLED: "1" },
	});
} finally {
	// Windows can briefly lock folders (antivirus, file watchers): retry.
	for (const [to, from] of moved.reverse()) {
		for (let attempt = 0; ; attempt++) {
			try {
				renameSync(to, from);
				break;
			} catch (error) {
				if (attempt >= 20) {
					console.error(`Could not restore ${from}. Rename ${to} back by hand.`);
					throw error;
				}
				execSync(process.platform === "win32" ? "ping -n 2 127.0.0.1 >NUL" : "sleep 1");
			}
		}
	}
}
console.log("Desktop export ready in apps/web/out");
