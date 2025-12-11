const express = require("express");
const session = require("express-session");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

// S'assurer que le dossier data existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sécurité basique des headers
app.use(helmet());

// Limiters pour éviter le brute-force sur login / register
const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // 20 requêtes / 5 min par IP
  message: { error: "Trop de tentatives. Réessaie dans quelques minutes." },
});

// Sessions
app.use(
  session({
    secret: process.env.SESSION_SECRET || "DEV_SECRET_CHANGE_ME",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // en prod derrière HTTPS => true
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 jours
    },
  })
);

// Fichiers statiques
app.use(express.static(path.join(__dirname, "public")));

// ---------------- Fonctions utilitaires ----------------

function loadUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  const raw = fs.readFileSync(USERS_FILE, "utf-8") || "[]";
  return JSON.parse(raw);
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function findUserIndexById(users, id) {
  return users.findIndex((u) => u.id === id);
}

// Validation email simple
function isValidEmail(email) {
  if (typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Validation inscription
function validateRegister({ email, password, name }) {
  if (!email || !password || !name) {
    return "Tous les champs sont obligatoires.";
  }
  if (!isValidEmail(email)) {
    return "Email invalide.";
  }
  if (password.length < 6) {
    return "Le mot de passe doit faire au moins 6 caractères.";
  }
  if (name.length < 2 || name.length > 40) {
    return "Le nom/pseudo doit faire entre 2 et 40 caractères.";
  }
  return null;
}

// Validation profil
function validateProfile(body) {
  const errors = [];

  function ensureNumber(name, min, max) {
    const value = Number(body[name]);
    if (Number.isNaN(value) || value < min || value > max) {
      errors.push(`${name} doit être entre ${min} et ${max}.`);
    }
    return value;
  }

  const age = ensureNumber("age", 10, 90);
  const weight = ensureNumber("weight", 30, 250);
  const height = ensureNumber("height", 130, 220);
  const daysPerWeek = ensureNumber("daysPerWeek", 2, 7);
  const dailyTimeMinutes = ensureNumber("dailyTimeMinutes", 20, 120);

  const level = body.level;
  if (!["debutant", "intermediaire", "avance"].includes(level)) {
    errors.push("Niveau invalide.");
  }

  const goal = body.goal;
  if (!["prise_masse", "perte_gras", "recomp"].includes(goal)) {
    errors.push("Objectif invalide.");
  }

  const goalDescription = body.goalDescription || "";
  if (goalDescription.length > 500) {
    errors.push("La description de l’objectif est trop longue (500 caractères max).");
  }

  const physiqueModel = body.physiqueModel || "";
  if (physiqueModel.length > 100) {
    errors.push("Le modèle de physique est trop long (100 caractères max).");
  }

  const sportType = body.sportType || "";
  if (sportType.length > 100) {
    errors.push("Le type de sport est trop long (100 caractères max).");
  }

  return { errors, age, weight, height, daysPerWeek, dailyTimeMinutes };
}

// -------- Génération du programme personnalisé --------

function generateProgram(profile) {
  const {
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
  } = profile;

  const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const usedDays = days.slice(0, Math.min(daysPerWeek || 3, 6));

  let style;
  if (daysPerWeek >= 5) style = "split-complet";
  else if (daysPerWeek >= 3) style = "haut-bas";
  else style = "full-body";

  const trainingPlan = {};
  usedDays.forEach((day, index) => {
    let focusBase;
    if (style === "split-complet") {
      const cycle = ["Pecs/Épaules/Triceps", "Dos/Biceps", "Jambes/Abdos"];
      focusBase = cycle[index % cycle.length];
    } else if (style === "haut-bas") {
      focusBase = index % 2 === 0 ? "Haut du corps" : "Bas du corps + abdos";
    } else {
      focusBase = "Full body";
    }

    let focus = focusBase;
    if (preferredMuscle === "pecs" && !focusBase.includes("Pecs") && index === 0) {
      focus = "Pecs / haut du corps";
    } else if (preferredMuscle === "bras" && index === 1) {
      focus = "Bras (biceps / triceps) + dos";
    } else if (preferredMuscle === "abdos" && index === usedDays.length - 1) {
      focus += " avec accent abdos";
    }

    const exos = [];
    const hasDumbbells = equipment.includes("haltères");
    const hasBands = equipment.includes("élastiques");
    const hasBody = equipment.includes("poids_du_corps");

    if (environment === "gym") {
      exos.push("Développé couché barre ou haltères");
      exos.push("Tirage horizontal poulie ou rowing barre");
      exos.push("Presse à cuisses ou squat guidé");
    } else {
      if (hasDumbbells || hasBody) {
        exos.push("Pompes ou développé haltères sur lit/banquette");
        exos.push("Rowing haltères unilatéral ou avec élastique");
        exos.push("Fentes avant ou squat au poids du corps");
      }
    }

    if (hasDumbbells) {
      exos.push("Curl biceps avec haltères");
      exos.push("Extensions triceps au-dessus de la tête avec haltère");
    }
    if (hasBands) {
      exos.push("Face pull avec élastique");
      exos.push("Tirage vertical ou horizontal avec élastique");
    }
    exos.push("Abdos : gainage, crunchs, relevés de jambes (selon niveau)");

    const targetTime = dailyTimeMinutes || 45;
    let setsPerExercise;
    if (targetTime <= 35) setsPerExercise = 3;
    else if (targetTime <= 60) setsPerExercise = 4;
    else setsPerExercise = 5;

    trainingPlan[day] = {
      focus,
      exercises: exos,
      durationMinutes: targetTime,
      setsPerExercise,
      notes:
        "Échauffement 5–10 min, mouvement contrôlé, 60–90s de repos. Adapter la charge pour être en difficulté sur les 2 dernières répétitions.",
    };
  });

  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);

  let baseCalories = 22 * weight;
  if (goal === "prise_masse") baseCalories += 250;
  if (goal === "perte_gras") baseCalories -= 300;

  let budgetText;
  if (budgetFood === "low") {
    budgetText =
      "Prioriser riz, pâtes, œufs, lait, thon, poulet en promo, surgelés nature, fruits/légumes de saison. Éviter les produits transformés chers.";
  } else if (budgetFood === "medium") {
    budgetText =
      "Possibilité d’intégrer viandes maigres, poissons, yaourts nature, oléagineux en petites quantités, céréales complètes.";
  } else {
    budgetText =
      "Budget confortable : varier les sources (poulet, bœuf maigre, poissons gras, légumineuses, fruits à coque, huiles de qualité).";
  }

  let sportText;
  if (alreadySport === "yes" && sportType) {
    sportText = `Tu pratiques déjà : ${sportType}. Conserve cette activité 1 à 3 fois par semaine en dehors des séances musculation pour garder du plaisir et du cardio.`;
  } else if (alreadySport === "no") {
    sportText =
      "Ajouter 1–2 séances de sport plaisir (footing léger, basket, foot avec les amis, vélo, natation…) peut accélérer la perte de gras et améliorer ton cardio.";
  } else {
    sportText =
      "Une activité cardio ou de loisir 1–3 fois par semaine est idéale pour compléter la musculation.";
  }

  let goalText = "";
  if (physiqueModel && physiqueModel.trim() !== "") {
    goalText += `Objectif visuel inspiré de : ${physiqueModel}. `;
  }
  if (goalDescription && goalDescription.trim() !== "") {
    goalText += goalDescription;
  } else {
    if (goal === "prise_masse")
      goalText += "Objectif : prendre du muscle de manière propre, avec un léger surplus calorique.";
    if (goal === "perte_gras")
      goalText += "Objectif : baisser le taux de gras tout en conservant un maximum de muscle.";
    if (goal === "recomp")
      goalText +=
        "Objectif : recomposition corporelle, progression progressive en force avec un poids relativement stable.";
  }

  return {
    meta: {
      style,
      durationWeeks,
      bmi: Math.round(bmi * 10) / 10,
      suggestedCalories: Math.round(baseCalories),
      environment,
      daysPerWeek,
      dailyTimeMinutes,
      preferredMuscle,
      goal,
      physiqueModel,
      sleep,
      activity,
      meals,
      dumbbellMax,
    },
    trainingPlan,
    lifestyle: {
      sleep: "7–9 heures de sommeil par nuit avec des horaires réguliers.",
      water: "1,5 à 2,5 L d’eau par jour (plus si forte chaleur ou sport).",
      steps: "Objectif 7 000 – 10 000 pas par jour si possible.",
      sportText,
    },
    nutrition: {
      calories: Math.round(baseCalories),
      budgetText,
      simpleRules: [
        "À chaque repas : une source de protéine (œufs, poulet, thon, yaourt grec…).",
        "Remplir la moitié de l’assiette avec des légumes au moins une fois par jour.",
        "Limiter sodas, fast-food, alcool, snacks ultra transformés.",
      ],
    },
    goalSummary: goalText,
  };
}

// ---------------- ROUTES FORMULAIRES (LOGIN / REGISTER) ----------------

// Inscription via le formulaire HTML
app.post("/register", authLimiter, async (req, res) => {
  const { email, password, name } = req.body;

  const validationError = validateRegister({ email, password, name });
  if (validationError) {
    return res
      .status(400)
      .send(
        `<p>${validationError}</p><p><a href="/">Retour à l'accueil</a></p>`
      );
  }

  const users = loadUsers();
  if (users.find((u) => u.email === email)) {
    return res
      .status(400)
      .send(
        `<p>Un compte existe déjà avec cet email.</p><p><a href="/">Retour à l'accueil</a></p>`
      );
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = {
      id: Date.now().toString(),
      email,
      passwordHash,
      name,
      profile: null,
      program: null,
      stats: [],
    };

    users.push(newUser);
    saveUsers(users);

    req.session.userId = newUser.id;
    res.redirect("/questionnaire.html");
  } catch (err) {
    console.error("Erreur hash mot de passe:", err);
    res
      .status(500)
      .send(
        `<p>Erreur serveur lors de l'inscription.</p><p><a href="/">Retour à l'accueil</a></p>`
      );
  }
});

// Connexion via le formulaire HTML
app.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body;
  const users = loadUsers();
  const user = users.find((u) => u.email === email);

  if (!user) {
    return res
      .status(401)
      .send(
        `<p>Email ou mot de passe incorrect.</p><p><a href="/">Retour à l'accueil</a></p>`
      );
  }

  try {
    const ok = await bcrypt.compare(password, user.passwordHash || "");
    if (!ok) {
      return res
        .status(401)
        .send(
          `<p>Email ou mot de passe incorrect.</p><p><a href="/">Retour à l'accueil</a></p>`
        );
    }

    req.session.userId = user.id;
    res.redirect("/questionnaire.html");
  } catch (err) {
    console.error("Erreur comparaison mot de passe:", err);
    res
      .status(500)
      .send(
        `<p>Erreur serveur lors de la connexion.</p><p><a href="/">Retour à l'accueil</a></p>`
      );
  }
});

// ---------------- ROUTES API (utilisées par questionnaire/programme) ----------------

// Endpoint API d'inscription (pour usage futur si besoin)
app.post("/api/register", authLimiter, async (req, res) => {
  const { email, password, name } = req.body;

  const validationError = validateRegister({ email, password, name });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const users = loadUsers();
  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ error: "Un compte existe déjà avec cet email." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = {
      id: Date.now().toString(),
      email,
      passwordHash,
      name,
      profile: null,
      program: null,
      stats: [],
    };

    users.push(newUser);
    saveUsers(users);

    req.session.userId = newUser.id;
    res.json({ message: "Inscription réussie", name: newUser.name });
  } catch (err) {
    console.error("Erreur hash mot de passe:", err);
    res.status(500).json({ error: "Erreur serveur lors de l’inscription." });
  }
});

// Endpoint API de login (pour usage futur si besoin)
app.post("/api/login", authLimiter, async (req, res) => {
  const { email, password } = req.body;
  const users = loadUsers();
  const user = users.find((u) => u.email === email);

  if (!user) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect." });
  }

  try {
    const ok = await bcrypt.compare(password, user.passwordHash || "");
    if (!ok) {
      return res.status(401).json({ error: "Email ou mot de passe incorrect." });
    }

    req.session.userId = user.id;
    res.json({ message: "Connexion réussie", name: user.name });
  } catch (err) {
    console.error("Erreur comparaison mot de passe:", err);
    res.status(500).json({ error: "Erreur serveur lors de la connexion." });
  }
});

// Déconnexion
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Déconnexion réussie" });
  });
});

// Infos utilisateur connecté
app.get("/api/me", (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Non connecté." });

  const users = loadUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return res.status(401).json({ error: "Utilisateur introuvable." });

  if (!user.stats) user.stats = [];
  res.json({
    name: user.name,
    email: user.email,
    profile: user.profile,
    program: user.program,
    stats: user.stats,
  });
});

// Sauvegarde profil + génération de programme
app.post("/api/profile", (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Non connecté." });

  const validation = validateProfile(req.body);
  if (validation.errors.length > 0) {
    return res.status(400).json({ error: validation.errors.join(" ") });
  }

  const {
    sex,
    level,
    goal,
    daysPerWeek,
    durationWeeks,
    equipment,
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
  } = req.body;

  const users = loadUsers();
  const userIndex = findUserIndexById(users, userId);
  if (userIndex === -1) return res.status(401).json({ error: "Utilisateur introuvable." });

  const profile = {
    age: validation.age,
    weight: validation.weight,
    height: validation.height,
    sex,
    level,
    goal,
    daysPerWeek: Number(daysPerWeek),
    durationWeeks: Number(durationWeeks || 8),
    equipment: Array.isArray(equipment) ? equipment : [equipment].filter(Boolean),
    dailyTimeMinutes: validation.dailyTimeMinutes,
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
    dumbbellMax: dumbbellMax ? Number(dumbbellMax) : null,
  };

  const program = generateProgram(profile);

  users[userIndex].profile = profile;
  users[userIndex].program = program;
  if (!users[userIndex].stats) users[userIndex].stats = [];
  saveUsers(users);

  res.json({ profile, program });
});

// Stats : récupérer
app.get("/api/stats", (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Non connecté." });

  const users = loadUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return res.status(401).json({ error: "Utilisateur introuvable." });

  if (!user.stats) user.stats = [];
  res.json({ stats: user.stats });
});

// Stats : ajouter une entrée
app.post("/api/stats", (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Non connecté." });

  const { date, weight, note } = req.body;
  if (!weight) {
    return res.status(400).json({ error: "Le poids est obligatoire." });
  }

  const users = loadUsers();
  const userIndex = findUserIndexById(users, userId);
  if (userIndex === -1) return res.status(401).json({ error: "Utilisateur introuvable." });

  if (!users[userIndex].stats) users[userIndex].stats = [];

  const entry = {
    id: Date.now().toString(),
    date: date || new Date().toISOString().slice(0, 10),
    weight: Number(weight),
    note: (note || "").slice(0, 300),
  };

  users[userIndex].stats.unshift(entry);
  if (users[userIndex].stats.length > 60) {
    users[userIndex].stats = users[userIndex].stats.slice(0, 60);
  }

  saveUsers(users);
  res.json({ stats: users[userIndex].stats });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});
