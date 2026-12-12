// 0 grid size (2..6), 1 gap
fn effect(uv: vec2f) -> vec4f {
    let n = max(1.0, floor(param(0u) + 0.5));
    let cell = fract(uv * n);
    let gap = param(1u) * 0.1;
    let inside = step(gap, cell.x) * step(gap, cell.y) * step(cell.x, 1.0 - gap) * step(cell.y, 1.0 - gap);
    let p = (cell - vec2f(gap)) / max(vec2f(0.01), vec2f(1.0 - 2.0 * gap));
    let s = sample_clamped(p);
    return vec4f(s.rgb * inside, mix(1.0, s.a, inside));
}
