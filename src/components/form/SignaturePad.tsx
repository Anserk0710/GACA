"use client";

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export type SignaturePadHandle = {
    clear: () => void;
    isEmpty: () => boolean;
    toDataUrl: () => string;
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
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
            };
        }

        function resizeCanvas() {
            const canvas = canvasRef.current;

            if (!canvas) return;

            const parent = canvas.parentElement;

            if (!parent) return;

            const ratio = window.devicePixelRatio || 1;
            const width = parent.clientWidth;

            canvas.width = width * ratio;
            canvas.height = height * ratio;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            const context = canvas.getContext("2d");

            if (!context) return;

            context.scale(ratio, ratio);
            context.lineCap = "round";
            context.lineJoin = "round";
            context.lineWidth = 2;
            context.strokeStyle = "#111827";
        }

        useEffect(() => {
            resizeCanvas();

            window.addEventListener("resize", resizeCanvas);

            return () => {
                window.removeEventListener("resize", resizeCanvas);
            };
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, []);

        function clear() {
            const canvas = canvasRef.current;

            if (!canvas) return;

            const context = canvas.getContext("2d");

            if (!context) return;

            context.clearRect(0, 0, canvas.width, canvas.height);
            setEmpty(true);
        }

        useImperativeHandle(ref, () => ({
            clear,
            isEmpty: () => empty,
            toDataUrl: () => {
                const canvas = canvasRef.current;

                if (!canvas) return "";

                return canvas.toDataURL("image/png");
            },
        }));

        function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
            drawingRef.current = true;
            lastPointRef.current = getCanvasPoint(event);
            event.currentTarget.setPointerCapture(event.pointerId);
        }

        function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
            if (!drawingRef.current) return;

            const canvas = canvasRef.current;
            const lasPoint = lastPointRef.current;

            if (!canvas || !lasPoint) return;

            const context = canvas.getContext("2d");

            if (!context) return;

            const currentPoint = getCanvasPoint(event);

            context.beginPath();
            context.moveTo(lasPoint.x, lasPoint.y);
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
            <Stack spacing={1}>
        <Box
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "white",
            overflow: "hidden",
            touchAction: "none",
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              display: "block",
              cursor: "crosshair",
            }}
          />
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center"}}>
          <Button size="small" variant="outlined" onClick={clear}>
            Bersihkan
          </Button>

          <Typography variant="caption" color="text.secondary">
            Tanda tangan menggunakan mouse, touchpad, atau layar sentuh.
          </Typography>
        </Stack>
      </Stack>
        );
    },
);