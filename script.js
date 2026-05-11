/* ============================================================
   PetNameAI — script.js
   Calls Vercel Serverless Function at /api/generate
   No CORS issues. API key never exposed in browser.
============================================================ */

let selectedPet   = 'Dog';
let selectedStyle = '';
const ribbons     = ['r0', 'r1', 'r2', 'r3', 'r4'];

/* ─── Wire up all buttons once DOM is ready ─── */
window.addEventListener('load', function () {

  /* Pet type buttons */
  document.querySelectorAll('.pet-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.pet-btn').forEach(function (b) {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      selectedPet = btn.getAttribute('data-pet');
    });
  });

  /* Style buttons */
  document.querySelectorAll('.style-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.style-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      selectedStyle = btn.getAttribute('data-style') || '';
    });
  });

  /* Generate button */
  document.getElementById('genBtn').addEventListener('click', generateNames);

  /* Start Over button */
  document.addEventListener('click', function (e) {
    if (e.target && e.target.classList.contains('try-again-btn')) {
      resetAll();
    }
  });

  /* Ctrl+Enter shortcut */
  document.getElementById('petDesc').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) generateNames();
  });

  /* Hint chips */
  document.querySelectorAll('.hint-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      document.getElementById('petDesc').value = chip.getAttribute('data-hint');
      document.getElementById('petDesc').focus();
    });
  });

});

/* ─── Toast ─── */
function showToast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function () { t.classList.remove('show'); }, 2500);
}

/* ─── Reset ─── */
function resetAll() {
  document.getElementById('results').classList.remove('show');
  document.getElementById('loading').classList.remove('show');
  document.getElementById('errorBox').classList.remove('show');
  document.getElementById('genBtn').disabled = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ─── Generate Names — calls Vercel Function ─── */
async function generateNames() {
  var desc = document.getElementById('petDesc').value.trim();

  if (!desc) {
    var ta = document.getElementById('petDesc');
    ta.style.borderColor = 'var(--coral)';
    ta.focus();
    setTimeout(function () { ta.style.borderColor = ''; }, 1800);
    showToast('Please describe your pet first ✍️');
    return;
  }

  document.getElementById('genBtn').disabled = true;
  document.getElementById('loading').classList.add('show');
  document.getElementById('results').classList.remove('show');
  document.getElementById('errorBox').classList.remove('show');

  try {
    var res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pet:         selectedPet,
        description: desc,
        style:       selectedStyle
      })
    });

    var data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Server error ' + res.status);
    }

    document.getElementById('loading').classList.remove('show');
    renderNames(data.names);

    setTimeout(function () {
      document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

  } catch (err) {
    document.getElementById('loading').classList.remove('show');
    document.getElementById('genBtn').disabled = false;
    var box = document.getElementById('errorBox');
    box.textContent = '⚠️ ' + (err.message || 'Something went wrong. Please try again.');
    box.classList.add('show');
  }
}

/* ─── Render Name Cards ─── */
function renderNames(names) {
  var grid = document.getElementById('namesGrid');
  grid.innerHTML = '';

  names.forEach(function (item, i) {
    var card = document.createElement('article');
    card.className = 'name-card';
    card.setAttribute('aria-label', 'Pet name: ' + item.name);

    card.innerHTML =
      '<div class="card-ribbon ' + ribbons[i] + '"></div>' +
      '<div class="card-tag">Name ' + (i + 1) + ' of ' + names.length + '</div>' +
      '<div class="pet-name">'     + esc(item.name)    + '</div>' +
      '<div class="name-meaning">' + esc(item.meaning) + '</div>' +
      '<div class="copy-row">' +
        '<span class="copy-label">Tap to copy</span>' +
        '<div class="copy-icon" id="ci' + i + '">📋</div>' +
      '</div>';

    card.addEventListener('click', (function (name, idx) {
      return function () {
        navigator.clipboard.writeText(name)
          .then(function () {
            document.getElementById('ci' + idx).textContent = '✅';
            setTimeout(function () {
              document.getElementById('ci' + idx).textContent = '📋';
            }, 1800);
            showToast('"' + name + '" copied! 🐾');
          })
          .catch(function () { showToast('Name: ' + name); });
      };
    })(item.name, i));

    grid.appendChild(card);
  });

  document.getElementById('results').classList.add('show');
  document.getElementById('genBtn').disabled = false;
}

/* ─── Escape HTML ─── */
function esc(str) {
  var d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}