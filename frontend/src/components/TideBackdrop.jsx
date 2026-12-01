import { useEffect, useRef } from 'react';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function TideBackdrop() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        const container = canvas?.parentElement;
        if (!canvas || !context || !container) return undefined;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
        const pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5, strength: 0, targetStrength: 0 };
        let width = 0;
        let height = 0;
        let frame = 0;
        let lastTime = 0;
        let elapsed = 0;
        let ripple = 0;
        let rippleX = 0.5;
        let rippleY = 0.5;
        let active = false;

        const resize = () => {
            const bounds = container.getBoundingClientRect();
            width = bounds.width;
            height = bounds.height;
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
        };

        const onPointerMove = (event) => {
            if (coarsePointer || event.pointerType === 'touch') return;
            const bounds = canvas.getBoundingClientRect();
            pointer.targetX = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
            pointer.targetY = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
            pointer.targetStrength = 1;
            rippleX = pointer.targetX;
            rippleY = pointer.targetY;
            ripple = 1;
            start();
        };

        const onPointerLeave = () => { pointer.targetStrength = 0; };

        const draw = (time) => {
            frame = 0;
            const delta = Math.min((time - (lastTime || time)) / 1000, 0.05);
            lastTime = time;
            elapsed += delta;
            const smoothing = 1 - Math.exp(-delta * 3.2);
            pointer.x += (pointer.targetX - pointer.x) * smoothing;
            pointer.y += (pointer.targetY - pointer.y) * smoothing;
            pointer.strength += (pointer.targetStrength - pointer.strength) * smoothing;
            ripple = Math.max(0, ripple - delta * 0.23);

            context.clearRect(0, 0, width, height);
            const lineCount = Math.max(18, Math.min(30, Math.round(height / 28)));
            const spacing = height / (lineCount + 1);
            const waveSpeed = reducedMotion ? 0.12 : 0.28;
            for (let row = 0; row < lineCount; row += 1) {
                const baseY = spacing * (row + 1);
                const depth = Math.sin((row / lineCount) * Math.PI);
                context.beginPath();
                for (let x = -12; x <= width + 12; x += 8) {
                    const nx = x / Math.max(width, 1);
                    const distanceX = (nx - pointer.x) * width;
                    const distanceY = (baseY - pointer.y * height) * 0.72;
                    const distance = Math.hypot(distanceX, distanceY);
                    const influence = Math.exp(-distance / Math.max(90, width * 0.19)) * pointer.strength;
                    const traveling = Math.sin(nx * 9.2 - elapsed * waveSpeed + row * 0.22);
                    const secondary = Math.sin(nx * 16 - elapsed * waveSpeed * 0.66 + row * 0.13);
                    const wake = traveling * influence * 19 + secondary * influence * 7;
                    const ringPhase = distance * 0.045 - elapsed * 2.2;
                    const rippleWave = Math.sin(ringPhase) * Math.exp(-Math.max(0, distance - 18) / 145) * ripple * 7;
                    const broadFlow = Math.sin(nx * 4.5 + elapsed * waveSpeed + row * 0.12) * (3 + depth * 4);
                    const y = baseY + broadFlow + wake + rippleWave;
                    if (x === -12) context.moveTo(x, y);
                    else context.lineTo(x, y);
                }
                const alpha = 0.13 + depth * 0.13 + pointer.strength * 0.045;
                context.strokeStyle = `rgba(61, 123, 128, ${alpha})`;
                context.lineWidth = row % 6 === 2 ? 1.25 : 0.8;
                context.stroke();
            }

            // Offset, broken arcs make the wake read as displaced water, not a cursor-following ring.
            if (ripple > 0.01 && !coarsePointer) {
                const cx = rippleX * width;
                const cy = rippleY * height;
                const radius = 18 + (1 - ripple) * 170;
                context.save();
                context.translate(cx, cy);
                context.scale(1.65, 0.72);
                for (let arc = 0; arc < 3; arc += 1) {
                    context.beginPath();
                    const startAngle = -0.8 + arc * 2.15 + elapsed * 0.08;
                    context.arc(0, 0, radius + arc * 13, startAngle, startAngle + 0.72 + arc * 0.08);
                    context.strokeStyle = `rgba(53, 125, 132, ${0.12 * ripple * (1 - arc * 0.2)})`;
                    context.lineWidth = 1.2;
                    context.stroke();
                }
                context.restore();
            }

            if (!reducedMotion && (coarsePointer || active || pointer.strength > 0.015 || pointer.targetStrength > 0 || ripple > 0.01)) {
                frame = window.requestAnimationFrame(draw);
            } else if (reducedMotion) {
                active = false;
            }
        };

        function start() {
            if (!frame) frame = window.requestAnimationFrame(draw);
        }

        const observer = new ResizeObserver(resize);
        observer.observe(container);
        resize();
        container.addEventListener('pointermove', onPointerMove, { passive: true });
        container.addEventListener('pointerleave', onPointerLeave, { passive: true });
        if (!reducedMotion) active = true;
        start();

        return () => {
            observer.disconnect();
            container.removeEventListener('pointermove', onPointerMove);
            container.removeEventListener('pointerleave', onPointerLeave);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, []);

    return <canvas ref={canvasRef} className="auth-tide" aria-hidden="true" />;
}

export default TideBackdrop;
