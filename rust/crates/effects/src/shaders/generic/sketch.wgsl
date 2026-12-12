// 0 amount, 1 line darkness
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let t = texel() * 1.5;
    let gx = luma(sample_tex(uv + vec2f(t.x, 0.0)).rgb) - luma(sample_tex(uv - vec2f(t.x, 0.0)).rgb);
    let gy = luma(sample_tex(uv + vec2f(0.0, t.y)).rgb) - luma(sample_tex(uv - vec2f(0.0, t.y)).rgb);
    let edge = clamp(length(vec2f(gx, gy)) * (2.0 + param(1u) * 6.0), 0.0, 1.0);
    let paper = vec3f(0.97, 0.96, 0.93);
    let hatch = 0.92 + 0.08 * step(0.5, fract((uv.x + uv.y) * uniforms.resolution.y / 6.0));
    let shade = mix(1.0, hatch, 1.0 - luma(src.rgb));
    let sk = paper * shade * (1.0 - edge);
    return vec4f(mix(src.rgb, sk, param(0u)), src.a);
}
