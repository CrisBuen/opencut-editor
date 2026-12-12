// 0 levels, 1 outline strength
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let levels = max(2.0, param(0u));
    var c = floor(src.rgb * levels + 0.5) / levels;
    let t = texel();
    let gx = luma(sample_tex(uv + vec2f(t.x, 0.0)).rgb) - luma(sample_tex(uv - vec2f(t.x, 0.0)).rgb);
    let gy = luma(sample_tex(uv + vec2f(0.0, t.y)).rgb) - luma(sample_tex(uv - vec2f(0.0, t.y)).rgb);
    let edge = smoothstep(0.08, 0.25, length(vec2f(gx, gy)));
    c = c * (1.0 - edge * param(1u));
    return vec4f(c, src.a);
}
