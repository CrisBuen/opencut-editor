// Frames.
// 0 mode: 0 rounded corners, 1 border, 2 blurred fill, 3 film frame, 4 polaroid
// 1 size, 2 radius / blur, 3..5 color
fn rounded_box(p: vec2f, b: vec2f, r: f32) -> f32 {
    let q = abs(p) - b + vec2f(r);
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn effect(uv: vec2f) -> vec4f {
    let mode = u32(param(0u) + 0.5);
    let size = param(1u);
    let radius = param(2u);
    let col = vec3f(param(3u), param(4u), param(5u));
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    let p = (uv - vec2f(0.5)) * vec2f(aspect, 1.0);
    switch mode {
        case 0u: {
            let src = sample_tex(uv);
            let d = rounded_box(p, vec2f(aspect * 0.5, 0.5), radius * 0.5);
            return vec4f(src.rgb, src.a * (1.0 - smoothstep(-0.002, 0.002, d)));
        }
        case 1u: {
            let src = sample_tex(uv);
            let d = rounded_box(p, vec2f(aspect * 0.5, 0.5) - vec2f(size * 0.2), radius * 0.3);
            let m = smoothstep(-0.002, 0.002, d);
            return vec4f(mix(src.rgb, col, m), max(src.a, m));
        }
        case 2u: {
            let s = 1.0 - size * 0.5;
            let inner = (uv - vec2f(0.5)) / s + vec2f(0.5);
            let inside = step(0.0, inner.x) * step(inner.x, 1.0) * step(0.0, inner.y) * step(inner.y, 1.0);
            var acc = vec4f(0.0);
            let r = 0.02 + radius * 0.06;
            for (var i = 0; i < 24; i = i + 1) {
                let a = f32(i) * 2.39996;
                let rr = r * sqrt((f32(i) + 0.5) / 24.0);
                acc = acc + sample_clamped(uv + vec2f(cos(a), sin(a)) * rr);
            }
            let bg = acc / 24.0;
            let fg = sample_clamped(inner);
            return vec4f(mix(bg.rgb * 0.8, fg.rgb, inside * fg.a), 1.0);
        }
        case 3u: {
            let src = sample_tex(uv);
            let bar = 0.08 + size * 0.1;
            let side = step(uv.x, bar * 0.6) + step(1.0 - bar * 0.6, uv.x);
            let holes = side * step(0.5, fract(uv.y * 12.0 + uniforms.time * 2.0)) * step(abs(fract(uv.x / (bar * 0.6)) - 0.5), 0.25);
            let frame_col = mix(vec3f(0.05), vec3f(0.9), holes);
            let s = sample_clamped(vec2f((uv.x - bar * 0.6) / (1.0 - bar * 1.2), uv.y));
            return vec4f(select(s.rgb, frame_col, side > 0.5), 1.0);
        }
        case 4u: {
            let m = 0.05 + size * 0.05;
            let inner = vec2f((uv.x - m) / (1.0 - 2.0 * m), (uv.y - m) / (1.0 - m * 4.0));
            let inside = step(0.0, inner.x) * step(inner.x, 1.0) * step(0.0, inner.y) * step(inner.y, 1.0);
            let s = sample_clamped(inner);
            return vec4f(mix(col, s.rgb, inside), 1.0);
        }
        default: { return sample_tex(uv); }
    }
}
