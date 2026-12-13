import { useEffect, useMemo, useRef, useState } from "react";

import { puzzleToSvg } from "@app/puzzle/coord";
import { PUZZLE } from "@app/puzzle/instance";
import {
  buildLoopSampler,
  halfwayDistanceFromTrain,
  rotateOrderToStart,
  trackDistanceAheadOf,
  trainDepartureTrackDistance,
  type TrainPose,
} from "@app/puzzle/trainPath";
import type { Coord } from "@app/puzzle/types";

import { TrainMarker } from "./TrainMarker";

/** Moving time for one full loop (excluding midpoint pause). */
const MS_PER_LOOP = 26_000;
const THROB_PULSE_MS = 420;
const THROB_COUNT = 3;
const THROB_PEAK_SCALE = 1.14;
/** Crossfade idle (cell centre) vs on-track marker. */
export const RIDE_CROSSFADE_MS = 280;

type Props = {
  order: Coord[];
  active: boolean;
  initialAngleDeg: number;
  trackBlend: number;
  onBlendChange?: (trackBlend: number) => void;
  onLoopComplete?: (pose: TrainPose) => void;
};

type Phase = "fadeIn" | "move" | "throb" | "fadeOut";

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function loopDistance(departDist: number, travelled: number, total: number) {
  if (total <= 0) return 0;
  return (departDist + travelled) % total;
}

export function AnimatedTrain({
  order,
  active,
  initialAngleDeg,
  trackBlend,
  onBlendChange,
  onLoopComplete,
}: Props) {
  const anchor = useMemo(() => {
    const { x, y } = puzzleToSvg(PUZZLE.train[0], PUZZLE.train[1]);
    return { x, y };
  }, []);

  const rotated = useMemo(
    () => rotateOrderToStart(order, PUZZLE.train),
    [order]
  );
  const sampler = useMemo(() => buildLoopSampler(rotated), [rotated]);
  const departDist = useMemo(
    () => trainDepartureTrackDistance(rotated),
    [rotated]
  );
  const halfwayAbs = useMemo(
    () => halfwayDistanceFromTrain(order, PUZZLE.train),
    [order]
  );
  const halfwayTravel = useMemo(
    () => trackDistanceAheadOf(departDist, halfwayAbs, sampler.totalLength),
    [departDist, halfwayAbs, sampler.totalLength]
  );

  const startOnTrack = useMemo(() => {
    const raw = sampler.sample(departDist);
    return { x: raw.x, y: raw.y, angleDeg: initialAngleDeg };
  }, [sampler, departDist, initialAngleDeg]);

  const [pose, setPose] = useState<TrainPose>(startOnTrack);
  const [pulseScale, setPulseScale] = useState(1);

  const phaseRef = useRef<Phase>("fadeIn");
  const travelRef = useRef(0);
  const runOriginTimeRef = useRef<number | null>(null);
  const phaseStartRef = useRef(0);
  const throbStartRef = useRef(0);
  const midpointDoneRef = useRef(false);
  const rafRef = useRef(0);
  const displayAngleRef = useRef(initialAngleDeg);
  const onCompleteRef = useRef(onLoopComplete);
  const onBlendRef = useRef(onBlendChange);
  useEffect(() => {
    onCompleteRef.current = onLoopComplete;
    onBlendRef.current = onBlendChange;
  }, [onLoopComplete, onBlendChange]);

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(rafRef.current);
      onBlendRef.current?.(0);
      return;
    }

    const { totalLength } = sampler;

    const stepDisplayAngle = (targetDeg: number) => {
      let prev = displayAngleRef.current;
      let delta = targetDeg - prev;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      prev += delta;
      displayAngleRef.current = prev;
      return prev;
    };

    const trackPoseAtTravel = (
      travelled: number,
      lockIdleAngle = false
    ): TrainPose => {
      const raw = sampler.sample(
        loopDistance(departDist, travelled, totalLength)
      );
      return {
        x: raw.x,
        y: raw.y,
        angleDeg: lockIdleAngle
          ? initialAngleDeg
          : stepDisplayAngle(raw.angleDeg),
      };
    };

    phaseRef.current = "fadeIn";
    travelRef.current = 0;
    runOriginTimeRef.current = null;
    phaseStartRef.current = performance.now();
    midpointDoneRef.current = false;
    displayAngleRef.current = initialAngleDeg;
    onBlendRef.current?.(0);

    const speed = totalLength / MS_PER_LOOP;

    const finishLoop = () => {
      onBlendRef.current?.(0);
      cancelAnimationFrame(rafRef.current);
      const angleDeg = displayAngleRef.current;
      rafRef.current = requestAnimationFrame(() => {
        onCompleteRef.current?.({ x: anchor.x, y: anchor.y, angleDeg });
      });
    };

    const tick = (now: number) => {
      if (phaseRef.current === "fadeIn") {
        const elapsed = now - phaseStartRef.current;
        const t = smoothstep(Math.min(1, elapsed / RIDE_CROSSFADE_MS));
        onBlendRef.current?.(t);
        if (runOriginTimeRef.current === null) {
          runOriginTimeRef.current = now;
        }
        const travelled = (now - runOriginTimeRef.current) * speed;
        travelRef.current = travelled;
        setPose(trackPoseAtTravel(travelled, true));
        if (elapsed >= RIDE_CROSSFADE_MS) {
          phaseRef.current = "move";
          travelRef.current = travelled;
          runOriginTimeRef.current = now;
          setPose(trackPoseAtTravel(travelled));
        }
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (phaseRef.current === "fadeOut") {
        const elapsed = now - phaseStartRef.current;
        const t = 1 - smoothstep(Math.min(1, elapsed / RIDE_CROSSFADE_MS));
        onBlendRef.current?.(t);
        setPose(trackPoseAtTravel(totalLength));
        if (elapsed >= RIDE_CROSSFADE_MS) {
          finishLoop();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (phaseRef.current === "throb") {
        const elapsed = now - throbStartRef.current;
        if (elapsed >= THROB_PULSE_MS * THROB_COUNT) {
          midpointDoneRef.current = true;
          phaseRef.current = "move";
          travelRef.current = halfwayTravel;
          runOriginTimeRef.current = now;
          setPulseScale(1);
          setPose(trackPoseAtTravel(halfwayTravel));
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        const throbT = (elapsed % THROB_PULSE_MS) / THROB_PULSE_MS;
        const scale = 1 + (THROB_PEAK_SCALE - 1) * Math.sin(throbT * Math.PI);
        setPulseScale(scale);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (runOriginTimeRef.current === null) {
        runOriginTimeRef.current = now;
      }

      let travelled =
        travelRef.current + (now - runOriginTimeRef.current) * speed;

      if (!midpointDoneRef.current && travelled >= halfwayTravel) {
        travelled = halfwayTravel;
        travelRef.current = travelled;
        setPose(trackPoseAtTravel(travelled));
        phaseRef.current = "throb";
        throbStartRef.current = now;
        setPulseScale(1);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (travelled >= totalLength) {
        phaseRef.current = "fadeOut";
        phaseStartRef.current = now;
        travelRef.current = totalLength;
        setPose(trackPoseAtTravel(totalLength));
        setPulseScale(1);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      setPose(trackPoseAtTravel(travelled));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [
    active,
    sampler,
    departDist,
    halfwayTravel,
    initialAngleDeg,
    anchor.x,
    anchor.y,
  ]);

  return (
    <TrainMarker
      x={pose.x}
      y={pose.y}
      angleDeg={pose.angleDeg}
      pulseScale={pulseScale}
      opacity={trackBlend}
    />
  );
}
