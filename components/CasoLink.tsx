"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Link para uma página de caso. Com View Transitions, a página do caso chega
 * da direita por cima da home (o contrário da volta, ver `VoltarLink`); sem
 * elas, ou com movimento reduzido, é a navegação normal.
 */
export function CasoLink({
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
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || typeof document.startViewTransition !== "function") return;
    e.preventDefault();
    const html = document.documentElement;
    const destino = href.split("#")[0];
    html.classList.add("vt-entra");
    const vt = document.startViewTransition(
      () =>
        new Promise<void>((resolver) => {
          const t0 = performance.now();
          // a nova página está no DOM quando a rota trocou e o topo do caso existe (setTimeout: rAF fica suspenso durante a transição); rede de 1,5 s
          const espera = () => {
            const chegou = location.pathname === destino && document.querySelector(".caso-topo");
            if (chegou || performance.now() - t0 > 1500) {
              // a página nova entra já no topo (o roteador só rolaria depois da captura)
              window.scrollTo({ top: 0, left: 0, behavior: "instant" });
              resolver();
            }
            else setTimeout(espera, 16);
          };
          router.push(href);
          setTimeout(espera, 16);
        }),
    );
    vt.finished.finally(() => html.classList.remove("vt-entra"));
  };

  return (
    <Link className={className} href={href} onClick={aoClicar}>
      {children}
    </Link>
  );
}
