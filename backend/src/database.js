const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../db/org_structure.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

const initDatabase = () => {
    db.exec(`
        CREATE TABLE IF NOT EXISTS organizations (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            code TEXT UNIQUE NOT NULL,
            type TEXT NOT NULL CHECK(type IN ('group', 'sub_group', 'branch_company', 'subsidiary', 'branch')),
            parent_id TEXT,
            level INTEGER NOT NULL DEFAULT 1,
            region TEXT,
            status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (parent_id) REFERENCES organizations(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS departments (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            code TEXT NOT NULL,
            org_id TEXT NOT NULL,
            parent_id TEXT,
            level INTEGER NOT NULL DEFAULT 1,
            business_line TEXT,
            status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
            FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL,
            UNIQUE(code, org_id)
        );

        CREATE TABLE IF NOT EXISTS positions (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            code TEXT NOT NULL,
            org_id TEXT,
            department_id TEXT,
            level INTEGER DEFAULT 1,
            sequence TEXT,
            is_standard INTEGER DEFAULT 0,
            status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
            FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS employees (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            employee_no TEXT UNIQUE NOT NULL,
            org_id TEXT NOT NULL,
            department_id TEXT,
            position_id TEXT,
            status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'transferred')),
            join_date DATE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
            FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
            FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS transfers (
            id TEXT PRIMARY KEY,
            employee_id TEXT NOT NULL,
            from_org_id TEXT,
            to_org_id TEXT NOT NULL,
            from_department_id TEXT,
            to_department_id TEXT,
            from_position_id TEXT,
            to_position_id TEXT,
            transfer_type TEXT NOT NULL CHECK(transfer_type IN ('org', 'department', 'position')),
            reason TEXT,
            status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
            apply_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            approve_date DATETIME,
            approver TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
            FOREIGN KEY (from_org_id) REFERENCES organizations(id) ON DELETE SET NULL,
            FOREIGN KEY (to_org_id) REFERENCES organizations(id) ON DELETE SET NULL,
            FOREIGN KEY (from_department_id) REFERENCES departments(id) ON DELETE SET NULL,
            FOREIGN KEY (to_department_id) REFERENCES departments(id) ON DELETE SET NULL,
            FOREIGN KEY (from_position_id) REFERENCES positions(id) ON DELETE SET NULL,
            FOREIGN KEY (to_position_id) REFERENCES positions(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS org_versions (
            id TEXT PRIMARY KEY,
            version_name TEXT NOT NULL,
            version_date DATE NOT NULL,
            description TEXT,
            snapshot TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_org_parent ON organizations(parent_id);
        CREATE INDEX IF NOT EXISTS idx_dept_org ON departments(org_id);
        CREATE INDEX IF NOT EXISTS idx_dept_parent ON departments(parent_id);
        CREATE INDEX IF NOT EXISTS idx_pos_org ON positions(org_id);
        CREATE INDEX IF NOT EXISTS idx_pos_dept ON positions(department_id);
        CREATE INDEX IF NOT EXISTS idx_emp_org ON employees(org_id);
        CREATE INDEX IF NOT EXISTS idx_emp_dept ON employees(department_id);
        CREATE INDEX IF NOT EXISTS idx_transfer_emp ON transfers(employee_id);
        CREATE INDEX IF NOT EXISTS idx_transfer_status ON transfers(status);
    `);
};

module.exports = { db, initDatabase };
