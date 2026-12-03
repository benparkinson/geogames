import { describe, expect, it } from "vitest";
import { challengePassOnText, challengeReplyText, challengeInviteText, challengeShareText } from "./shareText";

const LINK = "https://geoggernaut.com/challenge?id=abc";
const result = { score: 72, maxScore: 100, rounds: ["full" as const, "missed" as const] };
const fullMarks = { ...result, score: 100 };

describe("challengeShareText", () => {
  it("is the invitation, the score, one emoji per round and the challenge link", () => {
    const text = challengeShareText(
      { score: 43, maxScore: 50, rounds: ["full", "good", "full", "missed", "partial"] },
      null,
      "abc-123",
    );
    expect(text).toBe(
      "I just played a game of Geoggernaut, can you beat my score?\n43 / 50\n🟩🟨🟩🟥🟧\nhttps://geoggernaut.com/challenge?id=abc-123",
    );
  });

  it("names the game type", () => {
    expect(challengeShareText(result, "City Map", "abc")).toContain(
      "I just played a City Map game of Geoggernaut, can you beat my score?\n",
    );
  });

  it("asks to match full marks, which can't be beaten", () => {
    expect(challengeShareText(fullMarks, "City Map", "abc")).toBe(
      `I got full marks in a City Map game of Geoggernaut, can you match it?\n100 / 100\n🟩🟥\n${LINK}`,
    );
  });

  it("links to the challenge, never to a game", () => {
    const text = challengeShareText({ score: 0, maxScore: 10, rounds: ["missed"] }, null, "id1");
    expect(text).toContain("/challenge?id=id1");
    expect(text).not.toContain("/games/");
  });
});

describe("challengeInviteText", () => {
  it("names the game, the rounds and the difficulty, with the link and no score", () => {
    expect(challengeInviteText("City Map", 5, "HARD", "abc-123")).toBe(
      `I've set you a Geoggernaut City Map challenge: 5 rounds on Hard mode. Can you beat me?\n${LINK.replace(/id=.*/, "id=abc-123")}`,
    );
  });

  it("leaves out a Mixed game's title and a Normal difficulty", () => {
    expect(challengeInviteText(null, 1, "NORMAL", "abc")).toContain(
      "I've set you a Geoggernaut challenge: 1 round. Can you beat me?\n",
    );
  });
});

describe("challengeReplyText", () => {
  it("says the challenger won when they beat the score they were set", () => {
    expect(challengeReplyText(result, null, 60, 1, 6, "abc")).toBe(
      `I beat you! I took your Geoggernaut challenge.\n72 / 100, 1st of 6\n🟩🟥\n${LINK}`,
    );
  });

  it("says the sender won when the challenger scored less", () => {
    expect(challengeReplyText(result, "City Map", 80, 3, 6, "abc")).toBe(
      `You beat me! I took your Geoggernaut City Map challenge.\n72 / 100, 3rd of 6\n🟩🟥\n${LINK}`,
    );
  });

  it("says so when the challenger matched the score", () => {
    expect(challengeReplyText(result, null, 72, 2, 6, "abc")).toContain(
      "I matched your score on your Geoggernaut challenge!\n",
    );
    expect(challengeReplyText(fullMarks, null, 100, 2, 6, "abc")).toContain(
      "I matched you with full marks on your Geoggernaut challenge!\n",
    );
  });

  it("only says the challenge was taken when the score to beat isn't known", () => {
    expect(challengeReplyText(result, null, null, 2, 6, "abc")).toContain("I took your Geoggernaut challenge!\n");
  });

  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [111, "111th"],
  ])("calls place %i %s", (rank, word) => {
    expect(challengeReplyText(result, null, 80, rank, 200, "abc")).toContain(`, ${word} of 200\n`);
  });
});

describe("challengePassOnText", () => {
  it("gives the player's place, asks to beat them and gives the top score", () => {
    expect(challengePassOnText(result, null, 3, 6, 80, "abc")).toBe(
      `I'm 3rd of 6 on this Geoggernaut challenge with 72 / 100, can you beat me? The top score is 80 / 100.\n🟩🟥\n${LINK}`,
    );
  });

  it("says when someone got full marks", () => {
    expect(challengePassOnText(result, null, 3, 6, 100, "abc")).toContain("can you beat me? Someone got full marks!\n");
  });

  it("says the player topped the leaderboard", () => {
    expect(challengePassOnText(result, "City Map", 1, 6, 60, "abc")).toBe(
      `I topped the leaderboard on this Geoggernaut City Map challenge with 72 / 100, can you beat me?\n🟩🟥\n${LINK}`,
    );
    expect(challengePassOnText(result, null, 1, 1, null, "abc")).toContain("I topped the leaderboard on ");
  });

  it("asks to match full marks at the top", () => {
    expect(challengePassOnText(fullMarks, null, 1, 6, 90, "abc")).toContain(
      "I topped the leaderboard on this Geoggernaut challenge with full marks, can you match me?\n",
    );
  });

  it("says the player is joint top when they tie the best score", () => {
    expect(challengePassOnText(result, null, 2, 6, 72, "abc")).toContain(
      "I'm joint top of the leaderboard on this Geoggernaut challenge with 72 / 100, can you beat us?\n",
    );
    expect(challengePassOnText(fullMarks, null, 2, 6, 100, "abc")).toContain(
      "I'm joint top of the leaderboard on this Geoggernaut challenge with full marks, can you match us?\n",
    );
  });
});
