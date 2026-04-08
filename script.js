const activityForm = document.getElementById("activityForm");
const activityNameInput = document.getElementById("activityName");
const categoryInput = document.getElementById("category");
const co2ValueInput = document.getElementById("co2Value");
const activityList = document.getElementById("activityList");
const totalEmissionsText = document.getElementById("totalEmissions");
const filterCategory = document.getElementById("filterCategory");

let activities = JSON.parse(localStorage.getItem("activities")) || [];
let emissionsChart;

// Save to localStorage
function saveActivities() {
  localStorage.setItem("activities", JSON.stringify(activities));
}

// Calculate total emissions
function calculateTotal(filteredActivities = activities) {
  const total = filteredActivities.reduce((sum, activity) => sum + activity.co2Value, 0);
  totalEmissionsText.textContent = `Total Emissions: ${total.toFixed(2)} kg CO2`;
}

// Render activities
function renderActivities(filter = "all") {
  activityList.innerHTML = "";

  let filteredActivities = activities;
  if (filter !== "all") {
    filteredActivities = activities.filter(activity => activity.category === filter);
  }

  filteredActivities.forEach(activity => {
    const li = document.createElement("li");
    li.textContent = `${activity.name} - ${activity.category} - ${activity.co2Value.toFixed(2)} kg CO2`;
    activityList.appendChild(li);
  });

  calculateTotal(filteredActivities);
  updateChart(filteredActivities);
}

// Update chart
function updateChart(filteredActivities = activities) {
  const categoryTotals = {
    food: 0,
    transport: 0,
    energy: 0
  };

  filteredActivities.forEach(activity => {
    if (categoryTotals[activity.category] !== undefined) {
      categoryTotals[activity.category] += activity.co2Value;
    }
  });

  const data = {
    labels: ["Food", "Transport", "Energy"],
    datasets: [{
      label: "CO2 Emissions by Category",
      data: [
        categoryTotals.food,
        categoryTotals.transport,
        categoryTotals.energy
      ],
      backgroundColor: [
        "#ff6384",
        "#36a2eb",
        "#ffce56"
      ]
    }]
  };

  if (emissionsChart) {
    emissionsChart.destroy();
  }

  const ctx = document.getElementById("emissionsChart").getContext("2d");
  emissionsChart = new Chart(ctx, {
    type: "pie",
    data: data
  });
}

// Handle form submit
activityForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const name = activityNameInput.value.trim();
  const category = categoryInput.value;
  const co2Value = parseFloat(co2ValueInput.value);

  if (!name || !category || isNaN(co2Value) || co2Value < 0) {
    alert("Please fill in all fields correctly.");
    return;
  }

  const newActivity = {
    name,
    category,
    co2Value
  };

  activities.push(newActivity);
  saveActivities();
  renderActivities(filterCategory.value);

  activityForm.reset();
});

// Handle filter change
filterCategory.addEventListener("change", function () {
  renderActivities(filterCategory.value);
});

// Initial render
renderActivities();