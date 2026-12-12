// 0 brightness, 1 contrast, 2 saturation, 3 exposure, 4 temperature, 5 tint,
// 6 highlights, 7 shadows, 8 hue (radians), 9 vibrance, 10 fade,
// 11 vignette, 12 sharpen, 13 grain
fn effect(uv: vec2f) -> vec4f {
    var src = sample_tex(uv);
    var c = src.rgb;

    let sharpen = param(12u);
    if (sharpen > 0.0) {
        let t = texel();
        let blur = (sample_tex(uv + vec2f(t.x, 0.0)).rgb + sample_tex(uv - vec2f(t.x, 0.0)).rgb
            + sample_tex(uv + vec2f(0.0, t.y)).rgb + sample_tex(uv - vec2f(0.0, t.y)).rgb) * 0.25;
        c = c + (c - blur) * sharpen * 2.0;
    }

    c = c * pow(2.0, param(3u));
    c = c + vec3f(param(0u) * 0.5);
    c = (c - 0.5) * (1.0 + param(1u)) + 0.5;

    let temp = param(4u);
    let tint = param(5u);
    c = c * vec3f(1.0 + temp * 0.2, 1.0 + tint * 0.15, 1.0 - temp * 0.2);

    let l = luma(c);
    let hl = smoothstep(0.5, 1.0, l);
    let sh = 1.0 - smoothstep(0.0, 0.5, l);
    c = c + vec3f(param(6u) * 0.35 * hl) + vec3f(param(7u) * 0.35 * sh);

    let hue = param(8u);
    if (abs(hue) > 0.0001) {
        var hsv = rgb_to_hsv(clamp(c, vec3f(0.0), vec3f(1.0)));
        hsv.x = fract(hsv.x + hue / (2.0 * PI));
        c = hsv_to_rgb(hsv);
    }

    let gray = vec3f(luma(c));
    c = mix(gray, c, 1.0 + param(2u));
    let vib = param(9u);
    let mx = max(c.r, max(c.g, c.b));
    let mn = min(c.r, min(c.g, c.b));
    let sat = mx - mn;
    c = mix(vec3f(luma(c)), c, 1.0 + vib * (1.0 - sat));

    c = mix(c, c * 0.8 + vec3f(0.12), param(10u));

    let d = distance(uv, vec2f(0.5));
    c = c * (1.0 - param(11u) * smoothstep(0.3, 0.85, d));

    let grain = param(13u);
    if (grain > 0.0) {
        let n = hash21(uv * uniforms.resolution + vec2f(uniforms.time * 61.0, uniforms.time * 17.0)) - 0.5;
        c = c + vec3f(n * grain * 0.25);
    }

    return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)), src.a);
}
