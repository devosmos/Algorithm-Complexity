const complexityProfiles = [
  {
    id: "constant",
    label: "O(1)",
    formula: "1",
    color: "#0b6e6e",
    growthFn: () => 1,
    description: "The work stays flat no matter how large the input becomes.",
    example: "Array index lookup",
  },
  {
    id: "logarithmic",
    label: "O(log n)",
    formula: "log2(n)",
    color: "#2a9d8f",
    growthFn: (n) => Math.log2(n),
    description: "Each step cuts the remaining search space down sharply.",
    example: "Binary search",
  },
  {
    id: "linear",
    label: "O(n)",
    formula: "n",
    color: "#5a8f29",
    growthFn: (n) => n,
    description: "Work rises in direct proportion to the number of items.",
    example: "Linear scan",
  },
  {
    id: "n-log-n",
    label: "O(n log n)",
    formula: "n log2(n)",
    color: "#d17b0f",
    growthFn: (n) => n * Math.log2(n),
    description: "A common sweet spot for efficient comparison-based sorting.",
    example: "Merge sort",
  },
  {
    id: "quadratic",
    label: "O(n^2)",
    formula: "n^2",
    color: "#d1495b",
    growthFn: (n) => n ** 2,
    description: "Typical of two nested loops that each touch the whole input.",
    example: "Simple pair comparisons",
  },
  {
    id: "cubic",
    label: "O(n^3)",
    formula: "n^3",
    color: "#8c5eff",
    growthFn: (n) => n ** 3,
    description: "Three-way combinations grow quickly even for moderate inputs.",
    example: "Triple nested loops",
  },
  {
    id: "exponential",
    label: "O(2^n)",
    formula: "2^n",
    color: "#a63a50",
    growthFn: (n) => 2 ** n,
    description: "Brute-force branching doubles the work with each new item.",
    example: "Subset enumeration",
  },
  {
    id: "factorial",
    label: "O(n!)",
    formula: "n!",
    color: "#3d405b",
    growthFn: (n) => factorial(n),
    description: "Explodes fastest here because every ordering must be explored.",
    example: "Permutation search",
  },
];

const profileOrder = Object.fromEntries(
  complexityProfiles.map((profile, index) => [profile.id, index])
);

const state = {
  maxN: 32,
  mode: "normalized",
  visibleProfiles: new Set(complexityProfiles.map((profile) => profile.id)),
  focusedProfileId: null,
};

const dimensions = {
  width: 960,
  height: 520,
  marginTop: 26,
  marginRight: 22,
  marginBottom: 54,
  marginLeft: 72,
};

const factorialCache = [1];

const elements = {
  chart: document.getElementById("complexityChart"),
  legend: document.getElementById("legend"),
  cards: document.getElementById("cards"),
  rankingList: document.getElementById("rankingList"),
  doublingList: document.getElementById("doublingList"),
  currentNLabel: document.getElementById("currentNLabel"),
  doubleNLabel: document.getElementById("doubleNLabel"),
  maxNInput: document.getElementById("maxN"),
  maxNValue: document.getElementById("maxNValue"),
  chartStatus: document.getElementById("chartStatus"),
  chartFootnote: document.getElementById("chartFootnote"),
  modeButtons: Array.from(document.querySelectorAll("[data-mode]")),
  presetButtons: Array.from(document.querySelectorAll("[data-preset-n]")),
};

init();

function init() {
  bindStaticEvents();
  render();
}

function bindStaticEvents() {
  elements.maxNInput.addEventListener("input", (event) => {
    state.maxN = Number(event.target.value);
    render();
  });

  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (state.mode === button.dataset.mode) {
        return;
      }

      state.mode = button.dataset.mode;
      render();
    });
  });

  elements.presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const nextValue = Number(button.dataset.presetN);
      if (state.maxN === nextValue) {
        return;
      }

      state.maxN = nextValue;
      render();
    });
  });
}

function render() {
  const series = buildSeries(state.maxN);

  updateControls();
  renderLegend();
  renderChart(series);
  renderCards(series);
  renderInsights(series);
  bindDynamicEvents();
  syncFocusState();
}

function renderLegend() {
  const visibleCount = state.visibleProfiles.size;

  elements.legend.innerHTML = complexityProfiles
    .map((profile) => {
      const isVisible = state.visibleProfiles.has(profile.id);
      const title = isVisible
        ? visibleCount === 1
          ? "At least one series must stay visible"
          : "Hide from chart"
        : "Show on chart";

      return `
        <li>
          <button
            type="button"
            class="legend-button ${isVisible ? "" : "is-hidden"}"
            data-profile="${profile.id}"
            aria-pressed="${String(isVisible)}"
            aria-label="${isVisible ? "Hide" : "Show"} ${profile.label} on the chart"
            title="${title}"
          >
            <span class="swatch" style="background:${profile.color}"></span>
            <span class="legend-copy">
              <span class="legend-text">${profile.label}</span>
              <span class="legend-visibility">${isVisible ? "Shown" : "Hidden"}</span>
            </span>
          </button>
        </li>
      `;
    })
    .join("");
}

function renderCards(series) {
  elements.cards.innerHTML = complexityProfiles
    .map((profile) => {
      const profileSeries = series[profile.id];
      const lastValue = profileSeries[profileSeries.length - 1].value;
      const isVisible = state.visibleProfiles.has(profile.id);

      return `
        <article
          class="card ${isVisible ? "" : "is-hidden"}"
          style="--card-accent:${profile.color}"
          data-profile="${profile.id}"
          tabindex="0"
          aria-label="${profile.label} complexity card"
        >
          <div class="card-top">
            <h3>${profile.label}</h3>
            <span class="card-status ${isVisible ? "is-on-chart" : "is-off-chart"}">
              ${isVisible ? "On chart" : "Hidden"}
            </span>
          </div>
          <p class="formula">${profile.formula}</p>
          <p class="description">${profile.description}</p>
          <p class="example"><strong>Example:</strong> ${profile.example}</p>
          <p class="value"><strong>Value at n = ${state.maxN}:</strong> ${formatValue(lastValue)}</p>
        </article>
      `;
    })
    .join("");
}

function renderInsights(series) {
  const visibleProfiles = getVisibleProfiles();
  const rankingEntries = visibleProfiles
    .map((profile) => {
      const profileSeries = series[profile.id];
      return {
        profile,
        value: profileSeries[profileSeries.length - 1].value,
      };
    })
    .sort((left, right) => {
      if (left.value === right.value) {
        return profileOrder[left.profile.id] - profileOrder[right.profile.id];
      }

      return left.value - right.value;
    });

  const doublingEntries = visibleProfiles.map((profile) => {
    const currentValue = profile.growthFn(state.maxN);
    const doubledValue = profile.growthFn(state.maxN * 2);
    const multiplier =
      currentValue === 0 ? Number.POSITIVE_INFINITY : doubledValue / currentValue;

    return {
      profile,
      multiplier,
    };
  });

  elements.rankingList.innerHTML = rankingEntries
    .map(
      ({ profile, value }, index) => `
        <li class="insight-item">
          <span class="insight-rank">${index + 1}</span>
          <span class="insight-main">
            <span class="insight-label">
              <span class="insight-dot" style="background:${profile.color}"></span>
              ${profile.label}
            </span>
            <span class="insight-note">${profile.formula}</span>
          </span>
          <span class="insight-value">${formatValue(value)}</span>
        </li>
      `
    )
    .join("");

  elements.doublingList.innerHTML = doublingEntries
    .map(
      ({ profile, multiplier }) => `
        <li class="insight-item">
          <span class="insight-rank">x2</span>
          <span class="insight-main">
            <span class="insight-label">
              <span class="insight-dot" style="background:${profile.color}"></span>
              ${profile.label}
            </span>
            <span class="insight-note">${describeMultiplier(multiplier)}</span>
          </span>
          <span class="insight-value">${formatMultiplier(multiplier)}</span>
        </li>
      `
    )
    .join("");
}

function renderChart(series) {
  const visibleProfiles = getVisibleProfiles();
  const innerWidth =
    dimensions.width - dimensions.marginLeft - dimensions.marginRight;
  const innerHeight =
    dimensions.height - dimensions.marginTop - dimensions.marginBottom;
  const xTicks = generateLinearTicks(state.maxN);

  const modeData =
    state.mode === "normalized"
      ? buildNormalizedMode(series, visibleProfiles)
      : buildRawMode(series, visibleProfiles);

  const gridLines = modeData.ticks
    .map(({ label, position }) => {
      const y = dimensions.marginTop + (1 - position) * innerHeight;
      return `
        <g>
          <line class="tick-line" x1="${dimensions.marginLeft}" y1="${y}" x2="${dimensions.width - dimensions.marginRight}" y2="${y}"></line>
          <text class="tick-label" x="${dimensions.marginLeft - 12}" y="${y + 4}" text-anchor="end">${label}</text>
        </g>
      `;
    })
    .join("");

  const xAxisTicks = xTicks
    .map((tick) => {
      const x = scaleX(tick, state.maxN, innerWidth);
      return `
        <g>
          <line class="tick-line" x1="${x}" y1="${dimensions.marginTop}" x2="${x}" y2="${dimensions.height - dimensions.marginBottom}"></line>
          <text class="tick-label" x="${x}" y="${dimensions.height - dimensions.marginBottom + 24}" text-anchor="middle">${tick}</text>
        </g>
      `;
    })
    .join("");

  const paths = visibleProfiles
    .map((profile) => {
      const points = series[profile.id].map(({ n, value }) => {
        const position = modeData.valueToPosition(profile.id, value);
        if (position === null) {
          return null;
        }

        return {
          x: scaleX(n, state.maxN, innerWidth),
          y: dimensions.marginTop + (1 - position) * innerHeight,
        };
      });

      const pathData = pointsToPath(points);
      if (!pathData) {
        return "";
      }

      return `
        <g>
          <path
            class="series-hit"
            data-profile="${profile.id}"
            tabindex="0"
            aria-label="${profile.label} curve. Focus to spotlight."
            d="${pathData}"
          ></path>
          <path
            class="series-line"
            data-profile="${profile.id}"
            stroke="${profile.color}"
            d="${pathData}"
          ></path>
        </g>
      `;
    })
    .join("");

  elements.chart.innerHTML = `
    <rect x="0" y="0" width="${dimensions.width}" height="${dimensions.height}" rx="24" fill="rgba(255,255,255,0.12)"></rect>
    ${gridLines}
    ${xAxisTicks}
    <line class="axis-line" x1="${dimensions.marginLeft}" y1="${dimensions.marginTop}" x2="${dimensions.marginLeft}" y2="${dimensions.height - dimensions.marginBottom}"></line>
    <line class="axis-line" x1="${dimensions.marginLeft}" y1="${dimensions.height - dimensions.marginBottom}" x2="${dimensions.width - dimensions.marginRight}" y2="${dimensions.height - dimensions.marginBottom}"></line>
    ${paths}
    <text class="axis-label" x="${dimensions.width / 2}" y="${dimensions.height - 10}" text-anchor="middle">Input size n</text>
    <text class="axis-label" x="18" y="${dimensions.height / 2}" text-anchor="middle" transform="rotate(-90 18 ${dimensions.height / 2})">${modeData.axisLabel}</text>
  `;

  const visibleCount = visibleProfiles.length;
  const classWord = visibleCount === 1 ? "class" : "classes";

  elements.chartStatus.textContent =
    state.mode === "normalized"
      ? `Showing ${visibleCount} visible ${classWord} from n = 1 to ${state.maxN}. Click legend chips to hide curves and hover or focus to isolate one.`
      : `Showing ${visibleCount} visible ${classWord} from n = 1 to ${state.maxN} on a log-scale y-axis. Click legend chips to hide curves and hover or focus to isolate one.`;

  elements.chartFootnote.textContent = modeData.footnote;
}

function bindDynamicEvents() {
  elements.legend.querySelectorAll(".legend-button").forEach((button) => {
    const profileId = button.dataset.profile;

    button.addEventListener("click", () => {
      toggleProfile(profileId);
    });

    bindHighlightEvents(button, profileId);
  });

  elements.cards.querySelectorAll(".card").forEach((card) => {
    bindHighlightEvents(card, card.dataset.profile);
  });

  elements.chart.querySelectorAll(".series-hit").forEach((path) => {
    bindHighlightEvents(path, path.dataset.profile);
  });
}

function bindHighlightEvents(element, profileId) {
  element.addEventListener("mouseenter", () => {
    setFocusedProfile(profileId);
  });

  element.addEventListener("mouseleave", () => {
    clearFocusedProfile(profileId);
  });

  element.addEventListener("focus", () => {
    setFocusedProfile(profileId);
  });

  element.addEventListener("blur", () => {
    clearFocusedProfile(profileId);
  });
}

function toggleProfile(profileId) {
  const isVisible = state.visibleProfiles.has(profileId);
  if (isVisible && state.visibleProfiles.size === 1) {
    return;
  }

  if (isVisible) {
    state.visibleProfiles.delete(profileId);
  } else {
    state.visibleProfiles.add(profileId);
  }

  if (!state.visibleProfiles.has(state.focusedProfileId)) {
    state.focusedProfileId = null;
  }

  render();

  const nextButton = elements.legend.querySelector(`[data-profile="${profileId}"]`);
  if (nextButton) {
    nextButton.focus();
  }
}

function setFocusedProfile(profileId) {
  if (state.focusedProfileId === profileId) {
    return;
  }

  state.focusedProfileId = profileId;
  syncFocusState();
}

function clearFocusedProfile(profileId) {
  if (state.focusedProfileId !== profileId) {
    return;
  }

  state.focusedProfileId = null;
  syncFocusState();
}

function syncFocusState() {
  const hasVisibleFocus =
    Boolean(state.focusedProfileId) && state.visibleProfiles.has(state.focusedProfileId);

  elements.legend.querySelectorAll(".legend-button").forEach((button) => {
    const profileId = button.dataset.profile;
    const isVisible = state.visibleProfiles.has(profileId);
    button.classList.toggle("is-focused", profileId === state.focusedProfileId);
    button.classList.toggle(
      "is-dimmed",
      hasVisibleFocus && isVisible && profileId !== state.focusedProfileId
    );
  });

  elements.cards.querySelectorAll(".card").forEach((card) => {
    const profileId = card.dataset.profile;
    const isVisible = state.visibleProfiles.has(profileId);
    card.classList.toggle("is-focused", profileId === state.focusedProfileId);
    card.classList.toggle(
      "is-dimmed",
      hasVisibleFocus && isVisible && profileId !== state.focusedProfileId
    );
  });

  elements.chart.querySelectorAll(".series-line").forEach((line) => {
    const profileId = line.dataset.profile;
    line.classList.toggle("is-focused", profileId === state.focusedProfileId);
    line.classList.toggle(
      "is-dimmed",
      hasVisibleFocus && profileId !== state.focusedProfileId
    );
  });
}

function updateControls() {
  elements.maxNInput.value = String(state.maxN);
  elements.maxNValue.textContent = String(state.maxN);
  elements.currentNLabel.textContent = String(state.maxN);
  elements.doubleNLabel.textContent = String(state.maxN * 2);

  elements.modeButtons.forEach((button) => {
    const isActive = button.dataset.mode === state.mode;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  elements.presetButtons.forEach((button) => {
    const isActive = Number(button.dataset.presetN) === state.maxN;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function buildSeries(maxN) {
  return complexityProfiles.reduce((allSeries, profile) => {
    allSeries[profile.id] = Array.from({ length: maxN }, (_, index) => {
      const n = index + 1;
      return {
        n,
        value: profile.growthFn(n),
      };
    });

    return allSeries;
  }, {});
}

function buildNormalizedMode(series, visibleProfiles) {
  const maxima = Object.fromEntries(
    visibleProfiles.map((profile) => [
      profile.id,
      Math.max(...series[profile.id].map((entry) => entry.value)),
    ])
  );

  return {
    axisLabel: "Normalized growth",
    footnote:
      "Normalized mode scales each visible curve to its own maximum in the current range, so the chart teaches shape instead of absolute size.",
    ticks: [
      { label: "0", position: 0 },
      { label: "0.25", position: 0.25 },
      { label: "0.5", position: 0.5 },
      { label: "0.75", position: 0.75 },
      { label: "1.0", position: 1 },
    ],
    valueToPosition(profileId, value) {
      const maxValue = maxima[profileId] || 1;
      return maxValue === 0 ? 0 : value / maxValue;
    },
  };
}

function buildRawMode(series, visibleProfiles) {
  const positiveValues = visibleProfiles
    .flatMap((profile) => series[profile.id].map((entry) => entry.value))
    .filter((value) => value > 0);

  const rawMinExponent = Math.floor(Math.log10(Math.min(...positiveValues)));
  const rawMaxExponent = Math.ceil(Math.log10(Math.max(...positiveValues)));
  const minExponent =
    rawMinExponent === rawMaxExponent ? rawMinExponent - 1 : rawMinExponent;
  const maxExponent =
    rawMinExponent === rawMaxExponent ? rawMaxExponent + 1 : rawMaxExponent;
  const exponentSpan = Math.max(1, maxExponent - minExponent);
  const exponentStep = Math.max(1, Math.ceil(exponentSpan / 4));
  const exponents = [];

  for (let exponent = minExponent; exponent <= maxExponent; exponent += exponentStep) {
    exponents.push(exponent);
  }

  if (exponents[exponents.length - 1] !== maxExponent) {
    exponents.push(maxExponent);
  }

  const showsLogGap = state.visibleProfiles.has("logarithmic");

  return {
    axisLabel: "Raw growth (log10 scale)",
    footnote: showsLogGap
      ? "Raw mode uses a logarithmic y-axis. The O(log n) point at n = 1 is zero, so it is omitted because zero cannot appear on a log scale."
      : "Raw mode uses a logarithmic y-axis so slow and explosive growth can live on the same chart.",
    ticks: exponents.map((exponent) => ({
      label: exponent === 0 ? "1" : `1e${exponent}`,
      position: (exponent - minExponent) / exponentSpan,
    })),
    valueToPosition(_profileId, value) {
      if (value <= 0) {
        return null;
      }

      return (Math.log10(value) - minExponent) / exponentSpan;
    },
  };
}

function getVisibleProfiles() {
  return complexityProfiles.filter((profile) => state.visibleProfiles.has(profile.id));
}

function scaleX(n, maxN, innerWidth) {
  if (maxN <= 1) {
    return dimensions.marginLeft;
  }

  return dimensions.marginLeft + ((n - 1) / (maxN - 1)) * innerWidth;
}

function pointsToPath(points) {
  let path = "";
  let isDrawing = false;

  for (const point of points) {
    if (!point) {
      isDrawing = false;
      continue;
    }

    path += `${isDrawing ? " L" : "M"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
    isDrawing = true;
  }

  return path;
}

function generateLinearTicks(maxN) {
  const roughTicks = [
    1,
    Math.round(maxN * 0.25),
    Math.round(maxN * 0.5),
    Math.round(maxN * 0.75),
    maxN,
  ];

  return [...new Set(roughTicks.filter((value) => value >= 1 && value <= maxN))];
}

function formatValue(value) {
  if (value === 0) {
    return "0";
  }

  if (!Number.isFinite(value)) {
    return "Infinity";
  }

  if (value >= 100000 || value < 0.01) {
    return value.toExponential(2).replace("e+", "e");
  }

  if (Number.isInteger(value)) {
    return value.toLocaleString("en-US");
  }

  return value.toLocaleString("en-US", {
    maximumFractionDigits: value < 10 ? 2 : 1,
  });
}

function formatMultiplier(value) {
  if (!Number.isFinite(value)) {
    return "infinite";
  }

  if (value >= 100000 || value < 0.01) {
    return `${value.toExponential(2).replace("e+", "e")}x`;
  }

  if (Math.abs(value - Math.round(value)) < 1e-10) {
    return `${Math.round(value).toLocaleString("en-US")}x`;
  }

  return `${value.toLocaleString("en-US", {
    maximumFractionDigits: value < 10 ? 2 : 1,
  })}x`;
}

function describeMultiplier(value) {
  if (!Number.isFinite(value)) {
    return "blows up from zero to a positive value";
  }

  if (value <= 1.05) {
    return "barely changes when the input doubles";
  }

  if (value <= 1.5) {
    return "rises only a little when the input doubles";
  }

  if (value <= 2.5) {
    return "roughly doubles with the input";
  }

  if (value <= 5) {
    return "jumps noticeably faster than the input";
  }

  if (value <= 20) {
    return "accelerates quickly as the input grows";
  }

  return "explodes as the input gets larger";
}

function factorial(n) {
  if (factorialCache[n] !== undefined) {
    return factorialCache[n];
  }

  let lastKnownIndex = factorialCache.length - 1;
  let value = factorialCache[lastKnownIndex];

  while (lastKnownIndex < n) {
    lastKnownIndex += 1;
    value *= lastKnownIndex;
    factorialCache[lastKnownIndex] = value;
  }

  return value;
}
