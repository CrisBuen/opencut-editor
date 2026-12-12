// 0 intensity, 1 radius (px), 2 threshold
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let t = texel() * max(1.0, param(1u));
    var acc = vec3f(0.0);
    var total = 0.0;
    for (var ring = 1; ring <= 3; ring = ring + 1) {
        for (var i = 0; i < 12; i = i + 1) {
            let a = f32(i) / 12.0 * 2.0 * PI + f32(ring) * 0.4;
            let off = vec2f(cos(a), sin(a)) * t * f32(ring) / 3.0;
            let s = sample_clamped(uv + off);
            let bright = max(vec3f(0.0), s.rgb - vec3f(param(2u))) * s.a;
            let w = 1.0 / f32(ring);
            acc = acc + bright * w;
            total = total + w;
        }
    }
    let glow = acc / total;
    let c = src.rgb + glow * param(0u) * 3.0;
    return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)), max(src.a, clamp(luma(glow) * param(0u) * 3.0, 0.0, 1.0)));
}
