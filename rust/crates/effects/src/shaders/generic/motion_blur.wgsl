// 0 amount, 1 angle (radians)
fn effect(uv: vec2f) -> vec4f {
    let dir = vec2f(cos(param(1u)), sin(param(1u))) * param(0u) * 0.05;
    var acc = vec4f(0.0);
    for (var i = 0; i < 24; i = i + 1) {
        let k = f32(i) / 23.0 - 0.5;
        acc = acc + sample_clamped(uv + dir * k);
    }
    return acc / 24.0;
}
