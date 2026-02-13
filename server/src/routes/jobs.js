import { Router } from 'express';
import db from '../db/init.js';

const router = Router();

// Search jobs (simulated - generates sample jobs based on query)
router.get('/search', (req, res) => {
  try {
    const { query = '', location = '' } = req.query;

    // Generate sample jobs based on search query
    const sampleCompanies = [
      'Google', 'Meta', 'Amazon', 'Microsoft', 'Apple', 'Netflix',
      'Stripe', 'Airbnb', 'Uber', 'Spotify', 'Twitter', 'LinkedIn',
      'Salesforce', 'Snowflake', 'Databricks', 'Confluent', 'HashiCorp',
      'Datadog', 'MongoDB', 'Elastic'
    ];

    const sampleJobs = sampleCompanies.slice(0, 10).map((company, i) => {
      const title = query || 'Senior Software Engineer';
      const loc = location || 'Remote';
      const salaries = ['$150k - $220k', '$160k - $240k', '$170k - $250k', '$180k - $260k', '$140k - $200k'];

      const stmt = db.prepare(`
        INSERT OR IGNORE INTO jobs (title, company, location, salary_range, description, requirements, job_type, source, source_url, posted_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const description = `We are looking for a ${title} to join our team at ${company}. You will work on building scalable distributed systems, designing data pipelines, and driving technical excellence across the organization.`;
      const requirements = `5+ years of experience in software engineering. Strong proficiency in Python, Java, or Go. Experience with distributed systems, cloud platforms (AWS/GCP/Azure), and data technologies.`;
      const postedDate = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const result = stmt.run(
        title, company, loc, salaries[i % salaries.length],
        description, requirements, 'Full-time', 'search',
        `https://careers.${company.toLowerCase().replace(/\s/g, '')}.com/jobs`,
        postedDate
      );

      return {
        id: result.lastInsertRowid || Date.now() + i,
        title, company, location: loc,
        salary_range: salaries[i % salaries.length],
        description, requirements,
        job_type: 'Full-time', source: 'search',
        source_url: `https://careers.${company.toLowerCase().replace(/\s/g, '')}.com/jobs`,
        posted_date: postedDate,
      };
    });

    // Return from DB to get proper IDs
    const jobs = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC LIMIT 20').all();
    res.json(jobs);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all jobs
router.get('/', (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const jobs = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC LIMIT ? OFFSET ?').all(Number(limit), Number(offset));
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single job
router.get('/:id', (req, res) => {
  try {
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create job
router.post('/', (req, res) => {
  try {
    const { title, company, location, salary_range, description, requirements, job_type, source, source_url, posted_date } = req.body;
    const stmt = db.prepare(`
      INSERT INTO jobs (title, company, location, salary_range, description, requirements, job_type, source, source_url, posted_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(title, company, location, salary_range, description, requirements, job_type || 'Full-time', source || 'manual', source_url, posted_date);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete job
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id);
    res.json({ message: 'Job deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
