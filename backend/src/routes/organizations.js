const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
    try {
        const { status, type } = req.query;
        let sql = 'SELECT * FROM organizations WHERE 1=1';
        const params = [];
        
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        if (type) {
            sql += ' AND type = ?';
            params.push(type);
        }
        sql += ' ORDER BY level, created_at';
        
        const orgs = db.prepare(sql).all(...params);
        res.json(orgs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/tree', (req, res) => {
    try {
        const orgs = db.prepare('SELECT * FROM organizations ORDER BY level, created_at').all();
        
        const buildTree = (items, parentId = null) => {
            return items
                .filter(item => item.parent_id === parentId)
                .map(item => ({
                    ...item,
                    children: buildTree(items, item.id)
                }));
        };
        
        const tree = buildTree(orgs);
        res.json(tree);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', (req, res) => {
    try {
        const org = db.prepare('SELECT * FROM organizations WHERE id = ?').get(req.params.id);
        if (!org) {
            return res.status(404).json({ error: 'Organization not found' });
        }
        res.json(org);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', (req, res) => {
    try {
        const { name, code, type, parent_id, region } = req.body;
        const id = uuidv4();
        
        let level = 1;
        if (parent_id) {
            const parent = db.prepare('SELECT level FROM organizations WHERE id = ?').get(parent_id);
            if (parent) {
                level = parent.level + 1;
            }
        }
        
        const stmt = db.prepare(`
            INSERT INTO organizations (id, name, code, type, parent_id, level, region)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run(id, name, code, type, parent_id || null, level, region || null);
        
        const org = db.prepare('SELECT * FROM organizations WHERE id = ?').get(id);
        res.status(201).json(org);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT') {
            res.status(400).json({ error: 'Organization code already exists' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

router.put('/:id', (req, res) => {
    try {
        const { name, code, type, parent_id, region, status } = req.body;
        const id = req.params.id;
        
        let level = 1;
        if (parent_id) {
            const parent = db.prepare('SELECT level FROM organizations WHERE id = ?').get(parent_id);
            if (parent) {
                level = parent.level + 1;
            }
        }
        
        const stmt = db.prepare(`
            UPDATE organizations 
            SET name = COALESCE(?, name),
                code = COALESCE(?, code),
                type = COALESCE(?, type),
                parent_id = COALESCE(?, parent_id),
                level = ?,
                region = COALESCE(?, region),
                status = COALESCE(?, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `);
        stmt.run(name, code, type, parent_id, level, region, status, id);
        
        const org = db.prepare('SELECT * FROM organizations WHERE id = ?').get(id);
        res.json(org);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', (req, res) => {
    try {
        const children = db.prepare('SELECT id FROM organizations WHERE parent_id = ?').all(req.params.id);
        if (children.length > 0) {
            return res.status(400).json({ error: 'Cannot delete organization with children' });
        }
        
        db.prepare('DELETE FROM organizations WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
