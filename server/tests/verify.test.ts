import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyQuotes } from "../src/verify.js";
import { brd, requirement } from "./helpers.js";

const transcript = `Lerato: From marketing's side, customers must earn one point for every R10 they spend. Ten points gets them a free coffee.`;

test("accepts a quote that appears word for word", () => {
  const result = verifyQuotes(brd(), transcript);
  assert.equal(result.verifiedCount, 1);
  assert.equal(result.brd.requirements[0].verified, true);
});

test("ignores differences in case, punctuation and spacing", () => {
  const quote = "Customers   MUST earn one point, for every R10 they spend!";
  const result = verifyQuotes(brd({ requirements: [requirement({ sourceQuote: quote })] }), transcript);
  assert.equal(result.verifiedCount, 1);
});

test("flags a quote that was paraphrased", () => {
  const quote = "customers get a point for each R10";
  const result = verifyQuotes(brd({ requirements: [requirement({ sourceQuote: quote })] }), transcript);
  assert.equal(result.verifiedCount, 0);
  assert.equal(result.unverifiedCount, 1);
  assert.equal(result.brd.requirements[0].verified, false);
});

test("flags an empty quote", () => {
  const result = verifyQuotes(brd({ requirements: [requirement({ sourceQuote: "" })] }), transcript);
  assert.equal(result.verifiedCount, 0);
});

test("leaves requirements added by hand out of both counts", () => {
  const manual = requirement({ id: "BR-002", sourceQuote: "", addedBy: "Patt" });
  const result = verifyQuotes(brd({ requirements: [requirement(), manual] }), transcript);
  assert.equal(result.verifiedCount, 1);
  assert.equal(result.unverifiedCount, 0);
});
