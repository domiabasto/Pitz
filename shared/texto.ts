/** Minúsculas, sin acentos y con espacios simples: para buscar «balatas tsuru» igual que «Balatas TSURÚ». */
export function normalizarTexto(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s\-./]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Palabras de búsqueda (sin vacías ni de 1 letra). */
export function terminosBusqueda(q: string): string[] {
  return Array.from(new Set(normalizarTexto(q).split(" ").filter((t) => t.length >= 2))).slice(0, 8);
}
