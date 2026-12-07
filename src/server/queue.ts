import { randomUUID } from "node:crypto";
import type { UiNode } from "../shared/schema.js";

export type StudioJobStatus =
  | "queued_for_studio"
  | "delivered_to_studio"
  | "applied"
  | "failed";

export interface StudioJobResult {
  instancesCreated?: number;
  scriptsCreated?: number;
  error?: string;
}

export interface StudioJob {
  id: string;
  status: StudioJobStatus;
  targetParent: string;
  uiTree: UiNode;
  createdAt: number;
  updatedAt: number;
  result?: StudioJobResult;
}

export class StudioQueue {
  private jobs = new Map<string, StudioJob>();
  private lastPollAt: number | null = null;

  enqueue(uiTree: UiNode, targetParent = "StarterGui"): StudioJob {
    const now = Date.now();
    const job: StudioJob = {
      id: randomUUID(),
      status: "queued_for_studio",
      targetParent,
      uiTree,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(job.id, job);
    return job;
  }

  poll(): StudioJob[] {
    this.lastPollAt = Date.now();
    const pending: StudioJob[] = [];
    for (const job of this.jobs.values()) {
      if (job.status === "queued_for_studio") {
        job.status = "delivered_to_studio";
        job.updatedAt = Date.now();
        pending.push(job);
      }
    }
    return pending;
  }

  ack(
    id: string,
    status: "applied" | "failed",
    result?: StudioJobResult
  ): StudioJob | null {
    const job = this.jobs.get(id);
    if (!job) return null;
    job.status = status;
    job.updatedAt = Date.now();
    if (result) {
      job.result = result;
    }
    return job;
  }

  getJob(id: string): StudioJob | undefined {
    return this.jobs.get(id);
  }

  listJobs(limit = 25): StudioJob[] {
    return Array.from(this.jobs.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  getConnectionStatus(): { connected: boolean; lastPollAt: number | null } {
    if (!this.lastPollAt) {
      return { connected: false, lastPollAt: null };
    }
    const connected = Date.now() - this.lastPollAt < 10_000;
    return { connected, lastPollAt: this.lastPollAt };
  }
}
