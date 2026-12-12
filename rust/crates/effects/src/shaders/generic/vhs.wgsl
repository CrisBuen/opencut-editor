// 0 amount
fn effect(uv: vec2f) -> vec4f {
    let amount = param(0u);
    let t = uniforms.time;
    let wobble = (noise21(vec2f(uv.y * 8.0, t * 3.0)) - 0.5) * 0.006 * amount;
    let p = vec2f(uv.x + wobble, uv.y);
    let bleed = 0.004 * amount;
    let r = sample_clamped(p + vec2f(bleed, 0.0)).r;
    let base = sample_clamped(p);
    let b = sample_clamped(p - vec2f(bleed, 0.0)).b;
    var c = vec3f(r, base.g, b);
    let scan = 0.5 + 0.5 * sin(uv.y * uniforms.resolution.y * 1.5);
    c = c * (1.0 - amount * 0.18 * scan);
    let n = hash21(uv * uniforms.resolution + vec2f(t * 100.0)) - 0.5;
    c = c + vec3f(n * 0.12 * amount);
    let tracking = smoothstep(0.0, 0.02, abs(fract(uv.y - t * 0.15) - 0.5));
    c = mix(c + vec3f(0.15 * amount), c, tracking);
    c = mix(c, vec3f(luma(c)), 0.25 * amount);
    return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)), base.a);
}
