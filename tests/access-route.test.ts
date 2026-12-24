import { afterEach, describe, expect, test } from "bun:test";
import { GET, POST } from "../src/app/api/lab/neuralcode/access/route";

const originalEnabled = process.env.DEMOS_ENABLED;
const originalInvite = process.env.LIVE_NEURALCODE_INVITE_CODE;

function post(body: string, ip: string) {
  return POST(
    new Request("http://localhost/api/lab/neuralcode/access", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": ip,
      },
      body,
    }),
  );
}

afterEach(() => {
  if (originalEnabled === undefined) delete process.env.DEMOS_ENABLED;
  else process.env.DEMOS_ENABLED = originalEnabled;
  if (originalInvite === undefined)
    delete process.env.LIVE_NEURALCODE_INVITE_CODE;
  else process.env.LIVE_NEURALCODE_INVITE_CODE = originalInvite;
});

describe("neuralcode access route", () => {
  test("GET reports closed when flag or invite env is missing", async () => {
    process.env.DEMOS_ENABLED = "false";
    process.env.LIVE_NEURALCODE_INVITE_CODE = "secret";
    let res = await GET();
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ ok: true, live: false });

    process.env.DEMOS_ENABLED = "true";
    delete process.env.LIVE_NEURALCODE_INVITE_CODE;
    res = await GET();
    expect(await res.json()).toEqual({ ok: true, live: false });

    process.env.LIVE_NEURALCODE_INVITE_CODE = "secret";
    res = await GET();
    expect(await res.json()).toEqual({ ok: true, live: true });
  });

  test("POST rejects closed gate, oversized bodies, malformed input, and wrong codes", async () => {
    process.env.DEMOS_ENABLED = "false";
    process.env.LIVE_NEURALCODE_INVITE_CODE = "secret";
    let res = await post(JSON.stringify({ code: "secret" }), "10.0.0.1");
    expect(res.status).toBe(403);

    process.env.DEMOS_ENABLED = "true";
    res = await post(JSON.stringify({ code: "secret" }) + " ".repeat(20_000), "10.0.0.2");
    expect(res.status).toBe(413);
    expect(res.headers.get("cache-control")).toBe("no-store");

    res = await post("not-json", "10.0.0.3");
    expect(res.status).toBe(400);
    res = await post(JSON.stringify({ code: "" }), "10.0.0.4");
    expect(res.status).toBe(400);
    res = await post(JSON.stringify({ code: "wrong" }), "10.0.0.5");
    expect(res.status).toBe(401);
  });

  test("POST unlocks with the invite code", async () => {
    process.env.DEMOS_ENABLED = "true";
    process.env.LIVE_NEURALCODE_INVITE_CODE = "secret";
    const res = await post(JSON.stringify({ code: " secret " }), "10.0.0.6");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
