// Texture-space part of clip in/out animations.
// 0 type: 1 blur, 2 wipe left, 3 wipe right, 4 wipe up, 5 wipe down, 6 glitch, 7 flicker, 8 pixelate,
// 9 rgb split, 10 circle reveal, 11 swirl, 12 diagonal wipe, 13 blinds, 14 dissolve noise, 15 zoom blur
// 1 progress (0 = hidden, 1 = fully shown)
fn effect(uv: vec2f) -> vec4f {
    let kind = u32(param(0u) + 0.5);
    let p = clamp(param(1u), 0.0, 1.0);
    let src = sample_tex(uv);
    switch kind {
        case 1u: {
            var acc = vec4f(0.0);
            let r = (1.0 - p) * 0.05;
            for (var i = 0; i < 16; i = i + 1) {
                let a = f32(i) * 2.39996;
                let rr = r * sqrt((f32(i) + 0.5) / 16.0);
                acc = acc + sample_clamped(uv + vec2f(cos(a), sin(a)) * rr);
            }
            let s = acc / 16.0;
            return vec4f(s.rgb, s.a * smoothstep(0.0, 0.5, p));
        }
        case 2u: { return vec4f(src.rgb, src.a * step(uv.x, p)); }
        case 3u: { return vec4f(src.rgb, src.a * step(1.0 - p, uv.x)); }
        case 4u: { return vec4f(src.rgb, src.a * step(1.0 - p, uv.y)); }
        case 5u: { return vec4f(src.rgb, src.a * step(uv.y, p)); }
        case 6u: {
            let strength = 1.0 - p;
            let t = floor(p * 24.0);
            let band = floor(uv.y * 20.0);
            let off = (hash21(vec2f(band, t)) - 0.5) * 0.25 * strength * step(0.4, hash21(vec2f(t, band)));
            let q = vec2f(uv.x + off, uv.y);
            let shift = 0.03 * strength;
            let r = sample_clamped(q + vec2f(shift, 0.0));
            let g = sample_clamped(q);
            let b = sample_clamped(q - vec2f(shift, 0.0));
            return vec4f(r.r, g.g, b.b, g.a * step(0.15, p + hash21(vec2f(t, 1.0)) * 0.3));
        }
        case 7u: {
            let on = step(0.5, fract(p * 6.0)) * step(p, 0.95) + step(0.95, p);
            return vec4f(src.rgb, src.a * max(on, step(0.999, p)));
        }
        case 8u: {
            let size = 1.0 + (1.0 - p) * 50.0;
            let cells = uniforms.resolution / size;
            let q = (floor(uv * cells) + 0.5) / cells;
            let s = sample_tex(q);
            return vec4f(s.rgb, s.a * smoothstep(0.0, 0.3, p));
        }
        case 9u: {
            let o = vec2f((1.0 - p) * 0.08, 0.0);
            let r = sample_clamped(uv + o);
            let g = sample_clamped(uv);
            let b = sample_clamped(uv - o);
            return vec4f(r.r, g.g, b.b, max(max(r.a, g.a), b.a) * smoothstep(0.0, 0.4, p));
        }
        case 10u: {
            let aspect = uniforms.resolution.x / uniforms.resolution.y;
            let d = length((uv - vec2f(0.5)) * vec2f(aspect, 1.0)) / length(vec2f(aspect, 1.0) * 0.5);
            return vec4f(src.rgb, src.a * (1.0 - smoothstep(p - 0.02, p + 0.02, d)));
        }
        case 11u: {
            let aspect = uniforms.resolution.x / uniforms.resolution.y;
            var q = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
            let a = (1.0 - p) * 5.0 * (1.0 - smoothstep(0.0, 0.8, length(q)));
            q = vec2f(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
            let s = sample_clamped(q / vec2f(aspect, 1.0) + vec2f(0.5));
            return vec4f(s.rgb, s.a * smoothstep(0.0, 0.5, p));
        }
        case 12u: { return vec4f(src.rgb, src.a * step((uv.x + uv.y) * 0.5, p)); }
        case 13u: { return vec4f(src.rgb, src.a * step(fract(uv.y * 10.0), p)); }
        case 14u: {
            let n = hash21(floor(uv * uniforms.resolution / 2.0));
            return vec4f(src.rgb, src.a * step(n, p));
        }
        case 15u: {
            var acc = vec4f(0.0);
            for (var i = 0; i < 16; i = i + 1) {
                let f = 1.0 - f32(i) / 15.0 * 0.4 * (1.0 - p);
                acc = acc + sample_clamped((uv - vec2f(0.5)) * f + vec2f(0.5));
            }
            let s = acc / 16.0;
            return vec4f(s.rgb, s.a * smoothstep(0.0, 0.4, p));
        }
        default: { return src; }
    }
}
