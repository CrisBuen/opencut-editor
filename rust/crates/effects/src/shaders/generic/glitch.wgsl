// 0 amount, 1 speed
fn effect(uv: vec2f) -> vec4f {
    let amount = param(0u);
    let t = floor(uniforms.time * (4.0 + param(1u) * 20.0));
    let band = floor(uv.y * 24.0);
    let r = hash21(vec2f(band, t));
    var offset = 0.0;
    if (r > 1.0 - amount * 0.6) {
        offset = (hash21(vec2f(t, band + 3.0)) - 0.5) * 0.15 * amount;
    }
    let shift = 0.012 * amount * (hash21(vec2f(t, 9.0)) - 0.2);
    let base_uv = vec2f(uv.x + offset, uv.y);
    let cr = sample_clamped(base_uv + vec2f(shift, 0.0));
    let cg = sample_clamped(base_uv);
    let cb = sample_clamped(base_uv - vec2f(shift, 0.0));
    var c = vec3f(cr.r, cg.g, cb.b);
    let line = step(0.995 - amount * 0.02, hash21(vec2f(floor(uv.y * uniforms.resolution.y), t)));
    c = mix(c, vec3f(1.0) - c, line * amount);
    return vec4f(c, max(cg.a, max(cr.a, cb.a)));
}
