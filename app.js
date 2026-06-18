// app.js
// DELIBERATELY VULNERABLE APPLICATION — FOR SECURITY TESTING ONLY

const express = require('express');
const serialize = require('serialize-javascript');
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Root route — health check endpoint
app.get('/', (req, res) => {
    res.send('<h1>Vulnerable Demo App</h1><p>Endpoints: /user?id=1 | /search?q=test | /file?name=test</p>');
});

// VULNERABILITY 1: Hardcoded credentials (SAST will catch this)
const DB_PASSWORD = "admin123";
const AWS_SECRET_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY";
const API_TOKEN = "ghp_faketoken1234567890abcdefghijklmno";

// VULNERABILITY 2: SQL Injection via string concatenation
app.get('/user', (req, res) => {
    const userId = req.query.id;
    // This is intentionally insecure — never do this in real code
    const query = "SELECT * FROM users WHERE id = " + userId;
    res.send("Executing query: " + query);
});

// VULNERABILITY 3: Reflected XSS — user input echoed directly into response
app.get('/search', (req, res) => {
    const searchTerm = req.query.q;
    // Insecure: directly echoing unsanitized user input
    res.send("<h1>Results for: " + searchTerm + "</h1>");
});

// VULNERABILITY 4: Path Traversal — reading arbitrary files
const fs = require('fs');
app.get('/file', (req, res) => {
    const filename = req.query.name;
    // Insecure: no path sanitization
    const content = fs.readFileSync('/tmp/' + filename);
    res.send(content);
});

// VULNERABILITY 5: Insecure deserialization
app.post('/data', (req, res) => {
    const data = eval(req.body.input); // eval is dangerous — never use this
    res.json({ result: data });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log("Vulnerable app running on port " + PORT);
});
