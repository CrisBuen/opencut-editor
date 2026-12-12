// 0 intensity, 1-3 color, 4 keep original (0..1)
fn sobel(uv: vec2f) -> f32 {
    let t = texel();
    let tl = luma(sample_tex(uv + vec2f(-t.x, -t.y)).rgb);
    let tc = luma(sample_tex(uv + vec2f(0.0, -t.y)).rgb);
    let tr = luma(sample_tex(uv + vec2f(t.x, -t.y)).rgb);
    let ml = luma(sample_tex(uv + vec2f(-t.x, 0.0)).rgb);
    let mr = luma(sample_tex(uv + vec2f(t.x, 0.0)).rgb);
    let bl = luma(sample_tex(uv + vec2f(-t.x, t.y)).rgb);
    let bc = luma(sample_tex(uv + vec2f(0.0, t.y)).rgb);
    let br = luma(sample_tex(uv + vec2f(t.x, t.y)).rgb);
    let gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    let gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
    return length(vec2f(gx, gy));
}

fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let e = clamp(sobel(uv) * (1.0 + param(0u) * 4.0), 0.0, 1.0);
    let color = vec3f(param(1u), param(2u), param(3u));
    let base = src.rgb * param(4u) * 0.6;
    return vec4f(clamp(base + color * e * 1.5, vec3f(0.0), vec3f(1.0)), src.a);
}
