import { useEffect, useRef, useState } from "react";

interface AnimatedHeroStageProps {
  imageSrc: string;
  maskSrc: string;
  cleanDomeSrc?: string;
  flagTexSrc?: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

// ============================================================================
// PASS 1: BACKGROUND PHOTO + SEAMLESS CLEAN DOME + BOTANICAL PALM KINEMATICS
// ============================================================================
const BG_VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vScreenUv;

  void main() {
    vScreenUv = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const BG_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uImage;
  uniform sampler2D uMask;
  uniform sampler2D uCleanDome;
  uniform float uTime;
  uniform vec2 uCanvasSize;
  uniform float uImageAspect;
  uniform vec2 uObjectPos;

  varying vec2 vScreenUv;

  const vec2 REF_SIZE = vec2(2560.0, 1428.0);

  // Exact CSS object-cover + object-position UV projection
  vec2 projectObjectCover(vec2 screenUv, vec2 canvasSize, float imageAspect, vec2 objPos) {
    float canvasAspect = canvasSize.x / max(canvasSize.y, 1.0);
    vec2 uv = screenUv;

    if (canvasAspect > imageAspect) {
      float visibleY = imageAspect / canvasAspect;
      uv.y = objPos.y * (1.0 - visibleY) + screenUv.y * visibleY;
    } else {
      float visibleX = canvasAspect / imageAspect;
      uv.x = objPos.x * (1.0 - visibleX) + screenUv.x * visibleX;
    }
    return uv;
  }

  void main() {
    vec2 uv = projectObjectCover(vScreenUv, uCanvasSize, uImageAspect, uObjectPos);
    vec2 px = uv * REF_SIZE;

    // ------------------------------------------------------------------------
    // 1. SEAMLESS CLEAN WHITE DOME PATCH BEHIND THE 3D PAKISTANI FLAG
    //    Patch covers exact source rect x=[1240..1368], y=[390..518] (128x128).
    //    Replaces the frozen static flag with clean spherical white dome plaster
    //    and straight flagpole, plus a subtle shifting sunlight shadow cast onto
    //    the dome by the waving 3D flag rendered in Pass 2.
    // ------------------------------------------------------------------------
    if (px.x >= 1242.0 && px.x <= 1366.0 && px.y >= 392.0 && px.y <= 516.0) {
      vec3 baseCol = texture2D(uImage, uv).rgb;
      vec2 patchUv = (px - vec2(1240.0, 390.0)) / 128.0;
      vec3 domeCol = texture2D(uCleanDome, patchUv).rgb;

      float feather = smoothstep(1242.0, 1252.0, px.x)
                    * (1.0 - smoothstep(1356.0, 1366.0, px.x))
                    * smoothstep(392.0, 402.0, px.y)
                    * (1.0 - smoothstep(506.0, 516.0, px.y));

      vec3 col = mix(baseCol, domeCol, feather);

      // Subtle soft shadow cast by the billowing flag onto the white dome behind it
      float sU = (px.x - 1273.0) / 52.0;
      float gust = 0.78 + 0.22 * sin(uTime * 0.55) + 0.09 * sin(uTime * 1.18 + 1.2);
      float waveY = sin(clamp(sU, 0.0, 1.0) * 5.6 - uTime * 2.45) * 2.6 * clamp(sU, 0.0, 1.0) * gust;
      float sV = (px.y - (425.0 + 7.2 * clamp(sU, 0.0, 1.0) + waveY)) / 40.0;
      float inShadow = smoothstep(-0.02, 0.14, sU) * (1.0 - smoothstep(0.86, 1.06, sU))
                     * smoothstep(-0.08, 0.16, sV) * (1.0 - smoothstep(0.84, 1.12, sV));
      col *= (1.0 - inShadow * 0.055);

      gl_FragColor = vec4(col, 1.0);
      return;
    }

    // ------------------------------------------------------------------------
    // 2. COURTYARD PALM TREES & GREEN FOLIAGE — TRUE BOTANICAL KINEMATICS
    //    NO liquid water-ripples! Each courtyard palm pivots gracefully around
    //    its real trunk base (slow pendulum breeze + gentle polar frond flex),
    //    strictly inside the green foliage mask with zero brick or mullion drift.
    // ------------------------------------------------------------------------
    vec3 maskSample = texture2D(uMask, uv).rgb;
    float foliageMask = maskSample.g;

    if (foliageMask < 0.004) {
      gl_FragColor = texture2D(uImage, uv);
      return;
    }

    // Select real anatomical trunk/base anchor & canopy radius per courtyard cluster
    vec2 anchor = vec2(1144.0, 776.0);
    float maxRadius = 86.0;
    float clusterPhase = 0.0;

    if (px.x < 1058.0) {
      // Far-left window courtyard bush
      anchor = vec2(986.0, 782.0);
      maxRadius = 82.0;
      clusterPhase = 0.35;
    } else if (px.x < 1265.0) {
      // Main Left Courtyard Palm Tree
      anchor = vec2(1144.0, 774.0);
      maxRadius = 88.0;
      clusterPhase = 1.15;
    } else if (px.x < 1480.0) {
      // Main Right Courtyard Palm Tree
      anchor = vec2(1398.0, 770.0);
      maxRadius = 104.0;
      clusterPhase = 2.40;
    } else if (px.x < 1578.0) {
      // Center-right window courtyard tree
      anchor = vec2(1534.0, 782.0);
      maxRadius = 74.0;
      clusterPhase = 3.55;
    } else {
      // Far-right lower courtyard foliage
      anchor = vec2(1635.0, 782.0);
      maxRadius = 68.0;
      clusterPhase = 4.65;
    }

    vec2 rel = px - anchor;
    float dist = length(rel);
    float reach = clamp(dist / maxRadius, 0.0, 1.0);
    float phi = atan(rel.y, rel.x);

    // Slow, realistic Lahore morning breeze traveling gently left-to-right across the courtyard
    float breeze =
      sin(uTime * 0.92 - anchor.x * 0.0028 + clusterPhase) * 0.62 +
      sin(uTime * 1.62 - anchor.x * 0.0045 + clusterPhase * 1.4) * 0.24 +
      sin(uTime * 0.44 + 0.9) * 0.22;

    // 2a. Rigid cantilevered pendulum lean around trunk base (~ +/- 1.5 deg max, zero jelly distortion!)
    float theta = breeze * 0.025;
    vec2 pendulumOffset = vec2(-rel.y, rel.x) * theta * pow(reach, 1.08);

    // 2b. Subtle per-frond radial tip flex (varies by spoke angle phi, NOT horizontal water waves!)
    float frondHarmonic =
      sin(phi * 11.0 + uTime * 1.95 + clusterPhase) * 0.60 +
      cos(phi * 7.0 - uTime * 1.35 + clusterPhase * 0.8) * 0.40;
    vec2 tangentDir = vec2(-rel.y, rel.x) / max(dist, 8.0);
    vec2 frondOffset = tangentDir * (frondHarmonic * 1.15 * pow(reach, 1.55) * (0.65 + 0.35 * abs(breeze)));

    vec2 pixelOffset = (pendulumOffset + frondOffset) * smoothstep(0.05, 0.55, foliageMask);
    // Hard safety cap: keep motion crisp, organic, and never smeared
    float mag = length(pixelOffset);
    if (mag > 3.2) {
      pixelOffset *= (3.2 / mag);
    }

    vec2 rawUvOffset = pixelOffset / REF_SIZE;

    // Double-lock sample protection: attenuate if displaced lookup exits green canopy into red-brick arches
    float dstMask = texture2D(uMask, uv - rawUvOffset).g;
    vec2 safeUv = uv - rawUvOffset * mix(0.12, 1.0, smoothstep(0.06, 0.42, dstMask));

    // Gentle sunlight glint across swaying palm fronds
    float leafLight = 1.0 + frondHarmonic * 0.024 * reach * foliageMask * (0.65 + 0.35 * abs(breeze));
    vec3 rgb = texture2D(uImage, safeUv).rgb * leafLight;

    gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
  }
`;

// ============================================================================
// PASS 2: TRUE 3D INEXTENSIBLE PAKISTANI FLAG CLOTH MESH (36 x 18 TRIANGLES)
// ============================================================================
const FLAG_VERTEX_SHADER = `
  precision highp float;

  attribute vec2 aClothUv; // (u = 0 at flagpole -> 1 at fly tip, v = 0 top -> 1 bottom)

  uniform float uTime;
  uniform vec2 uCanvasSize;
  uniform float uImageAspect;
  uniform vec2 uObjectPos;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vFoldDepth;

  const vec2 REF_SIZE = vec2(2560.0, 1428.0);

  // Evaluate true 3D cloth point in image-pixel coordinates (X, Y) + out-of-plane depth (Z)
  vec3 evalClothPoint(float u, float v, float t) {
    // Flagpole anchor: x = 1270.8, y = 421.5..461.5 (height 40px, length 52.5px)
    float pin = smoothstep(0.0, 0.10, u);
    float flex = pin * pow(u, 1.15);

    // Organic soft-to-moderate Lahore breeze envelope
    float gust = 0.78 + 0.22 * sin(t * 0.55) + 0.09 * sin(t * 1.18 + 1.2);

    // Traveling multi-harmonic cloth waves propagating along fabric from mast -> fly end
    float w1 = sin(u * 5.6 - t * 2.45 + v * 0.68);
    float w2 = sin(u * 10.4 - t * 4.10 - v * 0.88);
    float w3 = sin(u * 15.8 - t * 6.20 + v * 1.35) * smoothstep(0.42, 1.0, u);

    // Out-of-plane 3D billow depth Z (in image-pixel scale)
    float z = (w1 * 7.2 + w2 * 2.3 + w3 * 0.8) * flex * gust;

    // Inextensible cloth foreshortening: real cotton contracts in X when bending in Z (zero rubber stretch!)
    float waveTighten = 0.55 + 0.45 * sin(u * 4.2 - t * 2.45 + 0.4);
    float xContract = (2.8 * pow(u, 1.25) * waveTighten + abs(w1) * 0.9 * flex) * gust;

    // Natural gentle gravity drape matching original photograph (flag slopes slightly down to right)
    float gravityDrape = 7.4 * pow(u, 1.12) * (1.06 - 0.16 * gust);

    // Graceful vertical cloth undulation + slight 3D perspective lift
    float yBillow = (w1 * 2.45 + w2 * 0.85 + w3 * 0.30) * flex * gust;

    float px = 1270.6 + u * 52.8 - xContract + z * 0.12;
    float py = 421.4 + v * 40.2 + gravityDrape + yBillow - z * 0.09 * (v - 0.5);

    return vec3(px, py, z);
  }

  // Exact inverse of CSS object-cover + object-position -> WebGL NDC [-1, +1]
  vec2 imagePixelToNdc(vec2 px, vec2 canvasSize, float imageAspect, vec2 objPos) {
    vec2 imgUv = px / REF_SIZE;
    float canvasAspect = canvasSize.x / max(canvasSize.y, 1.0);

    vec2 screenUv = imgUv;
    if (canvasAspect > imageAspect) {
      float visibleY = imageAspect / canvasAspect;
      screenUv.y = (imgUv.y - objPos.y * (1.0 - visibleY)) / visibleY;
    } else {
      float visibleX = canvasAspect / imageAspect;
      screenUv.x = (imgUv.x - objPos.x * (1.0 - visibleX)) / visibleX;
    }

    return vec2(screenUv.x * 2.0 - 1.0, 1.0 - screenUv.y * 2.0);
  }

  void main() {
    float u = aClothUv.x;
    float v = aClothUv.y;

    vec3 p = evalClothPoint(u, v, uTime);

    // Analytic finite-difference 3D surface normal for true physical fabric fold lighting
    float eps = 0.015;
    vec3 pU = evalClothPoint(min(1.0, u + eps), v, uTime) - evalClothPoint(max(0.0, u - eps), v, uTime);
    vec3 pV = evalClothPoint(u, min(1.0, v + eps), uTime) - evalClothPoint(u, max(0.0, v - eps), uTime);
    vec3 normal = normalize(cross(pU, pV));
    if (normal.z < 0.0) normal = -normal;

    vUv = aClothUv;
    vNormal = normal;
    vFoldDepth = p.z;

    vec2 ndc = imagePixelToNdc(p.xy, uCanvasSize, uImageAspect, uObjectPos);
    gl_Position = vec4(ndc, 0.0, 1.0);
  }
`;

const FLAG_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uFlagTex;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying float vFoldDepth;

  void main() {
    vec4 tex = texture2D(uFlagTex, vUv);

    // Soft diffused Lahore daylight from upper-left + sky ambient bounce
    vec3 n = normalize(vNormal);
    vec3 sunDir = normalize(vec3(-0.34, -0.52, 0.78));
    float diff = clamp(dot(n, sunDir), 0.0, 1.0);

    // Real cotton cloth shading: deep fold troughs + soft sunlit crests
    float shade = mix(0.68, 1.18, diff);
    // Subtle depth occlusion inside receding folds
    shade *= clamp(1.0 + vFoldDepth * 0.012, 0.90, 1.10);
    // Subtle hoist crease shadow right beside flagpole grommets
    float mastAO = mix(0.88, 1.0, smoothstep(0.0, 0.09, vUv.x));

    vec3 lit = tex.rgb * shade * mastAO;

    // Gentle aerial perspective mist so flag matches exact optical depth of the white dome
    vec3 domeAtmosphere = vec3(0.81, 0.84, 0.84);
    lit = mix(lit, domeAtmosphere, 0.06);

    // Soft telephoto anti-aliased edge feathering along undulating cloth perimeter
    float edgeAlpha =
      smoothstep(0.0, 0.025, vUv.x) *
      (1.0 - smoothstep(0.972, 1.0, vUv.x)) *
      smoothstep(0.0, 0.04, vUv.y) *
      (1.0 - smoothstep(0.96, 1.0, vUv.y));

    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), tex.a * edgeAlpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vsSource: string,
  fsSource: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function uploadTexture(
  gl: WebGLRenderingContext,
  unit: number,
  image: HTMLImageElement
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  return tex;
}

function buildClothGridVertices(cols: number, rows: number): Float32Array {
  const verts: number[] = [];
  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;
      // Triangle 1
      verts.push(u0, v0, u1, v0, u0, v1);
      // Triangle 2
      verts.push(u1, v0, u1, v1, u0, v1);
    }
  }
  return new Float32Array(verts);
}

export function AnimatedHeroStage({
  imageSrc,
  maskSrc,
  cleanDomeSrc = "/images/hero-dome-clean.png",
  flagTexSrc = "/images/hero-flag-tex.png",
  alt,
  width,
  height,
  className = "",
}: AnimatedHeroStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    if (reducedMotionQuery.matches) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const bgProgram = createProgram(gl, BG_VERTEX_SHADER, BG_FRAGMENT_SHADER);
    const flagProgram = createProgram(
      gl,
      FLAG_VERTEX_SHADER,
      FLAG_FRAGMENT_SHADER
    );
    if (!bgProgram || !flagProgram) {
      if (bgProgram) gl.deleteProgram(bgProgram);
      if (flagProgram) gl.deleteProgram(flagProgram);
      return;
    }

    // Quad buffer for Pass 1 (fullscreen background + palms)
    const quadBuffer = gl.createBuffer();
    // Subdivided 36x18 3D cloth mesh buffer for Pass 2 (Pakistani flag)
    const clothVerts = buildClothGridVertices(36, 18);
    const clothBuffer = gl.createBuffer();
    if (!quadBuffer || !clothBuffer) {
      if (quadBuffer) gl.deleteBuffer(quadBuffer);
      if (clothBuffer) gl.deleteBuffer(clothBuffer);
      gl.deleteProgram(bgProgram);
      gl.deleteProgram(flagProgram);
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, clothBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, clothVerts, gl.STATIC_DRAW);

    // Uniform & attribute locations — Pass 1
    const bgLoc = {
      aPosition: gl.getAttribLocation(bgProgram, "aPosition"),
      uImage: gl.getUniformLocation(bgProgram, "uImage"),
      uMask: gl.getUniformLocation(bgProgram, "uMask"),
      uCleanDome: gl.getUniformLocation(bgProgram, "uCleanDome"),
      uTime: gl.getUniformLocation(bgProgram, "uTime"),
      uCanvasSize: gl.getUniformLocation(bgProgram, "uCanvasSize"),
      uImageAspect: gl.getUniformLocation(bgProgram, "uImageAspect"),
      uObjectPos: gl.getUniformLocation(bgProgram, "uObjectPos"),
    };

    // Uniform & attribute locations — Pass 2
    const flagLoc = {
      aClothUv: gl.getAttribLocation(flagProgram, "aClothUv"),
      uFlagTex: gl.getUniformLocation(flagProgram, "uFlagTex"),
      uTime: gl.getUniformLocation(flagProgram, "uTime"),
      uCanvasSize: gl.getUniformLocation(flagProgram, "uCanvasSize"),
      uImageAspect: gl.getUniformLocation(flagProgram, "uImageAspect"),
      uObjectPos: gl.getUniformLocation(flagProgram, "uObjectPos"),
    };

    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let texturesReady = false;
    let heroTex: WebGLTexture | null = null;
    let maskTex: WebGLTexture | null = null;
    let cleanDomeTex: WebGLTexture | null = null;
    let flagTex: WebGLTexture | null = null;
    let imgAspect = width / Math.max(1, height);

    const syncCanvasSize = () => {
      if (disposed) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const startTime = performance.now();
    const clothVertexCount = clothVerts.length / 2;

    const renderFrame = (now: number) => {
      if (disposed) return;
      if (!texturesReady || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const elapsedSeconds = (now - startTime) * 0.001;

      // ---- PASS 1: Background + Clean Dome + Botanical Palm Sway ----
      gl.disable(gl.BLEND);
      gl.useProgram(bgProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(bgLoc.aPosition);
      gl.vertexAttribPointer(bgLoc.aPosition, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, heroTex);
      gl.uniform1i(bgLoc.uImage, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.uniform1i(bgLoc.uMask, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, cleanDomeTex);
      gl.uniform1i(bgLoc.uCleanDome, 2);

      gl.uniform1f(bgLoc.uTime, elapsedSeconds);
      gl.uniform2f(bgLoc.uCanvasSize, canvas.width, canvas.height);
      gl.uniform1f(bgLoc.uImageAspect, imgAspect);
      gl.uniform2f(bgLoc.uObjectPos, 0.5, 0.64);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // ---- PASS 2: True 3D Subdivided Pakistani Flag Cloth Mesh ----
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(flagProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, clothBuffer);
      gl.enableVertexAttribArray(flagLoc.aClothUv);
      gl.vertexAttribPointer(flagLoc.aClothUv, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, flagTex);
      gl.uniform1i(flagLoc.uFlagTex, 3);

      gl.uniform1f(flagLoc.uTime, elapsedSeconds);
      gl.uniform2f(flagLoc.uCanvasSize, canvas.width, canvas.height);
      gl.uniform1f(flagLoc.uImageAspect, imgAspect);
      gl.uniform2f(flagLoc.uObjectPos, 0.5, 0.64);
      gl.drawArrays(gl.TRIANGLES, 0, clothVertexCount);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const kickLoop = () => {
      if (
        !disposed &&
        texturesReady &&
        isVisible &&
        !document.hidden &&
        !rafId
      ) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    // Load all 4 lightweight assets concurrently
    const heroImg = new Image();
    const maskImg = new Image();
    const domeImg = new Image();
    const flagImg = new Image();
    heroImg.decoding = "async";
    maskImg.decoding = "async";
    domeImg.decoding = "async";
    flagImg.decoding = "async";

    let loadedCount = 0;
    const onAssetLoaded = () => {
      if (disposed) return;
      loadedCount += 1;
      if (loadedCount < 4) return;

      const nw = heroImg.naturalWidth || width;
      const nh = heroImg.naturalHeight || height;
      imgAspect = nw / Math.max(1, nh);
      heroTex = uploadTexture(gl, 0, heroImg);
      maskTex = uploadTexture(gl, 1, maskImg);
      cleanDomeTex = uploadTexture(gl, 2, domeImg);
      flagTex = uploadTexture(gl, 3, flagImg);

      if (!heroTex || !maskTex || !cleanDomeTex || !flagTex) return;

      syncCanvasSize();
      texturesReady = true;
      setWebglReady(true);
      kickLoop();
    };

    heroImg.onload = onAssetLoaded;
    maskImg.onload = onAssetLoaded;
    domeImg.onload = onAssetLoaded;
    flagImg.onload = onAssetLoaded;
    heroImg.src = imageSrc;
    maskImg.src = maskSrc;
    domeImg.src = cleanDomeSrc;
    flagImg.src = flagTexSrc;

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (texturesReady && isVisible && !document.hidden && !rafId) {
        kickLoop();
      }
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) {
          kickLoop();
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        kickLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        setWebglReady(false);
      }
    };
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotionQuery.removeEventListener(
        "change",
        handleReducedMotionChange
      );
      if (heroTex) gl.deleteTexture(heroTex);
      if (maskTex) gl.deleteTexture(maskTex);
      if (cleanDomeTex) gl.deleteTexture(cleanDomeTex);
      if (flagTex) gl.deleteTexture(flagTex);
      gl.deleteBuffer(quadBuffer);
      gl.deleteBuffer(clothBuffer);
      gl.deleteProgram(bgProgram);
      gl.deleteProgram(flagProgram);
    };
  }, [cleanDomeSrc, flagTexSrc, height, imageSrc, maskSrc, width]);

  return (
    <div ref={containerRef} data-rla-editor-ui="true" className="relative h-full w-full">
      {/* Instant LCP static photographic layer & graceful fallback */}
      <img
        src={imageSrc}
        alt={alt}
        width={width}
        height={height}
        fetchPriority="high"
        decoding="async"
        className={className}
      />

      {/* Seamless 2-Pass WebGL Cinemagraph (True 3D Flag Cloth Mesh + Botanical Palm Kinematics) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-hero-cinemagraph={webglReady ? "active" : "loading"}
        style={{ opacity: webglReady ? 1 : 0 }}
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
          webglReady ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
