export const LANGUAGES = [
	{ code: "en", name: "Inglés" },
	{ code: "es", name: "Español" },
	{ code: "it", name: "Italiano" },
	{ code: "fr", name: "Francés" },
	{ code: "de", name: "Alemán" },
	{ code: "pt", name: "Portugués" },
	{ code: "ru", name: "Ruso" },
	{ code: "ja", name: "Japonés" },
	{ code: "zh", name: "Chino" },
] as const;

export type Language = (typeof LANGUAGES)[number];
export type LanguageCode = Language["code"];
