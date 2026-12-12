// 0 amount, 1 size
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let size = max(1.0, param(1u));
    let cell = floor(uv * uniforms.resolution / size);
    let n = hash21(cell + vec2f(floor(uniforms.time * 24.0) * 13.0)) - 0.5;
    let l = luma(src.rgb);
    let weight = 1.0 - abs(l - 0.5) * 1.2;
    return vec4f(clamp(src.rgb + vec3f(n * param(0u) * 0.4 * weight), vec3f(0.0), vec3f(1.0)), src.a);
}
