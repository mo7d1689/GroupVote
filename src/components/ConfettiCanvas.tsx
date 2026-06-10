import { useEffect, useRef } from "react";

interface ConfettiPiece {
  x: number;
  y: number;
  size: number;
  color: string;
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
}

interface ConfettiProps {
  active: boolean;
}

export function ConfettiCanvas({ active }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let pieces: ConfettiPiece[] = [];

    const colors = [
      "#86CDBB",
      "#247eb1",
      "#934798",
      "#f8cd71",
      "#f69c7a",
      "#e5554d"
    ];

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    const createPiece = (x: number, y: number, isInitial = false): ConfettiPiece => {
      return {
        x,
        y: isInitial ? y : y - 20,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: Math.random() * 8 - 4,
        speedY: isInitial ? Math.random() * -12 - 4 : Math.random() * 3 + 2,
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 10 - 5
      };
    };

    // Create initial explosion from bottom edges and center
    for (let i = 0; i < 150; i++) {
      pieces.push(createPiece(canvas.width / 2, canvas.height + 10, true));
      pieces.push(createPiece(Math.random() * canvas.width, canvas.height + 10, true));
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Keep spawning continuous drops from the top
      if (pieces.length < 180) {
        pieces.push(createPiece(Math.random() * canvas.width, 0, false));
      }

      pieces.forEach((p, idx) => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        // Apply slight gravity and drag
        p.speedY += 0.15;
        p.speedX *= 0.99;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;

        // Draw rectangle or circle
        if (idx % 2 === 0) {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      // Filter out pieces that fell below screen
      pieces = pieces.filter((p) => p.y < canvas.height + 50 && p.x > -50 && p.x < canvas.width + 50);

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50 w-full h-full"
    />
  );
}
