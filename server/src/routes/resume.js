import { Router } from 'express';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join, extname } from 'path';
import { readFileSync } from 'fs';
import db from '../db/init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = Router();

const storage = multer.diskStorage({
  destination: join(__dirname, '../../uploads'),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.docx', '.txt'];
    const ext = extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOCX, and TXT files are allowed'));
    }
  },
});

async function parseResume(filepath, filename) {
  const ext = extname(filename).toLowerCase();
  let content = '';

  try {
    if (ext === '.txt') {
      content = readFileSync(filepath, 'utf-8');
    } else if (ext === '.pdf') {
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const buffer = readFileSync(filepath);
        const data = await pdfParse(buffer);
        content = data.text;
      } catch (e) {
        content = '[PDF parsing failed - please edit content manually]';
      }
    } else if (ext === '.docx') {
      content = '[DOCX parsing - please edit content manually]';
    }
  } catch (e) {
    content = '[File parsing failed - please edit content manually]';
  }

  return content;
}

function extractSections(content) {
  const skills = content.match(/skills?[:\s]*([\s\S]*?)(?=\n\n|experience|education|$)/i)?.[1]?.trim() || '';
  const experience = content.match(/experience[:\s]*([\s\S]*?)(?=\n\n|skills?|education|$)/i)?.[1]?.trim() || '';
  const education = content.match(/education[:\s]*([\s\S]*?)(?=\n\n|skills?|experience|$)/i)?.[1]?.trim() || '';
  return { skills, experience, education };
}

// Upload resume
router.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const parsedContent = await parseResume(req.file.path, req.file.originalname);
    const sections = extractSections(parsedContent);

    const stmt = db.prepare(`
      INSERT INTO resumes (filename, filepath, parsed_content, skills, experience, education)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      req.file.originalname,
      req.file.path,
      parsedContent,
      sections.skills,
      sections.experience,
      sections.education
    );

    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(result.lastInsertRowid);
    res.json(resume);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all resumes
router.get('/', (req, res) => {
  try {
    const resumes = db.prepare('SELECT * FROM resumes ORDER BY created_at DESC').all();
    res.json(resumes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single resume
router.get('/:id', (req, res) => {
  try {
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id);
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    res.json(resume);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update resume
router.put('/:id', (req, res) => {
  try {
    const { parsed_content, skills, experience, education } = req.body;
    const stmt = db.prepare(`
      UPDATE resumes SET parsed_content = ?, skills = ?, experience = ?, education = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(parsed_content, skills, experience, education, req.params.id);
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id);
    res.json(resume);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete resume
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM resumes WHERE id = ?').run(req.params.id);
    res.json({ message: 'Resume deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
