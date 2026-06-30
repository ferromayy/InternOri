export function esTipoPackaging(tipoProducto: string) {
  const n = tipoProducto
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  return /packaging|bolsa|lata|caja|etiqueta|pack|valvula|film/.test(n);
}
