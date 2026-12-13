//! Global registry of "generic" effect shaders.
//!
//! Generic shaders only define `fn effect(uv: vec2f) -> vec4f`; the shared
//! prelude below supplies bindings, uniforms and the fragment entry point.
//! Built-in effects are registered on first use and plugins can register
//! more at runtime through [`register_effect_shader`].

use std::collections::HashMap;
use std::sync::{LazyLock, Mutex};
use std::sync::atomic::{AtomicU64, Ordering};

pub const GENERIC_PARAM_COUNT: usize = 16;

pub const GENERIC_PRELUDE: &str = r#"
struct VertexOutput {
    @builtin(position) position: vec4f,
    @location(0) tex_coord: vec2f,
}

struct EffectUniforms {
    resolution: vec2f,
    time: f32,
    _padding: f32,
    params: array<vec4f, 4>,
}

@group(0) @binding(0) var input_texture: texture_2d<f32>;
@group(0) @binding(1) var input_sampler: sampler;
@group(1) @binding(0) var<uniform> uniforms: EffectUniforms;

const PI: f32 = 3.14159265;

fn param(index: u32) -> f32 {
    return uniforms.params[index / 4u][index % 4u];
}

fn sample_tex(uv: vec2f) -> vec4f {
    return textureSampleLevel(input_texture, input_sampler, uv, 0.0);
}

fn sample_clamped(uv: vec2f) -> vec4f {
    return textureSampleLevel(input_texture, input_sampler, clamp(uv, vec2f(0.0), vec2f(1.0)), 0.0);
}

fn texel() -> vec2f {
    return vec2f(1.0) / uniforms.resolution;
}

fn luma(c: vec3f) -> f32 {
    return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}

fn hash21(p: vec2f) -> f32 {
    var q = fract(p * vec2f(123.34, 456.21));
    q = q + dot(q, q + 45.32);
    return fract(q.x * q.y);
}

fn noise21(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = hash21(i);
    let b = hash21(i + vec2f(1.0, 0.0));
    let c = hash21(i + vec2f(0.0, 1.0));
    let d = hash21(i + vec2f(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn rgb_to_hsv(c: vec3f) -> vec3f {
    let k = vec4f(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
    let p = mix(vec4f(c.bg, k.wz), vec4f(c.gb, k.xy), step(c.b, c.g));
    let q = mix(vec4f(p.xyw, c.r), vec4f(c.r, p.yzx), step(p.x, c.r));
    let d = q.x - min(q.w, q.y);
    let e = 1.0e-10;
    return vec3f(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

fn hsv_to_rgb(c: vec3f) -> vec3f {
    let k = vec4f(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    let p = abs(fract(c.xxx + k.xyz) * 6.0 - k.www);
    return c.z * mix(k.xxx, clamp(p - k.xxx, vec3f(0.0), vec3f(1.0)), c.y);
}

@fragment
fn fragment_main(input: VertexOutput) -> @location(0) vec4f {
    return effect(input.tex_coord);
}
"#;

pub struct RegistryEntry {
    pub full_source: String,
    pub version: u64,
}

struct Registry {
    shaders: HashMap<String, (String, u64)>,
    builtins_loaded: bool,
}

static REGISTRY: LazyLock<Mutex<Registry>> = LazyLock::new(|| {
    Mutex::new(Registry {
        shaders: HashMap::new(),
        builtins_loaded: false,
    })
});
static NEXT_VERSION: AtomicU64 = AtomicU64::new(1);

macro_rules! builtin {
    ($id:literal, $file:literal) => {
        ($id, include_str!(concat!("shaders/generic/", $file)))
    };
}

const BUILTIN_SHADERS: &[(&str, &str)] = &[
    builtin!("adjust", "adjust.wgsl"),
    builtin!("color-grade", "color_grade.wgsl"),
    builtin!("glitch", "glitch.wgsl"),
    builtin!("rgb-split", "rgb_split.wgsl"),
    builtin!("vhs", "vhs.wgsl"),
    builtin!("film-grain", "film_grain.wgsl"),
    builtin!("vignette", "vignette.wgsl"),
    builtin!("pixelate", "pixelate.wgsl"),
    builtin!("mirror", "mirror.wgsl"),
    builtin!("kaleidoscope", "kaleidoscope.wgsl"),
    builtin!("shake", "shake.wgsl"),
    builtin!("zoom-blur", "zoom_blur.wgsl"),
    builtin!("motion-blur", "motion_blur.wgsl"),
    builtin!("swirl", "swirl.wgsl"),
    builtin!("wave", "wave.wgsl"),
    builtin!("fisheye", "fisheye.wgsl"),
    builtin!("halftone", "halftone.wgsl"),
    builtin!("posterize", "posterize.wgsl"),
    builtin!("neon-edge", "neon_edge.wgsl"),
    builtin!("sketch", "sketch.wgsl"),
    builtin!("invert", "invert.wgsl"),
    builtin!("duotone", "duotone.wgsl"),
    builtin!("glow", "glow.wgsl"),
    builtin!("light-leak", "light_leak.wgsl"),
    builtin!("old-film", "old_film.wgsl"),
    builtin!("strobe", "strobe.wgsl"),
    builtin!("chroma-key", "chroma_key.wgsl"),
    builtin!("multi-screen", "multi_screen.wgsl"),
    builtin!("cinema-bars", "cinema_bars.wgsl"),
    builtin!("particles", "particles.wgsl"),
    builtin!("distort", "distort.wgsl"),
    builtin!("stylize", "stylize.wgsl"),
    builtin!("light", "light.wgsl"),
    builtin!("frame", "frame.wgsl"),
    builtin!("transition", "transition.wgsl"),
    builtin!("clip-animation", "clip_animation.wgsl"),
];

fn build_full_source(body: &str) -> String {
    format!("{GENERIC_PRELUDE}\n{body}")
}

pub fn ensure_builtins() {
    let mut registry = REGISTRY.lock().unwrap_or_else(|e| e.into_inner());
    if registry.builtins_loaded {
        return;
    }
    registry.builtins_loaded = true;
    for (id, body) in BUILTIN_SHADERS {
        let version = NEXT_VERSION.fetch_add(1, Ordering::Relaxed);
        registry
            .shaders
            .insert((*id).to_string(), (build_full_source(body), version));
    }
}

pub fn lookup(id: &str) -> Option<RegistryEntry> {
    ensure_builtins();
    let registry = REGISTRY.lock().unwrap_or_else(|e| e.into_inner());
    registry.shaders.get(id).map(|(source, version)| RegistryEntry {
        full_source: source.clone(),
        version: *version,
    })
}

/// Validates and registers a generic effect shader body. The body must
/// define `fn effect(uv: vec2f) -> vec4f`. Returns a human readable error
/// when the shader does not parse or validate, so a broken plugin can never
/// reach the GPU.
pub fn register_effect_shader(id: &str, body: &str) -> Result<(), String> {
    if id.is_empty() || id == "gaussian-blur" {
        return Err(format!("Invalid shader id '{id}'"));
    }
    ensure_builtins();
    let full_source = build_full_source(body);
    validate_wgsl(&full_source)?;
    let version = NEXT_VERSION.fetch_add(1, Ordering::Relaxed);
    let mut registry = REGISTRY.lock().unwrap_or_else(|e| e.into_inner());
    registry
        .shaders
        .insert(id.to_string(), (full_source, version));
    Ok(())
}

pub fn has_effect_shader(id: &str) -> bool {
    id == "gaussian-blur" || lookup(id).is_some()
}

fn validate_wgsl(source: &str) -> Result<(), String> {
    let module = naga::front::wgsl::parse_str(source).map_err(|error| error.emit_to_string(source))?;
    naga::valid::Validator::new(
        naga::valid::ValidationFlags::all(),
        naga::valid::Capabilities::empty(),
    )
    .validate(&module)
    .map_err(|error| error.emit_to_string(source))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_builtin_shaders_validate() {
        for (id, body) in BUILTIN_SHADERS {
            let source = build_full_source(body);
            if let Err(error) = validate_wgsl(&source) {
                panic!("shader '{id}' failed validation:\n{error}");
            }
        }
    }

    #[test]
    fn all_builtin_shaders_translate_to_glsl_es() {
        use naga::back::glsl;
        for (id, body) in BUILTIN_SHADERS {
            let source = build_full_source(body);
            let module = naga::front::wgsl::parse_str(&source).unwrap();
            let info = naga::valid::Validator::new(
                naga::valid::ValidationFlags::all(),
                naga::valid::Capabilities::empty(),
            )
            .validate(&module)
            .unwrap();
            let options = glsl::Options {
                version: glsl::Version::Embedded { version: 300, is_webgl: true },
                ..Default::default()
            };
            let pipeline_options = glsl::PipelineOptions {
                shader_stage: naga::ShaderStage::Fragment,
                entry_point: "fragment_main".to_string(),
                multiview: None,
            };
            let mut output = String::new();
            let mut writer = glsl::Writer::new(
                &mut output,
                &module,
                &info,
                &options,
                &pipeline_options,
                naga::proc::BoundsCheckPolicies::default(),
            )
            .unwrap_or_else(|e| panic!("shader '{id}' GLSL writer: {e}"));
            writer
                .write()
                .unwrap_or_else(|e| panic!("shader '{id}' GLSL output: {e}"));
        }
    }

    /// The example plugins shipped in apps/web/public/plugins must stay valid.
    #[test]
    fn example_plugin_shaders_validate() {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../apps/web/public/plugins");
        let mut checked = 0;
        for entry in std::fs::read_dir(&dir).expect("example plugin folder") {
            let path = entry.unwrap().path();
            if path.extension().and_then(|e| e.to_str()) != Some("json") {
                continue;
            }
            let json: serde_json::Value =
                serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
            for list in ["effects", "transitions"] {
                for item in json[list].as_array().cloned().unwrap_or_default() {
                    let shader = item["shader"].as_str().unwrap();
                    if let Err(error) = validate_wgsl(&build_full_source(shader)) {
                        panic!("{} / {}: {error}", path.display(), item["type"]);
                    }
                    checked += 1;
                }
            }
        }
        assert!(checked > 0);
    }

    #[test]
    fn rejects_broken_plugin_shader() {
        assert!(register_effect_shader("broken", "fn effect(uv: vec2f) -> vec4f { return 1; }").is_err());
    }
}
