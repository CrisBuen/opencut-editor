// 0 rate (flashes per second), 1 intensity, 2 mode (0 white flash, 1 black blink, 2 invert)
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let phase = fract(uniforms.time * max(0.5, param(0u)));
    let on = 1.0 - smoothstep(0.0, 0.35, phase);
    let k = on * param(1u);
    let mode = u32(param(2u) + 0.5);
    var c = src.rgb;
    if (mode == 0u) {
        c = mix(c, vec3f(1.0), k);
    } else if (mode == 1u) {
        c = c * (1.0 - k);
    } else {
        c = mix(c, vec3f(1.0) - c, step(0.5, k));
    }
    return vec4f(c, src.a);
}
