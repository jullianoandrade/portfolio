import Link from "next/link";

import { AlternadorIdioma } from "@/components/AlternadorIdioma";
import type { Idioma, Interface, Perfil } from "@/conteudo/tipos";

/** Cabeçalho fixo: marca, seções, currículo em PDF e idioma. */
export function Topo({
  idioma,
  destino,
  ui,
  perfil,
  home,
}: {
  idioma: Idioma;
  destino: Idioma;
  ui: Interface;
  perfil: Perfil;
  home: boolean;
}) {
  const base = home ? "" : `/${idioma}`;
  return (
    <header className="topo" data-topo>
      <Link className="marca" href={`/${idioma}`}>
        {perfil.nome}
        <i aria-hidden="true" />
      </Link>
      <nav className="nav" aria-label={idioma === "pt" ? "Seções" : "Sections"}>
        <a className="nav-secao" href={`${base}#casos`}>{ui.navegacao.casos}</a>
        <a className="nav-secao" href={`${base}#numeros`}>{ui.navegacao.numeros}</a>
        <a className="nav-secao" href={`${base}#trajetoria`}>{ui.navegacao.trajetoria}</a>
        <a className="nav-secao" href={`${base}#contato`}>{ui.navegacao.contato}</a>
        <a className="nav-pdf" href={perfil.curriculo} download={perfil.arquivoCurriculo}>
          {ui.navegacao.curriculo}
        </a>
        <AlternadorIdioma atual={idioma} destino={destino} rotulo={ui.trocarIdioma} />
      </nav>
    </header>
  );
}
