import { PitchShifter } from "soundtouchjs";
import type { VoiceEffectConfig } from "@/timeline";
import { getVoiceEffect, type VoiceRecipe } from "./definitions";

function copyBuffer(ctx: BaseAudioContext, buffer: AudioBuffer): AudioBuffer {
	const out = ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
	for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
		out.copyToChannel(buffer.getChannelData(ch), ch);
	}
	return out;
}

async function shiftPitch(buffer: AudioBuffer, semitones: number): Promise<AudioBuffer> {
	const ctx = new OfflineAudioContext(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
	const shifter = new PitchShifter(ctx, buffer, 4096);
	shifter.tempo = 1;
	shifter.pitch = 2 ** (semitones / 12);
	shifter.connect(ctx.destination);
	return ctx.startRendering();
}

function driveCurve(amount: number): Float32Array<ArrayBuffer> {
	const k = amount * 60;
	const n = 2048;
	const curve = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const x = (i * 2) / n - 1;
		curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
	}
	return curve;
}

function impulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
	const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
	const ir = ctx.createBuffer(2, length, ctx.sampleRate);
	let seed = 1234567;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	for (let ch = 0; ch < 2; ch++) {
		const data = ir.getChannelData(ch);
		for (let i = 0; i < length; i++) {
			data[i] = (rand() * 2 - 1) * (1 - i / length) ** 2.5;
		}
	}
	return ir;
}

/** Builds the effect chain; returns the node carrying the processed signal. */
function buildChain(ctx: OfflineAudioContext, input: AudioNode, r: VoiceRecipe): AudioNode {
	let node: AudioNode = input;
	const chain = (next: AudioNode) => {
		node.connect(next);
		node = next;
	};
	const biquad = (type: BiquadFilterType, freq: number, q = 0.7, gain = 0) => {
		const f = ctx.createBiquadFilter();
		f.type = type;
		f.frequency.value = freq;
		f.Q.value = q;
		f.gain.value = gain;
		chain(f);
	};

	if (r.highpass) biquad("highpass", r.highpass);
	if (r.lowpass) biquad("lowpass", r.lowpass);
	if (r.band) biquad("bandpass", r.band[0], r.band[1]);
	for (const [freq, gain, q] of r.peaks ?? []) biquad("peaking", freq, q, gain);

	if (r.drive) {
		const shaper = ctx.createWaveShaper();
		shaper.curve = driveCurve(r.drive);
		shaper.oversample = "2x";
		chain(shaper);
	}

	if (r.ring) {
		const ring = ctx.createGain();
		ring.gain.value = 0;
		const osc = ctx.createOscillator();
		osc.frequency.value = r.ring;
		osc.connect(ring.gain);
		osc.start();
		chain(ring);
	}

	if (r.vibrato) {
		const delay = ctx.createDelay(0.1);
		delay.delayTime.value = r.vibrato[1] * 1.5;
		const osc = ctx.createOscillator();
		osc.frequency.value = r.vibrato[0];
		const depth = ctx.createGain();
		depth.gain.value = r.vibrato[1];
		osc.connect(depth).connect(delay.delayTime);
		osc.start();
		chain(delay);
	}

	if (r.chorus) {
		const mix = ctx.createGain();
		node.connect(mix);
		for (let i = 0; i < r.chorus; i++) {
			const delay = ctx.createDelay(0.1);
			delay.delayTime.value = 0.012 + i * 0.007;
			const osc = ctx.createOscillator();
			osc.frequency.value = 0.6 + i * 0.37;
			const depth = ctx.createGain();
			depth.gain.value = 0.003;
			osc.connect(depth).connect(delay.delayTime);
			osc.start();
			const voiceGain = ctx.createGain();
			voiceGain.gain.value = 0.6;
			node.connect(delay).connect(voiceGain).connect(mix);
		}
		const norm = ctx.createGain();
		norm.gain.value = 1 / (1 + r.chorus * 0.6);
		mix.connect(norm);
		node = norm;
	}

	if (r.tremolo) {
		const trem = ctx.createGain();
		trem.gain.value = 1 - r.tremolo[1] / 2;
		const osc = ctx.createOscillator();
		osc.type = r.tremolo[0] > 8 ? "square" : "sine";
		osc.frequency.value = r.tremolo[0];
		const depth = ctx.createGain();
		depth.gain.value = r.tremolo[1] / 2;
		osc.connect(depth).connect(trem.gain);
		osc.start();
		chain(trem);
	}

	if (r.echo) {
		const [time, feedback, wet] = r.echo;
		const out = ctx.createGain();
		const delay = ctx.createDelay(2);
		delay.delayTime.value = time;
		const fb = ctx.createGain();
		fb.gain.value = feedback;
		const wetGain = ctx.createGain();
		wetGain.gain.value = wet;
		node.connect(out);
		node.connect(delay);
		delay.connect(fb).connect(delay);
		delay.connect(wetGain).connect(out);
		node = out;
	}

	if (r.reverb) {
		const [seconds, wet] = r.reverb;
		const out = ctx.createGain();
		const conv = ctx.createConvolver();
		conv.buffer = impulse(ctx, seconds);
		const wetGain = ctx.createGain();
		wetGain.gain.value = wet;
		const dryGain = ctx.createGain();
		dryGain.gain.value = 1 - wet * 0.5;
		node.connect(dryGain).connect(out);
		node.connect(conv).connect(wetGain).connect(out);
		node = out;
	}

	if (r.gain) {
		const g = ctx.createGain();
		g.gain.value = r.gain;
		chain(g);
	}
	return node;
}

function crush(buffer: AudioBuffer, bits: number, hold: number) {
	const levels = 2 ** bits;
	for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
		const data = buffer.getChannelData(ch);
		let held = 0;
		for (let i = 0; i < data.length; i++) {
			if (i % hold === 0) held = Math.round(data[i] * levels) / levels;
			data[i] = held;
		}
	}
}

/** Returns a new buffer with the voice effect applied (same length). */
export async function applyVoiceEffect({
	buffer,
	effect,
}: {
	buffer: AudioBuffer;
	effect?: VoiceEffectConfig;
}): Promise<AudioBuffer> {
	const definition = effect ? getVoiceEffect(effect.id) : undefined;
	if (!effect || !definition || effect.strength <= 0) return buffer;
	const recipe = definition.recipe;
	const strength = Math.min(1, Math.max(0, effect.strength / 100));

	let wetSource = buffer;
	if (recipe.pitch) {
		wetSource = await shiftPitch(buffer, recipe.pitch * strength);
	}
	if (recipe.crush) {
		const ctx = new OfflineAudioContext(1, 1, buffer.sampleRate);
		wetSource = wetSource === buffer ? copyBuffer(ctx, buffer) : wetSource;
		crush(wetSource, recipe.crush[0], recipe.crush[1]);
	}

	const channels = Math.max(2, buffer.numberOfChannels);
	const ctx = new OfflineAudioContext(channels, buffer.length, buffer.sampleRate);
	const wetInput = ctx.createBufferSource();
	wetInput.buffer = wetSource;
	const wetOut = buildChain(ctx, wetInput, recipe);
	const wetGain = ctx.createGain();
	// With a pitch shift the strength scales the semitones and the dry voice
	// is dropped (mixing both would sound like two people talking).
	const hasPitch = Boolean(recipe.pitch);
	wetGain.gain.value = hasPitch ? 1 : strength;
	wetOut.connect(wetGain).connect(ctx.destination);

	const dryGainValue = hasPitch ? 0 : 1 - strength;
	if (dryGainValue > 0) {
		const dry = ctx.createBufferSource();
		dry.buffer = buffer;
		const dryGain = ctx.createGain();
		dryGain.gain.value = dryGainValue;
		dry.connect(dryGain).connect(ctx.destination);
		dry.start();
	}
	wetInput.start();
	const rendered = await ctx.startRendering();
	if (rendered.numberOfChannels === buffer.numberOfChannels) return rendered;
	const out = new AudioBuffer({
		numberOfChannels: buffer.numberOfChannels,
		length: rendered.length,
		sampleRate: rendered.sampleRate,
	});
	for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
		out.copyToChannel(rendered.getChannelData(ch), ch);
	}
	return out;
}
