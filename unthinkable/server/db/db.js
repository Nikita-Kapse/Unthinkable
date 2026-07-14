const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '../../data.json');

function readDb() {
  try {
    if (!fs.existsSync(dbPath)) {
      const initialData = { jobs: [], candidates: [], job_candidates: [], match_results: [] };
      fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2), 'utf8');
      return initialData;
    }
    const data = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(data);
    // Ensure backward compat: add job_candidates table if missing
    if (!parsed.job_candidates) parsed.job_candidates = [];
    return parsed;
  } catch (error) {
    console.error('Error reading JSON database:', error);
    return { jobs: [], candidates: [], job_candidates: [], match_results: [] };
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing JSON database:', error);
  }
}

module.exports = {
  readDb,
  writeDb,

  // ─── Jobs ─────────────────────────────────────────────────────────────────
  saveJob(title, description, requiredSkills) {
    const data = readDb();
    const id = data.jobs.length > 0 ? Math.max(...data.jobs.map(j => j.id)) + 1 : 1;
    data.jobs.push({
      id,
      title,
      description,
      required_skills: JSON.stringify(requiredSkills || []),
      created_at: new Date().toISOString()
    });
    writeDb(data);
    return id;
  },

  getJob(id) {
    const data = readDb();
    const job = data.jobs.find(j => j.id === Number(id));
    if (!job) return null;
    return { ...job, required_skills: JSON.parse(job.required_skills || '[]') };
  },

  // ─── Candidates ───────────────────────────────────────────────────────────
  saveCandidate({ fileName, rawText, name, email, phone, skills, experienceYears, education }) {
    const data = readDb();
    const id = data.candidates.length > 0 ? Math.max(...data.candidates.map(c => c.id)) + 1 : 1;
    data.candidates.push({
      id,
      file_name: fileName,
      raw_text: rawText,
      name: name || null,
      email: email || null,
      phone: phone || null,
      skills: JSON.stringify(skills || []),
      experience_years: experienceYears || 0,
      education: JSON.stringify(education || []),
      created_at: new Date().toISOString()
    });
    writeDb(data);
    return id;
  },

  getCandidate(id) {
    const data = readDb();
    const c = data.candidates.find(c => c.id === Number(id));
    if (!c) return null;
    return {
      ...c,
      skills: JSON.parse(c.skills || '[]'),
      education: JSON.parse(c.education || '[]')
    };
  },

  // ─── Job-Candidate Association ─────────────────────────────────────────────
  // Link a candidate to a specific job when uploaded in that job's context
  associateCandidateWithJob(jobId, candidateId) {
    const data = readDb();
    const exists = data.job_candidates.some(
      jc => jc.job_id === Number(jobId) && jc.candidate_id === Number(candidateId)
    );
    if (!exists) {
      data.job_candidates.push({
        job_id: Number(jobId),
        candidate_id: Number(candidateId),
        created_at: new Date().toISOString()
      });
      writeDb(data);
    }
  },

  // ─── Match Results ─────────────────────────────────────────────────────────
  saveMatchResult({ jobId, candidateId, score, justification, strengths, gaps, shortlisted }) {
    const data = readDb();
    // Remove old result for same job+candidate
    data.match_results = data.match_results.filter(
      mr => !(mr.job_id === Number(jobId) && mr.candidate_id === Number(candidateId))
    );
    const id = data.match_results.length > 0 ? Math.max(...data.match_results.map(m => m.id)) + 1 : 1;
    data.match_results.push({
      id,
      job_id: Number(jobId),
      candidate_id: Number(candidateId),
      score: Number(score),
      justification,
      strengths: JSON.stringify(strengths || []),
      gaps: JSON.stringify(gaps || []),
      shortlisted: shortlisted ? 1 : 0,
      created_at: new Date().toISOString()
    });
    writeDb(data);
    return id;
  },

  // ─── Get Candidates For Job (only those associated with this job) ──────────
  getCandidatesForJob(jobId) {
    const data = readDb();
    const targetJobId = Number(jobId);

    // Get candidate IDs linked to this job
    const linkedIds = data.job_candidates
      .filter(jc => jc.job_id === targetJobId)
      .map(jc => jc.candidate_id);

    // If nothing linked, return empty array (not all candidates)
    if (linkedIds.length === 0) return [];

    return linkedIds.map(cid => {
      const c = data.candidates.find(c => c.id === cid);
      if (!c) return null;

      const mr = data.match_results.find(
        m => m.candidate_id === cid && m.job_id === targetJobId
      );

      return {
        candidate_id: c.id,
        file_name: c.file_name,
        name: c.name,
        email: c.email,
        phone: c.phone,
        skills: JSON.parse(c.skills || '[]'),
        experience_years: c.experience_years,
        education: JSON.parse(c.education || '[]'),
        score: mr ? mr.score : null,
        justification: mr ? mr.justification : null,
        strengths: mr ? JSON.parse(mr.strengths || '[]') : [],
        gaps: mr ? JSON.parse(mr.gaps || '[]') : [],
        shortlisted: mr ? mr.shortlisted === 1 : false,
        screened_at: mr ? mr.created_at : null
      };
    }).filter(Boolean).sort((a, b) => {
      if (a.score === null && b.score === null) return 0;
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      return b.score - a.score;
    });
  }
};
