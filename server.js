const express = require("express");
const app = express();
const session = require('express-session');
app.get('/', (req, res) => {
  res.redirect('/home.html');
});
app.use(session({
  secret: 'secret123',
  resave: false,
  saveUninitialized: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

console.log(require.resolve("./routes/timetableRoutes"))
app.use("/api", require("./routes/timetableRoutes"));
app.use("/api", require("./routes/masterRoutes")); // NEW

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});