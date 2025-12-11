function renderProgram(program) {
  const meta = document.getElementById("program-meta");
  const calories = document.getElementById("program-calories");
  const bmi = document.getElementById("program-bmi");
  const trainingDiv = document.getElementById("program-training");
  const lifestyleDiv = document.getElementById("program-lifestyle");

  if (!program) return;

  meta.textContent = `Style d’entraînement : ${
    program.meta.style === "split-complet"
      ? "Split complet (3 groupes)"
      : program.meta.style === "haut-bas"
      ? "Haut / bas du corps"
      : "Full body"
  } sur ${program.meta.durationWeeks} semaines.`;

  calories.textContent = `Apport calorique conseillé (approximation) : ${program.meta.suggestedCalories} kcal / jour.`;
  bmi.textContent = `IMC estimé : ${program.meta.bmi} (simple estimation, non médicale).`;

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
    note.textContent = `${dayPlan.durationMinutes} min environ – ${dayPlan.notes}`;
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
    <p style="margin-top:4px;"><strong>Notes nutrition :</strong> ${program.lifestyle.notes}</p>
  `;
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
      document.getElementById("age").value = data.profile.age;
      document.getElementById("height").value = data.profile.height;
      document.getElementById("weight").value = data.profile.weight;
      document.getElementById("sex").value = data.profile.sex;
      document.getElementById("level").value = data.profile.level;
      document.getElementById("goal").value = data.profile.goal;
      document.getElementById("days").value = data.profile.daysPerWeek;
      document.getElementById("duration").value = data.profile.durationWeeks;

      const equipCheckboxes = document.querySelectorAll(".equip-checkbox");
      equipCheckboxes.forEach((cb) => {
        cb.checked = data.profile.equipment.includes(cb.value);
      });
    }

    if (data.program) {
      renderProgram(data.program);
    }

    if (data.stats) {
      renderStats(data.stats);
    }
        if (data.stats) {
      renderStats(data.stats);
    }

    // ----- Gestion affichage Premium -----
    const premiumStatus = document.getElementById("premium-status");
    const premiumBtn = document.getElementById("premium-demo-btn");

    if (premiumStatus && premiumBtn) {
      if (data.premium) {
        premiumStatus.textContent =
          "Compte Premium actif ✅ Merci de ton soutien.";
        premiumBtn.style.display = "none";
      } else {
        premiumStatus.textContent =
          "Version gratuite active. Les fonctions avancées seront réservées aux membres Premium.";
        premiumBtn.style.display = "inline-block";
      }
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

  // ---------- Gestion du formulaire de stats ----------
  const statsForm = document.getElementById("stats-form");
  if (statsForm) {
    // date par défaut = aujourd'hui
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
  // ---------- Bouton Premium (mode démo) ----------
  const premiumBtn = document.getElementById("premium-demo-btn");
  if (premiumBtn) {
    premiumBtn.addEventListener("click", async () => {
      try {
        const res = await fetch("/api/premium/demo", {
          method: "POST",
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "Erreur lors de l’activation du Premium.");
        } else {
          alert("Compte Premium activé (mode démo).");
          // on recharge les infos utilisateur pour mettre à jour l'affichage
          fetchMe();
        }
      } catch (err) {
        alert("Erreur réseau.");
      }
    });
  }

