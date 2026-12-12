// 0 amplitude, 1 frequency, 2 speed, 3 direction (0 horizontal, 1 vertical)
fn effect(uv: vec2f) -> vec4f {
    let t = uniforms.time * param(2u) * 4.0;
    let amp = param(0u) * 0.03;
    let freq = param(1u) * 20.0;
    var p = uv;
    if (param(3u) < 0.5) {
        p.x = p.x + sin(uv.y * freq + t) * amp;
    } else {
        p.y = p.y + sin(uv.x * freq + t) * amp;
    }
    return sample_clamped(p);
}
