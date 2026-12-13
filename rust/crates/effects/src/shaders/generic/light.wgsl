// Light overlays.
// 0 mode: 0 lens flare, 1 light rays, 2 rainbow, 3 shine sweep, 4 neon border, 5 sun glow,
// 6 disco, 7 lightning flash
// 1 intensity, 2 speed, 3 x, 4 y, 5..7 color
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let mode = u32(param(0u) + 0.5);
    let k = param(1u);
    let t = uniforms.time * (0.2 + param(2u) * 2.0);
    let pos = vec2f(param(3u), param(4u));
    let tint = vec3f(param(5u), param(6u), param(7u));
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    let c = (uv - pos) * vec2f(aspect, 1.0);
    var add = vec3f(0.0);
    switch mode {
        case 0u: {
            let d = length(c);
            add = tint * (exp(-d * 8.0) * 1.2 + exp(-d * 30.0));
            let axis = vec2f(0.5) - pos;
            for (var i = 1; i < 5; i = i + 1) {
                let gp = pos + axis * (f32(i) * 0.45);
                let gd = length((uv - gp) * vec2f(aspect, 1.0));
                let ring = exp(-pow(gd - 0.04 * f32(i), 2.0) * 3000.0);
                add = add + hsv_to_rgb(vec3f(f32(i) * 0.18, 0.6, 1.0)) * (ring * 0.4 + exp(-gd * 25.0) * 0.25);
            }
            add = add + tint * exp(-abs(c.y) * 120.0) * 0.4;
        }
        case 1u: {
            let a = atan2(c.y, c.x);
            let rays = pow(0.5 + 0.5 * sin(a * 12.0 + t), 4.0) * 0.6 + pow(0.5 + 0.5 * sin(a * 7.0 - t * 0.7), 6.0) * 0.4;
            add = tint * rays * exp(-length(c) * 1.5) + tint * exp(-length(c) * 5.0) * 0.5;
        }
        case 2u: {
            let d = length(uv - vec2f(0.5, 1.3));
            let band = smoothstep(0.0, 0.1, d - 0.75) * (1.0 - smoothstep(0.1, 0.25, d - 0.75));
            add = hsv_to_rgb(vec3f((d - 0.75) * 4.0, 0.8, 1.0)) * band * 0.6;
        }
        case 3u: {
            let x = fract(t * 0.35) * 2.6 - 0.8;
            let v = uv.x + uv.y * 0.4 - x;
            add = tint * exp(-v * v * 400.0) * 0.9;
        }
        case 4u: {
            let e = min(min(uv.x, 1.0 - uv.x) * aspect, min(uv.y, 1.0 - uv.y));
            let pulse = 0.7 + 0.3 * sin(t * 3.0);
            let col = hsv_to_rgb(vec3f(fract(uv.x * 0.5 + uv.y * 0.5 + t * 0.2), 0.8, 1.0));
            add = mix(tint, col, 0.6) * (exp(-e * 60.0) + exp(-abs(e - 0.02) * 300.0)) * pulse;
        }
        case 5u: {
            add = tint * exp(-length(c) * 2.2) * 0.9;
        }
        case 6u: {
            for (var i = 0; i < 6; i = i + 1) {
                let fi = f32(i);
                let p = vec2f(0.5 + 0.4 * sin(t * (0.7 + fi * 0.13) + fi * 2.0), 0.5 + 0.4 * cos(t * (0.9 + fi * 0.11) + fi));
                let d = length((uv - p) * vec2f(aspect, 1.0));
                add = add + hsv_to_rgb(vec3f(fi / 6.0 + t * 0.1, 0.9, 1.0)) * exp(-d * 6.0) * 0.5;
            }
        }
        case 7u: {
            let beat = floor(t * 1.5);
            let on = step(0.7, hash21(vec2f(beat, 3.0))) * (1.0 - fract(t * 1.5));
            add = tint * on * 1.2;
        }
        default: {}
    }
    let out_rgb = vec3f(1.0) - (vec3f(1.0) - src.rgb) * (vec3f(1.0) - clamp(add * k, vec3f(0.0), vec3f(1.0)));
    return vec4f(out_rgb, src.a);
}
