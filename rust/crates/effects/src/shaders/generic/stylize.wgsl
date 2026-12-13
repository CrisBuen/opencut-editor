// Stylize looks.
// 0 mode: 0 cartoon, 1 oil paint, 2 emboss, 3 thermal, 4 night vision, 5 hex mosaic,
// 6 crosshatch, 7 color pop, 8 cross process, 9 color pencil, 10 crt, 11 dither, 12 watercolor, 13 pop art
// 1 amount (0..1), 2 hue (color pop), 3 tolerance, 4 levels
fn sobel(uv: vec2f) -> f32 {
    let t = texel();
    let tl = luma(sample_clamped(uv + vec2f(-t.x, -t.y)).rgb);
    let tm = luma(sample_clamped(uv + vec2f(0.0, -t.y)).rgb);
    let tr = luma(sample_clamped(uv + vec2f(t.x, -t.y)).rgb);
    let ml = luma(sample_clamped(uv + vec2f(-t.x, 0.0)).rgb);
    let mr = luma(sample_clamped(uv + vec2f(t.x, 0.0)).rgb);
    let bl = luma(sample_clamped(uv + vec2f(-t.x, t.y)).rgb);
    let bm = luma(sample_clamped(uv + vec2f(0.0, t.y)).rgb);
    let br = luma(sample_clamped(uv + vec2f(t.x, t.y)).rgb);
    let gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    let gy = -tl - 2.0 * tm - tr + bl + 2.0 * bm + br;
    return length(vec2f(gx, gy));
}

fn bayer4(p: vec2f) -> f32 {
    let x = u32(p.x) % 4u;
    let y = u32(p.y) % 4u;
    var m = array<f32, 16>(0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
    return (m[y * 4u + x] + 0.5) / 16.0;
}

fn styled(uv: vec2f, mode: u32) -> vec4f {
    let src = sample_tex(uv);
    let levels = max(param(4u), 2.0);
    switch mode {
        case 0u: {
            let q = floor(src.rgb * levels + 0.5) / levels;
            let e = smoothstep(0.25, 0.6, sobel(uv));
            return vec4f(q * (1.0 - e), src.a);
        }
        case 1u: {
            let t = texel() * 3.0;
            var best = src.rgb;
            var best_var = 1e9;
            for (var k = 0; k < 4; k = k + 1) {
                let o = vec2f(select(-1.0, 1.0, (k & 1) == 1), select(-1.0, 1.0, (k & 2) == 2));
                var sum = vec3f(0.0);
                var sum2 = vec3f(0.0);
                for (var j = 0; j < 3; j = j + 1) {
                    for (var i = 0; i < 3; i = i + 1) {
                        let c = sample_clamped(uv + (vec2f(f32(i), f32(j)) * o) * t).rgb;
                        sum = sum + c;
                        sum2 = sum2 + c * c;
                    }
                }
                let mean = sum / 9.0;
                let v = sum2 / 9.0 - mean * mean;
                let vv = v.r + v.g + v.b;
                if (vv < best_var) { best_var = vv; best = mean; }
            }
            return vec4f(best, src.a);
        }
        case 2u: {
            let t = texel();
            let a = sample_clamped(uv - t).rgb;
            let b = sample_clamped(uv + t).rgb;
            let e = luma(b - a) * 2.0 + 0.5;
            return vec4f(vec3f(e), src.a);
        }
        case 3u: {
            let l = luma(src.rgb);
            let c = hsv_to_rgb(vec3f(0.66 - l * 0.66, 1.0, 0.5 + l * 0.5));
            return vec4f(c, src.a);
        }
        case 4u: {
            let l = luma(src.rgb) * 1.8;
            let n = hash21(uv * uniforms.resolution + uniforms.time * 60.0) * 0.15;
            let d = length(uv - vec2f(0.5));
            let v = 1.0 - smoothstep(0.35, 0.75, d);
            return vec4f(vec3f(0.1, 1.0, 0.25) * (l + n) * v, src.a);
        }
        case 5u: {
            let size = 6.0 + levels * 2.0;
            let r = vec2f(1.0, 1.7320508);
            let p = uv * uniforms.resolution / size;
            let h = r * 0.5;
            let a = (p % r) - h;
            let b = ((p - h) % r) - h;
            var g = select(b, a, dot(a, a) < dot(b, b));
            let center = (p - g) * size / uniforms.resolution;
            return sample_clamped(center);
        }
        case 6u: {
            let l = luma(src.rgb);
            let p = uv * uniforms.resolution;
            var ink = 1.0;
            if (l < 0.8) { ink = ink * step(1.5, (p.x + p.y) % 8.0); }
            if (l < 0.6) { ink = ink * step(1.5, (p.x - p.y + 1000.0) % 8.0); }
            if (l < 0.4) { ink = ink * step(1.5, (p.x + p.y + 4.0) % 8.0); }
            if (l < 0.2) { ink = ink * step(1.5, (p.x - p.y + 1004.0) % 8.0); }
            return vec4f(vec3f(ink) * vec3f(0.98, 0.96, 0.9), src.a);
        }
        case 7u: {
            let hsv = rgb_to_hsv(src.rgb);
            let target_hue = param(2u);
            let dh = abs(fract(hsv.x - target_hue + 0.5) - 0.5);
            let keep = 1.0 - smoothstep(param(3u) * 0.5, param(3u) * 0.5 + 0.05, dh);
            let gray = vec3f(luma(src.rgb));
            return vec4f(mix(gray, src.rgb, keep * step(0.15, hsv.y)), src.a);
        }
        case 8u: {
            var c = src.rgb;
            c.r = smoothstep(0.05, 0.95, c.r);
            c.g = pow(c.g, 0.85);
            c.b = c.b * 0.7 + 0.15;
            return vec4f(c, src.a);
        }
        case 9u: {
            let e = sobel(uv);
            let paper = 0.95 + hash21(floor(uv * uniforms.resolution / 2.0)) * 0.05;
            let tinted = mix(vec3f(1.0), src.rgb, 0.55) * paper;
            return vec4f(tinted * (1.0 - smoothstep(0.1, 0.5, e) * 0.8), src.a);
        }
        case 10u: {
            let c = uv - vec2f(0.5);
            let q = uv + c * dot(c, c) * 0.15;
            let r = sample_clamped(q + vec2f(texel().x, 0.0)).r;
            let g = sample_clamped(q).g;
            let b = sample_clamped(q - vec2f(texel().x, 0.0)).b;
            let scan = 0.8 + 0.2 * sin(q.y * uniforms.resolution.y * 1.5);
            let mask = 0.9 + 0.1 * sin(q.x * uniforms.resolution.x * 2.0);
            let inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
            return vec4f(vec3f(r, g, b) * scan * mask * inside, src.a);
        }
        case 11u: {
            let th = bayer4(uv * uniforms.resolution / 2.0);
            let q = floor(src.rgb * (levels - 1.0) + th) / (levels - 1.0);
            return vec4f(q, src.a);
        }
        case 12u: {
            let n = noise21(uv * 30.0) * 0.02;
            let blurred = (sample_clamped(uv + vec2f(n, 0.0)) + sample_clamped(uv - vec2f(0.0, n)) + sample_clamped(uv + texel() * 3.0)) / 3.0;
            let q = floor(blurred.rgb * 6.0 + 0.5) / 6.0;
            let e = smoothstep(0.2, 0.6, sobel(uv)) * 0.35;
            let paper = 0.92 + noise21(uv * 200.0) * 0.08;
            return vec4f(mix(q, q * 0.6, e) * paper + (1.0 - paper) * 0.5, src.a);
        }
        case 13u: {
            let cells = uniforms.resolution / 8.0;
            let cell_uv = fract(uv * cells) - 0.5;
            let c = sample_tex((floor(uv * cells) + 0.5) / cells).rgb;
            let l = luma(c);
            let dotm = step(length(cell_uv), 0.55 * sqrt(1.0 - l));
            let pal = floor(c * 2.0 + 0.5) / 2.0;
            return vec4f(mix(pal * 1.1 + 0.1, vec3f(0.05), dotm * 0.8), src.a);
        }
        default: { return src; }
    }
}

fn effect(uv: vec2f) -> vec4f {
    let mode = u32(param(0u) + 0.5);
    let src = sample_tex(uv);
    let s = styled(uv, mode);
    return vec4f(mix(src.rgb, s.rgb, clamp(param(1u), 0.0, 1.0)), src.a);
}
