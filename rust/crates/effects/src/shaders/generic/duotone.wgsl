// 0-2 shadow color, 3-5 highlight color, 6 amount
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let l = smoothstep(0.05, 0.95, luma(src.rgb));
    let c = mix(vec3f(param(0u), param(1u), param(2u)), vec3f(param(3u), param(4u), param(5u)), l);
    return vec4f(mix(src.rgb, c, param(6u)), src.a);
}
