import { expect, test } from "bun:test";
import { jumpHeight } from "./motion";

test("jump lands, rebounds at one ninth height and settles", () => {
  expect(jumpHeight(0)).toBe(0);
  expect(jumpHeight(0.195)).toBeCloseTo(12);
  expect(jumpHeight(0.39)).toBe(0);
  expect(jumpHeight(0.455)).toBeCloseTo(12 / 9);
  expect(jumpHeight(0.52)).toBe(0);
  expect(jumpHeight(1)).toBe(0);
});
