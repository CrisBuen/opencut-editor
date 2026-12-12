// 0 block size in pixels
fn effect(uv: vec2f) -> vec4f {
    let size = max(1.0, param(0u));
    let cells = uniforms.resolution / size;
    let p = (floor(uv * cells) + 0.5) / cells;
    return sample_tex(p);
}
