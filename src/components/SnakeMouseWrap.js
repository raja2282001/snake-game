import React, { useRef, useState, useEffect, useCallback } from "react";

export default function SnakeMouseWrap() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  const headRef = useRef({ x: 0, y: 0 });
  const pointsRef = useRef([]);
  const velRef = useRef({ x: 0, y: 0 });
  const mouseRef = useRef({ x: 0, y: 0, active: false });
  const lengthRef = useRef(140);
  const speedRef = useRef(3);
  const foodRef = useRef({ x: 0, y: 0 });

  const [score, setScore] = useState(0);
  const [canvasSize, setCanvasSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  const HEAD_RADIUS = 10;
  const FOOD_RADIUS = 8;

  // Utility functions
  const distance = useCallback((a, b) => Math.hypot(a.x - b.x, a.y - b.y), []);
  const clamp = useCallback((v, min, max) => Math.max(min, Math.min(max, v)), []);

  // Spawn food safely
  const spawnFood = useCallback(() => {
    const margin = 20;
    const maxTries = 100;
    let tries = 0;

    while (tries < maxTries) {
      const x = margin + Math.random() * (canvasSize.width - 2 * margin);
      const y = margin + Math.random() * (canvasSize.height - 2 * margin);

      const tooClose = pointsRef.current.some((p) => distance(p, { x, y }) < HEAD_RADIUS * 4);
      if (!tooClose) {
        foodRef.current = { x, y };
        return;
      }
      tries++;
    }

    // fallback to center
    foodRef.current = { x: canvasSize.width / 2, y: canvasSize.height / 2 };
  }, [canvasSize, distance]);

  // Update snake state
  const update = useCallback(() => {
    const head = headRef.current;
    const mouse = mouseRef.current;

    if (mouse.active) {
      const dx = mouse.x - head.x;
      const dy = mouse.y - head.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) {
        velRef.current.x = (dx / dist) * speedRef.current;
        velRef.current.y = (dy / dist) * speedRef.current;
      }
    }

    head.x += velRef.current.x;
    head.y += velRef.current.y;

    // Wrap around
    if (head.x < 0) head.x = canvasSize.width;
    if (head.x > canvasSize.width) head.x = 0;
    if (head.y < 0) head.y = canvasSize.height;
    if (head.y > canvasSize.height) head.y = 0;

    pointsRef.current.unshift({ ...head });

    // Trim tail
    let total = 0;
    const pts = pointsRef.current;
    let cutIndex = pts.length - 1;
    for (let i = 0; i < pts.length - 1; i++) {
      total += distance(pts[i], pts[i + 1]);
      if (total > lengthRef.current) {
        cutIndex = i + 1;
        break;
      }
    }
    if (cutIndex < pts.length - 1) pointsRef.current = pts.slice(0, cutIndex + 1);

    // Food collision
    if (distance(head, foodRef.current) < HEAD_RADIUS + FOOD_RADIUS) {
      lengthRef.current += 36;
      setScore((s) => s + 1);
      spawnFood();
      speedRef.current = Math.min(6, speedRef.current + 0.12);
    }
  }, [canvasSize, distance, spawnFood]);

  // Draw everything
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvasSize.width, canvasSize.height);
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    // Draw food
    ctx.beginPath();
    ctx.fillStyle = "#ff4d4d";
    ctx.arc(foodRef.current.x, foodRef.current.y, FOOD_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Draw snake
    const pts = pointsRef.current;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const t = i / Math.max(1, pts.length - 1);
      const r = HEAD_RADIUS * (1 - t * 0.7) + 1;
      const green = Math.round(180 - t * 120);
      const blue = Math.round(40 - t * 30);
      ctx.beginPath();
      ctx.fillStyle = `rgb(0,${green},${blue})`;
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snake head eye
    ctx.beginPath();
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.arc(pts[0].x, pts[0].y, HEAD_RADIUS * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }, [canvasSize]);

  // Game loop
  const startLoop = useCallback(() => {
    const loop = () => {
      update();
      draw();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  // Initialize game
  const initGame = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    headRef.current = { x: canvasSize.width / 2, y: canvasSize.height / 2 };
    pointsRef.current = [{ ...headRef.current }];
    velRef.current = { x: 0, y: 0 };
    mouseRef.current = { x: headRef.current.x, y: headRef.current.y, active: false };
    lengthRef.current = 140;
    speedRef.current = 3;
    spawnFood();
    setScore(0);
    startLoop();
  }, [canvasSize, spawnFood, startLoop]);

  // Resize canvas
  useEffect(() => {
    const handleResize = () => {
      setCanvasSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Mouse & touch controls
  useEffect(() => {
    const handleMouseMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const handleTouchMove = (e) => {
      const t = e.touches[0];
      mouseRef.current = { x: t.clientX, y: t.clientY, active: true };
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  // Start game
  useEffect(() => {
    initGame();
    return () => cancelAnimationFrame(rafRef.current);
  }, [initGame]);

  return (
    <div style={{ margin: 0, padding: 0, overflow: "hidden" }}>
      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        style={{ display: "block", width: "100vw", height: "100vh", background: "#0b1220", touchAction: "none" }}
      />
      <div style={{ position: "absolute", top: 20, left: 20, color: "#fff", fontSize: 20 }}>
        Score: {score}
      </div>
    </div>
  );
}
