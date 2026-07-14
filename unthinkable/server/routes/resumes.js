const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db/db');
const { parseResume } = require('../services/resumeParser');

// Ensure uploads folder exists
const uploadDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, uploadDir); },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.txt') return cb(null, true);
    cb(new Error('Only PDF and TXT files are allowed.'));
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB max
});

// POST /api/resumes/upload
// Optional query param: ?job_id=X  to immediately associate candidates with a job
router.post('/upload', upload.array('resumes'), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files were uploaded.' });
    }

    const jobId = req.body.job_id || req.query.job_id || null;
    console.log(`Received ${req.files.length} file(s). job_id=${jobId}`);

    const parsedCandidates = [];
    const errors = [];

    for (const file of req.files) {
      try {
        const candidateData = await parseResume(file.path, file.mimetype, file.originalname);
        const candidateId = db.saveCandidate(candidateData);

        // If a job_id was provided, link the candidate to that job now
        if (jobId) {
          db.associateCandidateWithJob(jobId, candidateId);
        }

        parsedCandidates.push({
          id: candidateId,
          file_name: file.originalname,
          name: candidateData.name,
          skills: candidateData.skills,
          experience_years: candidateData.experienceYears,
          email: candidateData.email,
          phone: candidateData.phone
        });
      } catch (parseError) {
        console.error(`Error processing ${file.originalname}:`, parseError);
        errors.push({ file: file.originalname, error: parseError.message });
      } finally {
        try { if (fs.existsSync(file.path)) fs.unlinkSync(file.path); } catch (_) {}
      }
    }

    if (parsedCandidates.length === 0 && errors.length > 0) {
      return res.status(500).json({ error: 'Failed to parse any uploaded files.', details: errors });
    }

    res.status(200).json({
      candidates: parsedCandidates,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Upload route error:', error);
    res.status(500).json({ error: 'Upload failed: ' + error.message });
  }
});

module.exports = router;
