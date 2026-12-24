import { describe, expect, test } from "bun:test";
import {
  createInitialState,
  resetAlwaysOn,
  resolveApproval,
  setEngine,
  setSpeed,
  startScenario,
  tickAlwaysOn,
} from "../src/lib/lab/always-on/machine";

describe("Always On Agent simulation", () => {
  test("morning brief moves through inbox, worker, runner, outbox", () => {
    let state = createInitialState("claude-code", 60);
    state = startScenario(state, "morning-brief");
    expect(state.messages.length).toBe(1);
    expect(state.inbox[0].state).toBe("inbox");
    expect(state.activeHop).toBe("telegram");

    for (let index = 0; index < 5; index += 1) {
      state = tickAlwaysOn(state);
    }
    expect(state.scenarioComplete).toBe(true);
    expect(state.inbox[0].state).toBe("done");
    expect(state.messages.at(-1)?.from).toBe("agent");
    expect(state.messages.at(-1)?.kind).toBe("brief");
    expect(state.activeHop).toBe("outbox");
  });

  test("scheduled reminder fires when the fake clock reaches the timer", () => {
    let state = createInitialState("claude-code", 1);
    state = startScenario(state, "schedule-reminder");
    state = tickAlwaysOn(state);
    state = tickAlwaysOn(state);
    expect(state.nextTimerMinute).not.toBeNull();
    const target = state.nextTimerMinute as number;

    while (state.clockMinute < target) {
      state = tickAlwaysOn(state);
    }
    expect(state.nextTimerMinute).toBeNull();
    expect(state.messages.at(-1)?.text).toContain("Reminder");
    expect(state.messages.at(-1)?.kind).toBe("reminder");
  });

  test("deploy approval blocks until resolved and records the decision", () => {
    let state = createInitialState("claude-code", 60);
    state = startScenario(state, "deploy-approval");
    for (let index = 0; index < 3; index += 1) {
      state = tickAlwaysOn(state);
    }
    expect(state.approvals.length).toBe(1);
    expect(state.approvals[0].status).toBe("pending");
    expect(state.audit.at(-1)?.message).toContain("Approval requested");

    const approved = resolveApproval(state, state.approvals[0].id, "approved");
    expect(approved.approvals[0].status).toBe("approved");
    expect(approved.audit.at(-1)?.tone).toBe("success");
    expect(
      approved.memoryFiles.find((file) => file.id === "projects")?.content,
    ).toContain("approved via Telegram");

    const denied = resolveApproval(state, state.approvals[0].id, "denied");
    expect(denied.approvals[0].status).toBe("denied");
    expect(denied.audit.at(-1)?.message).toContain("no side effects");
    expect(
      denied.memoryFiles.find((file) => file.id === "projects")?.content,
    ).not.toContain("approved via Telegram");
  });

  test("engine toggle logs and reset preserves engine and speed", () => {
    let state = createInitialState();
    state = setEngine(state, "opencode");
    state = setSpeed(state, 1440);
    expect(state.engine).toBe("opencode");
    expect(state.audit.at(-1)?.message).toContain("OpenCode");

    const reset = resetAlwaysOn(state);
    expect(reset.engine).toBe("opencode");
    expect(reset.speed).toBe(1440);
    expect(reset.messages.length).toBe(0);
    expect(reset.clockMinute).toBe(8 * 60);
  });
});
