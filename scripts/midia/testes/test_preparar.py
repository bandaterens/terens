"""Testes do preparar.py (unittest, sem dependências além do Pillow do .venv).

  .venv/Scripts/python -I -m unittest discover -s scripts/midia/testes -v     (Windows)
"""
import hashlib
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import preparar  # noqa: E402
from PIL import Image, ImageCms  # noqa: E402


def jpeg_com_metadados(caminho: Path, tamanho=(400, 300), orientacao=6):
    im = Image.new("RGB", tamanho, (200, 30, 30))
    for x in range(tamanho[0] // 2):  # metade esquerda verde: revela rotação
        for y in range(tamanho[1]):
            im.putpixel((x, y), (30, 200, 30))
    exif = Image.Exif()
    exif[0x0112] = orientacao             # Orientation
    exif[0x010F] = "CameraTeste"          # Make
    exif[0x013B] = "Autor Privado"        # Artist
    exif[0x8825] = {1: "S", 2: (22.0, 37.0, 0.0)}  # GPS
    xmp = b'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF/></x:xmpmeta>'
    icc = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    im.save(caminho, "JPEG", exif=exif, xmp=xmp, icc_profile=icc, comment=b"comentario privado")


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="terens-midia-"))
        (self.tmp / "midia").mkdir()
        (self.tmp / "originais").mkdir()
        (self.tmp / "midia" / "origens.json").write_text(json.dumps({"pastas": {"orig": "originais"}}), encoding="utf-8")
        self.raiz_antiga = preparar.RAIZ
        preparar.RAIZ = self.tmp

    def tearDown(self):
        preparar.RAIZ = self.raiz_antiga
        shutil.rmtree(self.tmp, ignore_errors=True)

    def acervo(self, *linhas):
        preparar.escrever_acervo(self.tmp / "midia" / "acervo.local.csv", list(linhas))

    def linha(self, ident, arquivo, status="pendente"):
        return {"id": ident, "tipo": "foto", "arquivo_original": arquivo, "pasta_origem": "orig",
                "sha256": preparar.sha256_arquivo(self.tmp / "originais" / arquivo), "grupo": "teste",
                "fotografo": "", "credito_publico": "", "autorizacao": "pendente", "status": status, "observacao": ""}

    def receitas(self, *rs):
        (self.tmp / "midia" / "derivados.json").write_text(json.dumps({"derivados": list(rs)}), encoding="utf-8")


class CsvReal(Base):
    def test_le_dialeto_real_bom_ponto_e_virgula_aspas(self):
        arq = self.tmp / "mapa.csv"
        arq.write_bytes('﻿numero;arquivo_original;grupo;uso_no_prototipo;observacao\n'
                        '07;Foto 116.jpg;show;"galeria: a.webp; abertura";"nota; privada"\n'.encode("utf-8"))
        l = preparar.ler_csv(arq)
        self.assertEqual(l[0]["numero"], "07")
        self.assertEqual(l[0]["uso_no_prototipo"], "galeria: a.webp; abertura")

    def test_mapa_real_do_prototipo(self):
        real = Path(self.raiz_antiga).parent / "referencias/extraido/prototipo-v1/terens-prototipo-v1/recursos/mapa-das-fotos.csv"
        if not real.exists():
            self.skipTest("referências não disponíveis")
        l = preparar.ler_csv(real)
        self.assertEqual(len(l), 43)
        self.assertIn("arquivo_original", l[0])

    def test_importar_mapa_nao_importa_observacoes_privadas(self):
        (self.tmp / "originais" / "a.jpg").write_bytes(b"x")
        mapa = self.tmp / "mapa.csv"
        mapa.write_bytes('﻿numero;arquivo_original;grupo;uso_no_prototipo;observacao\n01;a.jpg;show;galeria: x;"fulano saiu sério"\n'.encode("utf-8"))
        preparar.main(["importar-mapa", "--mapa", str(mapa), "--pasta-origem", "orig"])
        acervo = (self.tmp / "midia" / "acervo.local.csv").read_bytes()
        self.assertTrue(acervo.startswith(b"\xef\xbb\xbf"))
        self.assertNotIn("fulano".encode(), acervo)
        self.assertEqual(preparar.ler_csv(self.tmp / "midia" / "acervo.local.csv")[0]["autorizacao"], "pendente")


class Geracao(Base):
    def test_remove_metadados_aplica_orientacao_e_e_deterministico(self):
        jpeg_com_metadados(self.tmp / "originais" / "foto.jpg")
        original = (self.tmp / "originais" / "foto.jpg").read_bytes()
        self.acervo(self.linha("x1", "foto.jpg"))
        self.receitas({"id": "d1", "origem": "x1", "larguras": [200, 9999], "qualidade": 80})
        self.assertEqual(preparar.main(["gerar"]), 0)
        reg = json.loads((self.tmp / "midia" / "gerado" / "gerado.json").read_text(encoding="utf-8"))
        arqs = reg["derivados"]["d1"]["arquivos"]
        self.assertEqual([a["largura"] for a in arqs], [200, 300])  # orientação 6 gira 400x300 → 300x400; sem ampliar
        for a in arqs:
            with Image.open(self.tmp / "midia" / "gerado" / a["arquivo"]) as im:
                self.assertEqual(im.format, "WEBP")
                self.assertFalse(im.getexif())
                self.assertNotIn("icc_profile", im.info)
                self.assertNotIn("xmp", im.info)
                if a["largura"] == 300:
                    self.assertEqual(im.size, (300, 400))
        bruto = (self.tmp / "midia" / "gerado" / arqs[0]["arquivo"]).read_bytes()
        self.assertNotIn(b"Autor Privado", bruto)
        self.assertNotIn(b"CameraTeste", bruto)
        primeiro = [a["sha256"] for a in arqs]
        preparar.main(["gerar"])
        reg2 = json.loads((self.tmp / "midia" / "gerado" / "gerado.json").read_text(encoding="utf-8"))
        self.assertEqual(primeiro, [a["sha256"] for a in reg2["derivados"]["d1"]["arquivos"]])
        self.assertEqual(original, (self.tmp / "originais" / "foto.jpg").read_bytes(), "original intacto")

    def test_formato_detectado_pelo_conteudo(self):
        Image.new("RGB", (64, 64), (10, 20, 30)).save(self.tmp / "originais" / "falso.jpg", "WEBP")
        self.acervo(self.linha("w", "falso.jpg"))
        self.receitas({"id": "dw", "origem": "w", "larguras": [64]})
        preparar.main(["gerar"])
        reg = json.loads((self.tmp / "midia" / "gerado" / "gerado.json").read_text(encoding="utf-8"))
        self.assertEqual(reg["derivados"]["dw"]["formato_original"], "WEBP")
        self.assertEqual(reg["derivados"]["dw"]["extensao_original"], ".jpg")

    def test_recusa_original_alterado(self):
        jpeg_com_metadados(self.tmp / "originais" / "foto.jpg")
        l = self.linha("x1", "foto.jpg")
        l["sha256"] = "0" * 64
        self.acervo(l)
        self.receitas({"id": "d1", "origem": "x1", "larguras": [100]})
        self.assertEqual(preparar.main(["gerar"]), 2)

    def test_status_fora_nao_gera(self):
        jpeg_com_metadados(self.tmp / "originais" / "foto.jpg")
        self.acervo(self.linha("x1", "foto.jpg", status="fora"))
        self.receitas({"id": "d1", "origem": "x1", "larguras": [100]})
        preparar.main(["gerar"])
        self.assertEqual(list((self.tmp / "midia" / "gerado").glob("*.webp")), [])

    def test_recorte_proporcional(self):
        Image.new("RGB", (300, 900)).save(self.tmp / "originais" / "alta.png")
        self.acervo(self.linha("a", "alta.png"))
        self.receitas({"id": "r", "origem": "a", "recorte": {"y": 0.1, "proporcao": [3, 2]}, "larguras": [300]})
        preparar.main(["gerar"])
        reg = json.loads((self.tmp / "midia" / "gerado" / "gerado.json").read_text(encoding="utf-8"))
        a = reg["derivados"]["r"]["arquivos"][0]
        self.assertEqual((a["largura"], a["altura"]), (300, 200))


class Manifesto(Base):
    def test_manifesto_so_com_o_usado_e_sem_direitos_nem_observacoes(self):
        for n in ("usada.png", "sobra.png"):
            Image.new("RGB", (40, 40)).save(self.tmp / "originais" / n)
        usada = {**self.linha("u", "usada.png"), "observacao": "nota interna", "fotografo": "Fulano", "credito_publico": "Fulano"}
        self.acervo(usada, self.linha("s", "sobra.png"))
        self.receitas({"id": "r", "origem": "u", "larguras": [40]})
        self.assertEqual(preparar.escrever_manifesto(preparar.ler_csv(self.tmp / "midia" / "acervo.local.csv")), 1)
        texto = (self.tmp / "midia" / "manifesto.csv").read_text(encoding="utf-8-sig")
        self.assertEqual(texto.splitlines()[0], "id;tipo;arquivo_original;pasta_origem;sha256")
        self.assertNotIn("Fulano", texto); self.assertNotIn("nota interna", texto); self.assertNotIn("sobra.png", texto)

    def test_sem_acervo_local_gera_a_partir_do_manifesto(self):
        Image.new("RGB", (40, 40)).save(self.tmp / "originais" / "usada.png")
        self.acervo(self.linha("u", "usada.png"))
        self.receitas({"id": "r", "origem": "u", "larguras": [40]})
        preparar.escrever_manifesto(preparar.ler_csv(self.tmp / "midia" / "acervo.local.csv"))
        (self.tmp / "midia" / "acervo.local.csv").unlink()
        preparar.main(["gerar"])
        self.assertTrue((self.tmp / "midia" / "gerado" / "r-40.webp").exists())


if __name__ == "__main__":
    unittest.main()
