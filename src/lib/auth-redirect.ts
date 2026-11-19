/** Rutas internas permitidas después del login (evita open redirect). */
export function safeRedirectPath(from: string | null | undefined): string {
  if (!from || typeof from !== "string") return "/dashboard";

  let path = from.trim();
  if (!path.startsWith("/")) return "/dashboard";
  if (path.startsWith("//")) return "/dashboard";
  if (path.includes("://")) return "/dashboard";

  if (path === "/") return "/dashboard";
  if (!path.startsWith("/dashboard")) return "/dashboard";

  return path;
}

export function labelRedirectPath(path: string): string {
  const base = path.split("#")[0]?.split("?")[0] ?? path;
  if (base === "/dashboard") return "Inicio";
  if (base.startsWith("/dashboard")) return "Panel";
  return "tu destino";
}
