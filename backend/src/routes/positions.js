const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
    try {
        const { org_id, department_id, is_standard, status } = req.query;
        let sql = 'SELECT * FROM positions WHERE 1=1';
        const params = [];
        
        if (org_id) {
            sql += ' AND org_id = ?';
            params.push(org_id);
        }
        if (department_id) {
            sql += ' AND department_id = ?';
            params.push(department_id);
        }
        if (is_standard !== undefined) {
            sql += ' AND is_standard = ?';
            params.push(is_standard === 'true' ? 1 : 0);
        }
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        sql += ' ORDER BY created_at';
        
        const positions = db.prepare(sql).all(...params);
        res.json(positions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/standard', (req, res) => {
    try {
        const positions = db.prepare('SELECT * FROM positions WHERE is_standard = 1 AND status = ?').all('active');
        res.json(positions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', (req, res) => {
    try {
        const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(req.params.id);
        if (!position) {
            return res.status(404).json({ error: 'Position not found' });
        }
        res.json(position);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', (req, res) => {
    try {
        const { name, code, org_id, department_id, level, sequence, is_standard } = req.body;
        const id = uuidv4();
        
        const stmt = db.prepare(`
            INSERT INTO positions (id, name, code, org_id, department_id, level, sequence, is_standard)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run(id, name, code, org_id || null, department_id || null, level || 1, sequence || null, is_standard ? 1 : 0);
        
        const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(id);
        res.status(201).json(position);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT') {
            res.status(400).json({ error: 'Position code already exists' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

router.post('/batch-distribute', (req, res) => {
    try {
        const { position_ids, target_org_ids } = req.body;
        
        const distribute = db.transaction(() => {
            const results = [];
            for (const posId of position_ids) {
                const sourcePos = db.prepare('SELECT * FROM positions WHERE id = ?').get(posId);
                if (!sourcePos || !sourcePos.is_standard) continue;
                
                for (const orgId of target_org_ids) {
                    const existing = db.prepare('SELECT id FROM positions WHERE code = ? AND org_id = ?').get(sourcePos.code, orgId);
                    if (existing) continue;
                    
                    const id = uuidv4();
                    db.prepare(`
                        INSERT INTO positions (id, name, code, org_id, level, sequence, is_standard)
                        VALUES (?, ?, ?, ?, ?, ?, 0)
                    `).run(id, sourcePos.name, sourcePos.code, orgId, sourcePos.level, sourcePos.sequence);
                    
                    results.push({ id, name: sourcePos.name, org_id: orgId });
                }
            }
            return results;
        });
        
        const results = distribute();
        res.status(201).json({ distributed: results.length, positions: results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id', (req, res) => {
    try {
        const { name, code, level, sequence, status } = req.body;
        const id = req.params.id;
        
        const stmt = db.prepare(`
            UPDATE positions 
            SET name = COALESCE(?, name),
                code = COALESCE(?, code),
                level = COALESCE(?, level),
                sequence = COALESCE(?, sequence),
                status = COALESCE(?, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `);
        stmt.run(name, code, level, sequence, status, id);
        
        const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(id);
        res.json(position);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', (req, res) => {
    try {
        const employees = db.prepare('SELECT id FROM employees WHERE position_id = ?').all(req.params.id);
        if (employees.length > 0) {
            return res.status(400).json({ error: 'Cannot delete position with employees' });
        }
        
        db.prepare('DELETE FROM positions WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
