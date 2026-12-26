"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { actors, type ActorId, type SemanticEvent } from "./scene-model";

const positions: Record<ActorId, [number, number]> = {
  alice: [-4, 1],
  bob: [4, 1],
  relay: [0, 1],
  eve: [0, 3.8],
  ca: [0, -3.2],
};
const colors: Record<ActorId, number> = {
  alice: 0x9fe870,
  bob: 0xc5edab,
  relay: 0x6e9f65,
  eve: 0xffa7a9,
  ca: 0x72bc91,
};
type Runtime = {
  draw: (
    event: SemanticEvent | undefined,
    progress: number,
    selected?: string,
  ) => void;
  orbit: (delta: number) => void;
  zoom: (delta: number) => void;
  reset: () => void;
  pick: (x: number, y: number) => ActorId | undefined;
};

export function SpatialProof({
  event,
  playing,
  speed,
  selected,
  onSelect,
  onUnavailable,
}: {
  event?: SemanticEvent;
  playing: boolean;
  speed: number;
  selected?: string;
  onSelect: (label: string) => void;
  onUnavailable: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<Runtime | null>(null);
  const labels = useRef<Record<string, HTMLSpanElement | null>>({});
  const phase = useRef({ id: "", progress: 1 });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: element,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      onUnavailable();
      return;
    }
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x10190e);
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 80);
    scene.add(new THREE.HemisphereLight(0xf0ffe4, 0x213421, 2.4));
    const light = new THREE.DirectionalLight(0xffffff, 2.2);
    light.position.set(-5, 10, 6);
    scene.add(light);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(13, 0.12, 13),
      new THREE.MeshStandardMaterial({ color: 0x1d2b1b }),
    );
    floor.position.y = -0.15;
    scene.add(floor);
    const grid = new THREE.GridHelper(13, 26, 0x3f5637, 0x263b23);
    grid.position.y = -0.06;
    scene.add(grid);
    const groups = new Map<ActorId, THREE.Group>();
    const platforms = new Map<ActorId, THREE.MeshStandardMaterial>();
    function mesh(
      group: THREE.Group,
      geometry: THREE.BufferGeometry,
      color: number,
      x: number,
      y: number,
      z: number,
    ) {
      const object = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
      );
      object.position.set(x, y, z);
      group.add(object);
      return object;
    }
    for (const actor of actors) {
      const [x, z] = positions[actor.id];
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.userData.actor = actor.id;
      groups.set(actor.id, group);
      scene.add(group);
      const platform = mesh(
        group,
        new THREE.BoxGeometry(
          actor.id === "alice" || actor.id === "bob" ? 2.6 : 1.8,
          0.22,
          actor.id === "alice" || actor.id === "bob" ? 2.5 : 1.8,
        ),
        0x31502a,
        0,
        0.08,
        0,
      );
      platforms.set(actor.id, platform.material);
      if (actor.id === "relay") {
        mesh(
          group,
          new THREE.BoxGeometry(0.9, 1.2, 0.55),
          0x57834e,
          0,
          0.78,
          0,
        );
        for (const y of [0.5, 0.8, 1.1])
          mesh(
            group,
            new THREE.BoxGeometry(0.56, 0.08, 0.04),
            0xc5edab,
            0,
            y,
            0.3,
          );
      } else if (actor.id === "ca") {
        mesh(
          group,
          new THREE.CylinderGeometry(0.55, 0.8, 1.3, 6),
          0x315c43,
          0,
          0.8,
          0,
        );
        mesh(
          group,
          new THREE.BoxGeometry(0.5, 0.6, 0.12),
          0xc5edab,
          0,
          0.9,
          0.65,
        );
      } else {
        mesh(
          group,
          new THREE.CylinderGeometry(0.35, 0.54, 0.82, 16),
          colors[actor.id],
          0,
          0.67,
          0,
        );
        mesh(
          group,
          new THREE.SphereGeometry(0.34, 20, 14),
          0xe8d0b6,
          0,
          1.36,
          0,
        );
        mesh(
          group,
          new THREE.SphereGeometry(
            actor.id === "alice" ? 0.37 : 0.35,
            20,
            14,
            0,
            Math.PI * 2,
            0,
            Math.PI * 0.55,
          ),
          actor.id === "eve" ? 0x3a1f22 : 0x283823,
          0,
          1.43,
          0,
        );
        for (const x of [-0.1, 0.1])
          mesh(
            group,
            new THREE.SphereGeometry(0.035, 8, 6),
            0x1b2119,
            x,
            1.38,
            0.317,
          );
        mesh(
          group,
          new THREE.BoxGeometry(0.12, 0.026, 0.03),
          0x76513b,
          0,
          1.24,
          0.31,
        );
        if (actor.id === "bob")
          mesh(
            group,
            new THREE.BoxGeometry(0.16, 0.45, 0.08),
            0x163300,
            0,
            0.76,
            0.38,
          );
        if (actor.id === "alice")
          mesh(
            group,
            new THREE.BoxGeometry(0.7, 0.65, 0.2),
            0x283823,
            0,
            1.13,
            -0.25,
          );
        if (actor.id === "eve")
          mesh(
            group,
            new THREE.BoxGeometry(0.59, 0.14, 0.11),
            0x1b1113,
            0,
            1.4,
            0.31,
          );
      }
      if (actor.id === "alice" || actor.id === "bob" || actor.id === "ca") {
        const outline = new THREE.LineSegments(
          new THREE.EdgesGeometry(
            new THREE.BoxGeometry(
              actor.id === "ca" ? 1.8 : 2.6,
              1.9,
              actor.id === "ca" ? 1.8 : 2.5,
            ),
          ),
          new THREE.LineBasicMaterial({
            color: colors[actor.id],
            transparent: true,
            opacity: 0.4,
          }),
        );
        outline.position.y = 1.05;
        group.add(outline);
      }
    }
    for (const [from, to, z] of [
      ["alice", "bob", 0.15],
      ["bob", "alice", 1.85],
    ] as const) {
      const origin = new THREE.Vector3(positions[from][0], 0.35, z);
      const destination = new THREE.Vector3(positions[to][0], 0.35, z);
      const direction = destination.clone().sub(origin);
      scene.add(
        new THREE.ArrowHelper(
          direction.clone().normalize(),
          origin,
          direction.length(),
          0x9fe870,
          0.45,
          0.22,
        ),
      );
    }
    const packet = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.42, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xd8ffb9, emissive: 0x285017 }),
    );
    packet.visible = false;
    scene.add(packet);
    let angle = 0.24,
      distance = 14;
    const positionCamera = () => {
      camera.position.set(
        Math.sin(angle) * distance,
        7.0,
        Math.cos(angle) * distance,
      );
      camera.lookAt(0, 0.65, 0);
    };
    const render = () => {
      renderer.render(scene, camera);
      for (const [id, group] of groups) {
        const label = labels.current[id];
        if (!label) continue;
        const point = group.position
          .clone()
          .add(new THREE.Vector3(0, 2.25, 0))
          .project(camera);
        label.style.left = `${(point.x + 1) * 50}%`;
        label.style.top = `${(1 - point.y) * 50}%`;
      }
    };
    const resize = () => {
      const width = element.clientWidth,
        height = element.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    positionCamera();
    resize();
    const lost = (e: Event) => {
      e.preventDefault();
      onUnavailable();
    };
    element.addEventListener("webglcontextlost", lost);
    runtime.current = {
      draw(event, progress, selected) {
        for (const actor of actors)
          platforms
            .get(actor.id)
            ?.color.setHex(
              selected === actor.label || event?.actor === actor.id
                ? colors[actor.id]
                : 0x31502a,
            );
        packet.visible = Boolean(event);
        if (event) {
          const from = positions[event.source ?? event.actor];
          const to = positions[event.destination ?? event.actor];
          packet.position.set(
            THREE.MathUtils.lerp(from[0], to[0], progress),
            1.8 + Math.sin(progress * Math.PI) * 0.8,
            THREE.MathUtils.lerp(from[1], to[1], progress),
          );
        }
        render();
      },
      orbit(delta) {
        angle += delta;
        positionCamera();
        render();
      },
      zoom(delta) {
        distance = Math.max(10, Math.min(21, distance + delta));
        positionCamera();
        render();
      },
      reset() {
        angle = 0.24;
        distance = 14;
        positionCamera();
        render();
      },
      pick(x, y) {
        const rect = element.getBoundingClientRect();
        const ray = new THREE.Raycaster();
        ray.setFromCamera(
          new THREE.Vector2(
            ((x - rect.left) / rect.width) * 2 - 1,
            (-(y - rect.top) / rect.height) * 2 + 1,
          ),
          camera,
        );
        const hit = ray.intersectObjects([...groups.values()], true)[0];
        let target: THREE.Object3D | null = hit?.object ?? null;
        while (target) {
          if (target.userData.actor) return target.userData.actor as ActorId;
          target = target.parent;
        }
        return undefined;
      },
    };
    return () => {
      runtime.current = null;
      observer.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      scene.traverse((object) => {
        if (
          object instanceof THREE.Mesh ||
          object instanceof THREE.LineSegments ||
          object instanceof THREE.Line
        ) {
          object.geometry.dispose();
          for (const material of Array.isArray(object.material)
            ? object.material
            : [object.material])
            material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [onUnavailable]);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      previous = performance.now();
    const identity = event ? `${event.runId}:${event.id}` : "";
    if (phase.current.id !== identity)
      phase.current = {
        id: identity,
        progress: playing && !reduced.matches ? 0 : 1,
      };
    const draw = (now: number) => {
      if (playing && event?.destination && !reduced.matches) {
        phase.current.progress = Math.min(
          1,
          phase.current.progress + ((now - previous) * speed) / 1800,
        );
        previous = now;
      } else if (reduced.matches || !event?.destination)
        phase.current.progress = 1;
      runtime.current?.draw(event, phase.current.progress, selected);
      if (
        playing &&
        event?.destination &&
        !reduced.matches &&
        phase.current.progress < 1
      )
        frame = requestAnimationFrame(draw);
    };
    draw(previous);
    return () => cancelAnimationFrame(frame);
  }, [event, playing, speed, selected]);

  return (
    <section className="vt-spatial-proof" aria-label="Spatial visualization">
      <h2>Spatial communication</h2>
      <div className="vt-spatial-stage">
        <canvas
          ref={canvas}
          data-renderer="spatial"
          role="img"
          aria-label="Volumetric participants, trust boundaries and directed communication pathways"
          onClick={(e) => {
            const id = runtime.current?.pick(e.clientX, e.clientY);
            const actor = actors.find((a) => a.id === id);
            if (actor) onSelect(actor.label);
          }}
        />
        {actors.map((actor) => (
          <span
            key={actor.id}
            className="vt-spatial-label"
            aria-hidden="true"
            ref={(node) => {
              labels.current[actor.id] = node;
            }}
          >
            {actor.label}
          </span>
        ))}
      </div>
      <div className="vt-proof-controls" aria-label="Spatial camera controls">
        <button
          className="vt-canvas-btn"
          onClick={() => runtime.current?.orbit(-0.3)}
        >
          Orbit left
        </button>
        <button
          className="vt-canvas-btn"
          onClick={() => runtime.current?.orbit(0.3)}
        >
          Orbit right
        </button>
        <button
          className="vt-canvas-btn"
          onClick={() => runtime.current?.zoom(-2)}
        >
          Zoom in
        </button>
        <button
          className="vt-canvas-btn"
          onClick={() => runtime.current?.zoom(2)}
        >
          Zoom out
        </button>
        <button
          className="vt-canvas-btn"
          onClick={() => runtime.current?.reset()}
        >
          Reset camera
        </button>
      </div>
      <div className="vt-proof-controls" aria-label="Inspect participants">
        {actors.map((actor) => (
          <button
            className="vt-canvas-btn"
            key={actor.id}
            aria-pressed={selected === actor.label}
            onClick={() => onSelect(actor.label)}
          >
            {actor.label}
          </button>
        ))}
      </div>
      <p>
        {actors.find((actor) => actor.label === selected)?.role ??
          "Select a participant"}{" "}
        {actors.find((actor) => actor.label === selected)?.zone ?? ""}
      </p>
      <p>
        {event
          ? `${event.payload.label}: ${event.payload.value}`
          : "No packet or computation event selected."}
      </p>
    </section>
  );
}
