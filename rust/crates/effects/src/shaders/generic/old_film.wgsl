// 0 amount
fn effect(uv: vec2f) -> vec4f {
    let amount = param(0u);
    let t = uniforms.time;
    let frame = floor(t * 18.0);
    let jitter = (hash21(vec2f(frame, 2.0)) - 0.5) * 0.004 * amount;
    let src = sample_clamped(uv + vec2f(0.0, jitter));
    let l = luma(src.rgb);
    var sepia = vec3f(l * 1.07, l * 0.86, l * 0.62);
    let flicker = 1.0 + (hash21(vec2f(frame, 7.0)) - 0.5) * 0.15 * amount;
    sepia = sepia * flicker;
    let scratch_x = hash21(vec2f(frame, 11.0));
    let scratch = 1.0 - smoothstep(0.0, 0.0015, abs(uv.x - scratch_x)) * step(0.6, hash21(vec2f(frame, 13.0)));
    sepia = sepia * mix(1.0, scratch, amount);
    let dust = step(0.9985, hash21(floor(uv * uniforms.resolution / 3.0) + vec2f(frame)));
    sepia = mix(sepia, vec3f(0.1), dust * amount);
    let d = distance(uv, vec2f(0.5));
    sepia = sepia * (1.0 - smoothstep(0.35, 0.8, d) * 0.6 * amount);
    return vec4f(mix(src.rgb, clamp(sepia, vec3f(0.0), vec3f(1.0)), amount), src.a);
}
