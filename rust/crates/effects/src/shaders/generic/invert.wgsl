// 0 amount
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    return vec4f(mix(src.rgb, vec3f(1.0) - src.rgb, param(0u)), src.a);
}
