// Overlay particles.
// 0 mode: 0 snow, 1 rain, 2 hearts, 3 sparkles, 4 bubbles, 5 confetti, 6 bokeh, 7 dust, 8 fireflies
// 1 density, 2 speed, 3 size, 4..6 tint rgb, 7 opacity
fn heart_shape(p: vec2f) -> f32 {
    let q = vec2f(abs(p.x), -p.y + 0.25);
    let d = length(q - vec2f(0.25, 0.0)) - 0.32;
    let tri = (q.x + q.y * 0.9) - 0.55;
    return min(d, max(tri, -q.y + 0.0 - 0.6 + 0.6));
}

fn layer(uv: vec2f, mode: u32, scale: f32, t: f32, density: f32, size: f32, seed: f32) -> vec4f {
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    var p = vec2f(uv.x * aspect, uv.y) * scale;
    var fall = vec2f(0.0, 1.0);
    if (mode == 1u) { fall = vec2f(-0.15, 4.0); }
    if (mode == 4u || mode == 8u) { fall = vec2f(0.0, -0.5); }
    if (mode == 6u || mode == 7u) { fall = vec2f(0.1, -0.08); }
    p = p - fall * t;
    let cell = floor(p);
    let local = fract(p) - 0.5;
    let h = hash21(cell + seed);
    if (h > density) { return vec4f(0.0); }
    let jitter = vec2f(hash21(cell + seed + 7.1), hash21(cell + seed + 3.3)) - 0.5;
    var q = local - jitter * 0.6;
    if (mode == 0u || mode == 7u) { q.x = q.x + sin(t * 2.0 + h * 30.0) * 0.15; }
    let s = size * (0.5 + hash21(cell + seed + 1.7));
    var a = 0.0;
    var col = vec3f(1.0);
    switch mode {
        case 1u: {
            a = (1.0 - smoothstep(0.0, 0.02 * s, abs(q.x))) * (1.0 - smoothstep(0.1, 0.35 * s + 0.1, abs(q.y)));
            col = vec3f(0.75, 0.85, 1.0);
            a = a * 0.6;
        }
        case 2u: {
            let d = heart_shape(q / (0.25 * s));
            a = 1.0 - smoothstep(0.0, 0.08, d);
            col = mix(vec3f(1.0, 0.25, 0.45), vec3f(1.0, 0.5, 0.7), h);
        }
        case 3u: {
            let tw = 0.5 + 0.5 * sin(t * 6.0 + h * 40.0);
            let r = length(q);
            let cross = max(1.0 - smoothstep(0.0, 0.015 * s, abs(q.x)) , 1.0 - smoothstep(0.0, 0.015 * s, abs(q.y))) * (1.0 - smoothstep(0.0, 0.3 * s, r));
            a = (cross + (1.0 - smoothstep(0.0, 0.05 * s, r))) * tw;
            col = vec3f(1.0, 0.95, 0.8);
        }
        case 4u: {
            let r = length(q);
            let ring = 1.0 - smoothstep(0.0, 0.03, abs(r - 0.18 * s));
            let shine = 1.0 - smoothstep(0.0, 0.04 * s, length(q - vec2f(-0.07, -0.07) * s));
            a = (ring * 0.7 + shine * 0.8);
            col = vec3f(0.85, 0.95, 1.0);
        }
        case 5u: {
            let ang = t * 3.0 + h * 20.0;
            let rq = vec2f(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang));
            a = step(abs(rq.x), 0.09 * s) * step(abs(rq.y), 0.04 * s);
            col = hsv_to_rgb(vec3f(h * 7.0, 0.75, 1.0));
        }
        case 6u: {
            let r = length(q);
            a = (1.0 - smoothstep(0.25 * s, 0.3 * s, r)) * 0.35;
            col = hsv_to_rgb(vec3f(0.08 + h * 0.15, 0.5, 1.0));
        }
        case 8u: {
            let r = length(q);
            let tw = 0.4 + 0.6 * sin(t * 3.0 + h * 50.0);
            a = exp(-r * r / (0.004 * s * s)) * max(tw, 0.0);
            col = vec3f(0.85, 1.0, 0.45);
        }
        default: {
            let r = length(q);
            a = 1.0 - smoothstep(0.04 * s, 0.07 * s, r);
            if (mode == 7u) { a = a * 0.5; col = vec3f(1.0, 0.95, 0.85); }
        }
    }
    return vec4f(col, clamp(a, 0.0, 1.0));
}

fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let mode = u32(param(0u) + 0.5);
    let density = clamp(param(1u), 0.0, 1.0);
    let t = uniforms.time * (0.1 + param(2u) * 1.5);
    let size = 0.3 + param(3u) * 1.7;
    let tint = vec3f(param(4u), param(5u), param(6u));
    let opacity = param(7u);
    var acc = vec4f(0.0);
    for (var i = 0; i < 3; i = i + 1) {
        let fi = f32(i);
        let l = layer(uv, mode, 6.0 + fi * 5.0, t * (1.0 + fi * 0.4), density, size * (1.0 - fi * 0.25), fi * 17.0);
        acc = vec4f(mix(acc.rgb, l.rgb, l.a), max(acc.a, l.a));
    }
    let col = acc.rgb * tint;
    let a = acc.a * opacity;
    let out_rgb = mix(src.rgb, col, a);
    return vec4f(out_rgb, max(src.a, a));
}
