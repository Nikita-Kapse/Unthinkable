const fs = require('fs');
const pdfParse = require('pdf-parse');
const { chatJSON } = require('./groqClient');
const { extractResumeData } = require('../prompts/promptTemplates');

/**
 * Normalizes text: collapses whitespace, replaces weird characters, trims.
 */
function cleanText(text) {
  if (!text) return '';
  return text
    .replace(/[\r\n]+/g, '\n')       // Normalize line breaks
    .replace(/[^\x20-\x7E\s]/g, '')   // Remove non-printable characters
    .replace(/\s+/g, ' ')             // Collapse whitespace
    .trim();
}

/**
 * Extracts the first email address found in the text.
 */
function extractEmail(text) {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const match = text.match(emailRegex);
  return match ? match[0] : null;
}

/**
 * Extracts the first phone number found in the text.
 */
function extractPhone(text) {
  // Simple regex matching various international and national formats:
  // e.g. +1 123-456-7890, (123) 456-7890, 1234567890, etc.
  const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
  const match = text.match(phoneRegex);
  return match ? match[0] : null;
}

/**
 * Parses a resume file (PDF or TXT) and returns structured data.
 * @param {string} filePath - Absolute path to the file.
 * @param {string} mimeType - File mime type.
 * @param {string} fileName - Base filename.
 */
async function parseResume(filePath, mimeType, fileName) {
  console.log(`Parsing resume file: ${fileName} (${mimeType})`);
  let rawText = '';

  if (mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) {
    const fileBuffer = fs.readFileSync(filePath);
    const parsedPdf = await pdfParse(fileBuffer);
    rawText = parsedPdf.text;
  } else if (mimeType === 'text/plain' || fileName.toLowerCase().endsWith('.txt')) {
    rawText = fs.readFileSync(filePath, 'utf8');
  } else {
    throw new Error(`Unsupported file type: ${mimeType || fileName}`);
  }

  if (!rawText || rawText.trim() === '') {
    throw new Error('Resume file contains no readable text.');
  }

  // Clean raw text for the LLM
  const cleanedRawText = cleanText(rawText);

  // Cheap regex extraction
  const regexEmail = extractEmail(rawText);
  const regexPhone = extractPhone(rawText);

  console.log(`Regex extraction: Email = ${regexEmail}, Phone = ${regexPhone}`);

  // LLM structured extraction
  const prompt = extractResumeData(cleanedRawText);
  let llmData = {
    name: null,
    skills: [],
    experience_years: 0,
    education: []
  };

  try {
    llmData = await chatJSON(prompt.system, prompt.user);
  } catch (error) {
    console.error('LLM resume parsing failed, using regex-only data:', error);
    // If Groq fails (e.g. rate limit, api key missing), we fallback gracefully
    // rather than throwing, to make the application highly robust.
    const baseName = fileName.split('.')[0] || 'Unknown';
    llmData.name = baseName.replace(/[-_]/g, ' ');
  }

  // Merge results
  return {
    fileName,
    rawText: cleanedRawText,
    name: llmData.name || fileName.split('.')[0],
    email: regexEmail || null,
    phone: regexPhone || null,
    skills: Array.isArray(llmData.skills) ? llmData.skills : [],
    experienceYears: typeof llmData.experience_years === 'number' ? llmData.experience_years : 0,
    education: Array.isArray(llmData.education) ? llmData.education : []
  };
}

module.exports = {
  parseResume,
  cleanText,
  extractEmail,
  extractPhone
};
