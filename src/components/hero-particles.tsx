"use client";

import { useEffect, useRef } from "react";

export default function HeroParticles() {
  const mount = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = mount.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let stop: (() => void) | undefined;
    const frame = requestAnimationFrame(() => {
      void import("three").then((three) => {
        if (disposed) return;
        let renderer: import("three").WebGLRenderer;
        try {
          renderer = new three.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
        } catch {
          return;
        }

        const scene = new three.Scene();
        const camera = new three.PerspectiveCamera(44, 1, 0.1, 100);
        camera.position.z = 8.4;
        const geometry = new three.BufferGeometry();
        const positions = new Float32Array(110 * 3);
        for (let i = 0; i < positions.length; i += 3) {
          positions[i] = (Math.random() - 0.47) * 12;
          positions[i + 1] = (Math.random() - 0.5) * 6.5;
          positions[i + 2] = (Math.random() - 0.5) * 4;
        }
        geometry.setAttribute("position", new three.BufferAttribute(positions, 3));

        const glint = document.createElement("canvas");
        glint.width = glint.height = 32;
        const painting = glint.getContext("2d")!;
        const gradient = painting.createRadialGradient(16, 16, 1, 16, 16, 16);
        gradient.addColorStop(0, "rgba(255,235,175,1)");
        gradient.addColorStop(0.26, "rgba(255,196,94,.8)");
        gradient.addColorStop(1, "rgba(255,176,75,0)");
        painting.fillStyle = gradient;
        painting.fillRect(0, 0, 32, 32);
        const texture = new three.CanvasTexture(glint);
        const material = new three.PointsMaterial({
          size: 0.054,
          map: texture,
          transparent: true,
          opacity: 0.67,
          depthWrite: false,
          blending: three.AdditiveBlending,
        });
        const stars = new three.Points(geometry, material);
        scene.add(stars);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        host.appendChild(renderer.domElement);

        const resize = new ResizeObserver(() => {
          const { width, height } = host.getBoundingClientRect();
          if (width && height) {
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
          }
        });
        resize.observe(host);
        const observer = new IntersectionObserver(([entry]) => {
          renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
        });
        observer.observe(host);
        function draw(time: number) {
          stars.rotation.y = Math.sin(time * 0.00015) * 0.15;
          stars.rotation.z = Math.sin(time * 0.00018) * 0.048;
          stars.position.y = Math.sin(time * 0.00046) * 0.13;
          renderer.render(scene, camera);
        }
        stop = () => {
          observer.disconnect();
          resize.disconnect();
          renderer.setAnimationLoop(null);
          renderer.dispose();
          geometry.dispose();
          material.dispose();
          texture.dispose();
          renderer.domElement.remove();
        };
      }).catch(() => undefined);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, []);

  return <div ref={mount} className="hero-particles" aria-hidden="true" />;
}
