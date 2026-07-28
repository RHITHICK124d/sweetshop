const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const multer = require('multer');
const path = require('path');
const mysql = require('mysql2');

const app = express();

const PORT = process.env.PORT || 3000;

const db = mysql.createPool({
    uri: 'mysql://ulcrkclsjnwefdx6:xDd6Qi41rcgkaf00JCXO@bep61l9gjrschc9drmsh-mysql.services.clever-cloud.com:3306/bep61l9gjrschc9drmsh',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.getConnection((err, connection) => {
    if (err) {
        console.error(' Database Connection Failed:', err.message);
    } else {
        console.log(' Connected to Clever Cloud Database!');
        connection.release();
    }
});

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static('public'));


app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
     
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });


app.get('/api/products', (req, res) => {
    const sql = "SELECT * FROM products ORDER BY id DESC";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

app.post('/api/products', upload.single('image'), (req, res) => {
    const { name, price, category, unit, gst } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : 'https://via.placeholder.com/150';

    const sql = "INSERT INTO products (name, price, category, unit, gst, image) VALUES (?, ?, ?, ?, ?, ?)";
    db.query(sql, [name, price, category, unit, gst, image], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Product added", id: result.insertId });
    });
});

app.put('/api/products/:id', upload.single('image'), (req, res) => {
    const id = req.params.id;
    const { name, price, category, unit, gst } = req.body;
    
    let sql = "";
    let params = [];

    if (req.file) {
        sql = "UPDATE products SET name=?, price=?, category=?, unit=?, gst=?, image=? WHERE id=?";
        params = [name, price, category, unit, gst, `/uploads/${req.file.filename}`, id];
    } else {
        // Update keeps old image
        sql = "UPDATE products SET name=?, price=?, category=?, unit=?, gst=? WHERE id=?";
        params = [name, price, category, unit, gst, id];
    }

    db.query(sql, params, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Updated successfully" });
    });
});

app.delete('/api/products/:id', (req, res) => {
    const id = req.params.id;
    const sql = "DELETE FROM products WHERE id=?";
    db.query(sql, [id], (err, result) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Deleted successfully" });
    });
});

app.listen(PORT, () => {
    console.log(`✅ Server running at http://localhost:${PORT}`);
});
