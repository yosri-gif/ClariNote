import { Observable, Http } from "@nativescript/core";

export function onNavigatingTo(args) {
  const page = args.object;

  if (!page.bindingContext) {
    page.bindingContext = new Observable({
      texte: "",
      titre: "",
      resume: "",
      motsCles: "",
      erreur: "",
      chargement: false
    });
  }
}

export async function onAnalyser(args) {
  const page = args.object.page;
  const modele = page.bindingContext;

  if (modele.get("chargement")) return;

  const texte = (modele.get("texte") || "").trim();

  if (!texte) {
    modele.set("erreur", "Écris un texte avant de lancer l'analyse.");
    return;
  }

  page.getViewById("texteSource").dismissSoftInput();

  modele.set("erreur", "");
  modele.set("titre", "");
  modele.set("resume", "");
  modele.set("motsCles", "");
  modele.set("chargement", true);

  try {
    const reponse = await Http.request({
      url: "http://10.0.2.2:3000/analyser",
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      content: JSON.stringify({ texte }),
      timeout: 180000
    });

    if (reponse.statusCode !== 200) {
      throw new Error(`Erreur du serveur : ${reponse.statusCode}`);
    }

    const resultat = reponse.content.toJSON();

    if (
      typeof resultat.titre !== "string" ||
      typeof resultat.resume !== "string" ||
      !Array.isArray(resultat.motsCles)
    ) {
      throw new Error("Le serveur a renvoyé une réponse inattendue.");
    }

    modele.set("titre", resultat.titre);
    modele.set("resume", resultat.resume);
    modele.set("motsCles", resultat.motsCles.join(", "));
  } catch (erreur) {
    console.error("Analyse impossible :", erreur);

    modele.set(
      "erreur",
      "Analyse impossible. Vérifie que ton API et Ollama sont démarrés. " +
        (erreur.message || "")
    );
  } finally {
    modele.set("chargement", false);
  }
}
