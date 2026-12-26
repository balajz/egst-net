"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { findPossibleEchoes } = require("./echolalia.js");

test("matches across case and punctuation while retaining text and physical line numbers", () => {
    const result = findPossibleEchoes(
        " Adult: That’s your café.\r\n\r\nCHILD: THAT'S YOUR CAFE\u0301!\r\n",
    );
    assert.deepEqual(result, [{
        adultLine: 1,
        adultText: "That’s your café.",
        childLine: 3,
        childText: "THAT'S YOUR CAFE\u0301!",
    }]);
});

test("checks two preceding turns and uses the nearest matching adult turn", () => {
    const result = findPossibleEchoes([
        "Adult: Please close the door.",
        "Adult: Please close the door.",
        "Child: Please close the door.",
        "Child: Please close the door.",
        "Child: Please close the door.",
    ].join("\n"));
    assert.deepEqual(result.map(pair => [pair.adultLine, pair.childLine]), [[2, 3], [2, 4]]);
});

test("excludes short replies, altered wording, and repeats of the child's own turns", () => {
    const result = findPossibleEchoes([
        "Adult: Thank you.",
        "Child: Thank you.",
        "Adult: Would you like some water?",
        "Child: Would I like some water?",
        "Child: Would I like some water?",
    ].join("\n"));
    assert.deepEqual(result, []);
});

test("reports invalid input and missing speakers", () => {
    assert.throws(() => findPossibleEchoes("Adult: Come over here.\nSpeaker 2: OK."), /Line 2/);
    assert.throws(() => findPossibleEchoes("Adult: Come over here.\nChild: ..."), /Line 2/);
    assert.throws(() => findPossibleEchoes("Adult: Come over here."), /Include at least one/);
    assert.throws(() => findPossibleEchoes(""), /Include at least one/);
});
