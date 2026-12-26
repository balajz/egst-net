"use strict";

function transcriptWords(text) {
    return text.normalize("NFC").toLowerCase().replaceAll("’", "'")
        .match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:'[\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu) ?? [];
}

function findPossibleEchoes(transcript) {
    const turns = [];
    for (const [index, line] of transcript.split(/\r\n?|\n/).entries()) {
        if (!line.trim()) {
            continue;
        }

        const match = /^(adult|child):\s*(.+)$/i.exec(line.trim());
        const words = match ? transcriptWords(match[2]) : [];
        if (!words.length) {
            throw new Error(`Line ${index + 1} needs an Adult: or Child: label and spoken words.`);
        }
        const [, role, text] = match;
        turns.push({ role: role.toLowerCase(), line: index + 1, text, words });
    }

    const roles = new Set(turns.map(turn => turn.role));
    if (roles.size !== 2) {
        throw new Error("Include at least one Adult: turn and one Child: turn.");
    }

    const candidates = [];
    for (const [index, child] of turns.entries()) {
        if (child.role !== "child" || child.words.length < 3) {
            continue;
        }

        const utterance = child.words.join(" ");
        const adult = turns.slice(Math.max(0, index - 2), index).reverse()
            .find(turn => turn.role === "adult" && turn.words.join(" ") === utterance);
        if (adult) {
            candidates.push({
                adultLine: adult.line,
                adultText: adult.text,
                childLine: child.line,
                childText: child.text,
            });
        }
    }
    return candidates;
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { findPossibleEchoes };
}
