// 0 intensity, 1-3 shadow tint rgb, 4-6 highlight tint rgb, 7 saturation,
// 8 contrast, 9 fade, 10 monochrome, 11 warmth, 12 brightness
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    var c = src.rgb;
    let shadow_tint = vec3f(param(1u), param(2u), param(3u));
    let highlight_tint = vec3f(param(4u), param(5u), param(6u));

    c = c + vec3f(param(12u));
    c = (c - 0.5) * (1.0 + param(8u)) + 0.5;
    let l = luma(c);
    c = c + shadow_tint * (1.0 - smoothstep(0.0, 0.6, l)) + highlight_tint * smoothstep(0.4, 1.0, l);
    let warm = param(11u);
    c = c * vec3f(1.0 + warm * 0.15, 1.0 + warm * 0.03, 1.0 - warm * 0.15);
    c = mix(vec3f(luma(c)), c, 1.0 + param(7u));
    c = mix(c, vec3f(luma(c)), param(10u));
    c = mix(c, c * 0.82 + vec3f(0.1), param(9u));
    c = clamp(c, vec3f(0.0), vec3f(1.0));
    return vec4f(mix(src.rgb, c, param(0u)), src.a);
}
