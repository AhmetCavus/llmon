import { useEffect, useRef, useState } from "react";
import { SCENES } from "./scenes";
import { runScene } from "./scenes/runScene";
import type { FocusScene as SceneName } from "./themes";
import type { AuroraCue } from "./useStage";

/**
 * A place behind Focus and the quiz, in its natural colours. It answers cues, slows while paused
 * and holds still unless `moving`, as the aurora does. Until it draws, and where the browser
 * cannot draw it, a drifting glow in its colours shows (`app.css`). Give it its name as `key`.
 */
export function FocusScene({
  name,
  paused,
  moving,
  cue,
}: {
  name: SceneName;
  paused: boolean;
  moving: boolean;
  cue: AuroraCue | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<ReturnType<typeof runScene>>(null);
  const [state, setState] = useState<"starting" | "drawing" | "failed">("starting");

  useEffect(() => {
    const element = canvas.current;
    let running: ReturnType<typeof runScene> = null;
    let isGone = false;
    const fail = () => setState("failed");
    SCENES[name]()
      .then((shader) => {
        if (!element || isGone) {
          return;
        }
        running = runScene(element, shader.default, setState);
        setScene(running);
        if (!running) {
          fail();
        }
      })
      .catch(fail);
    element?.addEventListener("webglcontextlost", fail);
    return () => {
      isGone = true;
      element?.removeEventListener("webglcontextlost", fail);
      running?.stop();
    };
  }, [name]);

  useEffect(() => {
    if (state === "failed") {
      scene?.stop();
      setScene(null);
    }
  }, [state, scene]);

  useEffect(() => scene?.setMoving(moving), [scene, moving]);
  useEffect(() => scene?.setPaused(paused), [scene, paused]);
  useEffect(() => {
    if (cue) {
      scene?.play(cue.kind);
    }
  }, [scene, cue]);

  return (
    <div
      className={`focus-ambient scene-${name} ${state === "drawing" ? "is-drawn" : ""} ${paused ? "is-paused" : ""} ${moving ? "is-moving" : ""}`}
      aria-hidden="true"
    >
      {state !== "failed" && <canvas ref={canvas} />}
    </div>
  );
}
