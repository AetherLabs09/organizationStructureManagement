const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./database');
const orgRoutes = require('./routes/organizations');
const deptRoutes = require('./routes/departments');
const posRoutes = require('./routes/positions');
const empRoutes = require('./routes/employees');
const transferRoutes = require('./routes/transfers');
const versionRoutes = require('./routes/versions');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.use(cors());
app.use(express.json());

initDatabase();

app.use('/api/organizations', orgRoutes);
app.use('/api/departments', deptRoutes);
app.use('/api/positions', posRoutes);
app.use('/api/employees', empRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/versions', versionRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

if (NODE_ENV === 'production') {
    const frontendPath = path.join(__dirname, '../../frontend/dist');
    app.use(express.static(frontendPath));
    app.get('*', (req, res) => {
        res.sendFile(path.join(frontendPath, 'index.html'));
    });
}

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
