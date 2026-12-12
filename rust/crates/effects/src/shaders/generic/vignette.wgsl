// 0 amount, 1 softness, 2 roundness (0 = follow aspect, 1 = circle)
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    var d = uv - vec2f(0.5);
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    d.x = mix(d.x, d.x * aspect, param(2u));
    let dist = length(d) * 1.4142;
    let soft = max(0.01, param(1u));
    let v = smoothstep(1.0 - soft, 1.0 + soft * 0.2, dist + (1.0 - param(0u)) * 0.6 - 0.1);
    return vec4f(src.rgb * (1.0 - v * param(0u)), src.a);
}
