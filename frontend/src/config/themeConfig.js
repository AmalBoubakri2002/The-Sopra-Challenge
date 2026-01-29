import recrutementLogo from "../assets/theme-logos/recrutement.png";
import rseLogo from "../assets/theme-logos/rse.png";
import formationsLogo from "../assets/theme-logos/formations.png";
import histoireLogo from "../assets/theme-logos/histoire.png";
import integrationLogo from "../assets/theme-logos/integration.png";

export const THEME_CONFIG = {
  recrutement: {
    label: "Recrutement",
    color: "#ef7d00",
    logo: recrutementLogo,
  },
  rse: {
    label: "Bien-être & RSE",
    color: "#cf022b",
    logo: rseLogo,
  },
  formations: {
    label: "Évolutions & Formations",
    color: "#4D1D82",
    logo: formationsLogo,
  },
  histoire: {
    label: "Histoire de Sopra Steria",
    color: "#8b1d82",
    logo: histoireLogo,
  },
  integration: {
    label: "Intégration",
    color: "#ef7d00",
    logo: integrationLogo,
  },
};

/**
 * Transforme le nom venant du backend en clé THEME_CONFIG
 */
export function getThemeFromName(themeName = "") {
  const name = themeName.toLowerCase();

  if (name.includes("recrut")) return THEME_CONFIG.recrutement;
  if (name.includes("rse") || name.includes("bien")) return THEME_CONFIG.rse;
  if (name.includes("forma") || name.includes("evol"))
    return THEME_CONFIG.formations;
  if (name.includes("histoire")) return THEME_CONFIG.histoire;
  if (name.includes("intégr") || name.includes("integr"))
    return THEME_CONFIG.integration;

  return null;
}
