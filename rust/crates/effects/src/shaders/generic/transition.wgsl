// Clip transition applied to both sides of a cut.
// 0 type, 1 progress (0..1 across the whole transition), 2 role (0 outgoing, 1 incoming)
// Types: 0 dissolve, 1 fade black, 2 fade white, 3 wipe left, 4 wipe right,
// 5 wipe up, 6 wipe down, 7 push left, 8 push right, 9 zoom in, 10 zoom out,
// 11 circle, 12 blur, 13 spin, 14 glitch, 15 flash, 16 pixelate,
// 17 diagonal, 18 doors, 19 swirl, 20 slide up, 21 slide down,
// 22 heart, 23 diamond, 24 blinds horizontal, 25 blinds vertical,
// 26 checkerboard, 27 clock, 28 iris box, 29 split vertical,
// 30 split horizontal, 31 noise dissolve, 32 random squares, 33 wave wipe,
// 34 ink, 35 spiral, 36 diagonal stripes, 37 whip pan left, 38 whip pan right,
// 39 ripple, 40 rgb split, 41 zoom spin, 42 stretch, 43 film burn,
// 44 cube, 45 flip, 46 drop bounce, 47 shake, 48 glitch blocks, 49 zoom blur,
// 50 star, 51 radial blinds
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

fn aspect_ratio() -> f32 {
    return uniforms.resolution.x / uniforms.resolution.y;
}

fn inside01(q: vec2f) -> f32 {
    return step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
}

fn fbm(p: vec2f) -> f32 {
    var v = 0.0;
    var a = 0.5;
    var q = p;
    for (var i = 0; i < 4; i = i + 1) {
        v = v + a * noise21(q);
        q = q * 2.03;
        a = a * 0.5;
    }
    return v;
}

fn heart_sdf(p0: vec2f) -> f32 {
    var p = vec2f(abs(p0.x), p0.y);
    if (p.y + p.x > 1.0) {
        return length(p - vec2f(0.25, 0.75)) - sqrt(2.0) / 4.0;
    }
    let a = dot(p - vec2f(0.0, 1.0), p - vec2f(0.0, 1.0));
    let m = 0.5 * max(p.x + p.y, 0.0);
    let b = dot(p - vec2f(m, m), p - vec2f(m, m));
    return sqrt(min(a, b)) * sign(p.x - p.y);
}

fn star_sdf(p0: vec2f, r: f32) -> f32 {
    // 5-point star (iq)
    let k1 = vec2f(0.809016994375, -0.587785252292);
    let k2 = vec2f(-k1.x, k1.y);
    var p = vec2f(abs(p0.x), p0.y);
    p = p - 2.0 * max(dot(k1, p), 0.0) * k1;
    p = p - 2.0 * max(dot(k2, p), 0.0) * k2;
    p.x = abs(p.x);
    p.y = p.y - r;
    let ba = 0.4 * vec2f(-k1.y, k1.x) - vec2f(0.0, 1.0);
    let h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
    return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

/// Shape reveals: how much of the incoming clip shows (0..1).
fn reveal_mask(kind: u32, uv: vec2f, p: f32) -> f32 {
    let aspect = aspect_ratio();
    let c = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
    switch kind {
        case 22u: {
            let s = max(p, 0.0001) * 2.6 * max(aspect, 1.0);
            let d = heart_sdf(vec2f(c.x, 0.55 - uv.y + 0.05) / s * 1.6 + vec2f(0.0, 0.5));
            return 1.0 - smoothstep(-0.01, 0.01, d);
        }
        case 23u: {
            let d = (abs(c.x) + abs(c.y)) / (0.5 * aspect + 0.5);
            return 1.0 - edge(d, p);
        }
        case 24u: { return 1.0 - edge(fract(uv.y * 10.0), p); }
        case 25u: { return 1.0 - edge(fract(uv.x * 12.0), p); }
        case 26u: {
            let cell = floor(uv * vec2f(8.0 * aspect, 8.0));
            let odd = (cell.x + cell.y) % 2.0;
            let local = clamp(p * 2.0 - odd, 0.0, 1.0);
            return step(1.0 - local, fract(uv.y * 8.0));
        }
        case 27u: {
            let a = atan2(c.x, c.y);
            let v = fract((PI - a) / (2.0 * PI));
            return 1.0 - smoothstep(p - 0.005, p + 0.005, v);
        }
        case 28u: {
            let d = max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0;
            return 1.0 - edge(d, p);
        }
        case 29u: { return 1.0 - edge(abs(uv.x - 0.5) * 2.0, p); }
        case 30u: { return 1.0 - edge(abs(uv.y - 0.5) * 2.0, p); }
        case 31u: {
            let n = hash21(floor(uv * uniforms.resolution / 2.0));
            return step(n, p);
        }
        case 32u: {
            let cell = floor(uv * vec2f(12.0 * aspect, 12.0));
            return step(hash21(cell + 3.7), p);
        }
        case 33u: {
            let v = uv.x + 0.06 * sin(uv.y * 14.0 + p * 6.0);
            return 1.0 - edge(v, p * 1.15 - 0.05);
        }
        case 34u: {
            let n = fbm(uv * 5.0);
            let d = length(c) * 0.9 + n * 0.6;
            return 1.0 - smoothstep(p * 1.3 - 0.05, p * 1.3, d);
        }
        case 35u: {
            let a = (atan2(c.y, c.x) + PI) / (2.0 * PI);
            let r = length(c) / (0.5 * length(vec2f(aspect, 1.0)));
            let v = fract(a + r * 2.0) * 0.5 + r * 0.5;
            return 1.0 - edge(v, p * 1.1);
        }
        case 36u: { return 1.0 - edge(fract((uv.x + uv.y) * 6.0), p); }
        case 50u: {
            let d = star_sdf(vec2f(c.x, -c.y) / max(p * 2.4 * max(aspect, 1.0), 0.0001), 0.5);
            return 1.0 - smoothstep(-0.01, 0.01, d);
        }
        case 51u: {
            let a = (atan2(c.y, c.x) + PI) / (2.0 * PI);
            return 1.0 - edge(fract(a * 10.0), p);
        }
        default: { return p; }
    }
}

fn bounce_out(t: f32) -> f32 {
    let n1 = 7.5625;
    let d1 = 2.75;
    if (t < 1.0 / d1) { return n1 * t * t; }
    if (t < 2.0 / d1) { let u = t - 1.5 / d1; return n1 * u * u + 0.75; }
    if (t < 2.5 / d1) { let u = t - 2.25 / d1; return n1 * u * u + 0.9375; }
    let u = t - 2.625 / d1;
    return n1 * u * u + 0.984375;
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
        case 22u, 23u, 24u, 25u, 26u, 27u, 28u, 29u, 30u, 31u, 32u, 33u, 34u, 35u, 36u, 50u, 51u: {
            if (!incoming) { return src; }
            return vec4f(src.rgb, src.a * reveal_mask(kind, uv, p));
        }
        case 37u, 38u: {
            let dir = select(vec2f(1.0, 0.0), vec2f(-1.0, 0.0), kind == 37u);
            let e = p * p * (3.0 - 2.0 * p);
            let speed = 1.0 - abs(p * 2.0 - 1.0);
            var offset = dir * e;
            if (incoming) { offset = dir * (e - 1.0); }
            var acc = vec4f(0.0);
            for (var i = 0; i < 12; i = i + 1) {
                let q = uv - offset - dir * (f32(i) / 11.0 - 0.5) * 0.25 * speed;
                acc = acc + sample_clamped(q) * inside01(q);
            }
            return acc / 12.0;
        }
        case 39u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let aspect = aspect_ratio();
            let c = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
            let d = length(c);
            let w = sin(d * 45.0 - p * 30.0) * 0.025 * strength;
            let s = sample_clamped(uv + normalize(c + vec2f(0.0001)) * w / vec2f(aspect, 1.0));
            if (incoming) { return vec4f(s.rgb, s.a * smoothstep(0.35, 0.65, p)); }
            return s;
        }
        case 40u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let o = vec2f(0.06 * strength, 0.01 * strength);
            let r = sample_clamped(uv + o);
            let g = sample_clamped(uv);
            let b = sample_clamped(uv - o);
            let a = max(max(r.a, g.a), b.a);
            if (incoming) { return vec4f(r.r, g.g, b.b, a * smoothstep(0.4, 0.6, p)); }
            return vec4f(r.r, g.g, b.b, a);
        }
        case 41u: {
            let aspect = aspect_ratio();
            var k = p;
            var scale = 1.0 + k * 2.0;
            var ang = k * PI * 0.5;
            if (incoming) { k = 1.0 - p; scale = 1.0 / (1.0 + k * 2.0); ang = -k * PI * 0.5; }
            var q = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
            q = vec2f(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang)) / scale;
            q = q / vec2f(aspect, 1.0) + vec2f(0.5);
            let s = blur_sample(q, (1.0 - abs(p * 2.0 - 1.0)) * 2.0);
            if (incoming) { return vec4f(s.rgb, s.a * inside01(q) * smoothstep(0.4, 0.6, p)); }
            return vec4f(s.rgb, s.a * inside01(q));
        }
        case 42u: {
            var k = clamp(p * 2.0, 0.0, 1.0);
            if (incoming) { k = clamp(2.0 - p * 2.0, 0.0, 1.0); }
            let q = vec2f(0.5 + (uv.x - 0.5) / (1.0 + k * k * 6.0), uv.y);
            let s = sample_clamped(q);
            let vis = select(step(p, 0.5), step(0.5, p), incoming);
            return vec4f(s.rgb, s.a * vis);
        }
        case 43u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let n = fbm(uv * 3.0 + vec2f(p * 2.0, 0.0));
            let burn = smoothstep(0.2, 1.0, strength + n * 0.6 * strength);
            let warm = vec3f(1.0, 0.55, 0.15);
            let c = mix(src.rgb, src.rgb + warm * 1.4, burn);
            if (incoming) { return vec4f(min(c, vec3f(1.0)), src.a * step(0.5, p)); }
            return vec4f(min(c, vec3f(1.0)), src.a);
        }
        case 44u: {
            let e = p * p * (3.0 - 2.0 * p);
            let split = 1.0 - e;
            if (incoming) {
                let w = max(e, 0.0001);
                let q = vec2f((uv.x - split) / w, 0.5 + (uv.y - 0.5) / (0.85 + 0.15 * e));
                let s = sample_clamped(q);
                return vec4f(s.rgb * (0.6 + 0.4 * e), s.a * step(split, uv.x) * inside01(q));
            }
            let w = max(split, 0.0001);
            let q = vec2f(uv.x / w, 0.5 + (uv.y - 0.5) / (0.85 + 0.15 * split));
            let s = sample_clamped(q);
            return vec4f(s.rgb * (0.6 + 0.4 * split), s.a * step(uv.x, split) * inside01(q));
        }
        case 45u: {
            var sx = cos(clamp(p * 2.0, 0.0, 1.0) * PI * 0.5);
            if (incoming) { sx = sin(clamp(p * 2.0 - 1.0, 0.0, 1.0) * PI * 0.5); }
            let q = vec2f(0.5 + (uv.x - 0.5) / max(sx, 0.0001), uv.y);
            let s = sample_clamped(q);
            let vis = select(step(p, 0.5), step(0.5, p), incoming);
            return vec4f(s.rgb * (0.5 + 0.5 * sx), s.a * inside01(q) * vis);
        }
        case 46u: {
            if (!incoming) {
                return vec4f(src.rgb * (1.0 - 0.4 * p), src.a);
            }
            let y = 1.0 - bounce_out(p);
            let q = uv + vec2f(0.0, y);
            let s = sample_clamped(q);
            return vec4f(s.rgb, s.a * inside01(q));
        }
        case 47u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            let t = floor(p * 40.0);
            let off = (vec2f(hash21(vec2f(t, 1.0)), hash21(vec2f(t, 2.0))) - 0.5) * 0.08 * strength;
            let s = sample_clamped(uv + off);
            let c = mix(s.rgb, vec3f(1.0), smoothstep(0.7, 1.0, strength) * 0.6);
            if (incoming) { return vec4f(c, s.a * step(0.5, p)); }
            return vec4f(c, s.a);
        }
        case 48u: {
            if (!incoming) { return src; }
            let aspect = aspect_ratio();
            let cell = floor(uv * vec2f(16.0 * aspect, 9.0));
            let t = floor(p * 14.0);
            let show = step(hash21(cell + vec2f(t * 0.0, 1.3)), p);
            let jitter = (hash21(cell + t) - 0.5) * 0.04 * (1.0 - p);
            let s = sample_clamped(uv + vec2f(jitter, 0.0));
            return vec4f(s.rgb, s.a * show);
        }
        case 49u: {
            let strength = 1.0 - abs(p * 2.0 - 1.0);
            var acc = vec4f(0.0);
            for (var i = 0; i < 16; i = i + 1) {
                let f = 1.0 - f32(i) / 15.0 * 0.35 * strength;
                acc = acc + sample_clamped((uv - vec2f(0.5)) * f + vec2f(0.5));
            }
            let s = acc / 16.0;
            if (incoming) { return vec4f(s.rgb, s.a * smoothstep(0.4, 0.6, p)); }
            return s;
        }
        default: {
            if (incoming) { return vec4f(src.rgb, src.a * p); }
            return src;
        }
    }
}
