uniform float contourInterval;
uniform float contourWidth;
uniform float majorContourEvery;
uniform vec3 deepColor;
uniform vec3 shallowColor;
uniform vec3 contourColor;
uniform vec3 landColor;
uniform float maxDepth;

varying float vElevation;
varying vec2 vUv;

void main() {
  // Depth ratio: 0 = surface, 1 = deepest
  float depth = clamp(-vElevation / maxDepth, 0.0, 1.0);

  // Base color — depth gradient
  vec3 base = mix(shallowColor, deepColor, depth);

  // Land (above water)
  if (vElevation > 0.0) {
    base = landColor;
  }

  // Minor contour lines
  float f = abs(fract(vElevation / contourInterval + 0.5) - 0.5);
  float lineMinor = 1.0 - smoothstep(0.0, contourWidth, f);

  // Major contour lines (every Nth interval, thicker)
  float majorInterval = contourInterval * majorContourEvery;
  float fMajor = abs(fract(vElevation / majorInterval + 0.5) - 0.5);
  float lineMajor = 1.0 - smoothstep(0.0, contourWidth * 2.5, fMajor);

  float line = max(lineMinor * 0.5, lineMajor);

  // Fade contour opacity with depth — less prominent in deep areas
  float contourFade = 1.0 - depth * 0.6;
  line *= contourFade;

  vec3 finalColor = mix(base, contourColor, line * 0.8);

  gl_FragColor = vec4(finalColor, 1.0);
}
