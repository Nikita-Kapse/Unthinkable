const db = require('../db/db');
const { chatJSON } = require('./groqClient');
const { compareResumeVsJD } = require('../prompts/promptTemplates');
require('dotenv').config();

const SHORTLIST_THRESHOLD = Number(process.env.SHORTLIST_THRESHOLD) || 7;

/**
 * Rates a candidate resume against a job description.
 * @param {number} jobId - ID of the job description.
 * @param {number} candidateId - ID of the candidate.
 */
async function screenCandidate(jobId, candidateId) {
  console.log(`Screening candidate ${candidateId} against job ${jobId}...`);
  
  const job = db.getJob(jobId);
  if (!job) {
    throw new Error(`Job Description with ID ${jobId} not found.`);
  }
  
  const candidate = db.getCandidate(candidateId);
  if (!candidate) {
    throw new Error(`Candidate with ID ${candidateId} not found.`);
  }

  // Get job description text and candidate raw text
  const jdText = job.description;
  const resumeText = candidate.raw_text;

  // Format LLM prompt
  const prompt = compareResumeVsJD(jdText, resumeText);

  let matchData = {
    score: 1,
    justification: 'Failed to complete LLM analysis due to a service error.',
    strengths: [],
    gaps: []
  };

  try {
    matchData = await chatJSON(prompt.system, prompt.user);
  } catch (error) {
    console.error(`LLM screening failed for candidate ${candidateId}:`, error);
    // Graceful fallback score
    matchData.justification = `LLM match analysis failed: ${error.message}. Please check GROQ_API_KEY.`;
  }

  // Determine shortlisting
  const score = typeof matchData.score === 'number' ? matchData.score : 1;
  const shortlisted = score >= SHORTLIST_THRESHOLD;

  // Save to DB
  db.saveMatchResult({
    jobId,
    candidateId,
    score,
    justification: matchData.justification || '',
    strengths: Array.isArray(matchData.strengths) ? matchData.strengths : [],
    gaps: Array.isArray(matchData.gaps) ? matchData.gaps : [],
    shortlisted
  });

  return {
    candidate_id: candidate.id,
    name: candidate.name,
    score,
    justification: matchData.justification || '',
    strengths: Array.isArray(matchData.strengths) ? matchData.strengths : [],
    gaps: Array.isArray(matchData.gaps) ? matchData.gaps : [],
    shortlisted
  };
}

module.exports = {
  screenCandidate,
  SHORTLIST_THRESHOLD
};
