uniform sampler2D heightmap;
uniform float displacementScale;
uniform float elevationMin;
uniform float elevationRange;

varying float vElevation;
varying vec2 vUv;

void main() {
  vUv = uv;

  // Sample heightmap — stored as 8-bit grayscale, 0=deepest, 255=shallowest
  float h = texture2D(heightmap, uv).r;

  // Convert back to real elevation (meters, negative = below water)
  vElevation = elevationMin + h * elevationRange;

  // Displace vertex along Y axis
  vec3 displaced = position;
  displaced.y += h * displacementScale;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
