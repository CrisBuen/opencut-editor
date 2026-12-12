// 0 dot size, 1 colorize (0 mono, 1 color)
fn effect(uv: vec2f) -> vec4f {
    let size = max(3.0, param(0u));
    let px = uv * uniforms.resolution;
    let a = 0.785398;
    let rot = mat2x2f(cos(a), -sin(a), sin(a), cos(a));
    let rp = rot * px;
    let cell = floor(rp / size);
    let center_r = (cell + 0.5) * size;
    let center = transpose(rot) * center_r;
    let src = sample_clamped(center / uniforms.resolution);
    let l = luma(src.rgb);
    let radius = (1.0 - l) * size * 0.7;
    let d = distance(rp, center_r);
    let ink = 1.0 - smoothstep(radius - 1.0, radius + 1.0, d);
    let paper = vec3f(1.0);
    let ink_color = mix(vec3f(0.0), src.rgb * 0.6, param(1u));
    let orig = sample_tex(uv);
    return vec4f(mix(paper, ink_color, ink), orig.a);
}
