import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import db from '../db/init.js';

const router = Router();

function getClient() {
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== 'your-api-key-here') {
    return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return null;
}

// AI Status
router.get('/status', (req, res) => {
  const client = getClient();
  res.json({
    claude_configured: !!client,
    model: 'claude-3-haiku-20240307',
  });
});

// Tailor resume
router.post('/tailor-resume', async (req, res) => {
  try {
    const { resume_id, job_id } = req.body;
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(resume_id);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id);

    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const client = getClient();
    if (client) {
      const message = await client.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: `Tailor this resume for the following job posting. Keep the same general structure but emphasize relevant skills and experience.

RESUME:
${resume.parsed_content || resume.skills + '\n' + resume.experience + '\n' + resume.education}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.description}
Requirements: ${job.requirements}

Please provide the tailored resume content:`,
        }],
      });
      res.json({ tailored_resume: message.content[0].text });
    } else {
      // Fallback
      const tailored = `TAILORED RESUME FOR: ${job.title} at ${job.company}\n\n` +
        `Skills: ${resume.skills || 'N/A'}\n\n` +
        `Experience: ${resume.experience || 'N/A'}\n\n` +
        `Education: ${resume.education || 'N/A'}\n\n` +
        `[AI tailoring unavailable - set ANTHROPIC_API_KEY for full functionality]`;
      res.json({ tailored_resume: tailored });
    }
  } catch (error) {
    console.error('Tailor resume error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate cover letter
router.post('/cover-letter', async (req, res) => {
  try {
    const { resume_id, job_id } = req.body;
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(resume_id);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id);

    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const client = getClient();
    if (client) {
      const message = await client.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1500,
        messages: [{
          role: 'user',
          content: `Write a professional cover letter for this job application.

CANDIDATE BACKGROUND:
Skills: ${resume.skills}
Experience: ${resume.experience}
Education: ${resume.education}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.description}
Requirements: ${job.requirements}

Write a compelling, personalized cover letter:`,
        }],
      });
      res.json({ cover_letter: message.content[0].text });
    } else {
      const letter = `Dear Hiring Manager,\n\n` +
        `I am writing to express my interest in the ${job.title} position at ${job.company}.\n\n` +
        `With my background in ${resume.skills || 'software engineering'}, I am confident I would be a strong fit for this role.\n\n` +
        `[AI generation unavailable - set ANTHROPIC_API_KEY for full functionality]\n\n` +
        `Best regards`;
      res.json({ cover_letter: letter });
    }
  } catch (error) {
    console.error('Cover letter error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Match score
router.post('/match-score', async (req, res) => {
  try {
    const { resume_id, job_id } = req.body;
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(resume_id);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id);

    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const client = getClient();
    if (client) {
      const message = await client.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: `Analyze the match between this resume and job posting. Return a JSON object with: score (0-100), matchingSkills (array), missingSkills (array), and recommendations (string).

RESUME:
Skills: ${resume.skills}
Experience: ${resume.experience}

JOB:
Title: ${job.title}
Requirements: ${job.requirements}
Description: ${job.description}

Return ONLY valid JSON:`,
        }],
      });

      try {
        const text = message.content[0].text;
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const result = JSON.parse(jsonMatch ? jsonMatch[0] : text);
        res.json(result);
      } catch {
        res.json({ score: 70, matchingSkills: [], missingSkills: [], recommendations: message.content[0].text });
      }
    } else {
      res.json({
        score: 75,
        matchingSkills: ['Software Engineering', 'Problem Solving'],
        missingSkills: ['Specific tech stack details unavailable'],
        recommendations: 'Set ANTHROPIC_API_KEY for detailed AI-powered match analysis.',
      });
    }
  } catch (error) {
    console.error('Match score error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Auto apply
router.post('/auto-apply', async (req, res) => {
  try {
    const { resume_id, job_ids } = req.body;
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ?').get(resume_id);

    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    if (!job_ids || job_ids.length === 0) return res.status(400).json({ error: 'No jobs selected' });

    const results = [];
    let successful = 0;
    let skipped = 0;
    let failed = 0;

    for (const jobId of job_ids) {
      try {
        const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
        if (!job) { failed++; results.push({ job_id: jobId, status: 'failed', error: 'Job not found' }); continue; }

        // Check if already applied
        const existing = db.prepare('SELECT id FROM applications WHERE job_id = ?').get(jobId);
        if (existing) { skipped++; results.push({ job_id: jobId, status: 'skipped', reason: 'Already applied' }); continue; }

        let tailoredResume = '';
        let coverLetter = '';
        let matchScore = 75;

        const client = getClient();
        if (client) {
          try {
            const [tailorRes, coverRes, scoreRes] = await Promise.all([
              client.messages.create({
                model: 'claude-3-haiku-20240307',
                max_tokens: 1500,
                messages: [{ role: 'user', content: `Briefly tailor this resume for ${job.title} at ${job.company}. Resume: ${resume.parsed_content || resume.skills}. Job: ${job.description}` }],
              }),
              client.messages.create({
                model: 'claude-3-haiku-20240307',
                max_tokens: 1000,
                messages: [{ role: 'user', content: `Write a brief cover letter for ${job.title} at ${job.company}. Background: ${resume.skills}. Job: ${job.description}` }],
              }),
              client.messages.create({
                model: 'claude-3-haiku-20240307',
                max_tokens: 200,
                messages: [{ role: 'user', content: `Rate match 0-100 between resume skills "${resume.skills}" and job "${job.title}: ${job.requirements}". Return ONLY a number.` }],
              }),
            ]);

            tailoredResume = tailorRes.content[0].text;
            coverLetter = coverRes.content[0].text;
            const scoreText = scoreRes.content[0].text.match(/\d+/);
            matchScore = scoreText ? parseInt(scoreText[0]) : 75;
          } catch (aiErr) {
            console.error('AI error for job', jobId, aiErr.message);
            tailoredResume = `Tailored resume for ${job.title} at ${job.company}`;
            coverLetter = `Cover letter for ${job.title} at ${job.company}`;
          }
        } else {
          tailoredResume = `Tailored resume for ${job.title} at ${job.company}\n\nSkills: ${resume.skills || 'N/A'}`;
          coverLetter = `Dear Hiring Manager,\n\nI am interested in the ${job.title} position at ${job.company}.\n\nBest regards`;
        }

        // Create application
        const stmt = db.prepare(`
          INSERT INTO applications (job_id, resume_id, status, tailored_resume, cover_letter, match_score, applied_at)
          VALUES (?, ?, 'applied', ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        stmt.run(jobId, resume_id, tailoredResume, coverLetter, matchScore);

        successful++;
        results.push({ job_id: jobId, status: 'success', match_score: matchScore });
      } catch (jobErr) {
        failed++;
        results.push({ job_id: jobId, status: 'failed', error: jobErr.message });
      }
    }

    res.json({
      results,
      summary: { successful, skipped, failed, total: job_ids.length },
    });
  } catch (error) {
    console.error('Auto apply error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
