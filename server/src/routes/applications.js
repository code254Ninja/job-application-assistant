import { Router } from 'express';
import db from '../db/init.js';

const router = Router();

// Get stats
router.get('/stats', (req, res) => {
  try {
    const total = db.prepare('SELECT COUNT(*) as count FROM applications').get().count;
    
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const thisWeek = db.prepare(
      "SELECT COUNT(*) as count FROM applications WHERE date(created_at) >= ?"
    ).get(weekAgo).count;

    const byStatusRows = db.prepare(
      "SELECT status, COUNT(*) as count FROM applications GROUP BY status"
    ).all();

    const byStatus = {};
    byStatusRows.forEach(row => { byStatus[row.status] = row.count; });

    const todayApplied = db.prepare(
      "SELECT COUNT(*) as count FROM applications WHERE date(applied_at) = ?"
    ).get(today).count;

    // Get or create daily goal
    let dailyGoal = db.prepare('SELECT * FROM daily_goals WHERE date = ?').get(today);
    if (!dailyGoal) {
      db.prepare('INSERT OR IGNORE INTO daily_goals (date, target) VALUES (?, 20)').run(today);
      dailyGoal = { date: today, target: 20 };
    }

    res.json({
      total,
      thisWeek,
      byStatus,
      dailyGoal: {
        target: dailyGoal.target,
        completed: todayApplied,
      },
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all applications
router.get('/', (req, res) => {
  try {
    const { status, date } = req.query;
    let query = `
      SELECT a.*, j.title, j.company, j.location, j.salary_range, j.description, 
             j.requirements, j.source, j.source_url
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
    `;
    const params = [];
    const conditions = [];

    if (status) {
      conditions.push('a.status = ?');
      params.push(status);
    }
    if (date) {
      conditions.push('date(a.created_at) = ?');
      params.push(date);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY a.created_at DESC';

    const applications = db.prepare(query).all(...params);
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single application
router.get('/:id', (req, res) => {
  try {
    const app = db.prepare(`
      SELECT a.*, j.title, j.company, j.location, j.salary_range, j.description,
             j.requirements, j.source, j.source_url
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
      WHERE a.id = ?
    `).get(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found' });
    res.json(app);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create application
router.post('/', (req, res) => {
  try {
    const { job_id, resume_id, status, tailored_resume, cover_letter, notes, match_score } = req.body;
    
    // Check if already applied
    const existing = db.prepare('SELECT id FROM applications WHERE job_id = ?').get(job_id);
    if (existing) {
      return res.status(400).json({ error: 'Already applied to this job' });
    }

    const stmt = db.prepare(`
      INSERT INTO applications (job_id, resume_id, status, tailored_resume, cover_letter, notes, match_score)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(job_id, resume_id, status || 'pending', tailored_resume, cover_letter, notes, match_score);
    
    const app = db.prepare(`
      SELECT a.*, j.title, j.company, j.location, j.salary_range, j.description,
             j.requirements, j.source, j.source_url
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
      WHERE a.id = ?
    `).get(result.lastInsertRowid);
    
    res.json(app);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update application
router.put('/:id', (req, res) => {
  try {
    const { status, tailored_resume, cover_letter, notes } = req.body;
    const updates = [];
    const params = [];

    if (status) { updates.push('status = ?'); params.push(status); }
    if (tailored_resume !== undefined) { updates.push('tailored_resume = ?'); params.push(tailored_resume); }
    if (cover_letter !== undefined) { updates.push('cover_letter = ?'); params.push(cover_letter); }
    if (notes !== undefined) { updates.push('notes = ?'); params.push(notes); }
    updates.push('updated_at = CURRENT_TIMESTAMP');

    if (status === 'applied') {
      updates.push('applied_at = CURRENT_TIMESTAMP');
    }

    params.push(req.params.id);
    db.prepare(`UPDATE applications SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const app = db.prepare(`
      SELECT a.*, j.title, j.company, j.location, j.salary_range, j.description,
             j.requirements, j.source, j.source_url
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
      WHERE a.id = ?
    `).get(req.params.id);
    
    res.json(app);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark as applied
router.post('/:id/apply', (req, res) => {
  try {
    db.prepare(`
      UPDATE applications SET status = 'applied', applied_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.params.id);

    const app = db.prepare(`
      SELECT a.*, j.title, j.company, j.location, j.salary_range, j.description,
             j.requirements, j.source, j.source_url
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
      WHERE a.id = ?
    `).get(req.params.id);
    
    res.json(app);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete application
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM applications WHERE id = ?').run(req.params.id);
    res.json({ message: 'Application deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update daily goal
router.put('/goals/daily', (req, res) => {
  try {
    const { target } = req.body;
    const today = new Date().toISOString().split('T')[0];
    db.prepare('INSERT OR REPLACE INTO daily_goals (date, target) VALUES (?, ?)').run(today, target);
    res.json({ date: today, target });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
