/**
 * Smart Resume Screener - LLM Prompt Templates
 * Strictly outputs JSON only as requested.
 */

const extractSkillsFromJD = (jdText) => {
  return {
    system: `You are an expert technical recruiter. Extract only what is explicitly stated or clearly implied in the job description. Respond with strict JSON only, no explanation, no markdown.`,
    user: `Job Description:
"""
${jdText}
"""

Return JSON in exactly this shape:
{
  "required_skills": ["skill1", "skill2", ...],
  "min_experience_years": <number or null>,
  "preferred_education": "<string or null>"
}`
  };
};

const extractResumeData = (resumeText) => {
  return {
    system: `You are an expert resume parser. Extract structured fields from the resume text below. If a field is not present, use null or an empty array. Respond with strict JSON only, no explanation, no markdown.`,
    user: `Resume Text:
"""
${resumeText}
"""

Return JSON in exactly this shape:
{
  "name": "<string or null>",
  "skills": ["skill1", "skill2", ...],
  "experience_years": <number, estimate from work history if not explicit>,
  "education": [ { "degree": "<string>", "institution": "<string>", "year": "<string or null>" } ]
}`
  };
};

const compareResumeVsJD = (jdText, resumeText) => {
  return {
    system: `You are a senior technical recruiter performing a fair, evidence-based candidate evaluation. Base your judgment only on what is present in the resume text and job description. Do not invent facts. Respond with strict JSON only, no explanation, no markdown.`,
    user: `Compare the following resume with this job description and rate fit on a scale of 1-10 with justification.

Job Description:
"""
${jdText}
"""

Candidate Resume:
"""
${resumeText}
"""

Return JSON in exactly this shape:
{
  "score": <integer 1-10>,
  "justification": "<2-4 sentence explanation of the score>",
  "strengths": ["point1", "point2", ...],
  "gaps": ["point1", "point2", ...]
}`
  };
};

module.exports = {
  extractSkillsFromJD,
  extractResumeData,
  compareResumeVsJD
};
