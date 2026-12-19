import { FSM_CONFIG } from "./streaming-fsm";

export type RepEventV2 = {
  start_time: number;
  bottom_time: number;
  end_time: number | null;
  top_angle: number;
  min_angle: number;
  top_torso_angle: number | null;
  bottom_torso_angle: number | null;
  status: "active" | "completed" | "partial_gap" | "partial_end";
  rom?: number;
  delta_torso_angle?: number | null;
};

/**
 * Multi-feature streaming FSM v2 tracker.
 * Tracks elbow angles and same-side torso (shoulder-hip) angle deltas per repetition.
 */
export class StatefulRepCounterV2 {
  state: "TOP" | "ACTIVE" = "TOP";
  top_angle: number | null = null;
  top_time: number | null = null;
  top_torso_angle: number | null = null;
  rep: RepEventV2 | null = null;
  last_valid_t: number | null = null;
  last_timestamp: number | null = null;
  last_valid_torso: number | null = null;
  last_valid_torso_t: number | null = null;
  events: RepEventV2[] = [];

  reset() {
    this.state = "TOP";
    this.top_angle = null;
    this.top_time = null;
    this.top_torso_angle = null;
    this.rep = null;
    this.last_valid_t = null;
    this.last_timestamp = null;
    this.last_valid_torso = null;
    this.last_valid_torso_t = null;
    this.events = [];
  }

  private resolveTorso(t: number, torsoAngle: number | null): number | null {
    if (torsoAngle !== null && Number.isFinite(torsoAngle)) return torsoAngle;
    if (
      this.last_valid_torso !== null &&
      this.last_valid_torso_t !== null &&
      t - this.last_valid_torso_t <= FSM_CONFIG.max_missing_s
    ) {
      return this.last_valid_torso;
    }
    return null;
  }

  update(t: number, angle: number | null, torsoAngle: number | null = null): RepEventV2[] {
    if (!Number.isFinite(t)) throw new Error("Timestamp must be finite.");
    if (this.last_timestamp !== null && t < this.last_timestamp)
      throw new Error("Timestamps must be chronological.");
    this.last_timestamp = t;

    if (torsoAngle !== null && Number.isFinite(torsoAngle)) {
      this.last_valid_torso = torsoAngle;
      this.last_valid_torso_t = t;
    }

    const emitted: RepEventV2[] = [];
    if (angle === null || !Number.isFinite(angle)) return emitted;

    const resolvedTorso = this.resolveTorso(t, torsoAngle);

    if (this.last_valid_t !== null && t - this.last_valid_t > FSM_CONFIG.max_missing_s) {
      if (this.state === "ACTIVE" && this.rep !== null) {
        const partial: RepEventV2 = {
          ...this.rep,
          status: "partial_gap",
          end_time: this.last_valid_t,
          rom: this.rep.top_angle - this.rep.min_angle,
          delta_torso_angle:
            this.rep.top_torso_angle !== null && this.rep.bottom_torso_angle !== null
              ? this.rep.top_torso_angle - this.rep.bottom_torso_angle
              : null,
        };
        emitted.push(partial);
        this.events.push(partial);
      }
      this.state = "TOP";
      this.top_angle = null;
      this.top_time = null;
      this.top_torso_angle = null;
      this.rep = null;
    }

    this.last_valid_t = t;

    if (this.state === "TOP") {
      if (this.top_angle === null || angle > this.top_angle) {
        this.top_angle = angle;
        this.top_time = t;
        this.top_torso_angle = resolvedTorso;
      }
      if (this.top_angle - angle >= FSM_CONFIG.trigger_drop) {
        this.state = "ACTIVE";
        this.rep = {
          start_time: this.top_time!,
          bottom_time: t,
          end_time: null,
          top_angle: this.top_angle,
          min_angle: angle,
          top_torso_angle: this.top_torso_angle,
          bottom_torso_angle: resolvedTorso,
          status: "active",
        };
      }
    } else if (this.rep) {
      if (angle < this.rep.min_angle) {
        this.rep.min_angle = angle;
        this.rep.bottom_time = t;
        this.rep.bottom_torso_angle = resolvedTorso;
      }
      const duration = t - this.rep.start_time;
      const rebound = angle - this.rep.min_angle;
      const returned =
        angle >= this.rep.top_angle - FSM_CONFIG.return_margin &&
        rebound >= FSM_CONFIG.min_rebound;
      if (returned && duration >= FSM_CONFIG.min_cycle_s) {
        const completed: RepEventV2 = {
          ...this.rep,
          end_time: t,
          status: "completed",
          rom: this.rep.top_angle - this.rep.min_angle,
          delta_torso_angle:
            this.rep.top_torso_angle !== null && this.rep.bottom_torso_angle !== null
              ? this.rep.top_torso_angle - this.rep.bottom_torso_angle
              : null,
        };
        emitted.push(completed);
        this.events.push(completed);
        this.rep = null;
        this.state = "TOP";
        this.top_angle = angle;
        this.top_time = t;
        this.top_torso_angle = resolvedTorso;
      }
    }
    return emitted;
  }

  finish(): RepEventV2[] {
    if (this.state === "ACTIVE" && this.rep) {
      const partial: RepEventV2 = {
        ...this.rep,
        status: "partial_end",
        end_time: this.last_timestamp,
        rom: this.rep.top_angle - this.rep.min_angle,
        delta_torso_angle:
          this.rep.top_torso_angle !== null && this.rep.bottom_torso_angle !== null
            ? this.rep.top_torso_angle - this.rep.bottom_torso_angle
            : null,
      };
      this.events.push(partial);
      this.rep = null;
      this.state = "TOP";
      this.top_torso_angle = null;
      return [partial];
    }
    return [];
  }
}
