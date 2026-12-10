"""Preparação reproduzível das mídias da Banda Teréns.

Substitui o prep.py do protótipo v1. Diferenças principais:
  * lê o CSV real (BOM UTF-8, cabeçalho, delimitador ";" ou ",", campos entre aspas);
  * nenhum caminho absoluto: as pastas de origem vêm de midia/origens.json (relativas à
    raiz do repositório) e podem ser trocadas por --origem chave=caminho;
  * originais nunca são alterados e são conferidos por SHA-256 antes do uso;
  * o formato é detectado pelo conteúdo, não pela extensão;
  * converte o perfil ICC para sRGB, aplica a orientação EXIF e grava WebP sem
    nenhum metadado (EXIF, XMP, ICC, IPTC);
  * saída determinística: mesmos originais + mesma versão do Pillow = mesmos bytes.

Uso (a partir da raiz do repositório, com o ambiente .venv):
  python -I scripts/midia/preparar.py importar-mapa --mapa CAMINHO.csv --pasta-origem midia-original
  python -I scripts/midia/preparar.py adicionar --id ID --arquivo NOME --pasta-origem CHAVE --tipo foto --grupo TEXTO
  python -I scripts/midia/preparar.py conferir
  python -I scripts/midia/preparar.py gerar [--ids a,b]
  python -I scripts/midia/preparar.py creditos
  python -I scripts/midia/preparar.py inspecionar ARQUIVO
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import os
import re
import sys
from pathlib import Path

from PIL import Image, ImageCms, ImageOps, features
import PIL

RAIZ = Path(__file__).resolve().parents[2]
COLUNAS = ["id", "tipo", "arquivo_original", "pasta_origem", "sha256", "grupo",
           "fotografo", "credito_publico", "autorizacao", "status", "observacao"]
COLUNAS_MANIFESTO = ["id", "tipo", "arquivo_original", "pasta_origem", "sha256"]
# Liberações públicas (versionadas): o mínimo para a compilação no GitHub saber o que pode publicar.
COLUNAS_LIBERACOES = ["id", "status", "autorizacao", "credito_publico"]
LIBERACOES = Path("midia") / "liberacoes.csv"
# Acervo completo (observações internas, créditos, autorizações): fora do Git.
# Manifesto mínimo (só o que o site usa: id, tipo, arquivo, pasta, SHA-256): versionado.
ACERVO = Path("midia") / "acervo.local.csv"
MANIFESTO = Path("midia") / "manifesto.csv"
STATUS = {"aprovado", "pendente", "fora"}
AUTORIZACAO = {"pendente", "concedida", "negada"}


class ErroMidia(Exception):
    pass


# ── CSV ───────────────────────────────────────────────────────────────────────
def ler_csv(caminho: Path) -> list[dict[str, str]]:
    """Lê CSV com BOM opcional, detecta ';' ',' ou tab pelo cabeçalho e normaliza nomes de coluna."""
    texto = Path(caminho).read_bytes().decode("utf-8-sig")
    primeira = texto.splitlines()[0] if texto else ""
    delim = max([";", ",", "\t"], key=primeira.count)
    leitor = csv.DictReader(io.StringIO(texto, newline=""), delimiter=delim)
    if not leitor.fieldnames:
        raise ErroMidia(f"{caminho}: CSV sem cabeçalho")
    leitor.fieldnames = [c.strip().lower() for c in leitor.fieldnames]
    linhas = []
    for n, linha in enumerate(leitor, start=2):
        if None in linha:
            raise ErroMidia(f"{caminho}: linha {n} tem campos a mais")
        linhas.append({k: (v or "").strip() for k, v in linha.items()})
    return linhas


def escrever_acervo(caminho: Path, linhas: list[dict[str, str]], colunas=COLUNAS) -> None:
    buf = io.StringIO(newline="")
    w = csv.DictWriter(buf, fieldnames=colunas, delimiter=";", lineterminator="\n", quoting=csv.QUOTE_MINIMAL)
    w.writeheader()
    for l in linhas:
        w.writerow({c: l.get(c, "") for c in colunas})
    # Mesmo dialeto do CSV real: UTF-8 com BOM e ";".
    Path(caminho).write_bytes(("﻿" + buf.getvalue()).encode("utf-8"))


def ler_acervo() -> list[dict[str, str]]:
    """Acervo local completo; sem ele (clone novo), o manifesto, com tudo pendente."""
    if (RAIZ / ACERVO).exists():
        return ler_csv(RAIZ / ACERVO)
    if (RAIZ / MANIFESTO).exists():
        return [{**l, "autorizacao": "pendente", "status": "pendente"} for l in ler_csv(RAIZ / MANIFESTO)]
    return []


def escrever_manifesto(linhas: list[dict[str, str]]) -> int:
    """Manifesto versionável: só as mídias usadas por derivados.json e os logotipos, sem direitos nem observações."""
    arq = RAIZ / "midia" / "derivados.json"
    usados = {d["origem"] for d in json.loads(arq.read_text(encoding="utf-8"))["derivados"]} if arq.exists() else set()
    escolhidas = [l for l in linhas if l["id"] in usados or l["tipo"].startswith("marca")]
    escrever_acervo(RAIZ / MANIFESTO, escolhidas, COLUNAS_MANIFESTO)
    # Sem observações, fotógrafo nem grupo: só status, autorização e crédito público confirmado.
    escrever_acervo(RAIZ / LIBERACOES, escolhidas, COLUNAS_LIBERACOES)
    return len(escolhidas)


# ── Origens ───────────────────────────────────────────────────────────────────
def carregar_origens(sobrescritas: list[str]) -> dict[str, Path]:
    dados = json.loads((RAIZ / "midia" / "origens.json").read_text(encoding="utf-8"))["pastas"]
    origens = {k: (RAIZ / v).resolve() for k, v in dados.items()}
    for k in list(origens):
        env = os.environ.get("TERENS_ORIGEM_" + re.sub(r"\W", "_", k).upper())
        if env:
            origens[k] = Path(env).resolve()
    for s in sobrescritas or []:
        k, _, v = s.partition("=")
        if not v:
            raise ErroMidia(f"--origem espera chave=caminho, recebeu {s!r}")
        origens[k] = Path(v).resolve()
    return origens


def caminho_original(linha: dict, origens: dict[str, Path]) -> Path:
    chave = linha["pasta_origem"]
    if chave not in origens:
        raise ErroMidia(f"{linha['id']}: pasta de origem desconhecida {chave!r} (veja midia/origens.json)")
    return origens[chave] / linha["arquivo_original"]


def sha256_arquivo(caminho: Path) -> str:
    h = hashlib.sha256()
    with open(caminho, "rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def conferir_original(linha: dict, origens: dict[str, Path]) -> Path:
    arq = caminho_original(linha, origens)
    if not arq.is_file():
        raise ErroMidia(f"{linha['id']}: original não encontrado: {arq}")
    sha = sha256_arquivo(arq)
    if sha != linha["sha256"]:
        raise ErroMidia(f"{linha['id']}: SHA-256 diferente do registrado (o original mudou?)\n  esperado {linha['sha256']}\n  obtido   {sha}")
    return arq


# ── Processamento ─────────────────────────────────────────────────────────────
SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB"))


def abrir_normalizado(arq: Path) -> tuple[Image.Image, dict]:
    """Abre pelo conteúdo, aplica orientação, converte ICC para sRGB e devolve imagem sem metadados."""
    with Image.open(arq) as im:
        im.load()
        info = {"formato_real": im.format, "extensao": arq.suffix.lower(), "perfil_icc": None}
        im = ImageOps.exif_transpose(im)
        icc = im.info.get("icc_profile")
        if im.mode not in ("RGB", "RGBA", "L"):
            im = im.convert("RGB")
        if icc:
            origem = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            info["perfil_icc"] = ImageCms.getProfileDescription(origem).strip()
            im = ImageCms.profileToProfile(im.convert("RGB"), origem, SRGB,
                                           renderingIntent=ImageCms.Intent.RELATIVE_COLORIMETRIC, outputMode="RGB")
        im = im.convert("RGB")
        # Reconstrói a partir dos pixels: nenhum metadado (exif, xmp, icc, comentários) sobrevive.
        limpa = Image.frombytes("RGB", im.size, im.tobytes())
    return limpa, info


def recortar(im: Image.Image, recorte: dict | None) -> Image.Image:
    if not recorte:
        return im
    w, h = im.size
    topo = int(h * float(recorte.get("y", 0)))
    if "proporcao" in recorte:
        a, b = recorte["proporcao"]
        base = min(h, topo + int(w * b / a))
    elif recorte.get("ate_fim"):
        base = h
    else:
        raise ErroMidia(f"recorte sem 'proporcao' nem 'ate_fim': {recorte}")
    return im.crop((0, topo, w, base))


def gravar_webp(im: Image.Image, destino: Path, qualidade: int) -> None:
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=qualidade, method=6)
    destino.write_bytes(buf.getvalue())


def cor_de_luz(im: Image.Image) -> str:
    """Cor da luz da foto (como na página solo): média dos pixels claros e saturados de uma miniatura
    24x24. Sem pixels assim (foto em preto e branco ou escura), a média geral, clareada."""
    p = list(im.convert("RGB").resize((24, 24), Image.Resampling.BOX).get_flattened_data())
    vivos = [c for c in p if max(c) > 120 and max(c) - min(c) > 50]
    base = vivos or p
    r, g, b = (sum(c[i] for c in base) // len(base) for i in range(3))
    if not vivos:  # neutra: clareia para virar luz, sem inventar matiz
        r, g, b = (min(255, int(v * 0.5 + 110)) for v in (r, g, b))
    return f"#{r:02X}{g:02X}{b:02X}"


def gerar(args) -> int:
    origens = carregar_origens(args.origem)
    acervo = {l["id"]: l for l in ler_acervo()}
    receitas = json.loads((RAIZ / "midia" / "derivados.json").read_text(encoding="utf-8"))["derivados"]
    pedidos = set(args.ids.split(",")) if args.ids else None
    pasta = RAIZ / "midia" / "gerado"
    pasta.mkdir(parents=True, exist_ok=True)
    registro_arq = pasta / "gerado.json"
    registro = json.loads(registro_arq.read_text(encoding="utf-8")) if registro_arq.exists() else {"derivados": {}}
    cache: dict[str, tuple[Image.Image, dict]] = {}
    feitos = 0
    for r in receitas:
        if pedidos and r["id"] not in pedidos:
            continue
        linha = acervo.get(r["origem"])
        if not linha:
            raise ErroMidia(f"derivado {r['id']}: origem {r['origem']} não está no acervo")
        if linha["status"] == "fora":
            print(f"  · {r['id']}: origem {linha['id']} está 'fora', não gerado")
            registro["derivados"].pop(r["id"], None)
            continue
        if linha["id"] not in cache:
            cache[linha["id"]] = abrir_normalizado(conferir_original(linha, origens))
        base, info = cache[linha["id"]]
        im = recortar(base, r.get("recorte"))
        arquivos, vistos = [], set()
        for largura in r["larguras"]:
            alvo = min(largura, im.width)  # nunca amplia
            if alvo in vistos:
                continue
            vistos.add(alvo)
            saida = im if alvo == im.width else im.resize((alvo, round(im.height * alvo / im.width)), Image.Resampling.LANCZOS)
            nome = f"{r['id']}-{alvo}.webp"
            gravar_webp(saida, pasta / nome, int(r.get("qualidade", 78)))
            dados = (pasta / nome).read_bytes()
            arquivos.append({"arquivo": nome, "largura": saida.width, "altura": saida.height,
                             "bytes": len(dados), "sha256": hashlib.sha256(dados).hexdigest()})
        registro["derivados"][r["id"]] = {"origem": linha["id"], "sha256_origem": linha["sha256"],
                                          "formato_original": info["formato_real"],
                                          "extensao_original": info["extensao"],
                                          "perfil_icc_original": info["perfil_icc"], "cor": cor_de_luz(im),
                                          "arquivos": arquivos}
        feitos += 1
        print(f"  ✓ {r['id']}: " + ", ".join(f"{a['largura']}×{a['altura']} ({a['bytes'] // 1024} KB)" for a in arquivos))
    registro["gerador"] = {"pillow": PIL.__version__, "libwebp": features.version("webp")}
    registro["derivados"] = dict(sorted(registro["derivados"].items()))
    registro_arq.write_text(json.dumps(registro, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    # Remove derivados órfãos (arquivos que nenhuma receita produz mais).
    validos = {a["arquivo"] for d in registro["derivados"].values() for a in d["arquivos"]}
    for f in pasta.glob("*.webp"):
        if f.name not in validos:
            f.unlink()
    print(f"{feitos} derivado(s) gerado(s) em midia/gerado/")
    return 0


# ── Acervo ────────────────────────────────────────────────────────────────────
def importar_mapa(args) -> int:
    """Converte o mapa-das-fotos.csv do protótipo (dialeto real) no acervo do repositório.
    As observações internas do mapa NÃO são importadas (podem conter notas privadas)."""
    destino = RAIZ / ACERVO
    existentes = {l["id"]: l for l in ler_csv(destino)} if destino.exists() else {}
    origens = carregar_origens(args.origem)
    novos = []
    for l in ler_csv(Path(args.mapa)):
        for c in ("numero", "arquivo_original", "grupo", "uso_no_prototipo"):
            if c not in l:
                raise ErroMidia(f"mapa sem a coluna {c!r}")
        ident = "f" + l["numero"].zfill(2)
        if ident in existentes:
            continue
        linha = {"id": ident, "tipo": "logo-raster" if l["grupo"] == "logo" else "foto",
                 "arquivo_original": l["arquivo_original"], "pasta_origem": args.pasta_origem,
                 "grupo": l["grupo"], "fotografo": "", "credito_publico": "", "autorizacao": "pendente",
                 "status": "pendente" if l["uso_no_prototipo"].startswith("galeria") or "hero" in l["uso_no_prototipo"] else "fora",
                 "observacao": ""}
        linha["sha256"] = sha256_arquivo(caminho_original(linha, origens))
        novos.append(linha)
    escrever_acervo(destino, list(existentes.values()) + novos)
    escrever_manifesto(ler_csv(destino))
    print(f"{len(novos)} linha(s) importada(s); {len(existentes)} já existiam")
    return 0


def adicionar(args) -> int:
    destino = RAIZ / ACERVO
    linhas = ler_csv(destino) if destino.exists() else []
    if any(l["id"] == args.id for l in linhas):
        raise ErroMidia(f"id {args.id} já existe no acervo")
    linha = {"id": args.id, "tipo": args.tipo, "arquivo_original": args.arquivo, "pasta_origem": args.pasta_origem,
             "grupo": args.grupo, "fotografo": "", "credito_publico": args.credito or "", "autorizacao": "pendente",
             "status": args.status, "observacao": args.observacao or ""}
    linha["sha256"] = sha256_arquivo(caminho_original(linha, carregar_origens(args.origem)))
    escrever_acervo(destino, linhas + [linha])
    escrever_manifesto(ler_csv(destino))
    print(f"adicionado {args.id} ({linha['sha256'][:12]}…)")
    return 0


def conferir(args) -> int:
    origens = carregar_origens(args.origem)
    falhas = 0
    for l in ler_acervo():
        if l["status"] not in STATUS or l["autorizacao"] not in AUTORIZACAO:
            print(f"  ✗ {l['id']}: status/autorização inválidos"); falhas += 1; continue
        if l["status"] == "fora":
            continue
        try:
            conferir_original(l, origens)
            print(f"  ✓ {l['id']}")
        except ErroMidia as e:
            print(f"  ✗ {e}"); falhas += 1
    return 1 if falhas else 0


def creditos(args) -> int:
    linhas = [l for l in ler_acervo() if l["status"] != "fora"]
    out = ["# Créditos e autorizações das mídias", "",
           "Gerado por `npm run midia -- creditos` a partir de `midia/acervo.local.csv`. Não edite à mão. Fora do Git.", "",
           "| id | tipo | grupo | fotógrafo / autoria | crédito público | autorização | status |",
           "|---|---|---|---|---|---|---|"]
    for l in linhas:
        out.append(f"| {l['id']} | {l['tipo']} | {l['grupo']} | {l['fotografo'] or '**PENDENTE**'} | "
                   f"{l['credito_publico'] or '**PENDENTE**'} | {l['autorizacao']} | {l['status']} |")
    out += ["", f"Itens fora de uso (status `fora`) não são listados. Total listado: {len(linhas)}.", ""]
    (RAIZ / "midia" / "CREDITOS.local.md").write_text("\n".join(out), encoding="utf-8")
    print(f"midia/CREDITOS.local.md atualizado ({len(linhas)} itens)")
    return 0


def inspecionar(args) -> int:
    with Image.open(args.arquivo) as im:
        icc = im.info.get("icc_profile")
        print(json.dumps({"formato_real": im.format, "modo": im.mode, "tamanho": im.size,
                          "exif": bool(im.getexif()), "xmp": "xmp" in im.info or "XML:com.adobe.xmp" in im.info,
                          "icc": ImageCms.getProfileDescription(ImageCms.ImageCmsProfile(io.BytesIO(icc))).strip() if icc else None},
                         ensure_ascii=False))
    return 0


def main(argv=None) -> int:
    # No Windows, a saída redirecionada usa cp1252 por padrão; força UTF-8 (python -I ignora PYTHONIOENCODING).
    for fluxo in (sys.stdout, sys.stderr):
        if hasattr(fluxo, "reconfigure"):
            fluxo.reconfigure(encoding="utf-8", errors="replace")
    ap =argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--origem", action="append", help="sobrescreve uma pasta de origem: chave=caminho")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("importar-mapa"); s.add_argument("--mapa", required=True); s.add_argument("--pasta-origem", required=True); s.set_defaults(f=importar_mapa)
    s = sub.add_parser("adicionar")
    for a in ("--id", "--arquivo", "--pasta-origem", "--tipo", "--grupo"):
        s.add_argument(a, required=True)
    s.add_argument("--status", default="pendente", choices=sorted(STATUS)); s.add_argument("--credito"); s.add_argument("--observacao"); s.set_defaults(f=adicionar)
    sub.add_parser("conferir").set_defaults(f=conferir)
    s = sub.add_parser("gerar"); s.add_argument("--ids"); s.set_defaults(f=gerar)
    sub.add_parser("creditos").set_defaults(f=creditos)
    sub.add_parser("manifesto").set_defaults(f=lambda a: print(f"midia/manifesto.csv: {escrever_manifesto(ler_csv(RAIZ / ACERVO))} mídia(s)") or 0)
    s = sub.add_parser("inspecionar"); s.add_argument("arquivo"); s.set_defaults(f=inspecionar)
    args = ap.parse_args(argv)
    try:
        return args.f(args)
    except ErroMidia as e:
        print(f"erro: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
