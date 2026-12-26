"use strict";

const transcript = document.querySelector("#transcript");
const errorMessage = document.querySelector("#error");
const statusMessage = document.querySelector("#status");
const matches = document.querySelector("#matches");

function clearResults() {
    errorMessage.textContent = "";
    statusMessage.textContent = "";
    matches.replaceChildren();
    transcript.removeAttribute("aria-invalid");
}

transcript.addEventListener("input", clearResults);

document.querySelector("#example").addEventListener("click", () => {
    transcript.value = [
        "Adult: Would you like some water?",
        "Child: Would you like some water?",
        "Adult: Here's your cup.",
        "Child: Thank you.",
    ].join("\n");
    clearResults();
    transcript.focus();
});

document.querySelector("#check").addEventListener("click", () => {
    clearResults();
    let candidates;
    try {
        candidates = findPossibleEchoes(transcript.value);
    } catch (error) {
        transcript.setAttribute("aria-invalid", "true");
        errorMessage.textContent = error.message;
        return;
    }

    statusMessage.textContent = candidates.length
        ? `${candidates.length} possible ${candidates.length === 1 ? "echo" : "echoes"} to review.`
        : "No pairs matched the transcript rule.";

    for (const pair of candidates) {
        const item = document.createElement("li");
        const adult = document.createElement("p");
        const child = document.createElement("p");
        adult.textContent = `Adult · line ${pair.adultLine} — ${pair.adultText}`;
        child.textContent = `Child · line ${pair.childLine} — ${pair.childText}`;
        item.append(adult, child);
        matches.append(item);
    }
});
