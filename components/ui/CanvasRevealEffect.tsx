"use client";

import * as React from "react";
import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cn } from "@/lib/utils";

interface CanvasRevealEffectProps {
  animationSpeed?: number;
  opacities?: number[];
  colors?: number[][];
  containerClassName?: string;
  dotSize?: number;
  showGradient?: boolean;
}

/**
 * Main CanvasRevealEffect Component
 */
export const CanvasRevealEffect: React.FC<CanvasRevealEffectProps> = ({
  animationSpeed = 0.4,
  opacities = [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1],
  colors = [[0, 255, 255]],
  containerClassName,
  dotSize = 3,
  showGradient = true,
}) => {
  return (
    <div className={cn("h-full relative bg-white w-full", containerClassName)}>
      <div className="h-full w-full">
        <DotMatrix
          colors={colors}
          dotSize={dotSize}
          opacities={opacities}
          shader={`
            float animation_speed_factor = ${animationSpeed.toFixed(1)};
            float intro_offset = distance(u_resolution / 2.0 / u_total_size, st2) * 0.01 + (random(st2) * 0.15);
            opacity *= step(intro_offset, u_time * animation_speed_factor);
            opacity *= clamp((1.0 - step(intro_offset + 0.1, u_time * animation_speed_factor)) * 1.25, 1.0, 1.25);
          `}
          center={["x", "y"]}
        />
      </div>
      {showGradient && (
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 to-[84%]" />
      )}
    </div>
  );
};

interface DotMatrixProps {
  colors?: number[][];
  opacities?: number[];
  totalSize?: number;
  dotSize?: number;
  shader?: string;
  center?: ("x" | "y")[];
}

const DotMatrix: React.FC<DotMatrixProps> = ({
  colors = [[0, 0, 0]],
  opacities = [0.04, 0.04, 0.04, 0.04, 0.04, 0.08, 0.08, 0.08, 0.08, 0.14],
  totalSize = 4,
  dotSize = 2,
  shader = "",
  center = ["x", "y"],
}) => {
  const uniforms = useMemo(() => {
    let colorsArray = colors.length === 1 ? Array(6).fill(colors[0]) : colors;
    return {
      u_colors: { value: colorsArray.map((c) => c.map((v: number) => v / 255)), type: "uniform3fv" },
      u_opacities: { value: opacities, type: "uniform1fv" },
      u_total_size: { value: totalSize, type: "uniform1f" },
      u_dot_size: { value: dotSize, type: "uniform1f" },
    };
  }, [colors, opacities, totalSize, dotSize]);

  return <Shader source={shader} uniforms={uniforms} />;
};

/**
 * Shader Material Component
 */
type UniformValue = number | number[] | number[][];

interface Uniform {
  value: UniformValue;
  type: string;
}

interface Uniforms {
  [key: string]: Uniform;
}

interface ShaderMaterialProps {
  source: string;
  uniforms: Uniforms;
  maxFps?: number;
}

const ShaderMaterial: React.FC<ShaderMaterialProps> = ({ source, uniforms, maxFps = 60 }) => {
  const { size } = useThree();
  const ref = useRef<THREE.Mesh>(null);
  const lastFrameTimeRef = useRef(0);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const timestamp = clock.getElapsedTime();
    if (timestamp - lastFrameTimeRef.current < 1 / maxFps) return;
    lastFrameTimeRef.current = timestamp;

    const material = ref.current.material as THREE.ShaderMaterial;
    if (material.uniforms?.u_time) material.uniforms.u_time.value = timestamp;
  });

  const prepareUniforms = (): { [key: string]: { value: number | number[] | THREE.Vector2 | THREE.Vector3[] } } => {
    const prepared: { [key: string]: { value: number | number[] | THREE.Vector2 | THREE.Vector3[] } } = {};
    Object.keys(uniforms).forEach((key) => {
      const u = uniforms[key];
      switch (u.type) {
        case "uniform1f":
          prepared[key] = { value: u.value as number };
          break;
        case "uniform1fv":
          prepared[key] = { value: u.value as number[] };
          break;
        case "uniform3fv":
          prepared[key] = { value: (u.value as number[][]).map((v) => new THREE.Vector3(...v)) };
          break;
        default:
          prepared[key] = { value: u.value as number };
      }
    });
    prepared.u_time = { value: 0 };
    prepared.u_resolution = { value: new THREE.Vector2(size.width * 2, size.height * 2) };
    return prepared;
  };

  const material = useMemo(() => {
    const fragmentShader = `
      precision mediump float;
      in vec2 fragCoord;
      uniform float u_time;
      uniform float u_total_size;
      uniform float u_dot_size;
      uniform vec2 u_resolution;
      uniform vec3 u_colors[6];
      uniform float u_opacities[10];
      out vec4 fragColor;

      float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
      }

      void main() {
        vec2 st = fragCoord;
        vec2 st2 = st / u_resolution;

        float opacity = 1.0;
        ${source}

        vec2 dotPos = mod(st, u_total_size);
        float dist = length(dotPos - u_total_size / 2.0);
        float dotAlpha = smoothstep(u_dot_size / 2.0, u_dot_size / 2.0 - 0.5, dist);

        int colorIndex = int(mod(floor(st.x / u_total_size) + floor(st.y / u_total_size), 6.0));
        vec3 color = u_colors[colorIndex];

        int opacityIndex = int(min(random(floor(st / u_total_size)) * 10.0, 9.0));
        float finalOpacity = u_opacities[opacityIndex] * opacity * dotAlpha;

        fragColor = vec4(color, finalOpacity);
      }
    `;

    return new THREE.ShaderMaterial({
      vertexShader: `
        precision mediump float;
        uniform vec2 u_resolution;
        out vec2 fragCoord;
        void main() {
          fragCoord = (position.xy + vec2(1.0)) * 0.5 * u_resolution;
          fragCoord.y = u_resolution.y - fragCoord.y;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader,
      uniforms: prepareUniforms(),
      glslVersion: THREE.GLSL3,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
    });
  }, [size.width, size.height, source]);

  return (
    <mesh ref={ref}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
};

/**
 * Shader Component
 */
interface ShaderProps {
  source: string;
  uniforms: Uniforms;
  maxFps?: number;
}

const Shader: React.FC<ShaderProps> = ({ source, uniforms, maxFps = 60 }) => {
  return (
    <Canvas className="absolute inset-0 h-full w-full">
      <ShaderMaterial source={source} uniforms={uniforms} maxFps={maxFps} />
    </Canvas>
  );
};
