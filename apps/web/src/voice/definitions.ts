/**
 * Voice effect catalog. Each effect is a recipe of DSP stages that
 * `applyVoiceEffect` turns into an offline Web Audio graph.
 */
export interface VoiceRecipe {
	/** Pitch shift in semitones (tempo unchanged). */
	pitch?: number;
	highpass?: number;
	lowpass?: number;
	/** Band-pass: centre frequency and Q. */
	band?: [number, number];
	/** Peaking EQ boosts: [frequency, gain dB, Q]. */
	peaks?: Array<[number, number, number]>;
	/** Wave-shaper drive, 0..1. */
	drive?: number;
	/** Ring modulator frequency (Hz) for robotic voices. */
	ring?: number;
	/** Tremolo: [rate Hz, depth 0..1]. */
	tremolo?: [number, number];
	/** Vibrato: [rate Hz, depth seconds]. */
	vibrato?: [number, number];
	/** Chorus voices doubled with short modulated delays. */
	chorus?: number;
	/** Echo: [delay s, feedback 0..1, mix 0..1]. */
	echo?: [number, number, number];
	/** Reverb: [seconds, mix 0..1]. */
	reverb?: [number, number];
	/** Bit depth reduction and sample-hold factor. */
	crush?: [number, number];
	/** Output gain. */
	gain?: number;
}

export type VoiceCategory = "filtros" | "personajes";

export interface VoiceEffectDefinition {
	id: string;
	name: string;
	category: VoiceCategory;
	recipe: VoiceRecipe;
}

const def = (
	id: string,
	name: string,
	category: VoiceCategory,
	recipe: VoiceRecipe,
): VoiceEffectDefinition => ({ id, name, category, recipe });

export const VOICE_EFFECTS: VoiceEffectDefinition[] = [
	// Filtros de voz
	def("bass-boost", "Aumento de graves", "filtros", { peaks: [[110, 9, 0.8]], gain: 0.85 }),
	def("clear", "Voz nítida", "filtros", { highpass: 90, peaks: [[3500, 5, 1], [200, -3, 1]] }),
	def("full", "Voz llena", "filtros", { peaks: [[180, 5, 0.9], [2500, 3, 1]], chorus: 2 }),
	def("loud", "Alto", "filtros", { drive: 0.25, peaks: [[2000, 4, 1]], gain: 1.2 }),
	def("choppy", "Voz entrecortada", "filtros", { tremolo: [9, 1] }),
	def("sonic", "Destructor sónico", "filtros", { drive: 0.9, crush: [6, 3], gain: 0.7 }),
	def("sweet", "Dulce", "filtros", { pitch: 3, peaks: [[4000, 3, 1]], reverb: [1.2, 0.15] }),
	def("helium", "Con helio", "filtros", { pitch: 9 }),
	def("ghost-echo", "Eco fantasmal", "filtros", { pitch: -2, echo: [0.32, 0.55, 0.5], reverb: [3, 0.5] }),
	def("titan-echo", "Titán con eco", "filtros", { pitch: -6, echo: [0.4, 0.4, 0.45], peaks: [[90, 6, 1]] }),
	def("mic", "Micrófono", "filtros", { highpass: 150, lowpass: 7000, peaks: [[2500, 4, 1]], drive: 0.15 }),
	def("double", "Doble", "filtros", { chorus: 3, echo: [0.03, 0, 0.5] }),
	def("tape", "Cinta de casete", "filtros", { lowpass: 5000, vibrato: [0.8, 0.0025], drive: 0.2, highpass: 120 }),
	def("hive", "Mente de colmena", "filtros", { chorus: 4, pitch: 2, ring: 30 }),
	def("electro", "Electro", "filtros", { crush: [8, 2], ring: 80, highpass: 200 }),
	def("echo", "Eco", "filtros", { echo: [0.3, 0.45, 0.45] }),
	def("mic-echo", "Eco de micrófono", "filtros", { highpass: 200, lowpass: 6000, echo: [0.22, 0.35, 0.4] }),
	def("anthem", "Himno urbano", "filtros", { reverb: [2.5, 0.35], peaks: [[150, 4, 1]], chorus: 2 }),
	def("megaphone", "Megáfono", "filtros", { band: [1800, 1.2], drive: 0.6, gain: 1.3 }),
	def("bass-mic", "Micrófono de bajos", "filtros", { lowpass: 2500, peaks: [[100, 10, 0.7]], gain: 0.8 }),
	def("radiant", "Eco radiante", "filtros", { reverb: [4, 0.55], pitch: 1 }),
	def("focus", "Enfoque de voz", "filtros", { highpass: 120, peaks: [[1500, 4, 0.8], [6000, 2, 1]] }),
	def("hi-res", "Alta resolución", "filtros", { peaks: [[10000, 5, 0.7], [60, 3, 1]] }),
	def("mystic", "Eco místico", "filtros", { pitch: -3, reverb: [5, 0.6], echo: [0.45, 0.3, 0.3] }),
	def("chords", "Acordes mágicos", "filtros", { chorus: 4, pitch: 4, reverb: [2, 0.3] }),
	def("extra-echo", "Eco adicional", "filtros", { echo: [0.18, 0.7, 0.55] }),
	def("broken-mic", "Micrófono roto", "filtros", { band: [1200, 2], crush: [5, 4], tremolo: [17, 0.6] }),
	def("full-stack", "Pila completa", "filtros", { chorus: 3, peaks: [[120, 5, 1], [3000, 4, 1]], reverb: [1.5, 0.2] }),
	def("siren", "Sirena de eco", "filtros", { vibrato: [5, 0.006], echo: [0.25, 0.5, 0.45] }),
	def("radio", "Radio", "filtros", { band: [1700, 1.4], drive: 0.3 }),
	def("phone", "Teléfono", "filtros", { highpass: 400, lowpass: 3200, drive: 0.15 }),
	def("underwater", "Bajo el agua", "filtros", { lowpass: 600, vibrato: [1.2, 0.004], reverb: [1.5, 0.3] }),
	def("hall", "Sala de conciertos", "filtros", { reverb: [3.5, 0.45] }),
	def("cave", "Cueva", "filtros", { reverb: [5, 0.55], echo: [0.5, 0.35, 0.35], lowpass: 5000 }),
	def("old-tv", "TV en blanco y negro", "filtros", { band: [1500, 1.6], crush: [7, 2], drive: 0.2 }),
	def("silenced", "Silenciado", "filtros", { lowpass: 900, gain: 0.7 }),
	def("bell", "Campana con eco", "filtros", { ring: 440, echo: [0.35, 0.5, 0.4], reverb: [2, 0.3] }),
	def("cyber-pulse", "Pulso cibernético", "filtros", { ring: 120, tremolo: [6, 0.5], crush: [9, 1] }),
	def("crystal", "Cristalina", "filtros", { pitch: 2, highpass: 300, peaks: [[8000, 6, 0.8]], reverb: [1.5, 0.25] }),
	def("vibrato", "Vibrato", "filtros", { vibrato: [6, 0.004] }),
	def("lofi", "Lo-fi", "filtros", { lowpass: 3500, crush: [8, 2], highpass: 150 }),
	def("stadium", "Estadio", "filtros", { reverb: [4.5, 0.4], echo: [0.6, 0.3, 0.25] }),
	// Personajes de voz
	def("chipmunk", "Ardilla", "personajes", { pitch: 12 }),
	def("kid", "Niño", "personajes", { pitch: 6, peaks: [[3000, 3, 1]] }),
	def("teen", "Adolescente", "personajes", { pitch: 3 }),
	def("female", "Femenina", "personajes", { pitch: 5, highpass: 150 }),
	def("male", "Masculina", "personajes", { pitch: -4, peaks: [[140, 3, 1]] }),
	def("deep", "Profundo", "personajes", { pitch: -7, peaks: [[100, 4, 1]] }),
	def("giant", "Gigante", "personajes", { pitch: -10, reverb: [2.5, 0.35] }),
	def("monster", "Monstruo", "personajes", { pitch: -9, drive: 0.5, peaks: [[80, 6, 1]] }),
	def("beast", "Bestia ardiente", "personajes", { pitch: -8, drive: 0.7, tremolo: [30, 0.3] }),
	def("dark-dragon", "Dragón oscuro", "personajes", { pitch: -11, drive: 0.6, reverb: [3, 0.4] }),
	def("robot", "Robot", "personajes", { ring: 55, pitch: -1, drive: 0.2 }),
	def("cosmic-bot", "Bot cósmico", "personajes", { ring: 90, reverb: [3, 0.4], pitch: -2 }),
	def("flat-bot", "Bot plano", "personajes", { crush: [6, 2], ring: 35, band: [1500, 1] }),
	def("harmonic-bot", "Bot armónico", "personajes", { ring: 150, chorus: 3 }),
	def("droid", "Droide", "personajes", { ring: 220, pitch: 4, crush: [7, 1] }),
	def("alien", "Alienígena", "personajes", { pitch: 5, ring: 300, vibrato: [8, 0.003] }),
	def("ghost", "Fantasma", "personajes", { pitch: -3, reverb: [5, 0.7], vibrato: [3, 0.004], tremolo: [4, 0.3] }),
	def("elf", "Duende", "personajes", { pitch: 8, chorus: 2 }),
	def("doll", "Muñeca guardiana", "personajes", { pitch: 7, band: [2000, 0.8], reverb: [1, 0.2] }),
	def("shadow-ai", "IA sombra", "personajes", { pitch: -5, ring: 40, reverb: [2, 0.3] }),
	def("cyber-singer", "Cantante cibernético", "personajes", { chorus: 3, ring: 60, reverb: [2, 0.3] }),
	def("old-man", "Anciano", "personajes", { pitch: -2, vibrato: [7, 0.003], lowpass: 5000 }),
	def("rapper", "Actitud de rap", "personajes", { pitch: -2, drive: 0.25, peaks: [[120, 5, 1]] }),
	def("announcer", "Locutor de radio", "personajes", { pitch: -2, peaks: [[120, 5, 1], [3000, 3, 1]], drive: 0.1 }),
	def("haunted", "Casa fantasma", "personajes", { pitch: -4, reverb: [6, 0.6], echo: [0.5, 0.4, 0.3] }),
	def("synth", "Sintetizador", "personajes", { ring: 110, crush: [10, 1], chorus: 2 }),
	def("dwarf", "Enano", "personajes", { pitch: -5, highpass: 100, peaks: [[2500, 3, 1]] }),
	def("superhero", "Superhéroe", "personajes", { pitch: -3, reverb: [2.5, 0.3], peaks: [[100, 5, 1]] }),
];

export const VOICE_CATEGORIES: Array<{ id: VoiceCategory; name: string }> = [
	{ id: "filtros", name: "Filtros de voz" },
	{ id: "personajes", name: "Personajes de voz" },
];

export function getVoiceEffect(id: string): VoiceEffectDefinition | undefined {
	return VOICE_EFFECTS.find((effect) => effect.id === id);
}
