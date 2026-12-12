// 0 intensity, 1 speed, 2 hue (0..1)
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let t = uniforms.time * (0.2 + param(1u));
    let p1 = vec2f(0.15 + 0.3 * sin(t * 0.7), 0.2 + 0.25 * cos(t * 0.5));
    let p2 = vec2f(0.85 + 0.2 * cos(t * 0.6), 0.75 + 0.2 * sin(t * 0.8));
    let l1 = exp(-distance(uv, p1) * 3.5);
    let l2 = exp(-distance(uv, p2) * 4.0);
    let hue = param(2u);
    let c1 = hsv_to_rgb(vec3f(fract(hue), 0.75, 1.0));
    let c2 = hsv_to_rgb(vec3f(fract(hue + 0.08), 0.85, 1.0));
    let leak = (c1 * l1 + c2 * l2) * param(0u);
    let c = vec3f(1.0) - (vec3f(1.0) - src.rgb) * (vec3f(1.0) - leak);
    return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)), src.a);
}
