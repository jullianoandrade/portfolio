"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { CHAVE_VOLTA } from "@/components/jardim/motor";

/**
 * "Voltar ao portfólio", no topo e no fim da página de caso: os dois fazem a
 * mesma coisa. Se a sessão lembra onde o visitante estava na home, a volta
 * não rola (`scroll={false}`): a home restaura a posição antes da primeira
 * pintura e o topo nunca aparece. Com View Transitions, a página do caso
 * desliza para a direita e some, e a home já aparece no cartão de origem;
 * sem elas (ou com movimento reduzido), a troca é instantânea e já posicionada.
 */
export function VoltarLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  const aoClicar = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    let lembra = false;
    try {
      const ret = JSON.parse(
        sessionStorage.getItem("jardim-retorno") ?? "null",
      ) as { p?: string } | null;
      lembra = !!ret && ret.p === href.split("#")[0];
      sessionStorage.setItem(CHAVE_VOLTA, String(Date.now()));
    } catch {
      /* sem sessionStorage: volta normal, pela âncora */
    }
    // sem posição lembrada: navegação normal (o roteador rola até a âncora)
    if (!lembra) return;
    e.preventDefault();
    const ir = () => router.push(href, { scroll: false });
    const html = document.documentElement;
    const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm || typeof document.startViewTransition !== "function") return ir();
    html.classList.add("vt-volta");
    const vt = document.startViewTransition(
      () =>
        new Promise<void>((resolver) => {
          // a home avisa quando está posicionada e com o guia encaixado; rede de segurança de 1,5 s
          const fim = setTimeout(resolver, 1500);
          window.__jardimPronto = () => {
            clearTimeout(fim);
            resolver();
          };
          ir();
        }),
    );
    vt.finished.finally(() => html.classList.remove("vt-volta"));
  };

  return (
    <Link className={className} href={href} scroll={false} onClick={aoClicar}>
      {children}
    </Link>
  );
}
