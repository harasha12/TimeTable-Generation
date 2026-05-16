let facultyList = [];
let subjectList = [];
let subjectFacultyMap = {};
let count = 0;
let timetableHistory = [];
let currentIndex = -1;
let inputData = {}; // store subjects here

// LOAD MASTER DATA
window.onload = async () => {
  const f = await fetch("/api/faculty");
  facultyList = await f.json();

  const s = await fetch("/api/subjects");
  subjectList = await s.json();
};
function shuffleArray(arr) {
  let array = [...arr];
  for (let i = array.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
// ADD SUBJECT ROW
function addSubject() {

  // 🔥 IMPORTANT FIX (ADD THIS)
  if (subjectList.length === 0 || facultyList.length === 0) {
    alert("Data loading... wait ⏳");
    return;
  }

  count++;

  let subjectOptions = subjectList.map(s => 
    `<option value="${s.subject_name}">${s.subject_name}</option>`
  ).join("");

  let facultyOptions = facultyList.map(f => 
    `<option value="${f.name}">${f.name}</option>`
  ).join("");

  const div = document.createElement("div");

  div.innerHTML = `
    <h4>Subject ${count}</h4>

    Subject:
    <select class="name">${subjectOptions}</select><br>

    Type:
    <select class="type">
      <option value="theory">Theory</option>
      <option value="lab">Lab</option>
    </select><br>

    Periods:
    <input type="number" class="periods"><br>

    Faculty:
    <select class="faculty">${facultyOptions}</select>
    <hr>
  `;

  document.getElementById("subjects").appendChild(div);
}

// GENERATE
async function generate() {
  console.log("Generate clicked 🔥");

  if (window.isGenerating) return;
  window.isGenerating = true;

  try {

    inputData = {
      branch: branch.value,
      year: year.value,
      section: section.value,
      semester: semester.value,
      academicYear: academicYear.value,
      subjects: []
    };

    document.querySelectorAll("#subjects > div").forEach(div => {
      inputData.subjects.push({
        name: div.querySelector(".name").value,
        type: div.querySelector(".type").value,
        periods: +div.querySelector(".periods").value,
        faculty: div.querySelector(".faculty").value
      });
    });

    if (inputData.subjects.length === 0) {
      alert("Please add subjects first ❌");
      return;
    }

    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...inputData,
        random: Math.random()
      })
    });

   let result;

try {
  result = await res.json();
} catch (e) {
  document.getElementById("statusText").innerText =
    "❌ Invalid server response";
  return;
} // ✅ FIX

    if (result.error) {
      document.getElementById("statusText").innerText =
        "❌ " + result.error;
      return;
    }

    timetableHistory = [result.timetable];
    currentIndex = 0;

    subjectFacultyMap = result.subjectFacultyMap;

    display(result.timetable); // ✅ FIX
    displayFaculty(result.subjectFacultyMap); // ✅ FIX

    document.getElementById("statusText").innerText =
      "✅ Generated successfully";

  } catch (err) {
    console.error(err);
    document.getElementById("statusText").innerText =
      "❌ Frontend error";
  }

  window.isGenerating = false;
}
function regenerate() {
  
  if (timetableHistory.length >= 2) {
  alert("You can regenerate only once!");
  return;
}

  if (timetableHistory.length === 0) {
    alert("Generate timetable first!");
    return;
  }

  let current = JSON.parse(JSON.stringify(timetableHistory[currentIndex]));

  let labBlocks = [];
  let theorySubjects = [];

  // 🔥 STEP 1: Separate labs & theory
  for (let day in current) {
    let row = current[day];
    let tempLab = [];

    for (let i = 0; i < row.length; i++) {
      if (row[i] && row[i].includes("(LAB)")) {
        tempLab.push(row[i]);
      } else {
        if (tempLab.length > 0) {
          labBlocks.push([...tempLab]); // store lab block
          tempLab = [];
        }
        if (row[i] && row[i] !== "Free") {
  theorySubjects.push(row[i]);
}
      }
    }

    if (tempLab.length > 0) {
      labBlocks.push([...tempLab]);
    }
  }

  // 🔥 STEP 2: Shuffle separately
  labBlocks = shuffleArray(labBlocks);
  theorySubjects = shuffleArray(theorySubjects);

  // 🔥 STEP 3: Rebuild timetable
  let newTable = {};
  let tIndex = 0;
  let lIndex = 0;

  for (let day in current) {
    newTable[day] = [];

    for (let i = 0; i < current[day].length; i++) {

      // place lab block if space allows
      if (lIndex < labBlocks.length) {
  let block = labBlocks[lIndex];
  let size = block.length;

  // ✅ allowed positions
  let allowedStarts = [];

  if (size === 3) {
    allowedStarts = [1, 4]; // P2 or P5
  } else if (size === 2) {
    allowedStarts = [1, 2, 4, 5];
  }

  // ✅ only place in correct slots
  if (allowedStarts.includes(i)) {

    if (i + size <= current[day].length) {
      newTable[day].push(...block);
      i += size - 1;
      lIndex++;
      continue;
    }
  }
}

      // else theory
      if (tIndex < theorySubjects.length) {
        newTable[day].push(theorySubjects[tIndex++]);
      } else {
        newTable[day].push(theorySubjects[Math.floor(Math.random() * theorySubjects.length)]);
      }
    }
  }

  timetableHistory.push(newTable);
  currentIndex = timetableHistory.length - 1;

  display(newTable);

  document.getElementById("statusText").innerText =
    "Generated Timetable " + timetableHistory.length;
}
function showPrevious() {
  if (currentIndex <= 0) {
    alert("No previous timetable");
    return;
  }

  currentIndex--;
  display(timetableHistory[currentIndex]);

  // 🔥 ADD THIS
  document.getElementById("statusText").innerText =
    "Showing Timetable " + (currentIndex + 1);
}
function showNext() {
  if (currentIndex >= timetableHistory.length - 1) {
    alert("No next timetable");
    return;
  }

  currentIndex++;
  display(timetableHistory[currentIndex]);

  // 🔥 ADD THIS
  document.getElementById("statusText").innerText =
    "Showing Timetable " + (currentIndex + 1);
}
function downloadPDF() {

  const element = document.getElementById("pdfContent");

  let opt = {
    margin: 0.3,
    filename: "timetable.pdf",

    html2canvas: {
      scale: 2
    },

    jsPDF: {
      orientation: "landscape"
    }
  };

  html2pdf().set(opt).from(element).save();
}
// DISPLAY
function display(table) {
  if (table.error) {
    document.getElementById("timetable").innerHTML = table.error;
    return;
  }

  let html = `
  <table border="1" style="border-collapse:collapse; text-align:center;">
  <tr>
    <th>Day</th>

    <th>P1<br><small>9:30-10:20</small></th>
    <th>P2<br><small>10:20-11:10</small></th>

    <th></th>

    <th>P3<br><small>11:30-12:20</small></th>
    <th>P4<br><small>12:20-1:10</small></th>

    <th></th>

    <th>P5<br><small>2:10-2:50</small></th>
    <th>P6<br><small>2:50-3:40</small></th>
    <th>P7<br><small>3:40-4:30</small></th>
  </tr>
  `;

  let days = Object.keys(table);

  days.forEach((day, index) => {
    let row = table[day];

    html += `<tr><td><b>${day}</b></td>`;

    html += formatCell(row[0]); // P1
    html += formatCell(row[1]); // P2

    // 🔥 BREAK (Mon–Sat)
   if (index === 0) {
  html += `<td rowspan="6" style="
    background:#f4c542;
    font-weight:bold;
    text-align:center;
    line-height:28px;
    min-width:40px;
  ">
    B<br>R<br>E<br>A<br>K
  </td>`;
}

    html += formatCell(row[2]); // P3
    html += formatCell(row[3]); // P4

    // 🔥 LUNCH (Mon–Fri only)
   if (index === 0) {
  html += `<td rowspan="5" style="
    background:#ff8c42;
    font-weight:bold;
    text-align:center;
    line-height:28px;
    min-width:40px;
  ">
    L<br>U<br>N<br>C<br>H
  </td>`;
}

    // 🔥 Saturday alignment fix
    if (index === 5) {
      html += `<td style="display:none;"></td>`;
    }

    html += formatCell(row[4]); // P5
    html += formatCell(row[5]); // P6
    html += formatCell(row[6]); // P7

    html += "</tr>";
  });

  html += "</table>";

  document.getElementById("timetable").innerHTML = html;
}
function formatCell(p) {
  let className = "";

  if (!p || p === "Free") {
    className = "empty";
    p = "-";
  } 
  else {
    let cleanSub = p.replace("(LAB)", "");

    let key = p.includes("(LAB)")
  ? `${cleanSub}_lab`
  : `${cleanSub}_theory`;

let faculty = subjectFacultyMap[key] || "";

    if (p.includes("(LAB)")) {
      className = "lab";
    }

    p = `
      <div>${p}</div>
      <small style="color:#555;">${faculty}</small>
    `;
  }

  return `<td class="${className}">${p}</td>`;
}
function saveToDB() {
  if (timetableHistory.length === 0) {
    alert("Generate timetable first!");
    return;
  }

  fetch('/api/save', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(timetableHistory[currentIndex])
  })
  .then(res => res.text())
  .then(msg => alert(msg));
}
function loadMyTimetable() {
  fetch('/api/my')
    .then(res => res.json())
    .then(data => {

      let days = ["Mon","Tue","Wed","Thu","Fri","Sat"];

      let table = {};
      let subjectFacultyMap = {};

      // 🔥 STEP 1: FIXED STRUCTURE CREATE
      days.forEach(d => {
        let max = (d === "Sat") ? 4 : 7;
        table[d] = Array(max).fill(null);
      });

      // 🔥 STEP 2: FILL DATA FROM DB
      data.forEach(row => {

        if (table[row.day]) {
          table[row.day][row.period - 1] = row.subject_name;
        }

        // faculty map
        if (row.subject_name && row.faculty) {
          let cleanSub = row.subject_name.replace("(LAB)", "");
          subjectFacultyMap[cleanSub] = row.faculty;
        }

      });

      // 🔥 STEP 3: DISPLAY
      display(table);
      displayFaculty(subjectFacultyMap);
    });
}
function resetTable() {
  fetch('/api/reset', { method: 'POST' })
    .then(res => res.text())
    .then(msg => alert(msg));
}
fetch('/api/me')
  .then(res => res.json())
  .then(user => {
    if (user) {
      document.getElementById("welcomeText").innerText =
        "Welcome " + user.name;
    }
  });
  function logout() {
  window.location.href = "/api/logout";
}
function displayFaculty(map) {

  let theoryHTML = `
    <div class="faculty-box theory-box">
      <h3>Theory Subjects & Faculty</h3>
      <ul>
  `;

  let labHTML = `
    <div class="faculty-box lab-box">
      <h3>Lab Subjects & Faculty</h3>
      <ul>
  `;

  for (let key in map) {

    let faculty = map[key];

    let [subject, type] = key.split("_");

    if (type === "theory") {

      theoryHTML += `
        <li>
          <b>${subject}</b> → ${faculty}
        </li>
      `;

    } else {

      labHTML += `
        <li>
          <b>${subject}(LAB)</b> → ${faculty}
        </li>
      `;
    }
  }

  theoryHTML += "</ul></div>";
  labHTML += "</ul></div>";

  document.getElementById("facultyList").innerHTML =
    `<div class="faculty-container">
      ${theoryHTML}
      ${labHTML}
    </div>`;
}

window.generate = generate;
window.regenerate = regenerate;
window.showPrevious = showPrevious;
window.showNext = showNext;
window.downloadPDF = downloadPDF;
window.addSubject = addSubject;
window.saveToDB = saveToDB;
window.loadMyTimetable = loadMyTimetable;
window.resetTable = resetTable;
