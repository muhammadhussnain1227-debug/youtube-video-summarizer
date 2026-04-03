/* ═══════════════════════════════════════════════
   Briefly — Frontend Logic
   ═══════════════════════════════════════════════ */

// ── DOM refs ──────────────────────────────────────────────────────────────────
const urlInput       = document.getElementById('urlInput');
const clearBtn       = document.getElementById('clearBtn');
const summarizeBtn   = document.getElementById('summarizeBtn');
const videoPreview   = document.getElementById('videoPreview');
const thumbImg       = document.getElementById('thumbImg');
const videoTitle     = document.getElementById('videoTitle');
const videoChannel   = document.getElementById('videoChannel');
const loadingSection = document.getElementById('loadingSection');
const summarySection = document.getElementById('summarySection');
const summaryThumb   = document.getElementById('summaryThumb');
const summaryTitle   = document.getElementById('summaryTitle');
const summaryChannel = document.getElementById('summaryChannel');
const summaryBody    = document.getElementById('summaryBody');
const summarystat    = document.getElementById('summaryStat');
const copyBtn        = document.getElementById('copyBtn');
const newBtn         = document.getElementById('newBtn');
const historyList    = document.getElementById('historyList');
const errorToast     = document.getElementById('errorToast');
const errorMsg       = document.getElementById('errorMsg');
const menuBtn        = document.getElementById('menuBtn');
const sidebar        = document.getElementById('sidebar');

const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const step3 = document.getElementById('step3');
const themeToggle = document.getElementById('themeToggle');
const sunIcon = document.querySelector('.sun-icon');
const moonIcon = document.querySelector('.moon-icon');

// ── State ─────────────────────────────────────────────────────────────────────
let currentMeta = null;   // { title, channel, thumbnail, video_id }
let currentSummary = '';
let metaFetchTimer = null;
let stepTimers = [];

// ── Theme Toggle ──────────────────────────────────────────────────────────────
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  applyTheme(savedTheme);
}

function applyTheme(theme) {
  const html = document.documentElement;
  if (theme === 'light') {
    html.classList.add('light-theme');
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
  } else {
    html.classList.remove('light-theme');
    sunIcon.style.display = 'block';
    moonIcon.style.display = 'none';
  }
  localStorage.setItem('theme', theme);
}

themeToggle.addEventListener('click', () => {
  const currentTheme = document.documentElement.classList.contains('light-theme') ? 'light' : 'dark';
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  applyTheme(newTheme);
});

// Initialize theme on page load
initTheme();

// ── Mobile sidebar ────────────────────────────────────────────────────────────
const overlay = document.createElement('div');
overlay.className = 'overlay';
document.body.appendChild(overlay);

menuBtn.addEventListener('click', () => {
  sidebar.classList.toggle('open');
  overlay.classList.toggle('active');
});
overlay.addEventListener('click', closeSidebar);
function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.classList.remove('active');
}

// ── URL input handling ────────────────────────────────────────────────────────
urlInput.addEventListener('input', () => {
  const val = urlInput.value.trim();
  clearBtn.style.display = val ? 'flex' : 'none';

  clearTimeout(metaFetchTimer);
  if (isYouTubeUrl(val)) {
    metaFetchTimer = setTimeout(() => fetchVideoInfo(val), 600);
  } else {
    hideVideoPreview();
  }
});

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startSummarize();
});

clearBtn.addEventListener('click', () => {
  urlInput.value = '';
  clearBtn.style.display = 'none';
  hideVideoPreview();
  urlInput.focus();
});

function isYouTubeUrl(url) {
  return /(?:youtu\.be|youtube\.com)/i.test(url);
}

// ── Fetch video metadata ──────────────────────────────────────────────────────
async function fetchVideoInfo(url) {
  try {
    const res = await fetch('/get_video_info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();
    if (data.error) { hideVideoPreview(); return; }

    currentMeta = data;
    showVideoPreview(data);
  } catch {
    hideVideoPreview();
  }
}

function showVideoPreview(meta) {
  thumbImg.src = meta.thumbnail;
  thumbImg.onerror = () => { thumbImg.src = meta.thumbnail_hq || ''; };
  videoTitle.textContent = meta.title;
  videoChannel.textContent = meta.channel;
  videoPreview.style.display = 'flex';
}

function hideVideoPreview() {
  videoPreview.style.display = 'none';
  currentMeta = null;
}

// ── Summarise flow ────────────────────────────────────────────────────────────
summarizeBtn.addEventListener('click', startSummarize);
newBtn.addEventListener('click', resetUI);

async function startSummarize() {
  const url = urlInput.value.trim();
  if (!url) { showError('Please paste a YouTube URL first.'); return; }
  if (!isYouTubeUrl(url)) { showError('That doesn\'t look like a YouTube URL.'); return; }

  // If we don't have meta yet, fetch it synchronously
  if (!currentMeta) {
    try {
      const res = await fetch('/get_video_info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!data.error) { currentMeta = data; showVideoPreview(data); }
    } catch { /* proceed anyway */ }
  }

  showLoading();

  try {
    const res = await fetch('/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const data = await res.json();

    if (data.error) {
      hideLoading();
      showError(data.error);
      return;
    }

    currentSummary = data.summary;
    showSummary(data.summary, data.word_count, data.language);

    // Save to history
    if (currentMeta) {
      saveHistory({
        title: currentMeta.title,
        channel: currentMeta.channel,
        thumbnail: currentMeta.thumbnail_hq || currentMeta.thumbnail,
        url,
        summary: data.summary,
      });
    }

  } catch (err) {
    hideLoading();
    showError('Network error — is the Flask server running?');
  }
}

// ── Loading animation ─────────────────────────────────────────────────────────
function showLoading() {
  summarizeBtn.disabled = true;
  summarySection.style.display = 'none';
  loadingSection.style.display = 'block';

  // Reset steps
  [step1, step2, step3].forEach(s => {
    s.classList.remove('active', 'done');
  });
  stepTimers.forEach(clearTimeout);
  stepTimers = [];

  setStepActive(step1);
  stepTimers.push(setTimeout(() => { setStepDone(step1); setStepActive(step2); }, 2000));
  stepTimers.push(setTimeout(() => { setStepDone(step2); setStepActive(step3); }, 5000));
}

function setStepActive(el) { el.classList.add('active'); }
function setStepDone(el)   { el.classList.remove('active'); el.classList.add('done'); }

function hideLoading() {
  stepTimers.forEach(clearTimeout);
  setStepDone(step3);
  setTimeout(() => {
    loadingSection.style.display = 'none';
    summarizeBtn.disabled = false;
  }, 400);
}

// ── Summary rendering ─────────────────────────────────────────────────────────
function showSummary(summaryText, wordCount, lang) {
  hideLoading();

  if (currentMeta) {
    summaryThumb.src = currentMeta.thumbnail_hq || currentMeta.thumbnail;
    summaryTitle.textContent = currentMeta.title;
    summaryChannel.textContent = currentMeta.channel;
  }

  summaryBody.innerHTML = renderMarkdown(summaryText);
  summarystat.textContent = `${wordCount?.toLocaleString() ?? '—'} words · ${lang ?? '—'} transcript`;

  summarySection.style.display = 'block';
  summarySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderMarkdown(text) {
  // Process line by line
  const lines = text.split('\n');
  let html = '';

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) continue;

    // Bold headings: **Heading:** or **Heading**
    if (/^\*\*[^*]+\*\*:?\s*$/.test(line) || /^\*\*[^*]+:\*\*\s*$/.test(line)) {
      const label = line.replace(/\*\*/g, '').replace(/:$/, '');
      html += `<div class="summary-heading">${escHtml(label)}</div>`;
      continue;
    }

    // Bullet points
    if (/^[•\-\*]\s+/.test(line)) {
      const content = line.replace(/^[•\-\*]\s+/, '');
      html += `<div class="summary-bullet">${inlineMd(content)}</div>`;
      continue;
    }

    // Regular paragraph
    html += `<p>${inlineMd(line)}</p>`;
  }

  return html;
}

function inlineMd(text) {
  // Bold: **text**
  text = escHtml(text);
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
  return text;
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Copy button ───────────────────────────────────────────────────────────────
copyBtn.addEventListener('click', () => {
  if (!currentSummary) return;
  navigator.clipboard.writeText(currentSummary).then(() => {
    copyBtn.classList.add('copied');
    copyBtn.querySelector('span').textContent = 'Copied!';
    setTimeout(() => {
      copyBtn.classList.remove('copied');
      copyBtn.querySelector('span').textContent = 'Copy';
    }, 2000);
  });
});

// ── Reset UI ──────────────────────────────────────────────────────────────────
function resetUI() {
  summarySection.style.display = 'none';
  urlInput.value = '';
  clearBtn.style.display = 'none';
  hideVideoPreview();
  currentMeta = null;
  currentSummary = '';
  urlInput.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Error toast ───────────────────────────────────────────────────────────────
function showError(msg) {
  errorMsg.textContent = msg;
  errorToast.style.display = 'flex';
  setTimeout(() => { errorToast.style.display = 'none'; }, 6000);
}

// ── History (localStorage) ────────────────────────────────────────────────────
const HISTORY_KEY = 'briefly_history';
const MAX_HISTORY = 20;

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch { return []; }
}

function saveHistory(item) {
  let history = loadHistory();
  // Remove duplicate URLs
  history = history.filter(h => h.url !== item.url);
  history.unshift(item);
  if (history.length > MAX_HISTORY) history = history.slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = loadHistory();
  historyList.innerHTML = '';

  if (!history.length) {
    historyList.innerHTML = '<li class="history-empty">No summaries yet</li>';
    return;
  }

  history.forEach(item => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.title = item.title;

    const shortTitle = item.title.split(' ').slice(0, 6).join(' ') +
                       (item.title.split(' ').length > 6 ? '…' : '');

    li.innerHTML = `
      <img class="history-thumb" src="${escHtml(item.thumbnail || '')}" alt=""
           onerror="this.style.display='none'" />
      <div class="history-info">
        <div class="history-title">${escHtml(shortTitle)}</div>
        <div class="history-ch">${escHtml(item.channel || '')}</div>
      </div>`;

    li.addEventListener('click', () => {
      loadFromHistory(item);
      closeSidebar();
    });

    historyList.appendChild(li);
  });
}

function loadFromHistory(item) {
  currentMeta = {
    title: item.title,
    channel: item.channel,
    thumbnail: item.thumbnail,
    thumbnail_hq: item.thumbnail,
  };
  currentSummary = item.summary;

  urlInput.value = item.url;
  clearBtn.style.display = 'flex';
  showVideoPreview(currentMeta);

  showSummary(item.summary, null, null);
}

// ── Init ──────────────────────────────────────────────────────────────────────
renderHistory();
urlInput.focus();
