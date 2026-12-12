// 0 amount (-1 pinch .. 1 bulge)
fn effect(uv: vec2f) -> vec4f {
    let p = uv - vec2f(0.5);
    let r = length(p) * 2.0;
    let k = param(0u);
    let f = 1.0 + k * (r * r - 1.0) * 0.5;
    let q = p * mix(1.0, f, step(r, 1.4));
    return sample_clamped(q + vec2f(0.5));
}
