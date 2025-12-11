const translations = {
  fr: {
    index_title: "Bienvenue",
    index_subtitle:
      "Crée un compte, remplis le questionnaire et reçois un programme complet d’entraînement + style de vie.",
    login_title: "Connexion",
    register_title: "Créer un compte",
    login_email: "Email",
    login_password: "Mot de passe",
    login_button: "Se connecter",
    register_name: "Nom / Pseudo",
    register_email: "Email",
    register_password: "Mot de passe",
    register_button: "S’inscrire",
    tagline_main: "Construis ton physique comme un film de cinéma.",
    footer_signature: "Created by Vincent HOHL – Founder & President",

    app_main_title: "Questionnaire & programme",
    app_subtitle:
      "Réponds simplement aux questions. À la fin, ton programme complet sera généré automatiquement. Ceci n’est pas un avis médical.",
    tagline_app: "Ton architecte de physique personnel.",
  },

  en: {
    index_title: "Welcome",
    index_subtitle:
      "Create an account, fill in the questionnaire and get a full training + lifestyle plan.",
    login_title: "Log in",
    register_title: "Create an account",
    login_email: "Email",
    login_password: "Password",
    login_button: "Log in",
    register_name: "Name / Username",
    register_email: "Email",
    register_password: "Password",
    register_button: "Sign up",
    tagline_main: "Build your body like a movie physique.",
    footer_signature: "Created by Vincent HOHL – Founder & President",

    app_main_title: "Questionnaire & program",
    app_subtitle:
      "Simply answer the questions. At the end, your full program will be generated automatically. This is not medical advice.",
    tagline_app: "Your personal physique architect.",
  },

  es: {
    index_title: "Bienvenido",
    index_subtitle:
      "Crea una cuenta, rellena el cuestionario y recibe un plan completo de entrenamiento y estilo de vida.",
    login_title: "Iniciar sesión",
    register_title: "Crear una cuenta",
    login_email: "Correo electrónico",
    login_password: "Contraseña",
    login_button: "Entrar",
    register_name: "Nombre / Apodo",
    register_email: "Correo electrónico",
    register_password: "Contraseña",
    register_button: "Registrarse",
    tagline_main: "Construye tu físico como un cuerpo de película.",
    footer_signature: "Created by Vincent HOHL – Founder & President",

    app_main_title: "Cuestionario y programa",
    app_subtitle:
      "Responde simplemente a las preguntas. Al final, tu programa completo se generará automáticamente. Esto no es un consejo médico.",
    tagline_app: "Tu arquitecto de físico personal.",
  },
};

function applyTranslations(lang) {
  const dict = translations[lang] || translations.fr;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) {
      el.textContent = dict[key];
    }
  });
}

function initLang() {
  const select = document.getElementById("lang-select");
  let current = localStorage.getItem("lang") || "fr";

  if (select) {
    select.value = current;
    select.addEventListener("change", (e) => {
      const chosen = e.target.value;
      localStorage.setItem("lang", chosen);
      applyTranslations(chosen);
    });
  }

  applyTranslations(current);
}

document.addEventListener("DOMContentLoaded", initLang);
