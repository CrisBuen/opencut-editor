// 0 amount, 1 center x, 2 center y
fn effect(uv: vec2f) -> vec4f {
    let center = vec2f(param(1u), param(2u));
    let dir = uv - center;
    var acc = vec4f(0.0);
    let strength = param(0u) * 0.25;
    for (var i = 0; i < 24; i = i + 1) {
        let s = 1.0 - strength * (f32(i) / 23.0);
        acc = acc + sample_clamped(center + dir * s);
    }
    return acc / 24.0;
}
