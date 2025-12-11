function renderProgram(program) {
  if (!program) return;

  const meta = document.getElementById("program-meta");
  const calories = document.getElementById("program-calories");
  const bmi = document.getElementById("program-bmi");
  const trainingDiv = document.getElementById("program-training");
  const lifestyleDiv = document.getElementById("program-lifestyle");
  const nutritionDiv = document.getElementById("program-nutrition");
  const goalDiv = document.getElementById("program-goal");

  const styleText =
    program.meta.style === "split-complet"
      ? "Split complet (haut du corps, dos/bras, jambes/abdos)"
      : program.meta.style === "haut-bas"
      ? "Haut / bas du corps"
      : "Full body";

  const envText =
    program.meta.environment === "gym"
      ? "Principalement en salle de sport."
      : program.meta.environment === "outdoor"
      ? "Principalement en extérieur."
      : "Principalement à la maison / dans une chambre.";

  meta.textContent = `Style : ${styleText} – ${program.meta.daysPerWeek} jours/semaine pendant ${
    program.meta.durationWeeks
  } semaines. ${envText} Temps par séance : ${
    program.meta.dailyTimeMinutes
  } min environ. IMC estimé : ${program.meta.bmi}.`;

  calories.textContent = `Apport calorique conseillé (approximation) : ${program.meta.suggestedCalories} kcal / jour.`;
  bmi.textContent = "";

  trainingDiv.innerHTML = "";
  Object.keys(program.trainingPlan).forEach((day) => {
    const dayPlan = program.trainingPlan[day];

    const dayDiv = document.createElement("div");
    dayDiv.className = "program-day";

    const title = document.createElement("h3");
    title.textContent = `${day} – ${dayPlan.focus}`;
    dayDiv.appendChild(title);

    const note = document.createElement("div");
    note.className = "meta-line";
    note.textContent = `${dayPlan.durationMinutes} min – ${dayPlan.setsPerExercise} séries par exercice – ${dayPlan.notes}`;
    dayDiv.appendChild(note);

    const ul = document.createElement("ul");
    dayPlan.exercises.forEach((exo) => {
      const li = document.createElement("li");
      li.textContent = exo;
      ul.appendChild(li);
    });
    dayDiv.appendChild(ul);

    trainingDiv.appendChild(dayDiv);
  });

  lifestyleDiv.innerHTML = `
    <p><strong>Sommeil :</strong> ${program.lifestyle.sleep}</p>
    <p><strong>Hydratation :</strong> ${program.lifestyle.water}</p>
    <p><strong>Activité quotidienne :</strong> ${program.lifestyle.steps}</p>
    <p style="margin-top:4px;"><strong>Sport complémentaire :</strong> ${program.lifestyle.sportText}</p>
  `;

  nutritionDiv.innerHTML = `
    <p><strong>Calories recommandées :</strong> ${program.nutrition.calories} kcal / jour (estimation simple).</p>
    <p style="margin-top:4px;"><strong>En fonction de ton budget :</strong> ${
      program.nutrition.budgetText
    }</p>
    <ul style="margin-top:4px; padding-left:18px;">
      ${program.nutrition.simpleRules.map((r) => `<li>${r}</li>`).join("")}
    </ul>
  `;

  goalDiv.textContent = program.goalSummary || "";
}

function renderStats(stats) {
  const historyDiv = document.getElementById("stats-history");
  const emptyP = document.getElementById("stats-empty");
  historyDiv.innerHTML = "";

  if (!stats || stats.length === 0) {
    emptyP.style.display = "block";
    return;
  }

  emptyP.style.display = "none";

  stats.forEach((entry) => {
    const item = document.createElement("div");
    item.className = "program-day";

    const title = document.createElement("h3");
    title.textContent = `${entry.date} – ${entry.weight} kg`;
    item.appendChild(title);

    if (entry.note) {
      const note = document.createElement("div");
      note.className = "meta-line";
      note.textContent = entry.note;
      item.appendChild(note);
    }

    historyDiv.appendChild(item);
  });
}

async function fetchMe() {
  try {
    const res = await fetch("/api/me");
    if (!res.ok) {
      window.location.href = "/";
      return;
    }
    const data = await res.json();
    const welcome = document.getElementById("welcome-text");
    welcome.textContent = `Bienvenue, ${data.name}. Construisons ton physique.`;

    if (data.profile) {
      const p = data.profile;
      document.getElementById("age").value = p.age;
      document.getElementById("height").value = p.height;
      document.getElementById("weight").value = p.weight;
      document.getElementById("sex").value = p.sex;
      document.getElementById("level").value = p.level;
      document.getElementById("goal").value = p.goal;
      document.getElementById("days").value = p.daysPerWeek;
      document.getElementById("duration").value = p.durationWeeks;
      document.getElementById("daily-time").value = p.dailyTimeMinutes || 45;
      document.getElementById("environment").value = p.environment || "home";
      document.getElementById("budget").value = p.budgetFood || "medium";
      document.getElementById("already-sport").value = p.alreadySport || "no";
      document.getElementById("sport-type").value = p.sportType || "";
      document.getElementById("preferred-muscle").value = p.preferredMuscle || "none";
      document.getElementById("physique-model").value = p.physiqueModel || "";
      document.getElementById("goal-description").value = p.goalDescription || "";

      const equipCheckboxes = document.querySelectorAll(".equip-checkbox");
      equipCheckboxes.forEach((cb) => {
        cb.checked = p.equipment.includes(cb.value);
      });
    }

    if (data.program) {
      renderProgram(data.program);
    }

    if (data.stats) {
      renderStats(data.stats);
    }
  } catch (err) {
    console.error("Erreur fetch /api/me", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  fetchMe();

  const logoutBtn = document.getElementById("logout-btn");
  logoutBtn.addEventListener("click", async () => {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/";
  });

  const profileForm = document.getElementById("profile-form");
  const profileMessage = document.getElementById("profile-message");

  profileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    profileMessage.textContent = "";

    const age = document.getElementById("age").value;
    const height = document.getElementById("height").value;
    const weight = document.getElementById("weight").value;
    const sex = document.getElementById("sex").value;
    const level = document.getElementById("level").value;
    const goal = document.getElementById("goal").value;
    const daysPerWeek = document.getElementById("days").value;
    const durationWeeks = document.getElementById("duration").value;
    const dailyTimeMinutes = document.getElementById("daily-time").value;
    const environment = document.getElementById("environment").value;
    const budgetFood = document.getElementById("budget").value;
    const alreadySport = document.getElementById("already-sport").value;
    const sportType = document.getElementById("sport-type").value;
    const preferredMuscle = document.getElementById("preferred-muscle").value;
    const physiqueModel = document.getElementById("physique-model").value;
    const goalDescription = document.getElementById("goal-description").value;

    const equipCheckboxes = document.querySelectorAll(".equip-checkbox");
    const equipment = [];
    equipCheckboxes.forEach((cb) => {
      if (cb.checked) equipment.push(cb.value);
    });
    if (equipment.length === 0) {
      equipment.push("poids_du_corps");
    }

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
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        profileMessage.textContent = data.error || "Erreur lors de la génération.";
        profileMessage.className = "alert error";
      } else {
        profileMessage.textContent = "Programme mis à jour !";
        profileMessage.className = "alert success";
        renderProgram(data.program);
      }
    } catch (err) {
      profileMessage.textContent = "Erreur réseau.";
      profileMessage.className = "alert error";
    }
  });

  const statsForm = document.getElementById("stats-form");
  if (statsForm) {
    const dateInput = document.getElementById("stats-date");
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }

    statsForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const date = document.getElementById("stats-date").value;
      const weight = document.getElementById("stats-weight").value;
      const note = document.getElementById("stats-note").value;

      if (!weight) {
        alert("Merci de renseigner ton poids.");
        return;
      }

      try {
        const res = await fetch("/api/stats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date, weight, note }),
        });

        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "Erreur lors de l’enregistrement.");
        } else {
          document.getElementById("stats-weight").value = "";
          document.getElementById("stats-note").value = "";
          renderStats(data.stats);
        }
      } catch (err) {
        alert("Erreur réseau.");
      }
    });
  }
});
