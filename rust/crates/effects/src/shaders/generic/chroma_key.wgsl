// 0-2 key color, 3 tolerance, 4 softness, 5 spill suppression
fn rgb_to_uv(c: vec3f) -> vec2f {
    return vec2f(
        -0.169 * c.r - 0.331 * c.g + 0.5 * c.b,
        0.5 * c.r - 0.419 * c.g - 0.081 * c.b,
    );
}

fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let key = vec3f(param(0u), param(1u), param(2u));
    let d = distance(rgb_to_uv(src.rgb), rgb_to_uv(key));
    let tol = param(3u) * 0.3;
    let soft = max(0.001, param(4u) * 0.2);
    let mask = smoothstep(tol, tol + soft, d);
    var c = src.rgb;
    let spill = param(5u);
    let key_l = luma(key);
    let desat = mix(c, vec3f(luma(c)), (1.0 - smoothstep(tol, tol + soft * 4.0, d)) * spill);
    c = mix(c, desat, step(0.001, key_l));
    return vec4f(c, src.a * mask);
}
