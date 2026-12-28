/** Mr Sylvester, grand patron. Personnage original, dessiné en pixels pour le jeu, sur une grille de 32. */
export const Portrait = () => (
  <svg className="icon" width="64" height="64" viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#008080" d="M0 0h32v32H0z" />
    {/* Épaules de déménageur, costume rayé, chemise, cravate et épingle en or. */}
    <path fill="#000" d="M9 22h14v1h5v1h3v2h1v6H0v-6h1v-2h3v-1h5z" />
    <path fill="#303050" d="M9 23h14v1h5v1h2v2h1v5H1v-5h1v-2h2v-1h5z" />
    <path fill="#7070a0" d="M4 25h1v7H4zM7 24h1v8H7zM24 24h1v8h-1zM27 25h1v7h-1z" />
    <path fill="#fff" d="M11 23h10v3h-1v2h-1v2h-1v2h-4v-2h-1v-2h-1v-2h-1z" />
    <path fill="#c00000" d="M14 25h4v2h-1v1h1v4h-4v-4h1v-1h-1z" />
    <path fill="#ffe000" d="M13 29h6v1h-6z" />
    {/* Cou large, mâchoire carrée. */}
    <path fill="#000" d="M9 2h13v1h2v2h1v6h1v4h-1v6h-1v2h-2v1h-2v1h-8v-1h-2v-1H8v-2H7v-6H6v-4h1V5h1V3h1z" />
    <path fill="#f0b088" d="M8 7h16v4h1v3h-1v6h-1v2h-2v1h-2v1h-6v-1h-2v-1H9v-2H8v-6H7v-3h1z" />
    <path fill="#c07850" d="M22 9h2v2h1v3h-1v6h-1v2h-2v1h-2v1h-6v-1h6v-1h2v-2h1zM15 21h2v1h-2z" />
    {/* Cheveux argentés, plaqués en arrière. */}
    <path fill="#a8a8b0" d="M9 3h13v1h1v1h1v5h-1V8h-2V7H10v1H9v2H8V5h1z" />
    <path fill="#e8e8f0" d="M10 4h8v1h-8zM11 6h9v1h-9z" />
    {/* Sourcils épais, l'un levé ; paupières lourdes. */}
    <path fill="#505058" d="M10 11h5v1h-5zM17 10h2v-1h4v1h-2v1h-4z" />
    <path fill="#fff" d="M10 13h4v1h-4zM18 13h4v1h-4z" />
    <path fill="#000" d="M10 12h4v1h-4zM18 12h4v1h-4zM12 13h1v1h-1zM19 13h1v1h-1z" />
    {/* Nez, puis la bouche de travers et sa dent en or. */}
    <path fill="#c07850" d="M16 13h1v3h1v1h-4v-1h2z" />
    <path fill="#701010" d="M11 18h4v1h3v1h4v1h-5v-1h-3v-1h-3z" />
    <path fill="#fff" d="M15 20h2v1h-2z" />
    <path fill="#ffe000" d="M18 20h1v1h-1z" />
  </svg>
);
