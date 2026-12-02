import assert from "node:assert";
import {it} from "vitest";
import {forceCenter, forceLink, forceSimulation} from "d3-force";

function runSixManualTicks() {
  const nodes = [
    {x: 0, y: 0},
    {x: 48, y: 36}
  ];

  const simulation = forceSimulation(nodes)
    .stop()
    .force(
      "rope",
      forceLink([{source: 0, target: 1}])
        .distance(20)
        .strength(1)
    )
    .force("flag", forceCenter(8, 30).strength(0.35));

  for (let tick = 0; tick < 6; ++tick) simulation.tick();

  const [left, right] = nodes;
  const midpoint = {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2
  };

  return {
    left,
    right,
    midpoint,
    ropeLength: Math.hypot(right.x - left.x, right.y - left.y),
    flagGap: Math.hypot(midpoint.x - 8, midpoint.y - 30)
  };
}

it("reproduces the recorded sixth-tick flag-mid configuration", () => {
  const result = runSixManualTicks();
  const rounded = (value) => Number(value.toFixed(4));

  assert.deepStrictEqual(
    [rounded(result.left.x), rounded(result.left.y)],
    [1.1649, 23.0636]
  );
  assert.deepStrictEqual(
    [rounded(result.right.x), rounded(result.right.y)],
    [17.2485, 35.1263]
  );
  assert.deepStrictEqual(
    [rounded(result.midpoint.x), rounded(result.midpoint.y)],
    [9.2067, 29.095]
  );
  assert.strictEqual(result.ropeLength.toFixed(4), "20.1045");
  assert.strictEqual(result.flagGap.toFixed(4), "1.5084");

  // The pair remains on the original 48:36 approach line.
  assert.ok(Math.abs((result.right.x - result.left.x) / 48 -
      (result.right.y - result.left.y) / 36) < 1e-12);
});
