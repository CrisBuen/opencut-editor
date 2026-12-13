import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";
import { withContentCollections } from "@content-collections/next";

const isDesktopExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
	// Emscripten bundles (Piper TTS) reference Node built-ins behind runtime
	// checks; give the browser build empty stand-ins.
	turbopack: {
		resolveAlias: {
			fs: { browser: "./src/shims/empty.ts" },
			path: { browser: "./src/shims/empty.ts" },
		},
	},
	webpack: (config, { isServer }) => {
		if (!isServer) {
			config.resolve.fallback = { ...config.resolve.fallback, fs: false, path: false };
		}
		return config;
	},
	compiler: {
		removeConsole: process.env.NODE_ENV === "production",
	},
	reactStrictMode: true,
	productionBrowserSourceMaps: true,
	// `export` is used by the desktop app (scripts/build-desktop.mjs).
	output: isDesktopExport ? "export" : "standalone",
	trailingSlash: false,
	images: {
		unoptimized: isDesktopExport,
		remotePatterns: [
			{
				protocol: "https",
				hostname: "plus.unsplash.com",
			},
			{
				protocol: "https",
				hostname: "images.unsplash.com",
			},
			{
				protocol: "https",
				hostname: "images.marblecms.com",
			},
			{
				protocol: "https",
				hostname: "lh3.googleusercontent.com",
			},
			{
				protocol: "https",
				hostname: "avatars.githubusercontent.com",
			},
			{
				protocol: "https",
				hostname: "api.iconify.design",
			},
			{
				protocol: "https",
				hostname: "api.simplesvg.com",
			},
			{
				protocol: "https",
				hostname: "api.unisvg.com",
			},
			{
				protocol: "https",
				hostname: "cdn.brandfetch.io",
			},
		],
	},
};

// The workspace can resolve two copies of Next's types; content-collections
// may see the other copy, so its parameter type is used directly.
type ContentCollectionsConfig = Parameters<typeof withContentCollections>[0];

export default withContentCollections(
	(isDesktopExport ? nextConfig : withBotId(nextConfig as never)) as ContentCollectionsConfig,
);
