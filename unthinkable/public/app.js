/**
 * Smart Resume Screener - Frontend Application
 */

// ─── Application State ───────────────────────────────────────────────────────
const state = {
  jobId: null,
  // Candidates indexed by candidate_id
  // { candidate_id, file_name, name, skills, experience_years, email, phone, score, ... }
  candidates: []
};

// ─── DOM References ──────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const jdTitle          = $('jd-title');
const jdDescription    = $('jd-description');
const btnLoadSample    = $('btn-load-sample');
const btnSaveJd        = $('btn-save-jd');
const jdSkillsContainer = $('jd-skills-container');
const jdSkillsList     = $('jd-skills-list');
const jdExtraInfo      = $('jd-extra-info');

const dropzone         = $('dropzone');
const fileInput        = $('file-input');
const candidatesQueue  = $('candidates-queue');
const queueEmpty       = $('queue-empty');

const btnScreen        = $('btn-screen');
const screeningLoader  = $('screening-loader');
const screeningProgress = $('screening-progress');
const screeningStatusText = $('screening-status-text');

const resultsPanel     = $('results-panel');
const resultsContainer = $('results-container');
const filterAll        = $('filter-all');
const filterShortlisted = $('filter-shortlisted');

// ─── Initialise ──────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  btnLoadSample.addEventListener('click', loadSampleJD);
  btnSaveJd.addEventListener('click', saveJD);
  btnScreen.addEventListener('click', screenCandidates);

  // Upload zone
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => {
    if (e.target.files.length > 0) uploadFiles(e.target.files);
    // Reset input so same file can be re-selected
    e.target.value = '';
  });

  dropzone.addEventListener('dragover', e => {
    e.preventDefault();
    dropzone.classList.add('border-indigo-500');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-indigo-500');
  });
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('border-indigo-500');
    if (e.dataTransfer.files.length > 0) uploadFiles(e.dataTransfer.files);
  });

  // Filter buttons
  filterAll.addEventListener('click', () => applyFilter('all'));
  filterShortlisted.addEventListener('click', () => applyFilter('shortlisted'));

  syncScreenButton();
});

// ─── Helpers ─────────────────────────────────────────────────────────────────
function syncScreenButton() {
  const ready = state.jobId !== null && state.candidates.length > 0;
  if (ready) {
    btnScreen.removeAttribute('disabled');
    btnScreen.classList.remove('disabled:from-slate-800','disabled:to-slate-800','disabled:text-slate-500','disabled:cursor-not-allowed');
  } else {
    btnScreen.setAttribute('disabled', 'true');
  }
}

function showBtnLoading(btn, text) {
  btn.disabled = true;
  btn.dataset.origHtml = btn.innerHTML;
  btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-2"></i>${text}`;
}
function resetBtn(btn) {
  btn.disabled = false;
  if (btn.dataset.origHtml) btn.innerHTML = btn.dataset.origHtml;
}

// ─── Section A: Job Description ───────────────────────────────────────────────
async function loadSampleJD() {
  try {
    const res = await fetch('/api/jd/sample');
    if (!res.ok) throw new Error('endpoint missing');
    const data = await res.json();
    jdTitle.value       = data.title || '';
    jdDescription.value = data.description || '';
  } catch {
    jdTitle.value = 'Senior Backend Engineer';
    jdDescription.value = `We are looking for a Senior Backend Engineer to join our core infrastructure team.

Responsibilities:
- Design, build, and maintain efficient, reusable, and reliable Node.js services.
- Write complex SQL queries and design database schemas.
- Build and optimize REST APIs for latency and throughput.
- Collaborate with frontend engineers to integrate user-facing elements.

Requirements:
- 5+ years of software engineering experience.
- Deep expertise in JavaScript/TypeScript and Node.js.
- Strong SQL proficiency (query optimizations, indexing, joins).
- Experience building production REST APIs.
- Bachelor's or Master's degree in Computer Science or related field.
- Experience with Docker and AWS cloud infrastructure.`;
  }
}

async function saveJD() {
  const title       = jdTitle.value.trim();
  const description = jdDescription.value.trim();
  if (!description) { alert('Please enter a job description.'); return; }

  showBtnLoading(btnSaveJd, 'Extracting Skills...');

  try {
    const res = await fetch('/api/jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description })
    });
    if (!res.ok) throw new Error((await res.json()).error || 'Save failed');

    const job = await res.json();
    state.jobId = job.id;

    // Render skills badges
    jdSkillsList.innerHTML = '';
    const skills = job.required_skills || [];
    if (skills.length > 0) {
      skills.forEach(skill => {
        const span = document.createElement('span');
        span.className = 'text-xs font-semibold px-2.5 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20';
        span.textContent = skill;
        jdSkillsList.appendChild(span);
      });
    } else {
      jdSkillsList.innerHTML = '<span class="text-xs text-slate-500">None extracted</span>';
    }

    // Extra metadata
    let meta = '';
    if (job.min_experience_years != null)
      meta += `<span><i class="fa-solid fa-hourglass-half mr-1 text-slate-500"></i>Min Experience: <b>${job.min_experience_years} yrs</b></span>`;
    if (job.preferred_education)
      meta += `<span class="ml-4"><i class="fa-solid fa-graduation-cap mr-1 text-slate-500"></i>${job.preferred_education}</span>`;
    jdExtraInfo.innerHTML = meta;

    jdSkillsContainer.classList.remove('hidden');

    // Re-associate any already-uploaded candidates with the new job and refresh
    if (state.candidates.length > 0) {
      const ids = state.candidates.map(c => c.candidate_id);
      await fetch('/api/candidates/associate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: state.jobId, candidate_ids: ids })
      });
    }

    syncScreenButton();

  } catch (err) {
    console.error(err);
    alert('Error saving JD: ' + err.message);
  } finally {
    resetBtn(btnSaveJd);
  }
}

// ─── Section B: Upload Resumes ───────────────────────────────────────────────
async function uploadFiles(files) {
  if (files.length === 0) return;

  // Show upload placeholders
  files = Array.from(files);
  queueEmpty.classList.add('hidden');
  files.forEach((f, i) => {
    const id = `uploading-${Date.now()}-${i}`;
    const div = document.createElement('div');
    div.id = id;
    div.className = 'p-3.5 bg-slate-900/40 border border-slate-800 rounded-xl flex items-center justify-between text-xs animate-pulse';
    div.innerHTML = `
      <div class="flex items-center space-x-3">
        <i class="fa-solid fa-file-arrow-up text-indigo-400 text-lg"></i>
        <div>
          <p class="font-medium text-slate-300 truncate max-w-[180px]">${f.name}</p>
          <p class="text-slate-500">Parsing resume with AI...</p>
        </div>
      </div>
      <i class="fa-solid fa-circle-notch animate-spin text-indigo-500"></i>`;
    candidatesQueue.insertBefore(div, candidatesQueue.firstChild);
    f._placeholderId = id;
  });

  const formData = new FormData();
  files.forEach(f => formData.append('resumes', f));
  // Pass job_id so the backend immediately associates candidates
  if (state.jobId) formData.append('job_id', state.jobId);

  try {
    const res = await fetch('/api/resumes/upload', { method: 'POST', body: formData });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Upload failed');

    // Remove placeholders
    files.forEach(f => {
      const el = document.getElementById(f._placeholderId);
      if (el) el.remove();
    });

    // Merge returned candidates into state (avoid duplicates by id)
    (data.candidates || []).forEach(c => {
      if (!state.candidates.some(x => x.candidate_id === c.id)) {
        state.candidates.push({
          candidate_id: c.id,
          file_name:    c.file_name,
          name:         c.name || c.file_name,
          skills:       c.skills || [],
          experience_years: c.experience_years || 0,
          email:        c.email || null,
          phone:        c.phone || null,
          score:        null,
          justification: null,
          strengths:    [],
          gaps:         [],
          shortlisted:  false
        });
      }
    });

    renderQueue();
    syncScreenButton();

    if (data.errors && data.errors.length > 0) {
      alert('Some files had errors:\n' + data.errors.map(e => `${e.file}: ${e.error}`).join('\n'));
    }
  } catch (err) {
    files.forEach(f => { const el = document.getElementById(f._placeholderId); if (el) el.remove(); });
    console.error(err);
    alert('Upload error: ' + err.message);
    renderQueue();
  }
}

// ─── Render: Candidate Queue ──────────────────────────────────────────────────
function renderQueue() {
  // Preserve any uploading placeholders
  const placeholders = [...candidatesQueue.querySelectorAll('[id^="uploading-"]')];
  candidatesQueue.innerHTML = '';
  placeholders.forEach(p => candidatesQueue.appendChild(p));

  if (state.candidates.length === 0) {
    candidatesQueue.appendChild(queueEmpty);
    queueEmpty.classList.remove('hidden');
    return;
  }
  queueEmpty.classList.add('hidden');

  state.candidates.forEach(c => {
    const card = document.createElement('div');
    card.className = 'candidate-card p-4 bg-slate-900/60 border border-slate-800/80 rounded-xl flex flex-col space-y-2.5';

    const top5Skills = (c.skills || []).slice(0, 5).map(s =>
      `<span class="text-[10px] font-semibold px-2 py-0.5 bg-slate-800 text-slate-300 rounded border border-slate-700/60">${s}</span>`
    ).join(' ');
    const extra = c.skills.length > 5
      ? `<span class="text-[10px] font-semibold px-2 py-0.5 bg-slate-800/50 text-indigo-400 rounded">+${c.skills.length - 5}</span>`
      : '';

    const icon = (c.file_name || '').endsWith('.pdf') ? 'fa-file-pdf text-rose-400' : 'fa-file-lines text-indigo-400';

    card.innerHTML = `
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-3">
          <div class="p-2 bg-slate-950 rounded-lg border border-slate-800">
            <i class="fa-solid ${icon} text-lg"></i>
          </div>
          <div>
            <h4 class="font-bold text-slate-200">${c.name}</h4>
            <p class="text-xs text-slate-500">${c.file_name}</p>
          </div>
        </div>
        <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-md border border-indigo-500/20">
          ${c.experience_years} Yrs Exp
        </span>
      </div>
      <div class="flex flex-wrap gap-1.5 pt-1">${top5Skills}${extra}</div>
      <div class="flex justify-between items-center text-[10px] text-slate-500 pt-1.5 border-t border-slate-800/60">
        <span><i class="fa-regular fa-envelope mr-1"></i>${c.email || 'N/A'}</span>
        <span><i class="fa-solid fa-phone mr-1"></i>${c.phone || 'N/A'}</span>
      </div>`;
    candidatesQueue.appendChild(card);
  });
}

// ─── Section C: Screen Candidates ────────────────────────────────────────────
async function screenCandidates() {
  if (!state.jobId || state.candidates.length === 0) return;

  const candidateIds = state.candidates.map(c => c.candidate_id);

  btnScreen.setAttribute('disabled', 'true');
  screeningLoader.classList.remove('hidden');
  setProgress(0, 'Connecting to Groq AI...');

  // Animate progress while we wait
  let pct = 5;
  const ticker = setInterval(() => {
    if (pct < 88) {
      pct += Math.floor(Math.random() * 6) + 2;
      setProgress(pct, `Evaluating candidates... (${Math.min(Math.round(pct / (100 / candidateIds.length)), candidateIds.length)} of ${candidateIds.length})`);
    }
  }, 1400);

  try {
    const res = await fetch('/api/screen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: state.jobId, candidate_ids: candidateIds })
    });

    clearInterval(ticker);

    if (!res.ok) throw new Error((await res.json()).error || 'Screening failed');

    const data = await res.json();
    setProgress(100, 'Evaluation complete! ✓');

    // Merge scores into state.candidates
    (data.results || []).forEach(r => {
      const c = state.candidates.find(x => x.candidate_id === r.candidate_id);
      if (c) {
        c.score        = r.score;
        c.justification = r.justification;
        c.strengths    = r.strengths || [];
        c.gaps         = r.gaps || [];
        c.shortlisted  = r.shortlisted;
      }
    });

    // Sort by score desc
    state.candidates.sort((a, b) => (b.score || 0) - (a.score || 0));

    setTimeout(() => {
      screeningLoader.classList.add('hidden');
      syncScreenButton();
      renderResults(state.candidates.filter(c => c.score !== null));
    }, 700);

  } catch (err) {
    clearInterval(ticker);
    screeningLoader.classList.add('hidden');
    syncScreenButton();
    console.error(err);
    alert('Screening error: ' + err.message);
  }
}

function setProgress(pct, text) {
  screeningProgress.style.width = `${pct}%`;
  screeningStatusText.textContent = text;
}

// ─── Section D: Results ───────────────────────────────────────────────────────
let activeFilter = 'all';

function applyFilter(type) {
  activeFilter = type;
  const isAll = type === 'all';
  filterAll.className        = `text-xs px-3.5 py-1.5 font-semibold rounded-lg transition ${isAll ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700'}`;
  filterShortlisted.className = `text-xs px-3.5 py-1.5 font-semibold rounded-lg transition ${!isAll ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700'}`;

  const list = state.candidates.filter(c => {
    if (c.score === null) return false;
    if (type === 'shortlisted') return c.shortlisted;
    return true;
  });
  renderResults(list);
}

function renderResults(list) {
  resultsContainer.innerHTML = '';

  if (list.length === 0) {
    resultsContainer.innerHTML = `
      <div class="text-center py-12 text-slate-500 border border-slate-800/40 rounded-xl">
        <i class="fa-solid fa-user-xmark text-2xl mb-3 block text-slate-700"></i>
        <p>No candidates match the current filter.</p>
      </div>`;
    resultsPanel.classList.remove('hidden');
    return;
  }

  list.forEach((c, idx) => {
    let badgeClass = '';
    if (c.score >= 8)      badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    else if (c.score >= 5) badgeClass = 'bg-amber-500/10  text-amber-400  border-amber-500/30';
    else                   badgeClass = 'bg-rose-500/10   text-rose-400   border-rose-500/30';

    const shortlistBadge = c.shortlisted
      ? `<span class="inline-flex items-center gap-1 text-xs px-2.5 py-1 bg-teal-500/10 text-teal-400 font-bold rounded-lg border border-teal-500/20 uppercase tracking-wider">
           <i class="fa-solid fa-circle-check"></i>Shortlisted
         </span>` : '';

    const strengthsHtml = (c.strengths || []).map(s =>
      `<li class="flex items-start gap-2 text-sm text-slate-300"><i class="fa-solid fa-circle-check text-emerald-400 mt-0.5 shrink-0 text-xs"></i><span>${s}</span></li>`
    ).join('');

    const gapsHtml = (c.gaps || []).map(g =>
      `<li class="flex items-start gap-2 text-sm text-slate-300"><i class="fa-solid fa-circle-exclamation text-amber-400 mt-0.5 shrink-0 text-xs"></i><span>${g}</span></li>`
    ).join('');

    const educationHtml = (c.education || []).map(e =>
      `<span class="text-xs bg-slate-800/60 text-slate-400 px-2 py-1 rounded border border-slate-700">${e.degree || ''} — ${e.institution || ''}</span>`
    ).join('');

    const card = document.createElement('div');
    card.className = 'glass-card rounded-xl p-5 border border-slate-800 candidate-card';
    card.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <!-- Left -->
        <div class="flex items-center space-x-4">
          <div class="h-12 w-12 rounded-xl bg-slate-800/50 flex items-center justify-center border border-slate-700/50 text-slate-400 font-extrabold text-lg select-none">#${idx + 1}</div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">${shortlistBadge}
              <h3 class="text-lg font-bold text-white">${c.name || 'Unknown'}</h3>
            </div>
            <p class="text-xs text-slate-400 mt-1 flex gap-3 flex-wrap">
              <span><i class="fa-solid fa-hourglass-half text-slate-500 mr-1"></i>${c.experience_years} yrs exp</span>
              <span><i class="fa-regular fa-envelope text-slate-500 mr-1"></i>${c.email || 'N/A'}</span>
            </p>
          </div>
        </div>
        <!-- Right -->
        <div class="flex items-center justify-between md:justify-end gap-4 border-t border-slate-800/40 pt-3 md:pt-0 md:border-t-0">
          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500 uppercase tracking-wider font-semibold">Match Score</span>
            <div class="px-3.5 py-1.5 border text-lg font-black rounded-xl ${badgeClass} flex items-center gap-1.5">
              <span>${c.score}</span><span class="text-xs text-slate-500 font-normal">/ 10</span>
            </div>
          </div>
          <button onclick="toggleDetails(${c.candidate_id})" class="p-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition flex items-center justify-center">
            <i class="fa-solid fa-chevron-down transition-transform duration-300" id="chev-${c.candidate_id}"></i>
          </button>
        </div>
      </div>

      <!-- Collapsible details -->
      <div id="det-${c.candidate_id}" class="hidden mt-5 pt-5 border-t border-slate-800/80">
        <div class="mb-5 bg-slate-950/40 p-4 rounded-xl border border-slate-800">
          <h4 class="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1.5">Recruiter Evaluation</h4>
          <p class="text-sm text-slate-300 leading-relaxed">${c.justification || 'No justification provided.'}</p>
        </div>
        ${c.education && c.education.length > 0 ? `
        <div class="mb-5">
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Education</h4>
          <div class="flex flex-wrap gap-2">${educationHtml}</div>
        </div>` : ''}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="p-4 bg-emerald-500/[0.03] border border-emerald-500/10 rounded-xl">
            <h5 class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5"><i class="fa-solid fa-circle-check"></i>Key Strengths</h5>
            <ul class="space-y-2">${strengthsHtml || '<li class="text-sm text-slate-500">None highlighted</li>'}</ul>
          </div>
          <div class="p-4 bg-amber-500/[0.03] border border-amber-500/10 rounded-xl">
            <h5 class="text-xs font-bold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-1.5"><i class="fa-solid fa-triangle-exclamation"></i>Identified Gaps</h5>
            <ul class="space-y-2">${gapsHtml || '<li class="text-sm text-slate-500">None identified</li>'}</ul>
          </div>
        </div>
      </div>`;
    resultsContainer.appendChild(card);
  });

  resultsPanel.classList.remove('hidden');
}

// ─── Global helpers ───────────────────────────────────────────────────────────
window.toggleDetails = function(id) {
  const det  = document.getElementById(`det-${id}`);
  const chev = document.getElementById(`chev-${id}`);
  if (!det) return;
  const hidden = det.classList.toggle('hidden');
  chev.classList.toggle('rotate-180', !hidden);
};
