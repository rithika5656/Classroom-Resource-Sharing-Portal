const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

// Database file path
const DB_PATH = 'resources.db';
let db;

// Initialize Database
async function initDatabase() {
    const SQL = await initSqlJs();
    
    // Load existing database or create new one
    if (fs.existsSync(DB_PATH)) {
        const fileBuffer = fs.readFileSync(DB_PATH);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

    // Create tables
    db.run(`
        CREATE TABLE IF NOT EXISTS subjects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS resources (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            filename TEXT NOT NULL,
            original_name TEXT NOT NULL,
            subject_id INTEGER NOT NULL,
            uploaded_by TEXT,
            file_size INTEGER,
            download_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (subject_id) REFERENCES subjects(id)
        )
    `);

    // Insert default subjects if empty
    const result = db.exec('SELECT COUNT(*) as count FROM subjects');
    const count = result.length > 0 ? result[0].values[0][0] : 0;
    
    if (count === 0) {
        const defaultSubjects = [
            ['Mathematics', 'Algebra, Calculus, Statistics and more'],
            ['Physics', 'Mechanics, Thermodynamics, Optics and more'],
            ['Chemistry', 'Organic, Inorganic, Physical Chemistry'],
            ['Computer Science', 'Programming, Data Structures, Algorithms'],
            ['English', 'Literature, Grammar, Writing Skills'],
            ['Biology', 'Botany, Zoology, Microbiology']
        ];
        defaultSubjects.forEach(([name, desc]) => {
            db.run('INSERT INTO subjects (name, description) VALUES (?, ?)', [name, desc]);
        });
    }
    
    saveDatabase();
}

// Save database to file
function saveDatabase() {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
}

// Helper function to convert query results to array of objects
function queryAll(sql, params = []) {
    const stmt = db.prepare(sql);
    if (params.length > 0) {
        stmt.bind(params);
    }
    const results = [];
    while (stmt.step()) {
        const row = stmt.getAsObject();
        results.push(row);
    }
    stmt.free();
    return results;
}

function queryOne(sql, params = []) {
    const results = queryAll(sql, params);
    return results.length > 0 ? results[0] : null;
}

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.txt', '.xlsx', '.xls', '.jpg', '.jpeg', '.png'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, TXT, XLSX, XLS, JPG, PNG'));
        }
    }
});

// API Routes

// Get all subjects
app.get('/api/subjects', (req, res) => {
    try {
        const subjects = queryAll(`
            SELECT s.*, COUNT(r.id) as resource_count 
            FROM subjects s 
            LEFT JOIN resources r ON s.id = r.subject_id 
            GROUP BY s.id
            ORDER BY s.name
        `);
        res.json(subjects);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add new subject
app.post('/api/subjects', (req, res) => {
    try {
        const { name, description } = req.body;
        db.run('INSERT INTO subjects (name, description) VALUES (?, ?)', [name, description]);
        saveDatabase();
        const result = db.exec('SELECT last_insert_rowid() as id');
        const id = result[0].values[0][0];
        res.json({ id, name, description });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get resources by subject
app.get('/api/resources/:subjectId', (req, res) => {
    try {
        const resources = queryAll(`
            SELECT r.*, s.name as subject_name 
            FROM resources r 
            JOIN subjects s ON r.subject_id = s.id 
            WHERE r.subject_id = ?
            ORDER BY r.created_at DESC
        `, [parseInt(req.params.subjectId)]);
        res.json(resources);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all resources
app.get('/api/resources', (req, res) => {
    try {
        const resources = queryAll(`
            SELECT r.*, s.name as subject_name 
            FROM resources r 
            JOIN subjects s ON r.subject_id = s.id 
            ORDER BY r.created_at DESC
        `);
        res.json(resources);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Search resources
app.get('/api/search', (req, res) => {
    try {
        const { q } = req.query;
        const searchTerm = `%${q}%`;
        const resources = queryAll(`
            SELECT r.*, s.name as subject_name 
            FROM resources r 
            JOIN subjects s ON r.subject_id = s.id 
            WHERE r.title LIKE ? OR r.description LIKE ? OR s.name LIKE ?
            ORDER BY r.created_at DESC
        `, [searchTerm, searchTerm, searchTerm]);
        res.json(resources);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Upload resource
app.post('/api/upload', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const { title, description, subject_id, uploaded_by } = req.body;
        
        db.run(`
            INSERT INTO resources (title, description, filename, original_name, subject_id, uploaded_by, file_size)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [title, description, req.file.filename, req.file.originalname, parseInt(subject_id), uploaded_by || 'Anonymous', req.file.size]);
        
        saveDatabase();
        const result = db.exec('SELECT last_insert_rowid() as id');
        const id = result[0].values[0][0];

        res.json({
            id,
            message: 'File uploaded successfully',
            filename: req.file.filename
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Download resource
app.get('/api/download/:id', (req, res) => {
    try {
        const resource = queryOne('SELECT * FROM resources WHERE id = ?', [parseInt(req.params.id)]);
        
        if (!resource) {
            return res.status(404).json({ error: 'Resource not found' });
        }

        // Increment download count
        db.run('UPDATE resources SET download_count = download_count + 1 WHERE id = ?', [parseInt(req.params.id)]);
        saveDatabase();

        const filePath = path.join(__dirname, 'uploads', resource.filename);
        res.download(filePath, resource.original_name);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete resource
app.delete('/api/resources/:id', (req, res) => {
    try {
        const resource = queryOne('SELECT * FROM resources WHERE id = ?', [parseInt(req.params.id)]);
        
        if (!resource) {
            return res.status(404).json({ error: 'Resource not found' });
        }

        // Delete file from filesystem
        const filePath = path.join(__dirname, 'uploads', resource.filename);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        // Delete from database
        db.run('DELETE FROM resources WHERE id = ?', [parseInt(req.params.id)]);
        saveDatabase();

        res.json({ message: 'Resource deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Start server
async function startServer() {
    await initDatabase();
    app.listen(PORT, () => {
        console.log(`🎓 Classroom Resource Sharing Portal running at http://localhost:${PORT}`);
    });
}

startServer();
