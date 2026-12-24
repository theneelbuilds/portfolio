import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3100";
const INVITE_CODE = __ENV.INVITE_CODE || "test-invite";

const accessDuration = new Trend("access_route_duration", true);
const accessFailures = new Rate("access_route_failures");

export const options = {
  scenarios: {
    access_status: {
      executor: "constant-vus",
      exec: "statusProbe",
      vus: 10,
      duration: "30s",
    },
    invite_attempts: {
      executor: "constant-arrival-rate",
      exec: "inviteAttempt",
      rate: 5,
      timeUnit: "1s",
      duration: "30s",
      preAllocatedVUs: 10,
      maxVUs: 30,
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
    "access_route_duration{scenario:access_status}": ["p(95)<300"],
    access_route_failures: ["rate<0.01"],
  },
};

export function statusProbe() {
  const started = Date.now();
  const res = http.get(`${BASE_URL}/api/lab/neuralcode/access`, {
    tags: { name: "GET /api/lab/neuralcode/access" },
  });
  accessDuration.add(Date.now() - started);
  const ok = check(res, {
    "status is 200": (r) => r.status === 200,
    "body has live flag": (r) => r.body && typeof r.json("live") === "boolean",
    "no-store": (r) => (r.headers["Cache-Control"] || "").includes("no-store"),
  });
  accessFailures.add(!ok);
  sleep(0.2);
}

export function inviteAttempt() {
  const started = Date.now();
  // Mostly invalid codes to exercise validation and the per-IP limiter without
  // unlocking every iteration; every 20th request uses the real code (tests
  // should run with LAB_DAILY_UNLOCK_CAP high enough).
  const code =
    __ITER % 20 === 0 ? INVITE_CODE : `wrong-${__VU}-${__ITER}`;
  const res = http.post(
    `${BASE_URL}/api/lab/neuralcode/access`,
    JSON.stringify({ code }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { name: "POST /api/lab/neuralcode/access" },
    },
  );
  accessDuration.add(Date.now() - started);
  const ok = check(res, {
    "expected gate status": (r) =>
      [200, 401, 403, 429, 503].includes(r.status),
    "rate limited has retry-after": (r) =>
      r.status !== 429 || Boolean(r.headers["Retry-After"]),
    "no-store": (r) => (r.headers["Cache-Control"] || "").includes("no-store"),
  });
  accessFailures.add(!ok);
}
