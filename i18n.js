/* UPRR App Store — lightweight i18n.
 * Detects device language (navigator.language); Spanish devices get the UI in
 * Spanish, everything else English. T("English source string") returns the
 * localized text, falling back to the source itself when no translation exists. */
(function () {
  const es = {
    "Today": "Hoy",
    "Charts": "Gráficos",
    "Categories": "Categorías",
    "Apps": "Apps",
    "Submit": "Publicar app",
    "My Apps": "Mis apps",
    "Audit": "Auditoría",
    "Admin": "Admin",
    "Sign in": "Iniciar sesión",
    "Sign In": "Iniciar sesión",
    "Sign out": "Cerrar sesión",
    "iOS build pending.": "Build de iOS pendiente.",
    "Incomplete build": "Compilación incompleta",
    "Images": "Imágenes",
    "Multi platform listing missing a required build — grading flag, not shown to students": "Listado Multi platform sin una compilación requerida — marca interna de evaluación, no se muestra a los estudiantes",
    "Screenshots required by the assignment: 8 images at the repo root": "Capturas requeridas por la asignación: 8 imágenes en la raíz del repositorio",
    "Only the Android build is published so far — it appears below once an .ipa release asset exists on GitHub.": "Por ahora solo se ha publicado la build de Android; aparecerá abajo en cuanto exista un .ipa en los releases de GitHub.",
    "Instructor-reviewed: the publisher's GitHub account matches this repository's owner.": "Revisado por el instructor: la cuenta de GitHub del publicador coincide con el dueño del repositorio.",
    "Create Account": "Crear cuenta",
    "Create my account": "Crear mi cuenta",
    "Publish app": "Publicar app",
    "Search the App Store": "Buscar en el App Store",
    "Search apps": "Buscar apps",
    "Email": "Correo",
    "Password": "Contraseña",
    "Your name": "Tu nombre",
    "(how you're credited)": "(cómo aparecerás)",
    "(min 8 characters)": "(mín. 8 caracteres)",
    "GitHub account": "Cuenta de GitHub",
    "— verifies the repos you post are yours": "— verifica que los repos que publicas son tuyos",
    "Display name": "Nombre visible",
    "— your developer credit": "— tu crédito como desarrollador",
    "GitHub handle": "Usuario de GitHub",
    "— we check it against the owner of your linked repos": "— lo comparamos con el dueño de tus repos",
    "Save changes": "Guardar cambios",
    "Close": "Cerrar",
    "Get": "Obtener",
    "Open": "Abrir",
    "Loading…": "Cargando…",
    "You're browsing as a guest. Sign in with your UPRR email to publish your own app.": "Estás navegando como invitado. Inicia sesión con tu correo UPRR para publicar tu propia app.",
    "Browsing is open to everyone — accounts (and publishing) are for UPRR students & faculty.": "Todos pueden navegar — las cuentas (y publicar) son para estudiantes y maestros de UPRR.",
    "A UPRR email is required — @uprr.edu.mx or @pr.upr.edu.": "Se requiere un correo UPRR — @uprr.edu.mx o @pr.upr.edu.",
    "e.g. Miguel Cruz": "ej. Miguel Cruz",
    "you@uprr.edu.mx": "tu@uprr.edu.mx",
    "your-github-handle": "tu-usuario-de-github",
    "github-handle": "usuario-de-github",
    "Account": "Cuenta",
    "No apps published yet.": "Aún no hay apps publicadas.",
    "You haven't published anything yet.": "Todavía no has publicado nada.",
    "Submit your first app": "Publica tu primera app",
    "Be the first to publish an app to the UPRR App Store!": "¡Sé el primero en publicar una app en el UPRR App Store!",
    "Sign in first": "Inicia sesión primero",
    "!Sign in first": "!Inicia sesión primero",
    "Repo URL": "URL del repo",
    "App name": "Nombre de la app",
    "Platform": "Plataforma",
    "Submit for review": "Enviar para revisión",
    "Submitting…": "Enviando…",
    "Your app was submitted for review! An admin will approve it soon.": "¡Tu app fue enviada a revisión! Un admin la aprobará pronto.",
    "Submissions": "Envíos",
    "Approve": "Aprobar",
    "Reject": "Rechazar",
    "Published": "Publicada",
    "Pending": "Pendiente",
    "Rejected": "Rechazada",
    "Demo": "Demo",
    "by": "por",
    "Updated": "Actualizado",
    "verified": "verificada",
    "See All": "Ver todo",
    "Top Free": "Apps gratuitas",
    "Featured": "Destacadas",
    "New Apps We Love": "Apps nuevas que nos encantan",
    "Information": "Información",
    "Ratings & Reviews": "Calificaciones y reseñas",
    "What's New": "Novedades",
    "Description": "Descripción",
    "App Support": "Soporte de la app",
    "Seller": "Vendedor",
    "Size": "Tamaño",
    "Category": "Categoría",
    "Age Rating": "Edad recomendada",
    "In-App Ads": "Anuncios en la app",
    "No": "No",
    "Yes": "Sí",
    // sidebar / shell
    "Submit App": "Publicar app",
    "Instructor · admin": "Profesor/a · admin",
    "flagged": "pendientes de revisión",
    // my apps view
    "Loading your listings…": "Cargando tus apps…",
    "⚠ under review · ": "⚠ en revisión · ",
    " · ✓ verified": " · ✓ verificada",
    "You haven't published anything yet": "Aún no has publicado nada",
    "Your first listing is one step away.": "Tu primera app está a un paso.",
    "Publish your app →": "Publica tu app →",
    // store / charts / categories empties + shelves
    "No apps on the shelf yet": "Todavía no hay apps en el estante",
    "Be the first — publishing takes about two minutes.": "Sé el primero — publicar toma unos dos minutos.",
    "Publish your app": "Publica tu app",
    "Create an account & publish": "Crea una cuenta y publica",
    "Nothing charted yet": "Todavía no hay nada en el gráfico",
    "Once students publish, every app lands here.": "Cuando los estudiantes publiquen, sus apps aparecerán aquí.",
    "No categories yet": "Aún no hay categorías",
    "Categories appear as soon as apps are published.": "Las categorías aparecen cuando se publican las apps.",
    // shared components
    "No description yet.": "Sin descripción todavía.",
    "Under instructor review": "En revisión del profesor/a",
    // download block + product page
    "Not available on": "No disponible en",
    "your Apple device": "tu dispositivo Apple",
    "this Android": "este Android",
    "only": "solo",
    "No installable build found yet.": "Aún no se encontró una versión instalable.",
    "Finding your latest build…": "Buscando tu última versión…",
    "The download link appears as soon as GitHub has a release with an .apk or .ipa.": "El enlace de descarga aparece en cuanto GitHub tenga un release con un .apk o .ipa.",
    "Check again": "Verificar de nuevo",
    "Check now": "Verificar ahora",
    "build (pre-release)": "versión preliminar",
    "download": "descarga",
    // download counts + real ranking (charts)
    "Downloads": "Descargas",
    "downloads": "descargas",
    "No downloads yet": "Aún sin descargas",
    "Ranked by downloads — updated every time a student gets the app.":
      "Clasificadas por descargas — se actualiza cada vez que un estudiante obtiene la app.",
    "Checking GitHub…": "Consultando GitHub…",
    "Source Code": "Código fuente",
    "Last Updated": "Última actualización",
    "under review": "en revisión",
    "hidden from store": "oculta de la tienda",
    "Screenshots": "Capturas de pantalla",
    "About This App": "Acerca de esta app",
    "Edit listing": "Editar la ficha",
    "✓ Approve flagged report": "✓ Aprobar reporte marcado",
    "Soft-remove: gone from the shelf, still here via its link (and the audit page)": "Ocultación suave: sale del estante, pero sigue disponible por su enlace (y en auditoría)",
    "Hide from store": "Ocultar de la tienda",
    "Put it back on the shelf": "Devolverla al estante",
    "Republish": "Republicar",
    "Hard delete…": "Borrado definitivo…",
    "🚩 Already flagged": "🚩 Ya marcada",
    "🏳️ Report a problem with this app": "🏳️ Reportar un problema con esta app",
    "App not found": "App no encontrada",
    "Back to the store": "Volver a la tienda",
    // submit flow (viewSubmit)
    "Submit your app": "Envía tu app",
    'Paste your GitHub repo link — we check it for you. Put <b>imagen1.png, imagen2.png…</b> (max 8) at the repo root as store art; the first one becomes your icon. Publish a release with an <span class="mono">.apk</span>/<span class="mono">.ipa</span> so students can download it.':
      'Pega el enlace del repo de GitHub — lo verificamos por ti. Coloca <b>imagen1.png, imagen2.png…</b> (máx 8) en la raíz del repo como arte para la tienda; el primero será tu icono. Publica un release con un <span class="mono">.apk</span>/<span class="mono">.ipa</span> para que los estudiantes lo descarguen.',
    "App name (optional — defaults to repo name)": "Nombre de la app (opcional — usa el nombre del repo)",
    "Android (.apk)": "Android (.apk)",
    "iOS (.ipa)": "iOS (.ipa)",
    "Multi platform (.apk + .ipa)": "Multiplataforma (.apk + .ipa)",
    "This looks like a": "Esto parece un proyecto",
    "it builds for Android and iOS together, so the listing is locked to": "compila para Android y iOS a la vez, así que el listado se bloquea en",
    "project": "proyecto",
    "Multi platform": "Multiplataforma",
    "Submit for review →": "Enviar para revisión →",
    "My submissions": "Mis envíos",
    "That doesn't look like a github.com repository link.": "Eso no parece un enlace de repositorio de github.com.",
    "Submitted!": "¡Enviado!",
    "is queued for review": "está en la cola para revisión",
    " · release found": " · release encontrado",
    "View listing →": "Ver la ficha →",
    "Submitted ✓": "Enviado ✓",
    "Nothing submitted yet.": "Aún no hay envíos.",
    "Approved · live": "Aprobada · publicada",
    // admin queue (viewAdmin)
    "Submissions queue": "Cola de envíos",
    "Student repo submissions from the store and Classroom. Approve publishes their listing; reject sends it back with a note.": "Envíos de repos de estudiantes desde la tienda y Classroom. Aprobar publica su ficha; rechazar la devuelve con una nota.",
    "⇩ Import from Classroom": "⇩ Importar de Classroom",
    "⟳ Sync roster": "⟳ Sincronizar roster",
    "App / student": "App / estudiante",
    "✓ Approve": "✓ Aprobar",
    "✕ Reject": "✕ Rechazar",
    // form / shared labels (round 3)
    "All Apps": "Todas las apps",
    "App": "App",
    "Repo": "Repo",
    "Status": "Estado",
    "Note": "Nota",
    "No submissions yet.": "Aún no hay envíos.",
    "Cancel": "Cancelar",
    "Edit": "Editar",
    "Developer": "Desarrollador/a",
    "App ID": "ID de la app",
    "Edit Listing": "Editar ficha",
    "Publish": "Publicar",
    "Publish a new app": "Publicar una app nueva",
    "Publish my app →": "Publica mi app →",
    "Everything students see on your shelf.": "Todo lo que ven los estudiantes en tu estante.",
    "Shown big on your app page.": "Se muestra grande en la página de tu app.",
    "(your store page)": "(tu página en la tienda)",
    "letters, numbers and dashes — becomes the page #/app/&lt;id&gt;": "letras, números y guiones — se convierte en la página #/app/&lt;id&gt;",
    "Short description": "Descripción corta",
    "(shown on the shelf)": "(se muestra en el estante)",
    "One good sentence about your app.": "Una buena frase sobre tu app.",
    "≤ 200 characters": "máx. 200 caracteres",
    "What does it do? Why is it cool? What did you learn building it?": "¿Qué hace? ¿Por qué es genial? ¿Qué aprendiste construyéndola?",
    "GitHub repository": "Repositorio de GitHub",
    "The download button automatically points at the newest .apk/.ipa in this repo's GitHub releases — and we check it really is yours.": "El botón de descarga apunta automáticamente al .apk/.ipa más reciente en los releases de este repo — y verificamos que realmente sea tuyo.",
    "Screenshots come next: publish first, then add up to 8 marketing shots from your listing's edit page.": "Las capturas van después: publica primero, luego agrega hasta 8 imágenes desde la página de edición de tu ficha.",
    "Unpublish": "Despublicar",
    "Preview": "Vista previa",
    "Publish gate passes.": "La puerta de publicación se cumple.",
    "No listing attached yet — nothing to preview beyond the repo.": "Aún no hay listado adjunto — nada que previsualizar más allá del repositorio.",
    "Note for the student (why this goes back to them as a draft):": "Nota para el estudiante (por qué vuelve como borrador):",
    "Instructor note:": "Nota del instructor:",
    "Sent back as a draft by your instructor:": "Devuelto como borrador por tu instructor:",
    "Withdraw (hide)": "Retirar (ocultar)",
    "Choose icon…": "Elegir icono…",
    // admin page (round 4)
    "Couldn't load admin data": "No se pudieron cargar los datos de administración",
    "Check the connection and hit refresh.": "Revisa la conexión y refresca.",
    "via Classroom": "vía Classroom",
    "Accounts": "Cuentas",
    "Email": "Correo",
    "Name (editable)": "Nombre (editable)",
    "GitHub handle": "Usuario de GitHub",
    "Role": "Rol",
    "admin": "admin",
    "student": "estudiante",
    "No accounts yet.": "Aún no hay cuentas.",
    "Audit log": "Registro de auditoría",
    "When": "Cuándo",
    "Who": "Quién",
    "Action": "Acción",
    "Listing": "Ficha",
    "Details": "Detalles",
    "Nothing yet — actions will appear here as students sign up and publish.": "Aún nada — las acciones aparecerán aquí cuando los estudiantes se registren y publiquen.",
    "Save": "Guardar",
    "Reset": "Restablecer",
    "Back to defaults": "Volver a los valores por defecto",
    "Reset this user's name & handle to defaults?": "¿Restablecer el nombre y usuario de GitHub de este estudiante?",
    "Roster synced": "Roster sincronizado",
    "Reason for rejection (sent back to the student):": "Motivo del rechazo (se le envía al estudiante):",
    "Approved — listing is live.": "Aprobada — la ficha está publicada.",
    "Rejected.": "Rechazada.",
    // 404 + admin misc (round 5)
    "404 — that page doesn't exist.": "404 — esa página no existe.",
    "Imported": "Importadas",
    "submission": "enviada",
    "submissions": "envíos",
    "errors": "errores",
    "syncing roster…": "sincronizando roster…",
    "importing from Classroom…": "importando desde Classroom…",
    // auto-reject on submit (unmet assignment requirements)
    "was auto-rejected — these requirements aren't met yet:": "fue rechazada automáticamente — estos requisitos aún no se cumplen:",
    "Fix them and submit the same repo link again — it refreshes this listing automatically.":
      "Corrígelos y vuelve a enviar el mismo enlace del repo — así se actualiza esta ficha sola.",
    "Auto-rejected — see what's missing": "Rechazada automáticamente — mira qué falta",
    "auto-rejected": "rechazada automáticamente",
    "these would get it auto-rejected:": "esto haría que se rechazara sola:",
    "this repo is already in the store as": "este repo ya está en la tienda como",
    "edit that listing instead of publishing it a second time.": "edita ese listado en vez de publicarlo otra vez.",

    // deadline countdown banner + post-deadline read-only state
    "Submissions close in": "Las entregas cierran en",
    "Closing soon": "Cierra pronto",
    "submissions end in": "las entregas terminan en",
    "left": "restante",
    "Submissions are closed": "Las entregas están cerradas",
    "the store is read-only until your instructor reopens it.":
      "la tienda está en solo lectura hasta que tu profesor la reactive.",
    "Publish your app to the store": "Publica tu app en la tienda",
    "Submissions are closed — the deadline has passed.":
      "Las entregas están cerradas — ya pasó la fecha límite.",
    "The submission deadline has passed — the store is read-only until your instructor reopens it. Your existing apps and listings stay live.":
      "Ya pasó la fecha límite de entregas: la tienda está en solo lectura hasta que tu profesor la reactive. Tus apps y fichas siguen publicadas."
  };

  let lang = (navigator.language || "en").toLowerCase();
  const useEs = lang.startsWith("es");
  window.__I18N__ = { lang: useEs ? "es" : "en" };
  try { document.documentElement.lang = useEs ? "es" : lang; } catch {}

  window.T = function (s) {
    if (!useEs || typeof s !== "string") return s;
    return es[s] !== undefined ? es[s] : s;
  };

  // Translate static DOM text/placeholder/label content marked with data-i18n,
  // plus any element whose exact text matches a known English phrase.
  window.applyI18n = function (root) {
    if (!useEs) return;
    root = root || document.body;
    const walk = (node) => {
      for (const el of node.querySelectorAll("[data-i18n]")) {
        const k = el.getAttribute("data-i18n");
        if (es[k]) el.textContent = es[k];
      }
      for (const el of node.querySelectorAll("[placeholder]")) {
        const k = el.getAttribute("placeholder");
        if (es[k]) el.setAttribute("placeholder", es[k]);
      }
    };
    walk(root);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => applyI18n(document));
  } else {
    applyI18n(document);
  }
})();