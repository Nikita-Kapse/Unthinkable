const express = require('express');
const router = express.Router();
const db = require('../db/db');
const { chatJSON } = require('../services/groqClient');
const { extractSkillsFromJD } = require('../prompts/promptTemplates');

// POST /api/jd - Store JD and extract skills
router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;
    
    if (!description || description.trim() === '') {
      return res.status(400).json({ error: 'Job description is required.' });
    }

    console.log(`Processing Job Description: "${title || 'Untitled Job'}"`);
    
    let requiredSkills = [];
    let minExperienceYears = null;
    let preferredEducation = null;

    try {
      const prompt = extractSkillsFromJD(description);
      const llmData = await chatJSON(prompt.system, prompt.user);
      requiredSkills = llmData.required_skills || [];
      minExperienceYears = llmData.min_experience_years || null;
      preferredEducation = llmData.preferred_education || null;
    } catch (llmError) {
      console.error('Groq JD extraction failed. Falling back to default extraction:', llmError.message);
      // Fallback: extract some standard programming terms if present
      const commonSkills = ['Node.js', 'React', 'Python', 'SQL', 'Git', 'Docker', 'AWS', 'Java', 'JavaScript'];
      requiredSkills = commonSkills.filter(skill => 
        new RegExp(`\\b${skill}\\b`, 'i').test(description)
      );
    }

    // Save job description and parsed details to db
    const jobTitle = title || 'Job Post';
    const jobId = db.saveJob(jobTitle, description, requiredSkills);

    res.status(201).json({
      id: jobId,
      title: jobTitle,
      required_skills: requiredSkills,
      min_experience_years: minExperienceYears,
      preferred_education: preferredEducation
    });
  } catch (error) {
    console.error('Error saving job description:', error);
    res.status(500).json({ error: 'Failed to process job description: ' + error.message });
  }
});

// GET /api/jd/sample - Get sample job description
router.get('/sample', (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    const sampleJdPath = path.resolve(__dirname, '../../sample-data/sample_jd.txt');
    
    if (fs.existsSync(sampleJdPath)) {
      const sampleText = fs.readFileSync(sampleJdPath, 'utf8');
      return res.json({
        title: 'Senior Backend Engineer',
        description: sampleText
      });
    }
    
    // Default fallback
    res.json({
      title: 'Senior Backend Engineer',
      description: `We are looking for a Senior Backend Engineer to join our core infrastructure team.

Responsibilities:
- Design, build, and maintain efficient, reusable, and reliable Node.js services.
- Write complex queries and design schemas for relational databases (SQL, Postgres, or SQLite).
- Build and optimize REST APIs for latency and throughput.
- Collaborate with frontend engineers to integrate user-facing elements.

Requirements:
- 5+ years of software engineering experience.
- Deep expertise in JavaScript, TypeScript, and Node.js.
- Strong SQL proficiency (writing query optimizations, table indexing, joins).
- Experience building production-ready REST APIs.
- Master's or Bachelor's degree in Computer Science or a related field.`
    });
  } catch (error) {
    console.error('Error reading sample JD:', error);
    res.status(500).json({ error: 'Failed to read sample JD' });
  }
});

// GET /api/jobs/:id - Get a stored JD
router.get('/:id', (req, res) => {
  try {
    const job = db.getJob(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ error: 'Failed to retrieve job' });
  }
});

module.exports = router;
