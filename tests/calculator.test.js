"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const html = fs.readFileSync(
  path.join(__dirname, "../designs/badminton-calculator/index.html"),
  "utf8",
);
const scriptBlocks = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), (match) => match[1]);
const calculatorScript = scriptBlocks.find((script) => script.includes("COURT_RATE_PER_HOUR"));

assert.ok(calculatorScript, "calculator script should be embedded in index.html");

const sandbox = {};
sandbox.globalThis = sandbox;
vm.runInNewContext(calculatorScript, sandbox);

const { calculate, GENDER_GAP } = sandbox.BadmintonCalculator;
assert.equal(GENDER_GAP, 4);

function closeTo(actual, expected, epsilon = 1e-9) {
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} should be close to ${expected}`);
}

{
  const result = calculate({
    maleCount: 3,
    femaleCount: 3,
    courtDuration: 3,
    ball1Price: 100,
    ball1Count: 1,
    ball2Price: 30,
    ball2Count: 1,
  });

  assert.equal(result.status, "ready");
  assert.equal(result.distribution, "mixed");
  closeTo(result.courtFee, 70);
  closeTo(result.ballFee, 130);
  closeTo(result.total, 200);
  closeTo(result.maleShare, 125 / 3);
  closeTo(result.femaleShare, 25);
  closeTo(result.automaticGap, 50 / 3);
  closeTo(result.maleShare * result.maleCount + result.femaleShare * result.femaleCount, result.total);
}

{
  const result = calculate({
    maleCount: 2,
    femaleCount: 0,
    courtDuration: 3,
    ball1Price: 0,
    ball1Count: 0,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.status, "ready");
  assert.equal(result.distribution, "maleOnly");
  closeTo(result.maleShare, 35);
  assert.equal(result.femaleShare, null);
}

{
  const result = calculate({
    maleCount: 0,
    femaleCount: 4,
    courtDuration: 1.5,
    ball1Price: 12,
    ball1Count: 2,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.status, "ready");
  assert.equal(result.distribution, "femaleOnly");
  closeTo(result.total, 59);
  closeTo(result.femaleShare, 14.75);
  assert.equal(result.maleShare, null);
}

{
  const result = calculate({
    maleCount: 20,
    femaleCount: 1,
    courtDuration: 1.5,
    ball1Price: 0,
    ball1Count: 0,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.status, "invalid");
  assert.equal(result.femaleShare, null);
}

{
  const result = calculate({
    maleCount: 0,
    femaleCount: 0,
    courtDuration: 3,
    ball1Price: 10,
    ball1Count: 2,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.status, "incomplete");
  closeTo(result.total, 90);
}

{
  const result = calculate({
    maleCount: 1,
    femaleCount: 0,
    courtDuration: 5,
    ball1Price: 0,
    ball1Count: 0,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.status, "ready");
  assert.equal(result.courtFee, 117);
  assert.equal(result.total, 117);
  assert.equal(result.maleShare, 117);
}

{
  const result = calculate({
    maleCount: 1,
    femaleCount: 0,
    courtDuration: 1,
    ball1Price: 0,
    ball1Count: 0,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.courtFee, 24);
}

{
  const result = calculate({
    maleCount: 1,
    femaleCount: 0,
    courtDuration: 2,
    ball1Price: 0,
    ball1Count: 0,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.courtFee, 47);
}

{
  const result = calculate({
    maleCount: 1,
    femaleCount: 0,
    courtDuration: 5.5,
    ball1Price: 0,
    ball1Count: 0,
    ball2Price: 0,
    ball2Count: 0,
  });

  assert.equal(result.courtFee, 129);
}

{
  const input = {
    maleCount: 10, courtDuration: 6, ball1Price: 10, ball1Count: 5,
    couponEnabled: true, couponMale: 5, couponRate: 10,
  };
  const result = calculate(input);
  closeTo(result.total, 190);
  closeTo(result.maleShare, 20);
  closeTo(result.maleDiscount, 18);
  closeTo(result.activityFee, 10);

  const off = calculate({ ...input, couponEnabled: false });
  closeTo(off.maleShare, 19);
  closeTo(off.activityFee, 0);
}

for (const couponRate of [10, 20, 30, 40, 50]) {
  for (const [men, women] of [[0, 0], [1, 1], [4, 2]]) {
    const r = calculate({
      maleCount: 4, femaleCount: 2, courtDuration: 3.5, ball1Count: 5, ball1Price: 12,
      couponEnabled: true, couponMale: men, couponFemale: women, couponRate,
    });
    assert.ok(r.femaleShare <= 25);
    closeTo(r.maleShare - r.femaleShare, r.automaticGap ?? GENDER_GAP);
    closeTo(r.femaleDiscount, r.femaleShare * (1 - couponRate / 100));
    closeTo(r.maleDiscount, r.maleShare * (1 - couponRate / 100));
    closeTo((4 - men) * r.maleShare + men * r.maleDiscount
      + (2 - women) * r.femaleShare + women * r.femaleDiscount, 142);
    closeTo(4 * r.maleShare + 2 * r.femaleShare, 142 + r.activityFee);
  }
}

{
  const r = calculate({
    femaleCount: 2, courtDuration: 3, couponEnabled: true,
    couponFemale: 5, couponMale: 3, couponRate: 50,
  });
  assert.equal(r.maleDiscount, null);
  closeTo(r.femaleShare, 25);
  closeTo(r.femaleDiscount, 12.5);
  closeTo(r.shortfall, 45);
}

{
  const input = { maleCount: 1, femaleCount: 1, courtDuration: 2 };
  const normal = calculate(input);
  closeTo(normal.maleShare, 25.5);
  closeTo(normal.femaleShare, 21.5);
  const boundary = calculate({ ...input, ball1Count: 1, ball1Price: 7 });
  closeTo(boundary.femaleShare, 25);
  assert.equal(boundary.automaticGap, null);
  const capped = calculate({ ...input, genderGap: 0, courtDuration: 6 });
  closeTo(capped.automaticGap, 90);
  closeTo(capped.femaleShare, 25);
  const equal = calculate({ ...input, genderGap: 0 });
  closeTo(equal.maleShare, 23.5);
  closeTo(equal.femaleShare, 23.5);

  const mixed = calculate({
    ...input, genderGap: 4.25, couponEnabled: true, couponFemale: 1, couponRate: 10,
  });
  closeTo(mixed.maleShare - mixed.femaleShare, 4.25);
  closeTo(mixed.maleShare + mixed.femaleDiscount, 47);
  assert.equal(calculate({ ...input, genderGap: 71 }).status, "invalid");
  closeTo(calculate({ ...input, femaleCount: 0, genderGap: 71 }).maleShare, 47);
}

const { clock, COURTS, activity, restoreActivity, toggleCourt, forecast, billingHours } = sandbox.BadmintonCalculator;
const day = "2026-12-29";
const hour = 3600;
const booking = { maleCount: 7, femaleCount: 6, ball1Count: 6, ball1Price: 11.9, ball2Count: 0 };

assert.equal(clock(Date.parse("2026-12-28T11:00Z")).second, 19 * hour);
assert.equal(clock(Date.parse("2026-12-28T16:00Z")).day, "2026-12-29");
for (const [hours, expected] of [[4.8, 5], [5.2, 5], [5.3, 5.5], [5.7, 5.5], [5.8, 6]]) {
  closeTo(billingHours(hours * 3600), expected);
}

{
  const session = activity(day);
  const { start } = session;
  toggleCourt(session, 1, start - 600);
  assert.equal(forecast(session, start - 600, booking).reserve, 8);
  const early = forecast(session, start - 300, booking);
  assert.equal(early.elapsed, 300);
  assert.equal(early.projected, 3 * hour + 600);
  assert.equal(forecast(session, start, booking).elapsed, 600);
  assert.equal(forecast(session, start, booking).reserve, 7);
  toggleCourt(session, 1, start + 300);
  toggleCourt(session, 1, start + 600);
  toggleCourt(session, 2, start + 900);
  toggleCourt(session, 3, start + 901);
  const stats = forecast(session, start + 1200, booking);
  assert.equal(stats.times[1], 1500);
  assert.equal(stats.times[2], 300);
  assert.equal(stats.times[3], 299);
}

{
  const session = activity(day);
  for (const id of COURTS) toggleCourt(session, id, session.start - 600);
  assert.equal(billingHours(forecast(session, session.end, booking).elapsed), 28.5);
  toggleCourt(session, 1, session.start - 300);
  toggleCourt(session, 1, session.start - 120);
  assert.equal(forecast(session, session.start, booking).times[1], 420);
}

{
  const session = activity(day);
  toggleCourt(session, 1, 21 * hour);
  assert.equal(forecast(session, 23 * hour, booking).elapsed, hour);
  assert.equal(activity(day, 23 * hour).end, 24 * hour);
  const old = restoreActivity({ day, manual: true, courts: { 1: { elapsed: 600, start: -300 } } }, day);
  assert.equal(forecast(old, 19 * hour, booking).elapsed, 900);
  assert.equal(old.manual, true);
  assert.equal(restoreActivity(old, "2026-12-30").manual, false);
}

{
  const session = activity(day, 14 * hour);
  assert.equal(session.end, 17 * hour);
  for (const id of [11, 12, 13]) toggleCourt(session, id, session.start);
  const values = { ...booking, ball1Count: 4, ball2Count: 2, ball2Price: 13,
    couponEnabled: true, couponRate: 10, couponMale: 2 };
  const stats = forecast(session, 15 * hour, values);
  assert.equal(stats.projected, 9 * 3600);
  assert.equal(stats.reserve, 12);
  closeTo(stats.price, calculate({ ...values, courtDuration: 9, ball1Count: 16 }).maleShare);
  for (const id of COURTS.slice(3)) toggleCourt(session, id, session.start);
  assert.ok(forecast(session, session.end - 1, values).price > 0);
  for (const second of [session.end, session.end + 600]) {
    const closed = forecast(session, second, values);
    assert.equal(closed.elapsed, 27 * 3600);
    assert.equal(closed.active, 0);
    assert.equal(closed.reserve, 0);
    assert.equal(closed.price, null);
    assert.equal(closed.projected, null);
  }
}

console.log("All calculator tests passed.");
