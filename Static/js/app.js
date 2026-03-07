// ============================================================
//  ExamEase — app.js
//  Flask serves this file, so API calls use relative URLs.
//  No CORS. No localhost. Just works.
// ============================================================

// Relative URL — works locally AND after deployment
const API_BASE = "";

const PROB_COLORS = { Low: "#2ecc71", Moderate: "#f39c12", High: "#e74c3c" };

// ── Visible error display ─────────────────────────────────────
function showError(msg) {
  let box = document.getElementById("errorBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "errorBox";
    box.style.cssText = `
      background:#fff0f0; border:2px solid #e74c3c; color:#c0392b;
      padding:14px 18px; border-radius:10px; margin:16px 0;
      font-weight:600; font-size:0.9rem; line-height:1.6;
    `;
    document.querySelector(".form-card").appendChild(box);
  }
  box.innerHTML = "⚠️ " + msg;
  box.style.display = "block";
  box.scrollIntoView({ behavior: "smooth" });
}

function clearError() {
  const box = document.getElementById("errorBox");
  if (box) box.style.display = "none";
}

// ── Collect & validate form inputs ───────────────────────────
function getFormValues() {
  const text = document.getElementById("text_response").value.trim();
  if (!text) return { error: "Please describe how you feel about your exams." };

  const fields = [
    "heart_rate", "sleep_hours", "study_hours_per_day",
    "days_since_last_break", "social_interactions_per_week",
    "water_intake_liters", "exercise_minutes_per_day"
  ];

  const payload = { text_response: text };
  for (const field of fields) {
    const val = document.getElementById(field).value;
    if (val === "" || val === null || val === undefined) {
      return { error: `Please fill in: ${field.replace(/_/g, " ")}` };
    }
    payload[field] = parseFloat(val);
  }
  return { payload };
}

// ── Main function ─────────────────────────────────────────────
async function analyzeAnxiety() {
  clearError();

  const result = getFormValues();
  if (result.error) { showError(result.error); return; }

  const { payload } = result;

  // Loading state
  const btn       = document.getElementById("analyzeBtn");
  const btnText   = document.getElementById("btnText");
  const btnLoader = document.getElementById("btnLoader");
  btn.disabled = true;
  btnText.classList.add("hidden");
  btnLoader.classList.remove("hidden");

  try {
    const response = await fetch(`${API_BASE}/api/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `Server error: ${response.status}`);
    }

    displayResults(data);

  } catch (err) {
    if (err.message.includes("Failed to fetch")) {
      showError("Cannot reach the server. Make sure Flask is running: python app.py");
    } else {
      showError("Error: " + err.message);
    }
  } finally {
    btn.disabled = false;
    btnText.classList.remove("hidden");
    btnLoader.classList.add("hidden");
  }
}

// ── Display results ───────────────────────────────────────────
function displayResults(data) {
  document.getElementById("resultEmoji").textContent      = data.emoji || "🧠";
  document.getElementById("resultBadge").textContent      = `${data.anxiety_level} Anxiety`;
  document.getElementById("resultBadge").style.background = data.color;
  document.getElementById("resultConfidence").textContent = `AI Confidence: ${data.confidence}%`;

  const probBars = document.getElementById("probBars");
  probBars.innerHTML = "";
  for (const [label, prob] of Object.entries(data.probabilities)) {
    probBars.innerHTML += `
      <div class="prob-row">
        <div class="prob-label">${label}</div>
        <div class="prob-track">
          <div class="prob-fill" style="width:0%;background:${PROB_COLORS[label]}"
               data-width="${prob}"></div>
        </div>
        <div class="prob-value">${prob}%</div>
      </div>`;
  }

  document.getElementById("recMessage").textContent = data.recommendation;
  document.getElementById("tipsList").innerHTML =
    (data.tips || []).map(t => `<li>${t}</li>`).join("");
  document.getElementById("recommendationBox").style.borderLeftColor = data.color;

  const resultCard = document.getElementById("resultCard");
  resultCard.classList.remove("hidden");
  resultCard.scrollIntoView({ behavior: "smooth" });

  setTimeout(() => {
    document.querySelectorAll(".prob-fill").forEach(b => {
      b.style.width = b.getAttribute("data-width") + "%";
    });
  }, 150);
}

// ── Reset ─────────────────────────────────────────────────────
function resetForm() {
  clearError();
  document.getElementById("text_response").value = "";
  ["heart_rate","sleep_hours","study_hours_per_day","days_since_last_break",
   "social_interactions_per_week","water_intake_liters","exercise_minutes_per_day"]
    .forEach(id => document.getElementById(id).value = "");
  document.getElementById("resultCard").classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Health check on page load ─────────────────────────────────
window.addEventListener("load", async () => {
  const bar = document.getElementById("connectionStatus");
  try {
    const res  = await fetch("/api/health");
    const data = await res.json();
    if (data.model_loaded) {
      bar.textContent = "✅ AI Model Connected & Ready";
      bar.style.cssText += "background:#d4edda;color:#155724;border:1px solid #c3e6cb;";
    } else {
      bar.textContent = "⚠️ Model not loaded — run: python train_model.py";
      bar.style.cssText += "background:#fff3cd;color:#856404;border:1px solid #ffc107;";
    }
  } catch {
    bar.textContent = "❌ Server not running — open terminal and run: python app.py";
    bar.style.cssText += "background:#f8d7da;color:#721c24;border:1px solid #f5c6cb;";
  }
});