// 0 amount, 1 speed, 2 zoom compensation
fn effect(uv: vec2f) -> vec4f {
    let t = uniforms.time * (2.0 + param(1u) * 18.0);
    let amount = param(0u) * 0.04;
    let off = vec2f(noise21(vec2f(t, 1.3)) - 0.5, noise21(vec2f(3.7, t)) - 0.5) * 2.0 * amount;
    let rot = (noise21(vec2f(t * 0.7, 8.1)) - 0.5) * amount * 2.0;
    let zoom = 1.0 + amount * 2.5 * param(2u);
    var p = (uv - vec2f(0.5)) / zoom;
    let c = cos(rot);
    let s = sin(rot);
    p = vec2f(p.x * c - p.y * s, p.x * s + p.y * c);
    return sample_clamped(p + vec2f(0.5) + off);
}
