const express = require("express");
const router = express.Router();
const fs = require("fs");
const generator = require("../services/timetableGenerator");
const generateTimetable = require('../services/timetableGenerator');
const db = require('../config/db');

router.post('/save', (req, res) => {

  if (!req.session.user) {
    return res.send("Please login first ❌");
  }

  const timetable = req.body;
  const userId = req.session.user.id;

  // 🔥 STEP 1: DELETE OLD DATA
  db.query("DELETE FROM timetable WHERE created_by=?", [userId], (err) => {

    if (err) {
      console.error(err);
      return res.send("Error deleting old timetable ❌");
    }

    let queries = [];

    // 🔥 STEP 2: INSERT NEW DATA
    for (let day in timetable) {

      timetable[day].forEach((subject, index) => {

        // ✅ FIX: empty slots also save
        if (!subject) subject = "Free";

        let q = new Promise((resolve, reject) => {
          

          let type = subject.includes("(LAB)")
  ? "lab"
  : "theory";

let cleanSubject = subject.replace("(LAB)", "");

db.query(
  `SELECT id FROM subjects 
   WHERE subject_name=? 
   AND type=?`,
  [cleanSubject, type],
            (err, result) => {

              if (err) return reject(err);

              let subject_id = result.length > 0 ? result[0].id : null;

              db.query(`
                INSERT INTO timetable (day, period, subject_id, created_by)
                VALUES (?, ?, ?, ?)
              `, [day, index + 1, subject_id, userId], (err2) => {

                if (err2) return reject(err2);

                resolve();
              });

            }
          );

        });

        queries.push(q);
      });

    }

    // 🔥 STEP 3: WAIT FOR ALL INSERTS
    Promise.all(queries)
      .then(() => {
        res.send("Saved successfully ✅");
      })
      .catch(err => {
        console.error(err);
        res.send("Error saving timetable ❌");
      });

  });

});
router.get('/my', (req, res) => {

  if (!req.session.user) {
    return res.send("Please login ❌");
  }

 db.query(`
  SELECT 
    t.day,
    t.period,
    s.subject_name,
    s.type,
    s.faculty
  FROM timetable t
  LEFT JOIN subjects s ON t.subject_id = s.id
  WHERE t.created_by=?
`,
  [req.session.user.id],
  (err, data) => {
    res.json(data);
  });

});


router.post('/generate', (req, res) => {

  try {
    const generateTimetable = require('../services/timetableGenerator');

    const timetable = generateTimetable(req.body); // timetable

    // ✅ ADD THIS PART
    let subjectFacultyMap = {};

    req.body.subjects.forEach(s => {
      subjectFacultyMap[`${s.name}_${s.type}`] = s.faculty;
    });

    // ✅ SEND BOTH
    res.json({
      timetable,
      subjectFacultyMap
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }

});
module.exports = router;