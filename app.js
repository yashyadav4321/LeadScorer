/**
 * Contact Form — Client-side logic
 * Sends lead data to POST /api/score-lead and shows the result.
 */

const API_BASE = "https://lead-scorer-backend-5d4y.onrender.com";

// ── DOM refs ────────────────────────────────────────────────
const form           = document.getElementById('contactForm');
const submitBtn      = document.getElementById('submitBtn');
const submitText     = document.getElementById('submitText');
const submitSpinner  = document.getElementById('submitSpinner');
const successOverlay = document.getElementById('successOverlay');
const scoreDisplay   = document.getElementById('scoreDisplay');
const scoreMessage   = document.getElementById('scoreMessage');
const toastContainer = document.getElementById('toastContainer');


// ── Form Submit ─────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Gather values
  const payload = {
    name:             document.getElementById('name').value.trim() || null,
    email:            document.getElementById('email').value.trim() || null,
    phone:            document.getElementById('phone').value.trim() || null,
    message:          document.getElementById('message').value.trim() || null,
    lead_origin:      document.getElementById('leadOrigin').value,
    lead_source:      document.getElementById('leadSource').value,
    total_visits:     parseFloat(document.getElementById('totalVisits').value) || 0,
    total_time_spent: parseFloat(document.getElementById('totalTimeSpent').value) || 0,
  };

  // Validate required fields
  if (!payload.lead_origin || !payload.lead_source) {
    showToast('Please select Lead Origin and Lead Source.', 'error');
    return;
  }

  // UI: loading state
  setLoading(true);

  try {
    const res = await fetch(`${API_BASE}/api/score-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error (${res.status})`);
    }

    const data = await res.json();

    // Show success overlay with score
    showSuccess(data.score);
    form.reset();
  } catch (err) {
    showToast(err.message || 'Something went wrong. Please try again.', 'error');
  } finally {
    setLoading(false);
  }
});


// ── Success Overlay ─────────────────────────────────────────
function showSuccess(score) {
  // Animate the score counting up
  scoreDisplay.textContent = '0%';
  successOverlay.classList.add('success-overlay--visible');

  let current = 0;
  const target = Math.round(score);
  const increment = Math.max(1, Math.floor(target / 40));
  const interval = setInterval(() => {
    current += increment;
    if (current >= target) {
      current = target;
      clearInterval(interval);
    }
    scoreDisplay.textContent = `${current}%`;
  }, 20);

  // Set message based on score
  if (score >= 85) {
    scoreMessage.textContent = "🔥 You're a top match! Expect a call very soon.";
  } else if (score >= 50) {
    scoreMessage.textContent = "Looking great! We'll review your inquiry promptly.";
  } else {
    scoreMessage.textContent = "Thanks for reaching out! We'll get back to you.";
  }
}

function closeOverlay() {
  successOverlay.classList.remove('success-overlay--visible');
}

// Close on clicking outside the card
successOverlay.addEventListener('click', (e) => {
  if (e.target === successOverlay) closeOverlay();
});


// ── Loading State ───────────────────────────────────────────
function setLoading(loading) {
  submitBtn.classList.toggle('btn--loading', loading);
  submitText.style.display   = loading ? 'none' : 'inline';
  submitSpinner.style.display = loading ? 'block' : 'none';
}


// ── Toast Notifications ─────────────────────────────────────
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span>${type === 'error' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️'}</span>
    <span>${message}</span>
  `;
  toastContainer.appendChild(toast);

  // Auto-remove after 4s
  setTimeout(() => {
    toast.classList.add('toast--exit');
    toast.addEventListener('animationend', () => toast.remove());
  }, 4000);
}
