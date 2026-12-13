import type { ParamValues } from "@/params";

export interface TextStylePreset {
	id: string;
	name: string;
	group: "Básicos" | "Llamativos" | "Neón" | "Elegantes" | "Divertidos" | "Retro";
	sample: string;
	params: ParamValues;
}

type P = Record<string, string | number | boolean>;
const style = (
	id: string,
	name: string,
	group: TextStylePreset["group"],
	sample: string,
	params: P,
): TextStylePreset => ({ id, name, group, sample, params: params as ParamValues });

const outline = (width: number, color: string): P => ({
	"stroke.width": width,
	"stroke.color": color,
});
const shadow = (color: string, blur: number, x = 0, y = 0): P => ({
	"shadow.enabled": true,
	"shadow.color": color,
	"shadow.blur": blur,
	"shadow.offsetX": x,
	"shadow.offsetY": y,
});
const gradient = (color: string): P => ({ "gradient.enabled": true, "gradient.color": color });
const box = (color: string, radius = 30): P => ({
	"background.enabled": true,
	"background.color": color,
	"background.cornerRadius": radius,
});

export const TEXT_STYLE_PRESETS: TextStylePreset[] = [
	style("plain", "Simple", "Básicos", "Texto", { fontFamily: "Montserrat", color: "#ffffff" }),
	style("bold-outline", "Contorno negro", "Básicos", "TÍTULO", { fontFamily: "Anton", color: "#ffffff", ...outline(6, "#000000") }),
	style("subtitle-box", "Subtítulo caja", "Básicos", "Subtítulo", { fontFamily: "Poppins", fontWeight: "bold", color: "#ffffff", ...box("#000000b3", 20) }),
	style("yellow-sub", "Subtítulo amarillo", "Básicos", "Subtítulo", { fontFamily: "Poppins", fontWeight: "bold", color: "#ffe600", ...outline(5, "#000000") }),
	style("white-shadow", "Sombra suave", "Básicos", "Texto", { fontFamily: "Montserrat", fontWeight: "bold", color: "#ffffff", ...shadow("#000000aa", 14, 3, 4) }),
	style("clean-black", "Negro limpio", "Básicos", "Texto", { fontFamily: "Montserrat", fontWeight: "bold", color: "#111111", ...box("#ffffff", 40) }),
	style("impact", "Impacto", "Llamativos", "¡WOW!", { fontFamily: "Bebas Neue", color: "#ffde00", ...outline(7, "#d40000"), ...shadow("#000000", 0, 6, 6) }),
	style("meme", "Meme", "Llamativos", "CUANDO...", { fontFamily: "Anton", color: "#ffffff", ...outline(9, "#000000") }),
	style("fire", "Fuego", "Llamativos", "FUEGO", { fontFamily: "Bangers", color: "#ffe100", ...gradient("#ff3c00"), ...outline(4, "#5a0000") }),
	style("ice", "Hielo", "Llamativos", "FRÍO", { fontFamily: "Russo One", color: "#ffffff", ...gradient("#29b6ff"), ...outline(3, "#003a66") }),
	style("gold", "Oro", "Llamativos", "PREMIUM", { fontFamily: "Abril Fatface", color: "#fff3b0", ...gradient("#c58a00"), ...shadow("#00000099", 10, 2, 3) }),
	style("sale", "Oferta", "Llamativos", "-50%", { fontFamily: "Archivo Black", color: "#ffffff", ...box("#ff1f4b", 20) }),
	style("comic", "Cómic", "Llamativos", "¡BOOM!", { fontFamily: "Bangers", color: "#ffffff", ...outline(8, "#1a1a1a"), ...shadow("#ff2d55", 0, 8, 8) }),
	style("titan", "Titán", "Llamativos", "ÉPICO", { fontFamily: "Titan One", color: "#ffffff", ...gradient("#ffb300"), ...outline(6, "#2b1600") }),
	style("neon-pink", "Neón rosa", "Neón", "NEÓN", { fontFamily: "Monoton", color: "#ffd6f2", ...shadow("#ff2bd6", 30) }),
	style("neon-blue", "Neón azul", "Neón", "NOCHE", { fontFamily: "Audiowide", color: "#e0fbff", ...shadow("#00d5ff", 30) }),
	style("neon-green", "Neón verde", "Neón", "GAME", { fontFamily: "Orbitron", fontWeight: "bold", color: "#e8ffe0", ...shadow("#39ff14", 28) }),
	style("neon-sign", "Letrero", "Neón", "Abierto", { fontFamily: "Pacifico", color: "#fff2b3", ...shadow("#ff9900", 26) }),
	style("cyber", "Ciber", "Neón", "CYBER", { fontFamily: "Rubik Glitch", color: "#00fff0", ...shadow("#ff00c8", 0, 4, 0) }),
	style("elegant", "Elegante", "Elegantes", "Elegante", { fontFamily: "Playfair Display", fontStyle: "italic", color: "#ffffff", ...shadow("#00000080", 10, 0, 2) }),
	style("wedding", "Boda", "Elegantes", "Siempre", { fontFamily: "Great Vibes", color: "#f7e7c6", ...shadow("#00000066", 8, 0, 2) }),
	style("script", "Caligrafía", "Elegantes", "Hola", { fontFamily: "Dancing Script", fontWeight: "bold", color: "#ffffff" }),
	style("serif-gold", "Serif dorado", "Elegantes", "Gala", { fontFamily: "Playfair Display", fontWeight: "bold", color: "#ffe9a6", ...gradient("#b8860b") }),
	style("minimal", "Minimal", "Elegantes", "minimal", { fontFamily: "Comfortaa", color: "#ffffff", letterSpacing: 6 }),
	style("cute", "Tierno", "Divertidos", "Hola!", { fontFamily: "Fredoka", fontWeight: "bold", color: "#ff8fc7", ...outline(6, "#ffffff"), ...shadow("#00000040", 6, 0, 3) }),
	style("bubble", "Burbuja", "Divertidos", "¡Yay!", { fontFamily: "Luckiest Guy", color: "#7cf3ff", ...outline(6, "#1b3cff") }),
	style("marker", "Rotulador", "Divertidos", "nota", { fontFamily: "Permanent Marker", color: "#111111", ...box("#ffe94d", 10) }),
	style("handwritten", "A mano", "Divertidos", "apuntes", { fontFamily: "Caveat", fontWeight: "bold", color: "#ffffff" }),
	style("candy", "Caramelo", "Divertidos", "DULCE", { fontFamily: "Sigmar One", color: "#ffffff", ...gradient("#ff4fa3"), ...outline(5, "#7a0040") }),
	style("horror", "Terror", "Divertidos", "MIEDO", { fontFamily: "Creepster", color: "#c4ff4d", ...shadow("#000000", 18, 0, 4) }),
	style("drip", "Gotas", "Divertidos", "SANGRE", { fontFamily: "Nosifer", color: "#d10000", ...shadow("#00000099", 8, 0, 3) }),
	style("arcade", "Arcade", "Retro", "PLAYER 1", { fontFamily: "Press Start 2P", color: "#ffeb3b", ...shadow("#ff3d00", 0, 4, 4) }),
	style("retro-80s", "Años 80", "Retro", "RETRO", { fontFamily: "Righteous", color: "#ff71ce", ...gradient("#01cdfe"), ...outline(3, "#1a0033") }),
	style("vintage", "Vintage", "Retro", "Clásico", { fontFamily: "Lobster", color: "#ffe2b8", ...shadow("#6b3b00", 0, 4, 4) }),
	style("military", "Militar", "Retro", "MISIÓN", { fontFamily: "Black Ops One", color: "#c8d6a0", ...shadow("#000000aa", 6, 2, 2) }),
	style("bungee", "Cartel", "Retro", "SHOW", { fontFamily: "Bungee", color: "#ffffff", ...box("#e63946", 15) }),
	style("tape", "Cinta", "Retro", "TAPE", { fontFamily: "Rubik Mono One", color: "#000000", ...box("#f1f1f1", 0) }),
];

export const TEXT_STYLE_GROUPS = [
	"Básicos",
	"Llamativos",
	"Neón",
	"Elegantes",
	"Divertidos",
	"Retro",
] as const;
