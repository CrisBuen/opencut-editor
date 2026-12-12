// 0 bar size (0..0.5), 1 orientation (0 horizontal bars, 1 vertical)
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    let size = param(0u);
    var coord = uv.y;
    if (param(1u) > 0.5) {
        coord = uv.x;
    }
    let bar = step(coord, size) + step(1.0 - size, coord);
    return vec4f(mix(src.rgb, vec3f(0.0), clamp(bar, 0.0, 1.0)), max(src.a, clamp(bar, 0.0, 1.0)));
}
