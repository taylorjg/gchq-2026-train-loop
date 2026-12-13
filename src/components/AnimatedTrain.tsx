import { useEffect, useMemo, useRef, useState } from "react";

import { PUZZLE } from "@app/puzzle/instance";
import {
  buildLoopSampler,
  halfwayDistanceFromTrain,
  rotateOrderToStart,
} from "@app/puzzle/trainPath";
import type { Coord } from "@app/puzzle/types";

import { TrainMarker } from "./TrainMarker";

/** Moving time for one full loop (excluding midpoint pause). */
const MS_PER_LOOP = 26_000;
const THROB_PULSE_MS = 420;
const THROB_COUNT = 3;
const THROB_PEAK_SCALE = 1.14;

type Props = {
  order: Coord[];
  active: boolean;
  onLoopComplete?: () => void;
};

type Phase = "move" | "throb";

export function AnimatedTrain({ order, active, onLoopComplete }: Props) {
  const rotated = useMemo(
    () => rotateOrderToStart(order, PUZZLE.train),
    [order]
  );
  const sampler = useMemo(() => buildLoopSampler(rotated), [rotated]);
  const halfwayDist = useMemo(
    () => halfwayDistanceFromTrain(order, PUZZLE.train),
    [order]
  );

  const [pose, setPose] = useState(() => sampler.sample(0));
  const [pulseScale, setPulseScale] = useState(1);

  const phaseRef = useRef<Phase>("move");
  const runOriginDistRef = useRef(0);
  const runOriginTimeRef = useRef<number | null>(null);
  const throbStartRef = useRef(0);
  const midpointDoneRef = useRef(false);
  const rafRef = useRef(0);
  const displayAngleRef = useRef(sampler.sample(0).angleDeg);
  const onCompleteRef = useRef(onLoopComplete);
  useEffect(() => {
    onCompleteRef.current = onLoopComplete;
  }, [onLoopComplete]);

  const stepDisplayAngle = (targetDeg: number) => {
    let prev = displayAngleRef.current;
    let delta = targetDeg - prev;
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    prev += delta;
    displayAngleRef.current = prev;
    return prev;
  };

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(rafRef.current);
      return;
    }

    phaseRef.current = "move";
    runOriginDistRef.current = 0;
    runOriginTimeRef.current = null;
    midpointDoneRef.current = false;

    const speed = sampler.totalLength / MS_PER_LOOP;

    const setPoseFromDistance = (dist: number) => {
      const raw = sampler.sample(dist);
      const angleDeg = stepDisplayAngle(raw.angleDeg);
      setPose({ x: raw.x, y: raw.y, angleDeg });
    };

    const finishLoop = () => {
      runOriginTimeRef.current = null;
      phaseRef.current = "move";
      setPulseScale(1);
      setPoseFromDistance(0);
      onCompleteRef.current?.();
    };

    const tick = (now: number) => {
      const { totalLength } = sampler;

      if (phaseRef.current === "throb") {
        const elapsed = now - throbStartRef.current;
        if (elapsed >= THROB_PULSE_MS * THROB_COUNT) {
          midpointDoneRef.current = true;
          phaseRef.current = "move";
          runOriginDistRef.current = halfwayDist;
          runOriginTimeRef.current = now;
          setPulseScale(1);
          setPoseFromDistance(halfwayDist);
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        const t = (elapsed % THROB_PULSE_MS) / THROB_PULSE_MS;
        const scale = 1 + (THROB_PEAK_SCALE - 1) * Math.sin(t * Math.PI);
        setPulseScale(scale);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (runOriginTimeRef.current === null) {
        runOriginTimeRef.current = now;
      }

      let dist =
        runOriginDistRef.current + (now - runOriginTimeRef.current) * speed;

      if (!midpointDoneRef.current && dist >= halfwayDist) {
        dist = halfwayDist;
        setPoseFromDistance(dist);
        phaseRef.current = "throb";
        throbStartRef.current = now;
        setPulseScale(1);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (dist >= totalLength) {
        finishLoop();
        return;
      }

      setPoseFromDistance(dist);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, sampler, halfwayDist]);

  return (
    <TrainMarker
      x={pose.x}
      y={pose.y}
      angleDeg={pose.angleDeg}
      pulseScale={pulseScale}
    />
  );
}
