// Distortions.
// 0 mode: 0 spin blur, 1 water ripple, 2 heat haze, 3 bulge, 4 pinch, 5 tiles, 6 scroll split,
// 7 jelly wobble, 8 radial blur (zoom from point), 9 shatter
// 1 amount, 2 speed, 3 center x, 4 center y, 5 count
fn effect(uv: vec2f) -> vec4f {
    let mode = u32(param(0u) + 0.5);
    let amount = param(1u);
    let t = uniforms.time * (0.2 + param(2u) * 2.0);
    let center = vec2f(param(3u), param(4u));
    let count = max(param(5u), 1.0);
    let aspect = uniforms.resolution.x / uniforms.resolution.y;
    var c = (uv - center) * vec2f(aspect, 1.0);
    switch mode {
        case 0u: {
            var acc = vec4f(0.0);
            for (var i = 0; i < 20; i = i + 1) {
                let a = (f32(i) / 19.0 - 0.5) * amount * 0.4;
                let q = vec2f(c.x * cos(a) - c.y * sin(a), c.x * sin(a) + c.y * cos(a));
                acc = acc + sample_clamped(q / vec2f(aspect, 1.0) + center);
            }
            return acc / 20.0;
        }
        case 1u: {
            let d = length(c);
            let w = sin(d * 40.0 - t * 6.0) * 0.012 * amount / (1.0 + d * 4.0);
            return sample_clamped(uv + normalize(c + vec2f(0.0001)) * w / vec2f(aspect, 1.0));
        }
        case 2u: {
            let n = noise21(uv * vec2f(8.0, 20.0) + vec2f(0.0, -t * 2.0)) - 0.5;
            return sample_clamped(uv + vec2f(n * 0.015 * amount, n * 0.008 * amount));
        }
        case 3u, 4u: {
            let d = length(c);
            let r = 0.6;
            var k = 1.0;
            if (d < r) {
                let f = 1.0 - d / r;
                k = select(1.0 + f * f * amount, 1.0 / (1.0 + f * f * amount), mode == 3u);
            }
            return sample_clamped(c / k / vec2f(aspect, 1.0) + center);
        }
        case 5u: {
            return sample_tex(fract(uv * count));
        }
        case 6u: {
            let band = floor(uv.y * count);
            let dir = select(-1.0, 1.0, band % 2.0 < 0.5);
            return sample_tex(vec2f(fract(uv.x + dir * t * 0.1 * amount), uv.y));
        }
        case 7u: {
            let q = uv + vec2f(sin(uv.y * 10.0 + t * 4.0), cos(uv.x * 10.0 + t * 3.0)) * 0.01 * amount;
            return sample_clamped(q);
        }
        case 8u: {
            var acc = vec4f(0.0);
            for (var i = 0; i < 20; i = i + 1) {
                let f = 1.0 - f32(i) / 19.0 * 0.25 * amount;
                acc = acc + sample_clamped((uv - center) * f + center);
            }
            return acc / 20.0;
        }
        case 9u: {
            let cells = vec2f(count * aspect, count);
            let id = floor(uv * cells);
            let off = (vec2f(hash21(id), hash21(id + 5.0)) - 0.5) * 0.05 * amount;
            let s = sample_clamped(uv + off);
            let edge_line = step(0.96, max(fract(uv.x * cells.x), fract(uv.y * cells.y)));
            return vec4f(mix(s.rgb, vec3f(1.0), edge_line * 0.4 * min(amount, 1.0)), s.a);
        }
        default: { return sample_tex(uv); }
    }
}
