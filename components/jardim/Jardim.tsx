"use client";

import { useLayoutEffect } from "react";

import { iniciarJardim } from "./motor";

/**
 * Liga o motor do jardim na montagem (antes da pintura: numa volta de página de caso a rolagem já é restaurada no primeiro quadro). Não renderiza nada: o motor
 * trabalha sobre o HTML do servidor (marcado com `data-*`) e só acrescenta.
 */
export function Jardim() {
  useLayoutEffect(() => iniciarJardim(), []);
  return null;
}
