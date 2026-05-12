const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
    try {
        const { org_id, status } = req.query;
        let sql = 'SELECT * FROM departments WHERE 1=1';
        const params = [];
        
        if (org_id) {
            sql += ' AND org_id = ?';
            params.push(org_id);
        }
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        sql += ' ORDER BY level, created_at';
        
        const depts = db.prepare(sql).all(...params);
        res.json(depts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/tree/:org_id', (req, res) => {
    try {
        const depts = db.prepare('SELECT * FROM departments WHERE org_id = ? ORDER BY level, created_at').all(req.params.org_id);
        
        const buildTree = (items, parentId = null) => {
            return items
                .filter(item => item.parent_id === parentId)
                .map(item => ({
                    ...item,
                    children: buildTree(items, item.id)
                }));
        };
        
        const tree = buildTree(depts);
        res.json(tree);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', (req, res) => {
    try {
        const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
        if (!dept) {
            return res.status(404).json({ error: 'Department not found' });
        }
        res.json(dept);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', (req, res) => {
    try {
        const { name, code, org_id, parent_id, business_line } = req.body;
        const id = uuidv4();
        
        let level = 1;
        if (parent_id) {
            const parent = db.prepare('SELECT level FROM departments WHERE id = ?').get(parent_id);
            if (parent) {
                level = parent.level + 1;
            }
        }
        
        const stmt = db.prepare(`
            INSERT INTO departments (id, name, code, org_id, parent_id, level, business_line)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run(id, name, code, org_id, parent_id || null, level, business_line || null);
        
        const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
        res.status(201).json(dept);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT') {
            res.status(400).json({ error: 'Department code already exists in this organization' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

router.put('/:id', (req, res) => {
    try {
        const { name, code, parent_id, business_line, status } = req.body;
        const id = req.params.id;
        
        let level = 1;
        if (parent_id) {
            const parent = db.prepare('SELECT level FROM departments WHERE id = ?').get(parent_id);
            if (parent) {
                level = parent.level + 1;
            }
        }
        
        const stmt = db.prepare(`
            UPDATE departments 
            SET name = COALESCE(?, name),
                code = COALESCE(?, code),
                parent_id = COALESCE(?, parent_id),
                level = ?,
                business_line = COALESCE(?, business_line),
                status = COALESCE(?, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `);
        stmt.run(name, code, parent_id, level, business_line, status, id);
        
        const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(id);
        res.json(dept);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', (req, res) => {
    try {
        const children = db.prepare('SELECT id FROM departments WHERE parent_id = ?').all(req.params.id);
        if (children.length > 0) {
            return res.status(400).json({ error: 'Cannot delete department with children' });
        }
        
        const employees = db.prepare('SELECT id FROM employees WHERE department_id = ?').all(req.params.id);
        if (employees.length > 0) {
            return res.status(400).json({ error: 'Cannot delete department with employees' });
        }
        
        db.prepare('DELETE FROM departments WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
