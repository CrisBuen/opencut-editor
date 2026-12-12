// 0 amount (0..1), 1 angle (radians)
fn effect(uv: vec2f) -> vec4f {
    let dir = vec2f(cos(param(1u)), sin(param(1u))) * param(0u) * 0.03;
    let r = sample_clamped(uv + dir);
    let g = sample_tex(uv);
    let b = sample_clamped(uv - dir);
    return vec4f(r.r, g.g, b.b, max(g.a, max(r.a, b.a)));
}
