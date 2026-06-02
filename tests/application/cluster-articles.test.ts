import { describe, it, expect } from "vitest";
import { isRelatedArticle } from "@/application/cluster-articles";

describe("isRelatedArticle", () => {
  it("detects same event with slightly different titles", () => {
    const result = isRelatedArticle(
      "GPT-5 Released: OpenAI's Latest Model",
      "OpenAI Releases GPT-5 with Improved Reasoning",
      2, // hours diff
    );
    expect(result).toBe(true);
  });

  it("rejects completely different articles", () => {
    const result = isRelatedArticle(
      "GPT-5 Released: OpenAI's Latest Model",
      "How to Cook Pasta: A Complete Guide",
      2,
    );
    expect(result).toBe(false);
  });

  it("requires higher similarity for distant articles", () => {
    // Same topic but different title wording, 36 hours apart
    const result = isRelatedArticle(
      "Python 4.0 Released with Major Changes and Updates",
      "Python 4.0 Release: Major Changes and What's New",
      36,
    );
    // Should still match because they share "python", "release"/"released",
    // "major", "changes", "updates"
    expect(result).toBe(true);
  });

  it("handles short titles correctly", () => {
    expect(isRelatedArticle("Hello World", "Hello World Guide", 1)).toBe(true);
    expect(isRelatedArticle("Hello World", "Goodbye World", 1)).toBe(false);
  });

  it("detects cross-source event coverage", () => {
    // Same event reported differently by different outlets
    const result = isRelatedArticle(
      "AWS Announces New Serverless Database Service",
      "Amazon Launches Serverless Database Platform at re:Invent",
      4,
    );
    expect(result).toBe(true); // shares: AWS/Amazon, serverless, database
  });

  it("returns false for empty titles", () => {
    expect(isRelatedArticle("", "Some Article", 2)).toBe(false);
    expect(isRelatedArticle("Some Article", "", 2)).toBe(false);
    expect(isRelatedArticle("", "", 2)).toBe(false);
  });

  it("returns false for titles with only short words", () => {
    expect(isRelatedArticle("A B C D", "A B C D E", 2)).toBe(false);
  });

  it("applies stricter threshold for far-apart articles", () => {
    // Articles 47 hours apart with only marginal token overlap
    const result = isRelatedArticle(
      "Apple Launches New iPhone",
      "New Apple iPhone Launched Today",
      47,
    );
    // Both contain "iphone" but heavily filtered by >2 char rule.
    // "apple", "launches", "iphone" vs "apple", "iphone", "launched"
    // Intersection: {apple, iphone} = 2, Union: {apple, launches, iphone, launched} = 4
    // Jaccard = 2/4 = 0.5, threshold for >=24h is 0.50 → match
    expect(result).toBe(true);
  });

  it("rejects far-apart articles with weak overlap", () => {
    // 47 hours apart, share only one meaningful word
    const result = isRelatedArticle(
      "Weather Report: Sunny Days Ahead",
      "Weather App Gets Major Update",
      47,
    );
    // "weather" is the only shared word >2 chars
    // Intersection: 1, Union: {weather, report, sunny, days, ahead, app, gets, major, update} = 9
    // Jaccard = 1/9 ≈ 0.11, threshold = 0.50 → no match
    expect(result).toBe(false);
  });
});
