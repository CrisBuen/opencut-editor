// 0 angle (radians), 1 radius
fn effect(uv: vec2f) -> vec4f {
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    var p = uv - vec2f(0.5);
    p.x = p.x * aspect;
    let radius = max(0.01, param(1u));
    let d = length(p);
    if (d < radius) {
        let k = (radius - d) / radius;
        let a = param(0u) * k * k;
        let c = cos(a);
        let s = sin(a);
        p = vec2f(p.x * c - p.y * s, p.x * s + p.y * c);
    }
    p.x = p.x / aspect;
    return sample_clamped(p + vec2f(0.5));
}
