// 0 segments, 1 rotation (radians), 2 zoom
fn effect(uv: vec2f) -> vec4f {
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    var p = uv - vec2f(0.5);
    p.x = p.x * aspect;
    let segments = max(2.0, param(0u));
    var a = atan2(p.y, p.x) + param(1u);
    let r = length(p) / max(0.2, param(2u));
    let seg = 2.0 * PI / segments;
    a = abs((a - seg * floor(a / seg)) - seg * 0.5);
    var q = vec2f(cos(a), sin(a)) * r;
    q.x = q.x / aspect;
    return sample_tex(abs(fract(q + vec2f(0.5)) ));
}
