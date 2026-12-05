// const form = document.getElementById("verify-form");
// const input = document.getElementById("claim-input");
// const submitBtn = document.getElementById("submit-btn");
// const statusMsg = document.getElementById("status-msg");
// const resultCard = document.getElementById("result-card");
// const verdictBadge = document.getElementById("verdict-badge");
// const confidenceText = document.getElementById("confidence-text");
// const resultClaim = document.getElementById("result-claim");
// const breakdownList = document.getElementById("breakdown-list");
// const sourcesList = document.getElementById("sources-list");
// const presetButtons = document.querySelectorAll(".preset-btn");

// function getBadgeClass(verdict) {
//     if (verdict.includes("Supported")) return "verdict-supported";
//     if (verdict.includes("Contradicted")) return "verdict-contradicted";
//     if (verdict.includes("Greenwashing")) return "verdict-greenwash";
//     return "verdict-neutral";
// }

// const SCORE_ORDER = [
//     "supported by factual evidence",
//     "contradicted by factual evidence",
//     "vague greenwashing marketing",
// ];

// function getOrderedScoreEntries(scores) {
//     const entries = Object.entries(scores || {});
//     const orderIndex = new Map(SCORE_ORDER.map((label, idx) => [label, idx]));

//     return entries.sort(([labelA], [labelB]) => {
//         const idxA = orderIndex.has(labelA) ? orderIndex.get(labelA) : Number.MAX_SAFE_INTEGER;
//         const idxB = orderIndex.has(labelB) ? orderIndex.get(labelB) : Number.MAX_SAFE_INTEGER;
//         if (idxA !== idxB) return idxA - idxB;
//         return labelA.localeCompare(labelB);
//     });
// }

// function renderResult(data) {
//     resultCard.classList.remove("hidden");
//     resultClaim.textContent = data.claim || "";
//     verdictBadge.textContent = data.verdict || "Unknown";
//     verdictBadge.className = `verdict-badge ${getBadgeClass(data.verdict || "")}`;
//     confidenceText.textContent = `Confidence: ${data.confidence ?? 0}%`;

//     breakdownList.replaceChildren();
//     const orderedScores = getOrderedScoreEntries(data.scores);
//     for (const [label, value] of orderedScores) {
//         const pct = Math.max(0, Math.min(100, Number(value) || 0));

//         const row = document.createElement("div");
//         row.className = "score-row";

//         const header = document.createElement("div");
//         header.className = "score-header";

//         const nameSpan = document.createElement("span");
//         nameSpan.textContent = label;

//         const valSpan = document.createElement("strong");
//         valSpan.textContent = `${pct}%`;

//         header.append(nameSpan, valSpan);

//         const track = document.createElement("div");
//         track.className = "score-track";

//         const fill = document.createElement("div");
//         fill.className = "score-fill";
//         if (label.includes("supported")) {
//             fill.classList.add("score-fill-supported");
//         } else if (label.includes("contradicted")) {
//             fill.classList.add("score-fill-contradicted");
//         } else if (label.includes("greenwashing")) {
//             fill.classList.add("score-fill-greenwash");
//         }
//         fill.style.width = `${pct}%`;

//         track.appendChild(fill);
//         row.append(header, track);
//         breakdownList.appendChild(row);
//     }

//     sourcesList.replaceChildren();
//     const sources = data.sources || [];
//     if (sources.length === 0) {
//         const emptyItem = document.createElement("li");
//         emptyItem.className = "source-item";
//         emptyItem.textContent = "No matching sources returned.";
//         sourcesList.appendChild(emptyItem);
//         return;
//     }

//     for (const src of sources) {
//         const li = document.createElement("li");
//         li.className = "source-item";

//         const link = document.createElement("a");
//         link.href = src.url || "#";
//         link.target = "_blank";
//         link.rel = "noopener noreferrer";
//         link.textContent = src.title || src.url || "Source";

//         const snippet = document.createElement("p");
//         snippet.textContent = src.snippet || "";

//         li.append(link, snippet);
//         sourcesList.appendChild(li);
//     }
// }

// async function runVerification(claim) {
//     submitBtn.disabled = true;
//     statusMsg.textContent = "Checking sources and running local NLI model...";

//     try {
//         const resp = await fetch("/api/verify", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ claim }),
//         });
//         const data = await resp.json();

//         if (!resp.ok) {
//             statusMsg.textContent = data.error || "Verification failed.";
//             return;
//         }

//         renderResult(data);
//         statusMsg.textContent = "Done.";
//     } catch (err) {
//         statusMsg.textContent = `Network error: ${err.message}`;
//     } finally {
//         submitBtn.disabled = false;
//     }
// }

// form.addEventListener("submit", (event) => {
//     event.preventDefault();
//     const claim = input.value.trim();
//     if (claim) {
//         runVerification(claim);
//     }
// });

// for (const btn of presetButtons) {
//     btn.addEventListener("click", () => {
//         const claim = btn.dataset.claim || "";
//         input.value = claim;
//         if (claim) {
//             runVerification(claim);
//         }
//     });
// }

const form = document.getElementById("verify-form");
const input = document.getElementById("claim-input");
const submitBtn = document.getElementById("submit-btn");
const statusMsg = document.getElementById("status-msg");
const statusSpinner = document.getElementById("status-spinner");
const statusText = document.getElementById("status-text");
const resultCard = document.getElementById("result-card");
const skeletonView = document.getElementById("skeleton-view");
const resultContent = document.getElementById("result-content");
const clearBtn = document.getElementById("clear-btn");
const verdictBadge = document.getElementById("verdict-badge");
const confidenceText = document.getElementById("confidence-text");
const resultClaim = document.getElementById("result-claim");
const breakdownList = document.getElementById("breakdown-list");
const sourcesList = document.getElementById("sources-list");
const presetButtons = document.querySelectorAll(".preset-btn");

const SCORE_ORDER = [
    "supported by factual evidence",
    "contradicted by factual evidence",
    "vague greenwashing marketing",
];

function setStatus(message, showSpinner = false) {
    if (statusSpinner) {
        statusSpinner.classList.toggle("hidden", !showSpinner);
    }
    if (statusText) {
        statusText.textContent = message;
    } else if (statusMsg) {
        statusMsg.textContent = message;
    }
}

function setLoadingState(isLoading, message = "") {
    submitBtn.disabled = isLoading;
    input.disabled = isLoading;
    if (clearBtn) {
        clearBtn.disabled = isLoading;
    }

    for (const btn of presetButtons) {
        btn.disabled = isLoading;
    }

    setStatus(message, isLoading);

    if (isLoading) {
        resultCard.classList.remove("hidden");
        if (skeletonView) skeletonView.classList.remove("hidden");
        if (resultContent) resultContent.classList.add("hidden");
    } else {
        if (skeletonView) skeletonView.classList.add("hidden");
        if (resultContent) resultContent.classList.remove("hidden");
    }
}

function formatErrorMessage(err, statusCode) {
    if (err && err.name === "AbortError") {
        return "Request timed out while checking evidence. Try again or test a cached preset.";
    }
    if (!navigator.onLine) {
        return "No internet connection detected. Check your network or use a cached claim.";
    }
    if (statusCode === 400) {
        return "Please enter a non-empty sustainability or greenwashing claim.";
    }
    if (statusCode === 429) {
        return "Search rate limit hit. Wait a moment or run a cached preset.";
    }
    if (statusCode && statusCode >= 500) {
        return "Server error during search or local NLI scoring. Check the Flask terminal logs.";
    }
    return `Could not reach the server (${err?.message || "request failed"}). Check that app.py is running.`;
}

function getBadgeClass(verdict) {
    if (verdict.includes("Supported")) return "verdict-supported";
    if (verdict.includes("Contradicted")) return "verdict-contradicted";
    if (verdict.includes("Greenwashing")) return "verdict-greenwash";
    return "verdict-neutral";
}

function getOrderedScoreEntries(scores) {
    const entries = Object.entries(scores || {});
    const orderIndex = new Map(SCORE_ORDER.map((label, idx) => [label, idx]));

    return entries.sort(([labelA], [labelB]) => {
        const idxA = orderIndex.has(labelA) ? orderIndex.get(labelA) : Number.MAX_SAFE_INTEGER;
        const idxB = orderIndex.has(labelB) ? orderIndex.get(labelB) : Number.MAX_SAFE_INTEGER;
        if (idxA !== idxB) return idxA - idxB;
        return labelA.localeCompare(labelB);
    });
}

function renderResult(data) {
    resultCard.classList.remove("hidden");
    if (skeletonView) skeletonView.classList.add("hidden");
    if (resultContent) resultContent.classList.remove("hidden");

    resultClaim.textContent = data.claim || "";
    verdictBadge.textContent = data.verdict || "Unknown";
    verdictBadge.className = `verdict-badge ${getBadgeClass(data.verdict || "")}`;
    confidenceText.textContent = `Confidence: ${data.confidence ?? 0}%`;

    breakdownList.replaceChildren();
    const orderedScores = getOrderedScoreEntries(data.scores);
    for (const [label, value] of orderedScores) {
        const pct = Math.max(0, Math.min(100, Number(value) || 0));

        const row = document.createElement("div");
        row.className = "score-row";

        const header = document.createElement("div");
        header.className = "score-header";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = label;

        const valSpan = document.createElement("strong");
        valSpan.textContent = `${pct}%`;

        header.append(nameSpan, valSpan);

        const track = document.createElement("div");
        track.className = "score-track";

        const fill = document.createElement("div");
        fill.className = "score-fill";
        if (label.includes("supported")) {
            fill.classList.add("score-fill-supported");
        } else if (label.includes("contradicted")) {
            fill.classList.add("score-fill-contradicted");
        } else if (label.includes("greenwashing")) {
            fill.classList.add("score-fill-greenwash");
        }
        fill.style.width = `${pct}%`;

        track.appendChild(fill);
        row.append(header, track);
        breakdownList.appendChild(row);
    }

    sourcesList.replaceChildren();
    const sources = data.sources || [];
    if (sources.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "source-item";
        emptyItem.textContent = "No matching sources returned.";
        sourcesList.appendChild(emptyItem);
        return;
    }

    for (const src of sources) {
        const li = document.createElement("li");
        li.className = "source-item";

        const link = document.createElement("a");
        link.href = src.url || "#";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = src.title || src.url || "Source";

        const snippet = document.createElement("p");
        snippet.textContent = src.snippet || "";

        li.append(link, snippet);
        sourcesList.appendChild(li);
    }
    lastResultData = data;
    if (copyVerdictBtn) {
        copyVerdictBtn.textContent = "Copy Verdict";
        copyVerdictBtn.classList.remove("copied");
    }
}

async function runVerification(claim) {
    const trimmed = claim.trim();
    if (!trimmed) {
        setStatus("Please enter a claim to verify.", false);
        return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    setLoadingState(true, "Checking sources and running local NLI model...");

    try {
        const resp = await fetch("/api/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ claim: trimmed }),
            signal: controller.signal,
        });
        const data = await resp.json().catch(() => ({}));

        if (!resp.ok) {
            resultCard.classList.add("hidden");
            setStatus(data.error || formatErrorMessage(null, resp.status), false);
            return;
        }

        setLoadingState(false, "Done.");
        renderResult(data);
    } catch (err) {
        resultCard.classList.add("hidden");
        setStatus(formatErrorMessage(err, null), false);
    } finally {
        clearTimeout(timeoutId);
        submitBtn.disabled = false;
        input.disabled = false;
        if (clearBtn) {
            clearBtn.disabled = false;
        }
        for (const btn of presetButtons) {
            btn.disabled = false;
        }
        if (skeletonView) skeletonView.classList.add("hidden");
        if (resultContent) resultContent.classList.remove("hidden");
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const claim = input.value.trim();
    if (claim) {
        runVerification(claim);
    }
});

for (const btn of presetButtons) {
    btn.addEventListener("click", () => {
        const claim = btn.dataset.claim || "";
        input.value = claim;
        if (claim) {
            runVerification(claim);
        }
    });
}

if (clearBtn) {
    clearBtn.addEventListener("click", () => {
        input.value = "";
        resultCard.classList.add("hidden");
        setStatus("", false);
        input.focus();
    });
}

const copyVerdictBtn = document.getElementById("copy-verdict-btn");
let lastResultData = null;
let copyResetTimer = null;

function formatVerdictSummary(data) {
    if (!data) return "";

    const lines = [
        `Claim: ${data.claim || ""}`,
        `Verdict: ${data.verdict || "Unknown"} (${data.confidence ?? 0}% confidence)`,
    ];

    const orderedScores = getOrderedScoreEntries(data.scores);
    if (orderedScores.length > 0) {
        lines.push("", "Breakdown:");
        for (const [label, value] of orderedScores) {
            const pct = Math.max(0, Math.min(100, Number(value) || 0));
            lines.push(`- ${label}: ${pct}%`);
        }
    }

    const sources = data.sources || [];
    if (sources.length > 0) {
        lines.push("", "Sources:");
        for (const src of sources.slice(0, 3)) {
            lines.push(`- ${src.title || "Source"}: ${src.url || ""}`);
        }
    }

    return lines.join("\n");
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
}

if (copyVerdictBtn) {
    copyVerdictBtn.addEventListener("click", async () => {
        if (!lastResultData) return;
        const summary = formatVerdictSummary(lastResultData);

        try {
            await copyTextToClipboard(summary);
            copyVerdictBtn.textContent = "Copied!";
            copyVerdictBtn.classList.add("copied");
            setStatus("Verdict summary copied to clipboard.", false);
        } catch {
            setStatus("Could not copy automatically. Copy manually from the card.", false);
        }

        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(() => {
            copyVerdictBtn.textContent = "Copy Verdict";
            copyVerdictBtn.classList.remove("copied");
        }, 1800);
    });
}