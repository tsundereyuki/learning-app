import {
  computeScore,
  scoreTier,
  scoreToPercent,
  tallyRatings,
  tallyVerdicts,
} from "@/features/study/studyScore";

describe("study score helpers", () => {
  it("converts the API fraction into a percentage", () => {
    expect(scoreToPercent(0.8333)).toBe(83);
    expect(scoreToPercent(1)).toBe(100);
    expect(scoreToPercent(0)).toBe(0);
    expect(scoreToPercent(null)).toBeNull();
    expect(scoreToPercent(undefined)).toBeNull();
  });

  it("weights partially correct answers as half a point", () => {
    expect(computeScore(["correct", "partially_correct", "incorrect", null], 4)).toBe(0.375);
    expect(computeScore([], 0)).toBe(0);
  });

  it("tallies verdicts and ratings", () => {
    expect(tallyVerdicts(["correct", "correct", "incorrect", null])).toEqual({
      correct: 2,
      partially_correct: 0,
      incorrect: 1,
    });
    expect(tallyRatings(["good", "again", undefined])).toEqual({
      again: 1,
      hard: 0,
      good: 1,
      easy: 0,
    });
  });

  it("maps a percentage to a tier", () => {
    expect(scoreTier(90)).toBe("high");
    expect(scoreTier(60)).toBe("mid");
    expect(scoreTier(10)).toBe("low");
  });
});
