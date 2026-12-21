"use client";

import { useEffect, useRef } from "react";

/**
 * Rodapé: "De onde veio o guia?". Um <details> nativo, então abre e fecha sem
 * JavaScript e no teclado. O balão abre para cima, alinhado à direita, no vão
 * entre os contatos e o rodapé. Aqui só se acrescenta fechar com Esc e com um
 * clique fora. O motor do jardim lê `open` para levar o guia até o balão e
 * acendê-lo com a lanterna (`data-luz`).
 */
export function Historia({ pergunta, texto }: { pergunta: string; texto: string }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // click, não pointerdown: no celular, encostar o dedo para rolar não fecha o balão
    const fora = (e: MouseEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.open = false;
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !el.open) return;
      el.open = false;
      el.querySelector("summary")?.focus();
    };
    document.addEventListener("click", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("click", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, []);

  return (
    <details className="historia" data-historia ref={ref}>
      <summary>{pergunta}</summary>
      <p className="historia-balao">{texto}</p>
    </details>
  );
}
