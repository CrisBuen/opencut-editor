// 0 mode: 0 left->right, 1 top->bottom, 2 quad, 3 right->left
fn effect(uv: vec2f) -> vec4f {
    let mode = u32(param(0u) + 0.5);
    var p = uv;
    if (mode == 0u) {
        p.x = select(1.0 - uv.x, uv.x, uv.x < 0.5);
    } else if (mode == 1u) {
        p.y = select(1.0 - uv.y, uv.y, uv.y < 0.5);
    } else if (mode == 2u) {
        p = abs(fract(uv * 2.0 + 1.0) * 2.0 - 1.0);
        p = 1.0 - p;
    } else {
        p.x = select(1.0 - uv.x, uv.x, uv.x > 0.5);
    }
    return sample_tex(p);
}
