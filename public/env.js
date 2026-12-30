// En développement : vide, Vite fournit les valeurs via import.meta.env.
// En production (image Docker), nginx sert à la place le fichier généré au
// démarrage du conteneur par docker/runtime-config.sh.
window.__ENV__ = {};
