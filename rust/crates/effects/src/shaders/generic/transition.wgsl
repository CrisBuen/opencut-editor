// Clip transition applied to both sides of a cut.
// 0 type, 1 progress (0..1 across the whole transition), 2 role (0 outgoing, 1 incoming)
// Types: 0 dissolve, 1 fade black, 2 fade white, 3 wipe left, 4 wipe right,
// 5 wipe up, 6 wipe down, 7 push left, 8 push right, 9 zoom in, 10 zoom out,
// 11 circle, 12 blur, 13 spin, 14 glitch, 15 flash, 16 pixelate,
// 17 diagonal, 18 doors, 19 swirl, 20 slide up, 21 slide down
fn edge(v: f32, p: f32) -> f32 {
    return smoothstep(p - 0.02, p + 0.02, v);
}

fn blur_sample(uv: vec2f, amount: f32) -> vec4f {
    var acc = vec4f(0.0);
    let r = amount * 0.03;
    for (var i = 0; i < 16; i = i + 1) {
        let a = f32(i) * 2.39996;
        let rr = r * sqrt((f32(i) + 0.5) / 16.0);
        acc = acc + sample_clamped(uv + vec2f(cos(a), sin(a)) * rr);
    }
    return acc / 16.0;
}

fn effect(uv: vec2f) -> vec4f {
    let kind = u32(param(0u) + 0.5);
    let p = clamp(param(1u), 0.0, 1.0);
    let incoming = param(2u) > 0.5;
    let src = sample_tex(uv);

    switch kind {
        case 0u: {
            if (incoming) { return vec4f(src.rgb, src.a * p); }
            return src;
        }
        case 1u, 2u: {
            let target_color = select(vec3f(0.0), vec3f(1.0), kind == 2u);
            if (incoming) {
                let k = clamp(p * 2.0 - 1.0, 0.0, 1.0);
                return vec4f(mix(target_color, src.rgb, k), src.a * step(0.5, p));
            }
            let k = clamp(p * 2.0, 0.0, 1.0);
            return vec4f(mix(src.rgb, target_color, k), src.a);
        }
        case 3u, 4u, 5u, 6u, 17u: {
            if (!incoming) { return src; }
            var v = 0.0;
            if (kind == 3u) { v = 1.0 - uv.x; }
            if (kind == 4u) { v = uv.x; }
            if (kind == 5u) { v = 1.0 - uv.y; }
            if (kind == 6u) { v = uv.y; }
            if (kind == 17u) { v = (uv.x + uv.y) * 0.5; }
            return vec4f(src.rgb, src.a * (1.0 - edge(v, p)));
        }
        case 7u, 8u, 20u, 21u: {
            var dir = vec2f(-1.0, 0.0);
            if (kind == 8u) { dir = vec2f(1.0, 0.0); }
            if (kind == 20u) { dir = vec2f(0.0, -1.0); }
            if (kind == 21u) { dir = vec2f(0.0, 1.0); }
            let e = p * p * (3.0 - 2.0 * p);
            var q = uv - dir * e;
            if (incoming) { q = uv - dir * (e - 1.0); }
            let inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
            let s = sample_clamped(q);
            return vec4f(s.rgb, s.a * inside);
        }
        case 9u, 10u: {
            let zoom_in = kind == 9u;
            if (incoming) {
                let k = clamp(p * 2.0 - 1.0, 0.0, 1.0);
                let scale = select(1.0 + (1.0 - k) * 0.6, 1.0 - (1.0 - k) * 0.4, zoom_in);
                let q = (uv - vec2f(0.5)) / scale + vec2f(0.5);
                let s = blur_sample(q, (1.0 - k) * 2.0);
                return vec4f(s.rgb, s.a * step(0.5, p) * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0));
            }
            let k = clamp(p * 2.0, 0.0, 1.0);
            let scale = select(1.0 - k * 0.4, 1.0 + k * 0.8, zoom_in);
            let q = (uv - vec2f(0.5)) / scale + vec2f(0.5);
            let s = blur_sample(q, k * 2.0);
            return vec4f(s.rgb, s.a * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0));
        }
        case 11u: {
            if (!incoming) { return src; }
            let aspect = uniforms.resolution.x / uniforms.resolution.y;
            let d = length((uv - vec2f(0.5)) * vec2f(aspect, 1.0)) / length(vec2f(aspect, 1.0) * 0.5);
            return vec4f(src.rgb, src.a * (1.0 - edge(d, p)));
        }
        case 12u: {
            let amount = 1.0 - abs(p * 2.0 - 1.0);
            let s = blur_sample(uv, amount * 3.0);
            if (incoming) { return vec4f(s.rgb, s.a * smoothstep(0.3, 0.7, p)); }
            return s;
        }
        case 13u: {
            var k = clamp(p * 2.0, 0.0, 1.0);
            var a = k * PI;
            var scale = 1.0 - k * 0.7;
            if (incoming) {
                k = clamp(p * 2.0 - 1.0, 0.0, 1.0);
                a = (k - 1.0) * PI;
                scale = 0.3 + k * 0.7;
            }
            let aspect = uniforms.resolution.x / uniforms.resolution.y;
            var q = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
            q = vec2f(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) / scale;
            q = q / vec2f(aspect, 1.0) + vec2f(0.5);
            let s = sample_clamped(q);
            let inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
            var visible = 1.0;
            if (incoming) { visible = step(0.5, p); } else { visible = step(p, 0.5); }
            return vec4f(s.rgb, s.a * inside * visible);
        }
        case 14u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let t = floor(p * 30.0);
            let band = floor(uv.y * 18.0);
            let off = (hash21(vec2f(band, t)) - 0.5) * 0.2 * strength * step(0.5, hash21(vec2f(t, band)));
            let q = vec2f(uv.x + off, uv.y);
            let shift = 0.02 * strength;
            let r = sample_clamped(q + vec2f(shift, 0.0));
            let g = sample_clamped(q);
            let b = sample_clamped(q - vec2f(shift, 0.0));
            var visible = 1.0;
            if (incoming) { visible = step(0.5, p); }
            return vec4f(r.r, g.g, b.b, g.a * visible);
        }
        case 15u: {
            let flash = 1.0 - abs(p * 2.0 - 1.0);
            let c = mix(src.rgb, vec3f(1.0), smoothstep(0.2, 1.0, flash));
            if (incoming) { return vec4f(c, src.a * step(0.5, p)); }
            return vec4f(c, src.a);
        }
        case 16u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let size = 1.0 + strength * 60.0;
            let cells = uniforms.resolution / size;
            let q = (floor(uv * cells) + 0.5) / cells;
            let s = sample_tex(q);
            if (incoming) { return vec4f(s.rgb, s.a * step(0.5, p)); }
            return s;
        }
        case 18u: {
            if (incoming) { return src; }
            let e = p * p * (3.0 - 2.0 * p);
            let half_open = e * 0.5;
            var q = uv;
            var inside = 1.0;
            if (uv.x < 0.5) {
                q.x = uv.x + half_open;
                inside = step(q.x, 0.5);
            } else {
                q.x = uv.x - half_open;
                inside = step(0.5, q.x);
            }
            let s = sample_clamped(q);
            return vec4f(s.rgb, s.a * inside);
        }
        case 19u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let aspect = uniforms.resolution.x / uniforms.resolution.y;
            var q = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
            let d = length(q);
            let a = strength * 6.0 * (1.0 - smoothstep(0.0, 0.8, d));
            q = vec2f(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
            q = q / vec2f(aspect, 1.0) + vec2f(0.5);
            let s = sample_clamped(q);
            if (incoming) { return vec4f(s.rgb, s.a * smoothstep(0.4, 0.6, p)); }
            return s;
        }
        default: {
            if (incoming) { return vec4f(src.rgb, src.a * p); }
            return src;
        }
    }
}
