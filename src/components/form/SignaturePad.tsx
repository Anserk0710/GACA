"use client";
import { Button } from "antd";

import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

export type SignaturePadHandle = {
  clear: () => void;
  isEmpty: () => boolean;
  toDataUrl: () => string;
  strokes: () => [number, number][][];
};

type Point = {
  x: number;
  y: number;
};

type SignaturePadProps = {
  height?: number;
};

export const SignaturePad = forwardRef<SignaturePadHandle, SignaturePadProps>(
  function SignaturePad({ height = 220 }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const lines = useRef<[number, number][][]>([]);
    const drawingRef = useRef(false);
    const lastPointRef = useRef<Point | null>(null);
    const [empty, setEmpty] = useState(true);

    function getCanvasPoint(event: PointerEvent | React.PointerEvent) {
      const canvas = canvasRef.current;

      if (!canvas) {
        return { x: 0, y: 0 };
      }

      const rect = canvas.getBoundingClientRect();

      return {
        x: Math.max(
          0,
          Math.min(
            canvas.width,
            ((event.clientX - rect.left) * canvas.width) / rect.width,
          ),
        ),
        y: Math.max(
          0,
          Math.min(
            canvas.height,
            ((event.clientY - rect.top) * canvas.height) / rect.height,
          ),
        ),
      };
    }

    function normalized(point: Point): [number, number] {
      return [Math.round(point.x), Math.round(point.y * 2)];
    }

    function clear() {
      const canvas = canvasRef.current;

      if (!canvas) return;

      const context = canvas.getContext("2d");

      if (!context) return;

      context.clearRect(0, 0, canvas.width, canvas.height);
      lines.current = [];
      setEmpty(true);
    }

    useImperativeHandle(ref, () => ({
      clear,
      isEmpty: () => empty,
      strokes: () => lines.current.filter((line) => line.length > 1),
      toDataUrl: () => {
        const canvas = canvasRef.current;

        if (!canvas) return "";

        return canvas.toDataURL("image/png");
      },
    }));

    function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
      if (drawingRef.current) return;
      drawingRef.current = true;
      lastPointRef.current = getCanvasPoint(event);
      lines.current.push([normalized(lastPointRef.current)]);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
      if (!drawingRef.current) return;

      const canvas = canvasRef.current;
      const lastPoint = lastPointRef.current;

      if (!canvas || !lastPoint) return;

      const context = canvas.getContext("2d");

      if (!context) return;

      const currentPoint = getCanvasPoint(event);

      if (lastPoint.x === currentPoint.x && lastPoint.y === currentPoint.y)
        return;
      lines.current.at(-1)!.push(normalized(currentPoint));
      context.lineWidth = 4;
      context.lineCap = "round";
      context.strokeStyle = "#192945";
      context.beginPath();
      context.moveTo(lastPoint.x, lastPoint.y);
      context.lineTo(currentPoint.x, currentPoint.y);
      context.stroke();

      lastPointRef.current = currentPoint;
      setEmpty(false);
    }

    function handlePointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
      drawingRef.current = false;
      lastPointRef.current = null;

      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        //Ignore if pointer capture is already released.
      }
    }

    return (
      <div className="stack">
        <div
          className="panel"
          style={{ touchAction: "none", overflow: "hidden" }}
        >
          <canvas
            ref={canvasRef}
            width={1000}
            height={500}
            aria-label="Paraf pemeriksa"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              display: "block",
              height,
              width: "100%",
              cursor: "crosshair",
            }}
          />
        </div>
        <div className="row">
          <Button onClick={clear}>Bersihkan</Button>

          <small className="muted">
            Tanda tangan menggunakan mouse, touchpad, atau layar sentuh.
          </small>
        </div>
      </div>
    );
  },
);
