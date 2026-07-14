const express = require('express');
const router = express.Router();
const db = require('../db/db');
const { screenCandidate } = require('../services/matcher');

// POST /api/screen - Score candidates for a job
router.post('/screen', async (req, res) => {
  try {
    const { job_id, candidate_ids } = req.body;

    if (!job_id) {
      return res.status(400).json({ error: 'job_id is required.' });
    }
    if (!candidate_ids || !Array.isArray(candidate_ids) || candidate_ids.length === 0) {
      return res.status(400).json({ error: 'candidate_ids must be a non-empty array.' });
    }

    // Ensure all candidates are associated with this job before screening
    for (const cid of candidate_ids) {
      db.associateCandidateWithJob(job_id, cid);
    }

    console.log(`Screening ${candidate_ids.length} candidate(s) for job ${job_id}`);

    const screeningResults = [];
    const errors = [];

    for (const candidateId of candidate_ids) {
      try {
        const result = await screenCandidate(job_id, candidateId);
        screeningResults.push(result);
      } catch (err) {
        console.error(`Error screening candidate ${candidateId}:`, err);
        errors.push({ candidate_id: candidateId, error: err.message });
      }
    }

    screeningResults.sort((a, b) => b.score - a.score);

    res.status(200).json({
      results: screeningResults,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Screen route error:', error);
    res.status(500).json({ error: 'Screening failed: ' + error.message });
  }
});

// POST /api/candidates/associate - Associate candidate IDs with a job
router.post('/candidates/associate', (req, res) => {
  try {
    const { job_id, candidate_ids } = req.body;
    if (!job_id || !Array.isArray(candidate_ids)) {
      return res.status(400).json({ error: 'job_id and candidate_ids[] required.' });
    }
    for (const cid of candidate_ids) {
      db.associateCandidateWithJob(job_id, cid);
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/candidates - Returns candidates associated with a job + their match results
router.get('/candidates', (req, res) => {
  try {
    const { job_id } = req.query;
    if (!job_id) {
      return res.status(400).json({ error: 'job_id query param is required.' });
    }
    const list = db.getCandidatesForJob(job_id);
    res.status(200).json(list);
  } catch (error) {
    console.error('Fetch candidates error:', error);
    res.status(500).json({ error: 'Failed to fetch candidates: ' + error.message });
  }
});

module.exports = router;
