import { useEffect, useRef, useState } from "react";

interface AnimatedHeroStageProps {
  imageSrc: string;
  maskSrc: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

const VERTEX_SHADER_SOURCE = `
  attribute vec2 aPosition;
  varying vec2 vScreenUv;

  void main() {
    vScreenUv = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SOURCE = `
  precision highp float;

  uniform sampler2D uImage;
  uniform sampler2D uMask;
  uniform float uTime;
  uniform vec2 uCanvasSize;
  uniform vec2 uImageSize;
  uniform vec2 uObjectPos;

  varying vec2 vScreenUv;

  // Exact CSS object-cover + object-position UV projection
  vec2 projectObjectCover(vec2 screenUv, vec2 canvasSize, vec2 imageSize, vec2 objPos) {
    float canvasAspect = canvasSize.x / max(canvasSize.y, 1.0);
    float imageAspect = imageSize.x / max(imageSize.y, 1.0);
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
    vec2 uv = projectObjectCover(vScreenUv, uCanvasSize, uImageSize, uObjectPos);
    vec3 maskSample = texture2D(uMask, uv).rgb;
    float flagMask = maskSample.r;
    float foliageMask = maskSample.g;
    float treePhase = maskSample.b;

    // Fast path: 100% locked static pixels (partners, office interior, desk, mullions, LHC building)
    if (flagMask < 0.002 && foliageMask < 0.002) {
      gl_FragColor = texture2D(uImage, uv);
      return;
    }

    vec2 px = uv * uImageSize;
    vec2 sampleUv = uv;
    float lightMod = 1.0;

    // ------------------------------------------------------------------------
    // 1. PAKISTANI NATIONAL FLAG ON CENTRAL WHITE DOME (Realistic Cloth Physics)
    //    Flagpole anchored at x = 1270..1272 -> zero displacement at mast,
    //    traveling multi-harmonic folds, subtle foreshortening & shadow shifts.
    // ------------------------------------------------------------------------
    if (flagMask >= 0.002) {
      float fx = clamp((px.x - 1272.0) / 48.0, 0.0, 1.0);
      float fy = (px.y - 446.0) / 24.0;

      // Natural soft breeze envelope with smooth periodic variation
      float breeze = 0.86 + 0.20 * sin(uTime * 0.72) + 0.09 * sin(uTime * 1.55 + 1.1);

      // Traveling diagonal fabric folds from hoist (left) to fly (right)
      float ph1 = fx * 7.6 - uTime * 3.15 + fy * 0.52;
      float ph2 = fx * 14.2 - uTime * 5.45 - fy * 0.85;
      float ph3 = fx * 4.2 - uTime * 1.85 + fy * 0.25;

      float dy = (sin(ph1) * 4.2 + sin(ph2) * 1.25 + sin(ph3) * 1.1) * flagMask * breeze;
      float dx = (cos(ph1) * 1.55 + sin(ph2) * 0.55) * flagMask * breeze;

      vec2 displacedUv = uv - vec2(dx, dy) / uImageSize;
      vec3 displacedColor = texture2D(uImage, displacedUv).rgb;

      // Restrict dynamic cloth shadow/highlight modulation strictly to flag cloth
      // (green fabric + white hoist stripe) so adjacent white dome stays seamless.
      float greenCloth = smoothstep(0.025, 0.085, displacedColor.g - displacedColor.r)
                       * (1.0 - smoothstep(0.62, 0.76, (displacedColor.r + displacedColor.g + displacedColor.b) / 3.0));
      float hoistStripe = (1.0 - smoothstep(1281.0, 1286.0, px.x))
                        * smoothstep(1272.0, 1275.0, px.x)
                        * smoothstep(419.0, 424.0, px.y)
                        * (1.0 - smoothstep(461.0, 467.0, px.y));
      float clothStrength = clamp(greenCloth + hoistStripe * 0.55, 0.0, 1.0);

      // Analytic surface slope for realistic traveling fold shadows & daylight crests
      float foldSlope = (cos(ph1) * 0.78 + cos(ph2) * 0.34) * flagMask * breeze;
      vec3 shadedFlag = displacedColor * (1.0 + foldSlope * 0.16 * clothStrength);

      gl_FragColor = vec4(clamp(shadedFlag, 0.0, 1.0), 1.0);
      return;
    }

    // ------------------------------------------------------------------------
    // 2. COURTYARD PALM TREES & GREEN FOLIAGE OUTSIDE WINDOW
    //    Gentle macro wind sway + organic individual palm frond/leaf rustle +
    //    double-locked boundary protection so LHC bricks & mullions never move.
    // ------------------------------------------------------------------------
    if (foliageMask >= 0.002) {
      float phase = treePhase * 6.2831853;

      // Rolling gentle courtyard breeze traveling left-to-right
      float gust = 0.76 + 0.28 * sin(uTime * 0.58 - uv.x * 4.8) + 0.12 * sin(uTime * 1.12 + phase);

      // Macro palm crown sway (anchored gently at lower sill, freer at upper fronds)
      float swayX = (
        sin(uTime * 1.38 + phase + uv.y * 5.2) * 3.4 +
        sin(uTime * 2.28 + phase * 1.7 - uv.x * 8.5) * 1.25
      ) * gust;
      float swayY = (
        cos(uTime * 1.62 + phase + uv.x * 6.5) * 1.2
      ) * gust;

      // Micro individual palm frond & leaf rustle
      float leafA = sin(px.x * 0.088 - uTime * 3.1 + px.y * 0.052 + phase);
      float leafB = cos(px.x * 0.135 + px.y * 0.115 - uTime * 4.35 - phase * 0.6);
      float rustleX = (leafA * 1.15 + leafB * 0.65) * gust;
      float rustleY = (leafB * 0.85 - leafA * 0.50) * gust;

      vec2 rawOffset = vec2(swayX + rustleX, swayY + rustleY) * foliageMask / uImageSize;

      // Double-lock sample check: prevent dragging adjacent brick or mullion pixels into swaying fronds
      float targetFoliage = texture2D(uMask, uv - rawOffset).g;
      vec2 safeOffset = rawOffset * mix(0.18, 1.0, smoothstep(0.05, 0.45, targetFoliage));

      sampleUv = uv - safeOffset;

      // Subtle dappled daylight shimmer across rustling palm leaves
      lightMod = 1.0 + (leafA * leafB) * 0.036 * foliageMask * gust;
    }

    vec3 finalRgb = texture2D(uImage, sampleUv).rgb * lightMod;
    gl_FragColor = vec4(clamp(finalRgb, 0.0, 1.0), 1.0);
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

export function AnimatedHeroStage({
  imageSrc,
  maskSrc,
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

    // Respect user reduced-motion preference automatically
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    if (reducedMotionQuery.matches) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const program = createProgram(
      gl,
      VERTEX_SHADER_SOURCE,
      FRAGMENT_SHADER_SOURCE
    );
    if (!program) return;

    const positionBuffer = gl.createBuffer();
    if (!positionBuffer) {
      gl.deleteProgram(program);
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, "aPosition");
    const uImageLoc = gl.getUniformLocation(program, "uImage");
    const uMaskLoc = gl.getUniformLocation(program, "uMask");
    const uTimeLoc = gl.getUniformLocation(program, "uTime");
    const uCanvasSizeLoc = gl.getUniformLocation(program, "uCanvasSize");
    const uImageSizeLoc = gl.getUniformLocation(program, "uImageSize");
    const uObjectPosLoc = gl.getUniformLocation(program, "uObjectPos");

    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let texturesReady = false;
    let heroTex: WebGLTexture | null = null;
    let maskTex: WebGLTexture | null = null;
    let imgNaturalW = width;
    let imgNaturalH = height;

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

    const renderFrame = (now: number) => {
      if (disposed) return;
      if (!texturesReady || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const elapsedSeconds = (now - startTime) * 0.001;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.enableVertexAttribArray(aPosition);
      gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, heroTex);
      gl.uniform1i(uImageLoc, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.uniform1i(uMaskLoc, 1);

      gl.uniform1f(uTimeLoc, elapsedSeconds);
      gl.uniform2f(uCanvasSizeLoc, canvas.width, canvas.height);
      gl.uniform2f(uImageSizeLoc, imgNaturalW, imgNaturalH);
      gl.uniform2f(uObjectPosLoc, 0.5, 0.64);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const kickLoop = () => {
      if (!disposed && texturesReady && isVisible && !document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    // Load both UHD hero photo and pixel-calibrated motion mask concurrently
    const heroImg = new Image();
    const maskImg = new Image();
    heroImg.decoding = "async";
    maskImg.decoding = "async";

    let loadedCount = 0;
    const onAssetLoaded = () => {
      if (disposed) return;
      loadedCount += 1;
      if (loadedCount < 2) return;

      imgNaturalW = heroImg.naturalWidth || width;
      imgNaturalH = heroImg.naturalHeight || height;
      heroTex = uploadTexture(gl, 0, heroImg);
      maskTex = uploadTexture(gl, 1, maskImg);

      if (!heroTex || !maskTex) return;

      syncCanvasSize();
      texturesReady = true;
      setWebglReady(true);
      kickLoop();
    };

    heroImg.onload = onAssetLoaded;
    maskImg.onload = onAssetLoaded;
    heroImg.src = imageSrc;
    maskImg.src = maskSrc;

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
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
    };
  }, [height, imageSrc, maskSrc, width]);

  return (
    <div ref={containerRef} className="relative h-full w-full">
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

      {/* Seamless pixel-locked WebGL cinemagraph layer (animates ONLY flag + courtyard palms) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-hero-cinemagraph={webglReady ? "active" : "loading"}
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
          webglReady ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
