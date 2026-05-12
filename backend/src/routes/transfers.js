const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { v4: uuidv4 } = require('uuid');

router.get('/', (req, res) => {
    try {
        const { employee_id, status } = req.query;
        let sql = `
            SELECT t.*,
                   e.name as employee_name, e.employee_no,
                   fo.name as from_org_name,
                   to_org.name as to_org_name,
                   fd.name as from_department_name,
                   td.name as to_department_name,
                   fp.name as from_position_name,
                   tp.name as to_position_name
            FROM transfers t
            LEFT JOIN employees e ON t.employee_id = e.id
            LEFT JOIN organizations fo ON t.from_org_id = fo.id
            LEFT JOIN organizations to_org ON t.to_org_id = to_org.id
            LEFT JOIN departments fd ON t.from_department_id = fd.id
            LEFT JOIN departments td ON t.to_department_id = td.id
            LEFT JOIN positions fp ON t.from_position_id = fp.id
            LEFT JOIN positions tp ON t.to_position_id = tp.id
            WHERE 1=1
        `;
        const params = [];
        
        if (employee_id) {
            sql += ' AND t.employee_id = ?';
            params.push(employee_id);
        }
        if (status) {
            sql += ' AND t.status = ?';
            params.push(status);
        }
        sql += ' ORDER BY t.created_at DESC';
        
        const transfers = db.prepare(sql).all(...params);
        res.json(transfers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:id', (req, res) => {
    try {
        const transfer = db.prepare(`
            SELECT t.*,
                   e.name as employee_name, e.employee_no,
                   fo.name as from_org_name,
                   to_org.name as to_org_name,
                   fd.name as from_department_name,
                   td.name as to_department_name,
                   fp.name as from_position_name,
                   tp.name as to_position_name
            FROM transfers t
            LEFT JOIN employees e ON t.employee_id = e.id
            LEFT JOIN organizations fo ON t.from_org_id = fo.id
            LEFT JOIN organizations to_org ON t.to_org_id = to_org.id
            LEFT JOIN departments fd ON t.from_department_id = fd.id
            LEFT JOIN departments td ON t.to_department_id = td.id
            LEFT JOIN positions fp ON t.from_position_id = fp.id
            LEFT JOIN positions tp ON t.to_position_id = tp.id
            WHERE t.id = ?
        `).get(req.params.id);
        
        if (!transfer) {
            return res.status(404).json({ error: 'Transfer not found' });
        }
        res.json(transfer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', (req, res) => {
    try {
        const { employee_id, to_org_id, to_department_id, to_position_id, transfer_type, reason } = req.body;
        
        const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(employee_id);
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }
        
        const id = uuidv4();
        
        const stmt = db.prepare(`
            INSERT INTO transfers (
                id, employee_id, 
                from_org_id, to_org_id,
                from_department_id, to_department_id,
                from_position_id, to_position_id,
                transfer_type, reason
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run(
            id, employee_id,
            employee.org_id, to_org_id,
            employee.department_id, to_department_id || null,
            employee.position_id, to_position_id || null,
            transfer_type, reason || null
        );
        
        const transfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(id);
        res.status(201).json(transfer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id/approve', (req, res) => {
    try {
        const { approver } = req.body;
        const id = req.params.id;
        
        const transfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(id);
        if (!transfer) {
            return res.status(404).json({ error: 'Transfer not found' });
        }
        
        if (transfer.status !== 'pending') {
            return res.status(400).json({ error: 'Transfer already processed' });
        }
        
        const approveTransfer = db.transaction(() => {
            db.prepare(`
                UPDATE transfers 
                SET status = 'approved', 
                    approve_date = CURRENT_TIMESTAMP,
                    approver = ?
                WHERE id = ?
            `).run(approver || 'system', id);
            
            const updateFields = [];
            const updateValues = [];
            
            if (transfer.to_org_id) {
                updateFields.push('org_id = ?');
                updateValues.push(transfer.to_org_id);
            }
            if (transfer.to_department_id) {
                updateFields.push('department_id = ?');
                updateValues.push(transfer.to_department_id);
            }
            if (transfer.to_position_id) {
                updateFields.push('position_id = ?');
                updateValues.push(transfer.to_position_id);
            }
            
            if (updateFields.length > 0) {
                updateValues.push(transfer.employee_id);
                db.prepare(`UPDATE employees SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...updateValues);
            }
        });
        
        approveTransfer();
        
        const updatedTransfer = db.prepare(`
            SELECT t.*,
                   e.name as employee_name, e.employee_no,
                   fo.name as from_org_name,
                   to_org.name as to_org_name,
                   fd.name as from_department_name,
                   td.name as to_department_name,
                   fp.name as from_position_name,
                   tp.name as to_position_name
            FROM transfers t
            LEFT JOIN employees e ON t.employee_id = e.id
            LEFT JOIN organizations fo ON t.from_org_id = fo.id
            LEFT JOIN organizations to_org ON t.to_org_id = to_org.id
            LEFT JOIN departments fd ON t.from_department_id = fd.id
            LEFT JOIN departments td ON t.to_department_id = td.id
            LEFT JOIN positions fp ON t.from_position_id = fp.id
            LEFT JOIN positions tp ON t.to_position_id = tp.id
            WHERE t.id = ?
        `).get(id);
        
        res.json(updatedTransfer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.put('/:id/reject', (req, res) => {
    try {
        const { approver } = req.body;
        const id = req.params.id;
        
        const transfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(id);
        if (!transfer) {
            return res.status(404).json({ error: 'Transfer not found' });
        }
        
        if (transfer.status !== 'pending') {
            return res.status(400).json({ error: 'Transfer already processed' });
        }
        
        db.prepare(`
            UPDATE transfers 
            SET status = 'rejected', 
                approve_date = CURRENT_TIMESTAMP,
                approver = ?
            WHERE id = ?
        `).run(approver || 'system', id);
        
        const updatedTransfer = db.prepare('SELECT * FROM transfers WHERE id = ?').get(id);
        res.json(updatedTransfer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
