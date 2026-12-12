# Plugins

A plugin is a single JSON file. It can add **effects**, **filters**, **adjustments**,
**transitions** and **clip animations**. Install it from the editor:
**Plugins tab → Install from file**. Plugins are saved in the browser
(localStorage) and loaded every time the editor opens.

Plugins are declarative: no JavaScript from a plugin ever runs. Shaders are
WGSL and are parsed and validated (naga) before they reach the GPU, so a broken
shader shows an error in the Plugins tab instead of crashing the editor.

Working examples live in `apps/web/public/plugins/` and can be installed from
the Plugins tab with one click.

## Manifest

```json
{
  "id": "com.example.my-pack",
  "name": "My Pack",
  "version": "1.0.0",
  "author": "You",
  "description": "What it adds",
  "effects": [],
  "transitions": [],
  "animations": []
}
```

`id` and every `type` must be simple ids (letters, numbers, `.`, `_`, `-`).
Installing a plugin with the same `id` again upgrades it.

## Effects, filters and adjustments

```json
{
  "type": "neon-pulse",
  "name": "Neon Pulse",
  "category": "effect",
  "group": "Light",
  "animated": true,
  "params": [
    { "key": "intensity", "label": "Intensity", "type": "number", "default": 70, "min": 0, "max": 100, "step": 1 },
    { "key": "color", "label": "Color", "type": "color", "default": "#ff2bd6" }
  ],
  "slots": [ { "param": "intensity", "scale": 0.01 }, { "color": "color" } ],
  "shader": "fn effect(uv: vec2f) -> vec4f { ... }"
}
```

- `category`: `effect` (Effects tab), `filter` (Filters tab) or `adjust` (Adjust tab).
- `params`: the controls shown in the properties panel. Types: `number`,
  `boolean`, `color`, `select` (with `options: [{ "value": "0", "label": "…" }]`).
- `slots`: how params become the 16 floats the shader reads with `param(i)`,
  in order:
  - `{ "param": "key", "scale": 0.01, "offset": 0 }` → 1 float (`value * scale + offset`)
  - `{ "color": "key" }` → 3 floats (r, g, b in 0..1)
  - `{ "select": "key" }` → 1 float (the option value as a number)
  - `{ "bool": "key" }` → 1 float (0 or 1)
  - `{ "constant": 1.5 }` → 1 float
- `animated: true` makes the thumbnail play on hover. Use `uniforms.time`
  (seconds since the clip started) in the shader.

## Transitions

```json
{ "type": "heart", "name": "Heart", "duration": 0.8, "shader": "fn effect(uv: vec2f) -> vec4f { ... }" }
```

A transition runs on **both** clips around a cut. In the shader:

- `param(0u)` — progress, 0 → 1 across the whole transition
- `param(1u)` — role: `0` = outgoing clip (drawn below), `1` = incoming clip (drawn on top)

The usual pattern is to leave the outgoing clip alone and reveal the incoming
one by changing its alpha:

```wgsl
fn effect(uv: vec2f) -> vec4f {
    let src = sample_tex(uv);
    if (param(1u) < 0.5) { return src; }          // outgoing clip
    return vec4f(src.rgb, src.a * step(uv.x, param(0u)));  // wipe in from the left
}
```

## Animations

Keyframe animations for the In / Out / Combo slots of the Animation tab:

```json
{
  "type": "squash",
  "name": "Squash",
  "kinds": ["in", "out"],
  "easing": "outCubic",
  "keyframes": [
    { "at": 0, "scale": 0.2, "opacity": 0 },
    { "at": 0.6, "scale": 1.15, "opacity": 1 },
    { "at": 1, "scale": 1 }
  ]
}
```

- `at`: 0..1. For **in** 0 is hidden and 1 is the resting state; **out** plays
  the same curve backwards; **loop** repeats it for the whole clip.
- `dx`, `dy`: offset in canvas fractions (1 = full width/height).
- `scale` (multiplier), `rotate` (degrees), `opacity` (0..1).
- `easing`: `linear`, `outCubic`, `inOutCubic`, `outBack`, `outElastic`, `outBounce`.

## Shader reference

Your WGSL body is appended to a prelude that provides:

| Name | Meaning |
| --- | --- |
| `fn effect(uv: vec2f) -> vec4f` | **You write this.** Return the output color (straight alpha). |
| `param(i: u32) -> f32` | The i-th float from `slots` (0..15). |
| `uniforms.time` | Seconds since the clip/effect layer started (transitions: progress). |
| `uniforms.resolution` | Size of the layer in pixels. |
| `sample_tex(uv)` | Sample the input layer. |
| `sample_clamped(uv)` | Sample with uv clamped to the edges. |
| `texel()` | Size of one pixel in uv units. |
| `luma(rgb)` | Perceived brightness. |
| `hash21(p)`, `noise21(p)` | Random / smooth noise. |
| `rgb_to_hsv(c)`, `hsv_to_rgb(c)` | Color conversions. |
| `PI` | 3.14159… |

Use `textureSampleLevel`-based helpers (`sample_tex`) inside branches and loops;
plain `textureSample` is not allowed in non-uniform control flow.

Built-in shaders in `rust/crates/effects/src/shaders/generic/` are good references.
