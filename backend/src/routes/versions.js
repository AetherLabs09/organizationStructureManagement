const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
    try {
        const versions = db.prepare('SELECT id, version_name, version_date, description, created_at FROM org_versions ORDER BY version_date DESC').all();
        res.json(versions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', (req, res) => {
    try {
        const version = db.prepare('SELECT * FROM org_versions WHERE id = ?').get(req.params.id);
        if (!version) {
            return res.status(404).json({ error: 'Version not found' });
        }
        
        let snapshot;
        try {
            snapshot = JSON.parse(version.snapshot);
        } catch (e) {
            snapshot = {};
        }
        
        res.json({
            ...version,
            snapshot
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', (req, res) => {
    try {
        const { version_name, description } = req.body;
        const id = uuidv4();
        const version_date = new Date().toISOString().split('T')[0];
        
        const snapshot = {
            organizations: db.prepare('SELECT * FROM organizations').all(),
            departments: db.prepare('SELECT * FROM departments').all(),
            positions: db.prepare('SELECT * FROM positions').all(),
            employees: db.prepare('SELECT * FROM employees').all(),
            timestamp: new Date().toISOString()
        };
        
        const stmt = db.prepare(`
            INSERT INTO org_versions (id, version_name, version_date, description, snapshot)
            VALUES (?, ?, ?, ?, ?)
        `);
        stmt.run(id, version_name, version_date, description || null, JSON.stringify(snapshot));
        
        const version = db.prepare('SELECT id, version_name, version_date, description, created_at FROM org_versions WHERE id = ?').get(id);
        res.status(201).json(version);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/compare/:id1/:id2', (req, res) => {
    try {
        const v1 = db.prepare('SELECT * FROM org_versions WHERE id = ?').get(req.params.id1);
        const v2 = db.prepare('SELECT * FROM org_versions WHERE id = ?').get(req.params.id2);
        
        if (!v1 || !v2) {
            return res.status(404).json({ error: 'One or both versions not found' });
        }
        
        let snapshot1, snapshot2;
        try {
            snapshot1 = JSON.parse(v1.snapshot);
            snapshot2 = JSON.parse(v2.snapshot);
        } catch (e) {
            return res.status(500).json({ error: 'Failed to parse version snapshots' });
        }
        
        const compareArrays = (arr1, arr2, key = 'id') => {
            const ids1 = new Set(arr1.map(item => item[key]));
            const ids2 = new Set(arr2.map(item => item[key]));
            
            const added = arr2.filter(item => !ids1.has(item[key]));
            const removed = arr1.filter(item => !ids2.has(item[key]));
            const unchanged = arr2.filter(item => ids1.has(item[key]));
            
            return { added, removed, unchanged };
        };
        
        const diff = {
            version1: { id: v1.id, name: v1.version_name, date: v1.version_date },
            version2: { id: v2.id, name: v2.version_name, date: v2.version_date },
            organizations: compareArrays(snapshot1.organizations || [], snapshot2.organizations || []),
            departments: compareArrays(snapshot1.departments || [], snapshot2.departments || []),
            positions: compareArrays(snapshot1.positions || [], snapshot2.positions || []),
            employees: compareArrays(snapshot1.employees || [], snapshot2.employees || [])
        };
        
        res.json(diff);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', (req, res) => {
    try {
        db.prepare('DELETE FROM org_versions WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
