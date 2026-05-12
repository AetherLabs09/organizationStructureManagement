const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
    try {
        const { org_id, department_id, position_id, status } = req.query;
        let sql = `
            SELECT e.*, 
                   o.name as org_name, 
                   d.name as department_name, 
                   p.name as position_name
            FROM employees e
            LEFT JOIN organizations o ON e.org_id = o.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN positions p ON e.position_id = p.id
            WHERE 1=1
        `;
        const params = [];
        
        if (org_id) {
            sql += ' AND e.org_id = ?';
            params.push(org_id);
        }
        if (department_id) {
            sql += ' AND e.department_id = ?';
            params.push(department_id);
        }
        if (position_id) {
            sql += ' AND e.position_id = ?';
            params.push(position_id);
        }
        if (status) {
            sql += ' AND e.status = ?';
            params.push(status);
        }
        sql += ' ORDER BY e.created_at';
        
        const employees = db.prepare(sql).all(...params);
        res.json(employees);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', (req, res) => {
    try {
        const employee = db.prepare(`
            SELECT e.*, 
                   o.name as org_name, 
                   d.name as department_name, 
                   p.name as position_name
            FROM employees e
            LEFT JOIN organizations o ON e.org_id = o.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN positions p ON e.position_id = p.id
            WHERE e.id = ?
        `).get(req.params.id);
        
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }
        res.json(employee);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', (req, res) => {
    try {
        const { name, employee_no, org_id, department_id, position_id, join_date } = req.body;
        const id = uuidv4();
        
        const stmt = db.prepare(`
            INSERT INTO employees (id, name, employee_no, org_id, department_id, position_id, join_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run(id, name, employee_no, org_id, department_id || null, position_id || null, join_date || null);
        
        const employee = db.prepare(`
            SELECT e.*, 
                   o.name as org_name, 
                   d.name as department_name, 
                   p.name as position_name
            FROM employees e
            LEFT JOIN organizations o ON e.org_id = o.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN positions p ON e.position_id = p.id
            WHERE e.id = ?
        `).get(id);
        res.status(201).json(employee);
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT') {
            res.status(400).json({ error: 'Employee number already exists' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

router.put('/:id', (req, res) => {
    try {
        const { name, org_id, department_id, position_id, status } = req.body;
        const id = req.params.id;
        
        const stmt = db.prepare(`
            UPDATE employees 
            SET name = COALESCE(?, name),
                org_id = COALESCE(?, org_id),
                department_id = COALESCE(?, department_id),
                position_id = COALESCE(?, position_id),
                status = COALESCE(?, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `);
        stmt.run(name, org_id, department_id, position_id, status, id);
        
        const employee = db.prepare(`
            SELECT e.*, 
                   o.name as org_name, 
                   d.name as department_name, 
                   p.name as position_name
            FROM employees e
            LEFT JOIN organizations o ON e.org_id = o.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN positions p ON e.position_id = p.id
            WHERE e.id = ?
        `).get(id);
        res.json(employee);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:id', (req, res) => {
    try {
        db.prepare('DELETE FROM employees WHERE id = ?').run(req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
