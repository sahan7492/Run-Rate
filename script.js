const TEAMS = [
  "Scorpion Titans",
  "Team Saeed XI",
  "Team TS United",
  "MS Worriors",
  "Thunder Kings"
];

let matches = JSON.parse(localStorage.getItem("cricketMatches")) || [];

const team1Select = document.getElementById("team1");
const team2Select = document.getElementById("team2");
const matchForm = document.getElementById("matchForm");
const tableBody = document.querySelector("#pointsTable tbody");
const matchHistory = document.getElementById("matchHistory");
const resetBtn = document.getElementById("resetBtn");

// ড্রপডাউনে টিমের নাম লোড করা
function populateTeams() {
  TEAMS.forEach((team, index) => {
    const opt1 = new Option(team, team);
    const opt2 = new Option(team, team);
    team1Select.add(opt1);
    team2Select.add(opt2);
  });
  team2Select.selectedIndex = 1;
}

// ওভার (যেমন 10.4) কে বলে কনভার্ট করা (10*6 + 4 = 64 বল)
function oversToBalls(overs) {
  const fullOvers = Math.floor(overs);
  const balls = Math.round((overs - fullOvers) * 10);
  return fullOvers * 6 + balls;
}

// ডেটা সেভ ও রেন্ডার
function saveAndRender() {
  localStorage.setItem("cricketMatches", JSON.stringify(matches));
  renderTable();
  renderHistory();
}

// পয়েন্ট টেবিল ও NRR হিসাব করা
function renderTable() {
  const stats = {};
  TEAMS.forEach(team => {
    stats[team] = {
      name: team,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      runsFor: 0,
      ballsFaced: 0,
      runsAgainst: 0,
      ballsBowled: 0,
      nrr: 0
    };
  });

  matches.forEach(m => {
    const t1 = stats[m.team1];
    const t2 = stats[m.team2];
    const maxBalls = m.maxOvers * 6;

    // অল-আউট (১০ উইকেট) হলে নির্ধারিত পুরো ওভার ধরা হবে
    const t1Balls = m.wickets1 >= 10 ? maxBalls : oversToBalls(m.overs1);
    const t2Balls = m.wickets2 >= 10 ? maxBalls : oversToBalls(m.overs2);

    t1.played++;
    t2.played++;

    t1.runsFor += m.runs1;
    t1.ballsFaced += t1Balls;
    t1.runsAgainst += m.runs2;
    t1.ballsBowled += t2Balls;

    t2.runsFor += m.runs2;
    t2.ballsFaced += t2Balls;
    t2.runsAgainst += m.runs1;
    t2.ballsBowled += t1Balls;

    if (m.winner === "team1") {
      t1.won++;
      t1.points += 2;
      t2.lost++;
    } else if (m.winner === "team2") {
      t2.won++;
      t2.points += 2;
      t1.lost++;
    } else {
      t1.tied++;
      t2.tied++;
      t1.points += 1;
      t2.points += 1;
    }
  });

  const sortedTeams = Object.values(stats).map(t => {
    const runRateFor = t.ballsFaced > 0 ? t.runsFor / (t.ballsFaced / 6) : 0;
    const runRateAgainst = t.ballsBowled > 0 ? t.runsAgainst / (t.ballsBowled / 6) : 0;
    t.nrr = runRateFor - runRateAgainst;
    return t;
  }).sort((a, b) => {
    // প্রথমে পয়েন্ট, পরে NRR অনুযায়ী সাজানো
    if (b.points !== a.points) return b.points - a.points;
    return b.nrr - a.nrr;
  });

  tableBody.innerHTML = "";
  sortedTeams.forEach((team, idx) => {
    const nrrClass = team.nrr > 0 ? "nrr-pos" : team.nrr < 0 ? "nrr-neg" : "";
    const nrrText = (team.nrr > 0 ? "+" : "") + team.nrr.toFixed(3);
    const row = `
      <tr>
        <td>${idx + 1}</td>
        <td>${team.name}</td>
        <td>${team.played}</td>
        <td>${team.won}</td>
        <td>${team.lost}</td>
        <td>${team.tied}</td>
        <td><strong>${team.points}</strong></td>
        <td class="${nrrClass}">${nrrText}</td>
      </tr>
    `;
    tableBody.innerHTML += row;
  });
}

// ম্যাচের ইতিহাস দেখানো
function renderHistory() {
  matchHistory.innerHTML = "";
  if (matches.length === 0) {
    matchHistory.innerHTML = `<li style="color:#64748b; font-size:0.9rem;">এখনো কোনো ম্যাচ যোগ করা হয়নি।</li>`;
    return;
  }

  matches.slice().reverse().forEach((m, revIndex) => {
    const actualIndex = matches.length - 1 - revIndex;
    const resultText =
      m.winner === "team1" ? `${m.team1} জয়ী` :
      m.winner === "team2" ? `${m.team2} জয়ী` : "টাই / ড্র";

    const li = document.createElement("li");
    li.className = "match-item";
    li.innerHTML = `
      <span>
        <strong>${m.team1}</strong> (${m.runs1}/${m.wickets1}, ${m.overs1} ওভার) বনাম 
        <strong>${m.team2}</strong> (${m.runs2}/${m.wickets2}, ${m.overs2} ওভার) — 
        <em>${resultText}</em>
      </span>
      <button class="delete-match" onclick="deleteMatch(${actualIndex})">মুছুন</button>
    `;
    matchHistory.appendChild(li);
  });
}

// ম্যাচ যোগ করার ইভেন্ট
matchForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const team1 = team1Select.value;
  const team2 = team2Select.value;

  if (team1 === team2) {
    alert("দয়া করে দুটি আলাদা টিম নির্বাচন করুন!");
    return;
  }

  const maxOvers = parseFloat(document.getElementById("maxOvers").value);
  const overs1 = parseFloat(document.getElementById("overs1").value);
  const overs2 = parseFloat(document.getElementById("overs2").value);

  const match = {
    maxOvers,
    team1,
    runs1: parseInt(document.getElementById("runs1").value),
    wickets1: parseInt(document.getElementById("wickets1").value),
    overs1,
    team2,
    runs2: parseInt(document.getElementById("runs2").value),
    wickets2: parseInt(document.getElementById("wickets2").value),
    overs2,
    winner: document.getElementById("winner").value
  };

  matches.push(match);
  saveAndRender();
  matchForm.reset();
  document.getElementById("maxOvers").value = maxOvers;
});

// একটি ম্যাচ মুছে ফেলা
window.deleteMatch = function (index) {
  if (confirm("এই ম্যাচটি মুছে ফেলতে চান?")) {
    matches.splice(index, 1);
    saveAndRender();
  }
};

// সব ডেটা রিসেট করা
resetBtn.addEventListener("click", function () {
  if (confirm("সব ম্যাচের ডেটা মুছে ফেলতে চান?")) {
    matches = [];
    saveAndRender();
  }
});

// শুরুতে রান করা
populateTeams();
renderTable();
renderHistory();