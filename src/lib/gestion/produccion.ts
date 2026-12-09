/** Cálculos de tueste a partir de pesos que carga el usuario. */

export type TuesteCalculo = {
  mermaKg: number;
  mermaPct: number;
  rendimientoPct: number;
};

export function calcularTueste(verde: number, tostado: number): TuesteCalculo {
  if (!Number.isFinite(verde) || verde <= 0) {
    throw new Error("El peso verde debe ser mayor a 0");
  }
  if (!Number.isFinite(tostado) || tostado <= 0) {
    throw new Error("El peso tostado debe ser mayor a 0");
  }
  if (tostado > verde) {
    throw new Error("El peso tostado no puede ser mayor que el verde");
  }
  const mermaKg = Math.round((verde - tostado) * 10000) / 10000;
  const mermaPct = Math.round((mermaKg / verde) * 10000) / 100; // 2 decimales %
  const rendimientoPct = Math.round((tostado / verde) * 10000) / 100;
  return { mermaKg, mermaPct, rendimientoPct };
}

export function labelEstadoProduccion(estado: string) {
  switch (estado) {
    case "borrador":
      return "Borrador";
    case "en_proceso":
      return "En proceso";
    case "completada":
      return "Completada";
    case "anulada":
      return "Anulada";
    default:
      return estado;
  }
}
