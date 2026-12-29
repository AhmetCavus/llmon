import { fragment, VERTEX } from "./shared";

export type SceneEvents = { swell: number; visitor: readonly [way: number, own: number] };

const UNIFORMS = ["time", "aspect", "pixel", "swell", "visitor"] as const;

/**
 * Compiles a scene and returns how to draw it, or null where the browser cannot. Compiling can
 * take a second or two; `status` tells when it is done, without blocking the page if the
 * browser compiles in the background.
 */
export function createScenePainter(canvas: HTMLCanvasElement, scene: string) {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    powerPreference: "low-power",
  });
  const program = gl?.createProgram();
  if (!gl || !program) {
    return null;
  }
  const background = gl.getExtension("KHR_parallel_shader_compile");
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment(scene)],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  const corners = gl.createBuffer();
  const places = new Map<string, WebGLUniformLocation | null>();

  /** Once the program is linked, the setup that needs it. */
  function prepare(gl: WebGLRenderingContext, program: WebGLProgram) {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    for (const name of UNIFORMS) {
      places.set(name, gl.getUniformLocation(program, name));
    }
  }

  return {
    status(): "compiling" | "ready" | "failed" {
      if (places.size > 0) {
        return "ready";
      }
      const isDone =
        !background || gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR);
      if (!isDone && !gl.isContextLost()) {
        return "compiling";
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        return "failed";
      }
      prepare(gl, program);
      return "ready";
    },
    draw(seconds: number, { swell, visitor }: SceneEvents) {
      const { width, height } = canvas;
      const at = (name: (typeof UNIFORMS)[number]) => places.get(name) ?? null;
      gl.viewport(0, 0, width, height);
      gl.uniform1f(at("time"), seconds);
      gl.uniform1f(at("aspect"), width / height);
      gl.uniform1f(at("pixel"), Math.max(1, (0.95 * height) / width) / height);
      gl.uniform1f(at("swell"), swell);
      gl.uniform2f(at("visitor"), ...visitor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** What the shader compiler said, for tests. */
    problem: () => gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader)),
    dispose() {
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}
