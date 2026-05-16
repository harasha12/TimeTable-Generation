const express = require("express");
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const db = require('../config/db');

const upload = multer({ dest: 'uploads/' });

// ✅ GET FACULTY FROM DB
router.get("/faculty", (req, res) => {
  db.query("SELECT * FROM faculty", (err, result) => {
    res.json(result);
  });
});

// ✅ GET SUBJECTS FROM DB
router.get("/subjects", (req, res) => {
  db.query("SELECT * FROM subjects", (err, result) => {
    res.json(result);
  });
});

// ✅ EXCEL UPLOAD (ONLY ONCE)
router.post('/upload-faculty', upload.single('file'), (req, res) => {

  const workbook = xlsx.readFile(req.file.path);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = xlsx.utils.sheet_to_json(sheet);

  data.forEach(row => {
    db.query(
      "INSERT IGNORE INTO faculty (faculty_uid, name, password) VALUES (?, ?, ?)",
      [row.faculty_uid, row.name, "123"]
    );
  });

  res.send("Faculty Uploaded ✅");
});

// ✅ LOGIN
router.post('/login', (req, res) => {
  const { uid, password } = req.body;

  db.query(
    "SELECT * FROM faculty WHERE faculty_uid=? AND password=?",
    [uid, password],
    (err, result) => {

      if (result.length > 0) {
        req.session.user = result[0];
       res.redirect('/index.html');
      } else {
        res.send("Invalid Login");
      }

    }
  );
});
router.post('/admin-login', (req, res) => {
  const { username, password } = req.body;

  // simple static admin (later DB lo pettachu)
  if (username === "admin" && password === "admin123") {
    req.session.admin = true;
    res.redirect('/admin-dashboard.html'); // admin page
  } else {
    res.send("Invalid Admin Login ❌");
  }
});
router.post('/upload-subjects', upload.single('file'), (req, res) => {

  const workbook = xlsx.readFile(req.file.path);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = xlsx.utils.sheet_to_json(sheet);

  data.forEach(row => {
    db.query(
      "INSERT IGNORE INTO subjects (subject_name) VALUES (?)",
      [row.subject_name]
    );
  });

  res.send("Subjects Uploaded ✅");
});
router.get('/me', (req, res) => {
  if (!req.session.user) {
    return res.json(null);
  }
  res.json(req.session.user);
});
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/home.html');
  });
});
module.exports = router;