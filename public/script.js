const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const registerMessage = document.getElementById("registerMessage");
const loginMessage = document.getElementById("loginMessage");

const activityForm = document.getElementById("activityForm");
const activityList = document.getElementById("activityList");
const totalEmissionsText = document.getElementById("totalEmissions");
const highestCategoryText = document.getElementById("highestCategory");
const communityAverageText = document.getElementById("communityAverage");
const weeklyTotalText = document.getElementById("weeklyTotal");
const streakText = document.getElementById("streak");
const personalizedTipText = document.getElementById("personalizedTip");
const weeklyGoalText = document.getElementById("weeklyGoal");
const goalProgressText = document.getElementById("goalProgress");
const goalStatusText = document.getElementById("goalStatus");
const logoutBtn = document.getElementById("logoutBtn");

let emissionsChart;

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("registerUsername").value;
    const email = document.getElementById("registerEmail").value;
    const password = document.getElementById("registerPassword").value;

    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ username, email, password })
    });

    const data = await response.json();
    registerMessage.textContent = data.message;
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("username", data.user.username);
      window.location.href = "/dashboard.html";
    } else {
      loginMessage.textContent = data.message;
    }
  });
}

async function loadDashboard() {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/";
    return;
  }

  const response = await fetch("/api/dashboard", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    localStorage.removeItem("token");
    window.location.href = "/";
    return;
  }

  const data = await response.json();

  totalEmissionsText.textContent = `Total Emissions: ${data.totalEmissions.toFixed(2)} kg CO2`;
  highestCategoryText.textContent = `Highest Emission Category: ${data.highestCategory}`;
  communityAverageText.textContent = `Community Average per Activity: ${data.communityAverage.toFixed(2)} kg CO2`;
  weeklyTotalText.textContent = `Weekly Total: ${data.weeklyTotal.toFixed(2)} kg CO2`;
  streakText.textContent = `Weekly Logging Streak: ${data.streak} day(s)`;

  if (personalizedTipText) {
    personalizedTipText.textContent = `Personalized Tip: ${data.personalizedTip}`;
  }

  if (weeklyGoalText) {
    weeklyGoalText.textContent = `Weekly Goal: Reduce emissions by ${data.weeklyGoalPercentage}% (Target: ${data.targetWeeklyEmissions.toFixed(2)} kg CO2)`;
  }

  if (goalProgressText) {
    goalProgressText.textContent = `Goal Progress Difference: ${data.currentWeekProgress.toFixed(2)} kg CO2`;
  }

  if (goalStatusText) {
    goalStatusText.textContent = `Goal Status: ${data.goalStatus}`;
  }

  if (activityList) {
    activityList.innerHTML = "";
    data.logs.forEach(activity => {
      const li = document.createElement("li");
      const date = new Date(activity.date).toLocaleDateString();
      li.textContent = `${activity.name} - ${activity.category} - ${activity.co2Value.toFixed(2)} kg CO2 - ${date}`;
      activityList.appendChild(li);
    });
  }

  updateChart(data.categoryTotals);
}

function updateChart(categoryTotals) {
  const ctx = document.getElementById("emissionsChart").getContext("2d");

  if (emissionsChart) {
    emissionsChart.destroy();
  }

  emissionsChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Food", "Transport", "Energy"],
      datasets: [{
        label: "CO2 Emissions by Category",
        data: [
          categoryTotals.food || 0,
          categoryTotals.transport || 0,
          categoryTotals.energy || 0
        ],
        backgroundColor: ["#4caf50", "#2196f3", "#ff9800"]
      }]
    }
  });
}

if (activityForm) {
  activityForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    const name = document.getElementById("activityName").value;
    const category = document.getElementById("category").value;
    const co2Value = parseFloat(document.getElementById("co2Value").value);

    const response = await fetch("/api/activities", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name, category, co2Value })
    });

    if (response.ok) {
      activityForm.reset();
      loadDashboard();
    } else {
      alert("Failed to add activity");
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    window.location.href = "/";
  });
}

if (window.location.pathname.includes("dashboard.html")) {
  loadDashboard();
}