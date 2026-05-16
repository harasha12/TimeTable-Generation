const config = require("../config/branchConfig");
let globalFacultyBusy = {};
function generateTimetable(data) {
globalFacultyBusy = {}; // 🔥 RESET HERE
const days = ["Mon","Tue","Wed","Thu","Fri","Sat"];
const periodsPerDay = 7;
const saturdayPeriods = 4;
console.log("INPUT SUBJECTS:", data.subjects);
const timetable = {};
const facultyBusy = {};
const labUsedDay = {};
const subjectCount = {};

// INIT
days.forEach(d => {
  const maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;
  timetable[d] = Array(maxPeriods).fill(null);
  labUsedDay[d] = false;
});

const rules = config[data.branch];

// VALIDATION
data.subjects.forEach(s => {
if (s.type === "lab" && !rules.labDurations.includes(Number(s.periods)))
 {
throw new Error("Invalid lab duration");
}
});

// SORT
let units = shuffleArray([...data.subjects]);



function isFree(day, p, faculty){

  // ❌ already used in THIS timetable
  if (timetable[day][p]) return false;

  // ❌ faculty busy in THIS timetable
  if (facultyBusy[faculty]?.[day]?.[p]) return false;

  // ❌ faculty busy in OTHER sections
  if (globalFacultyBusy[faculty]?.[day]?.[p]) return false;

  return true;
}
function shuffleArray(arr) {
  let array = [...arr];
  for (let i = array.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
function hasMinGap(day, p, subject) {
  let positions = [];

  timetable[day].forEach((val, idx) => {
    if (val === subject) positions.push(idx);
  });

  for (let pos of positions) {
    if (Math.abs(pos - p) < 3) return false;
  }

  return true;
}
function avoidSameDayPattern(day, subject) {
let index = days.indexOf(day);
if (index <= 0) return false;

let prevDay = days[index - 1];
if (!timetable[prevDay]) return false;

let count = timetable[prevDay].filter(x => x === subject).length;

return count >= 1; // block if already used in previous day
}
function avoidSameSlotLast2Days(day, p, subject) {
  let index = days.indexOf(day);
  if (index <= 0) return false;

  let prevDay = days[index - 1];
  let prevPrevDay = days[index - 2];

  if (timetable[prevDay] && timetable[prevDay][p] === subject) {
    return true;
  }

  if (prevPrevDay && timetable[prevPrevDay] && timetable[prevPrevDay][p] === subject) {
    return true;
  }

  return false;
}
function mark(day,p,name,faculty){

  // ❌ prevent same subject continuous
  if (p > 0 && timetable[day][p-1] === name) return false;

  // ❌ GAP RULE (3 periods)
  for (let i = 0; i < timetable[day].length; i++) {
    if (timetable[day][i] === name) {
      if (Math.abs(i - p) < 3) return false;
    }
  }

  // ❌ faculty clash
  if (facultyBusy[faculty]?.[day]?.[p]) return false;

  timetable[day][p] = name;

  facultyBusy[faculty] ??= {};
  facultyBusy[faculty][day] ??= {};
  facultyBusy[faculty][day][p] = true;
  globalFacultyBusy[faculty] ??= {};
globalFacultyBusy[faculty][day] ??= {};
globalFacultyBusy[faculty][day][p] = true;

  return true;
}

// 🧪 LABS
// 🧪 LABS
let labUnits = shuffleArray(units.filter(x => x.type === "lab"));

for (let u of labUnits) {

  let placed = false;

  for (let d of days) {

    if (labUsedDay[d]) continue;

    let maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;

    let possibleStarts = [];

    // ✅ STRICT RULES
    if (u.periods === 3) {
      // ONLY P2-P4 or P5-P7
      possibleStarts = [1, 4];
    } 
    else if (u.periods === 4) {
      // ONLY P2-P5 (if needed) OR skip if not allowed
      possibleStarts = [1]; // optional based on your rule
    } 
    else {
      continue; // skip invalid lab
    }

    // shuffle for randomness
    possibleStarts = shuffleArray(possibleStarts);

    for (let start of possibleStarts) {

      // ❌ prevent overflow
      if (start + u.periods > maxPeriods) continue;

      let ok = true;

      for (let k = 0; k < u.periods; k++) {

        // ❌ slot occupied or faculty busy
        if (!isFree(d, start + k, u.faculty)) {
          ok = false;
          break;
        }

        // ❌ prevent same subject adjacency (extra safety)
        if (start + k > 0 && timetable[d][start + k - 1] === u.name) {
          ok = false;
          break;
        }
      }

      if (ok) {
       for (let k = 0; k < u.periods; k++) {

  timetable[d][start + k] = `${u.name}(LAB)`;

  facultyBusy[u.faculty] ??= {};
  facultyBusy[u.faculty][d] ??= {};
  facultyBusy[u.faculty][d][start + k] = true;
  globalFacultyBusy[u.faculty] ??= {};
  globalFacultyBusy[u.faculty][d] ??= {};
  globalFacultyBusy[u.faculty][d][start + k] = true;
  
}

        labUsedDay[d] = true;
        placed = true;
        break;
      }
    }

    if (placed) break;
  }

  if (!placed) {
  console.log(`⚠️ Lab skipped: ${u.name}`);
  continue; // 🔥 DO NOT CRASH
}
}

// 📘 THEORY (PERFECT DISTRIBUTION)
let theoryUnits = shuffleArray(units.filter(x => x.type === "theory"));

for (let u of theoryUnits) {

let assigned = 0;
let shuffledDays = shuffleArray(days);

// REMOVE Saturday if already used
if (u.periods <= 3) {
  shuffledDays = shuffledDays.filter(d => d !== "Sat");
}
// if (u.periods <= 3) {
//   let sat = "Sat";
//   let maxPeriods = saturdayPeriods;

//   for (let p = 0; p < maxPeriods; p++) {
//     if (assigned >= u.periods) break;
//     if (!isFree(sat, p, u.faculty)) continue;

//     let sameCount = timetable[sat].filter(x => x === u.name).length;
//     let maxPerDay = (u.periods >= 5) ? 2 : 1;
// if (sameCount >= maxPerDay) continue; // 🔥 add this

//     mark(sat, p, u.name, u.faculty);
//     assigned++;
//   }
// }

// STEP 1: spread (1 per day)
for (let d of shuffleArray(days)) {

  if (assigned >= u.periods) break;

  let maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;

  let periods = shuffleArray([...Array(maxPeriods).keys()]);

  // 🔥 STEP 1: NORMAL SEARCH
  let chosenPeriod = null;

  for (let p of periods) {

    if (!isFree(d, p, u.faculty)) continue;

    let sameCount = timetable[d].filter(x => x === u.name).length;
    let maxPerDay = Math.random() > 0.5 ? 2 : 3;
    if (sameCount >= maxPerDay) continue;

    chosenPeriod = p;
    break;
  }

  // 🔥 STEP 2: SHIFT LOGIC (your idea 2)
  if (chosenPeriod === null) {

    let altPeriods = [4,5,6,1,2,3]; // afternoon → morning

    for (let p of altPeriods) {

      if (p >= maxPeriods) continue;

      if (!isFree(d, p, u.faculty)) continue;

      let sameCount = timetable[d].filter(x => x === u.name).length;
      if (sameCount >= 2) continue;

      chosenPeriod = p;
      break;
    }
  }

  // 🔥 FINAL ASSIGN
  if (chosenPeriod !== null) {
    mark(d, chosenPeriod, u.name, u.faculty);
    assigned++;
  }

}
// STEP 2: fill remaining
let attempts = 0;

while (assigned < u.periods && attempts < 100) {
  attempts++;

let sortedDays = shuffleArray(days);

let d = sortedDays[Math.floor(Math.random() * sortedDays.length)]; // pick least filled day
  let maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;

  let periods = shuffleArray([...Array(maxPeriods).keys()]);
  

for (let p of periods) {

  if (!isFree(d, p, u.faculty)) continue;
 // 🔥 Relaxed rules

// only basic check
if (p > 0 && timetable[d][p-1] === u.name) continue;
  let sameCount = timetable[d].filter(x => x === u.name).length;
let maxPerDay = Math.random() > 0.5 ? 2 : 3;
if (sameCount >= maxPerDay) continue;

  let filled = timetable[d].filter(x => x !== null).length;
  let maxPeriodsAllowed = (d === "Sat") ? saturdayPeriods : periodsPerDay;
  if (filled >= maxPeriodsAllowed) continue;

  mark(d, p, u.name, u.faculty);
  assigned++;
  break;
}

}
if (assigned < u.periods) {
  console.log(`⚠️ Theory partial: ${u.name}`);
  continue; // 🔥 DO NOT CRASH
}


}
if (timetable["Sat"].length > saturdayPeriods) {
  timetable["Sat"] = timetable["Sat"].slice(0, saturdayPeriods);
}
// 🔥 ENSURE EACH SUBJECT REACHES REQUIRED COUNT
// for (let u of units.filter(x => x.type === "theory")) {

//   let required = u.periods;
//   let used = subjectCount[u.name] || 0;

//   while (used < required) {

//     let placed = false;

//     for (let d of days) {

//       let maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;

//      for (let p = 0; p < maxPeriods; p++) {

//   if (!isFree(d, p, u.faculty)) continue;
//   if (!hasMinGap(d, p, u.name)) continue;

//   let sameCount = timetable[d].filter(x => x === u.name).length;
//   let maxPerDay = (u.periods >= 5) ? 2 : 1;
//   if (sameCount >= maxPerDay) continue;

//   let filled = timetable[d].filter(x => x !== null).length;
//   let maxPeriodsAllowed = (d === "Sat") ? saturdayPeriods : periodsPerDay;
//   if (filled >= maxPeriodsAllowed) continue;

//   mark(d, p, u.name, u.faculty);
// used++;
// placed = true;
// break;
// }

//       if (placed) break;
//     }

//     // safety break (avoid infinite loop)
//     if (!placed) break;
//   }
// }
// 🔥 PRE-ASSIGN (FIXED SLOTS FOR LIBRARY & COUNSELLING)

if (!timetable["Wed"][5]) timetable["Wed"][5] = "Library";
if (!timetable["Tue"][2]) timetable["Tue"][2] = "Counselling";
if (!timetable["Thu"][5]) timetable["Thu"][5] = "Counselling";

// 🔥 FINAL FILL (NO EMPTY SLOTS GUARANTEED)

let counsellingCount = 0;
let libraryCount = 0;

for (let d of days) {

let maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;

for (let p = 0; p < maxPeriods; p++) {

if (timetable[d][p] !== null) continue;

let placed = false;

// 🔹 STEP 1: Try normal theory (respect limits)
let theoryList = shuffleArray(
  units.filter(x => x.type === "theory")
); // 🔥 ADD

for (let u of theoryList) {

  let used = subjectCount[u.name] || 0;
  if (used >= u.periods) continue;

  if (d === "Sat" && used >= 1) continue;

  if (!isFree(d, p, u.faculty)) continue;
 if (p > 0 && timetable[d][p-1] === u.name) continue;


  let sameCount = timetable[d].filter(x => x === u.name).length;
if (sameCount >= (Math.random() > 0.5 ? 1 : 2)) continue;


  mark(d, p, u.name, u.faculty);
  placed = true;
  break;
}

if (placed) continue;

// 🔹 STEP 2: Library FIRST (priority)
if (libraryCount < 1) {
  timetable[d][p] = "Library";
  libraryCount++;
  continue;
}

// 🔹 STEP 3: Counselling
if (counsellingCount < 2) {
  timetable[d][p] = "Counselling";
  counsellingCount++;
  continue;
}

// 🔹 STEP 4: Relax rules (allow extra theory AFTER)
let randomSubjects = shuffleArray(theoryUnits);

for (let u of randomSubjects) {

  if (!isFree(d, p, u.faculty)) continue;

  mark(d, p, u.name, u.faculty);
  break;
}

if (placed) continue;

// 🔹 STEP 5: Final fallback
timetable[d][p] = "Free";

}
}
// 🔧 FINAL FILL (NO GAPS)
// let theorySubjects = units.filter(x => x.type === "theory");

// days.forEach(d => {

// let maxPeriods = (d === "Sat") ? saturdayPeriods : periodsPerDay;

// for (let p = 0; p < maxPeriods; p++) {

// if (!timetable[d][p]) {

// for (let sub of theorySubjects) {

//   let prev = timetable[d][p-1];
//   let next = timetable[d][p+1];

//   if (prev === sub.name || next === sub.name) continue;

//   if (isFree(d,p,sub.faculty)) {
//     mark(d,p,sub.name,sub.faculty);
//     break;
//   }
// }

// }
// }


// });

return timetable;
}

module.exports = generateTimetable;