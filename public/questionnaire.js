async function fetchMeForQuestionnaire() {
  try {
    const res = await fetch("/api/me");
    if (!res.ok) {
      window.location.href = "/";
      return;
    }
    const data = await res.json();
    const welcome = document.getElementById("welcome-text");
    if (welcome) welcome.textContent = `Bienvenue, ${data.name}. Réponds au questionnaire.`;

    if (data.profile) {
      const p = data.profile;
      document.getElementById("age").value = p.age || "";
      document.getElementById("height").value = p.height || "";
      document.getElementById("weight").value = p.weight || "";
      document.getElementById("sex").value = p.sex || "male";
      document.getElementById("level").value = p.level || "debutant";
      document.getElementById("environment").value = p.environment || "home";
      document.getElementById("daily-time").value = p.dailyTimeMinutes || 45;
      document.getElementById("days").value = p.daysPerWeek || "";
      document.getElementById("goal").value = p.goal || "prise_masse";
      document.getElementById("preferred-muscle").value = p.preferredMuscle || "none";
      document.getElementById("physique-model").value = p.physiqueModel || "";
      document.getElementById("goal-description").value = p.goalDescription || "";
      document.getElementById("already-sport").value = p.alreadySport || "no";
      document.getElementById("sport-type").value = p.sportType || "";
      document.getElementById("sleep").value = p.sleep || "7-8";
      document.getElementById("activity").value = p.activity || "assis";
      document.getElementById("budget").value = p.budgetFood || "medium";
      document.getElementById("meals").value = p.meals || "3";
      document.getElementById("dumbbell-max").value = p.dumbbellMax || "";

      const equipCheckboxes = document.querySelectorAll(".equip-checkbox");
      if (p.equipment) {
        equipCheckboxes.forEach((cb) => {
          cb.checked = p.equipment.includes(cb.value);
        });
      }
    }
  } catch (err) {
    console.error("Erreur /api/me", err);
  }
}

function startLoadingAndRedirect() {
  const overlay = document.getElementById("loading-overlay");
  const fill = document.getElementById("progress-fill");
  const text = document.getElementById("progress-text");
  if (!overlay || !fill || !text) {
    window.location.href = "/program.html";
    return;
  }

  overlay.classList.remove("hidden");
  let percent = 0;

  const interval = setInterval(() => {
    percent += Math.floor(Math.random() * 20) + 5;
    if (percent > 100) percent = 100;
    fill.style.width = percent + "%";
    text.textContent = percent + "%";

    if (percent >= 100) {
      clearInterval(interval);
      setTimeout(() => {
        window.location.href = "/program.html";
      }, 300);
    }
  }, 200);
}

document.addEventListener("DOMContentLoaded", () => {
  fetchMeForQuestionnaire();

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST" });
      window.location.href = "/";
    });
  }

  const form = document.getElementById("profile-form");
  const msg = document.getElementById("profile-message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";

    const age = document.getElementById("age").value;
    const height = document.getElementById("height").value;
    const weight = document.getElementById("weight").value;
    const sex = document.getElementById("sex").value;
    const level = document.getElementById("level").value;
    const goal = document.getElementById("goal").value;
    const daysPerWeek = document.getElementById("days").value;
    const durationWeeks = 8;
    const dailyTimeMinutes = document.getElementById("daily-time").value;
    const environment = document.getElementById("environment").value;
    const budgetFood = document.getElementById("budget").value;
    const alreadySport = document.getElementById("already-sport").value;
    const sportType = document.getElementById("sport-type").value;
    const preferredMuscle = document.getElementById("preferred-muscle").value;
    const physiqueModel = document.getElementById("physique-model").value;
    const goalDescription = document.getElementById("goal-description").value;
    const sleep = document.getElementById("sleep").value;
    const activity = document.getElementById("activity").value;
    const meals = document.getElementById("meals").value;
    const dumbbellMax = document.getElementById("dumbbell-max").value;

    const equipCheckboxes = document.querySelectorAll(".equip-checkbox");
    const equipment = [];
    equipCheckboxes.forEach((cb) => {
      if (cb.checked) equipment.push(cb.value);
    });
    if (equipment.length === 0) equipment.push("poids_du_corps");

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age,
          weight,
          height,
          sex,
          level,
          goal,
          daysPerWeek,
          durationWeeks,
          equipment,
          dailyTimeMinutes,
          environment,
          budgetFood,
          alreadySport,
          sportType,
          preferredMuscle,
          physiqueModel,
          goalDescription,
          sleep,
          activity,
          meals,
          dumbbellMax,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        msg.textContent = data.error || "Erreur lors de la génération.";
        msg.className = "alert error";
      } else {
        msg.textContent = "Questionnaire envoyé. Génération du programme...";
        msg.className = "alert success";
        startLoadingAndRedirect();
      }
    } catch (err) {
      msg.textContent = "Erreur réseau.";
      msg.className = "alert error";
    }
  });
});
