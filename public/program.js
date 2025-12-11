function renderProgram(program) {
  if (!program) return;

  const meta = document.getElementById("program-meta");
  const calories = document.getElementById("program-calories");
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
      ? "Salle de sport"
      : program.meta.environment === "outdoor"
      ? "Extérieur"
      : "Maison / chambre";

  meta.textContent = `Style : ${styleText} – ${program.meta.daysPerWeek} jours/semaine sur ${
    program.meta.durationWeeks
  } semaines. Lieu : ${envText}. Temps par séance : ${
    program.meta.dailyTimeMinutes
  } min. IMC estimé : ${program.meta.bmi}.`;

  calories.textContent = `Calories recommandées : ${program.meta.suggestedCalories} kcal / jour (estimation simple).`;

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
    <p><strong>Calories recommandées :</strong> ${program.nutrition.calories} kcal / jour.</p>
    <p style="margin-top:4px;"><strong>Budget :</strong> ${program.nutrition.budgetText}</p>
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

async function fetchMeForProgram() {
  try {
    const res = await fetch("/api/me");
    if (!res.ok) {
      window.location.href = "/";
      return;
    }
    const data = await res.json();

    const welcome = document.getElementById("welcome-text");
    if (welcome) welcome.textContent = `Ton programme est prêt, ${data.name}.`;

    if (!data.program) {
      window.location.href = "/questionnaire.html";
      return;
    }

    renderProgram(data.program);

    if (data.stats) {
      renderStats(data.stats);
    }
  } catch (err) {
    console.error("Erreur /api/me", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  fetchMeForProgram();

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST" });
      window.location.href = "/";
    });
  }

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
