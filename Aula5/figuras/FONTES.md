# Figuras das questões — procedência

As doze questões do deck são **recortes da arte original** dos cadernos do
INEP que estão em `Provas_antigas_ENEM/`. Nenhum enunciado foi redigitado
e nenhuma figura foi redesenhada. Os recortes são gerados por
`recortar.py` (nesta pasta), que guarda a caixa de cada questão.

## Recortes

| arquivo | prova | caderno | página | gabarito | bloco do deck | observação |
|---|---|---|---|---|---|---|
| `q2020_125.png` | ENEM 2020, 2º dia, Q125 | Amarelo (5) | 12 | D | 01 · eletrização | largura total |
| `q2025_104.png` | ENEM 2025, 2º dia, Q104 | Amarelo (5) | 6 | B | 03 · campo | remontada em duas colunas, corte antes de "Na Figura 2…" |
| `q2020_112.png` | ENEM 2020, 2º dia, Q112 | Amarelo (5) | 8 | C | 03 · blindagem | |
| `q2024_104.png` | ENEM 2024, 2º dia, Q104 | Cinza (6) | 6 | E | 03 · blindagem | remontada em duas colunas |
| `q2022_099.png` | ENEM 2022, 2º dia, Q99 | Amarelo (5) | 4 | A | 04 · resistência | continua no topo da coluna direita: as duas partes lado a lado |
| `q2020_106.png` | ENEM 2020, 2º dia, Q106 | Amarelo (5) | 6 | B | 04 · corrente | largura total |
| `q2023_098.png` | ENEM 2023, 2º dia, Q98 | Amarelo (5) | 4 | C | 05 · associação | remontada em duas colunas, corte antes de "Em relação…" |
| `q2025_113.png` | ENEM 2025, 2º dia, Q113 | Amarelo (5) | 9 | E | 05 · associação | enunciado à esquerda, alternativas em duas colunas |
| `q2020_096.png` | ENEM 2020, 2º dia, Q96 | Amarelo (5) | 3 | D | **fora do deck** | trocada pela 2025 Q113 (mesmo tema: resistor que divide a tensão); `montar.py` só embute recortes usados |
| `q2021_105.png` | ENEM 2021, 2º dia, Q105 | Amarelo (5) | 6 | D | 05 · interruptores | enunciado e as cinco alternativas remontados numa grade 3 × 2 |
| `q2022_133.png` | ENEM 2022, 2º dia, Q133 | Amarelo (5) | 16 | A | 06 · fontes | largura total |
| `q2025_125.png` | ENEM 2025, 2º dia, Q125 | Amarelo (5) | 12 | B | 06 · fontes | enunciado à esquerda, alternativas em duas colunas |
| `q2021_127.png` | ENEM 2021, 2º dia, Q127 | Amarelo (5) | 14 | B | **fora do deck** | trocada pela 2025 Q125 (mesmo tema: geradores em série); alternativas rearranjadas numa fila |
| `q2022_119.png` | ENEM 2022, 2º dia, Q119 | Amarelo (5) | 12 | A | 06 · fontes | remontada em duas colunas |

**Gabarito de 2024.** O `2024_GB_*` do diretório é o da **reaplicação
(PPL)** e não corresponde ao caderno regular. A resposta da Q104 (E) foi
conferida pela física (campo nulo dentro do condutor, linhas de A para B
chegando perpendiculares ao cilindro) e pela resolução da Descomplica da
mesma questão no caderno azul (Q127, resposta E; as alternativas são as
mesmas figuras). As demais conferem com os `*_GB_*` do diretório, e os
cálculos de todas estão em `tests/fisica.test.html`.

**Prova de 2025.** O caderno de 2025 usado antes era de outra edição e foi
substituído pelo caderno amarelo regular (`2025_PV_impresso_D2_CD5*.pdf`,
com o gabarito `2025_GB_impresso_D2_CD5.pdf`). A questão dos LEDs que
vinha daquela edição (2025 Q133) saiu do deck e o recorte foi apagado.

## Como o recorte foi feito

Mesmo método de `Aula4/figuras/FONTES.md`, com PyMuPDF no lugar do
`pdftotext`/`pdftoppm`: a caixa vem das posições dos blocos de texto,
imagens e desenhos do PDF; o topo é o rótulo `QUESTÃO n`, a base é o
último conteúdo real antes do próximo rótulo da mesma coluna; rodapé e
marca d'água (`ENEM2024ENEM…`, `2020enem…`) são descartados; as laterais
vêm da mancha de conteúdo da coluna, sem o fio separador de colunas.
Renderizado a 250 dpi, PNG de paleta com 32 tons, largura máxima de
1 800 px, embutido em base64 no `slides_eletricidade.html` por `montar.py`.

- **Duas colunas:** recortes altos demais para uma lâmina 16:9 foram
  cortados num ponto escolhido à mão (entre o texto-base e o comando da
  questão) e remontados lado a lado.
- **2021 Q105 e Q127:** o caderno de 2021 usa fonte sem mapa Unicode,
  então a base automática não acha o texto; as caixas são fixas,
  escolhidas olhando a página renderizada. Na Q105, as cinco alternativas
  também foram conferidas como redes elétricas em `tests/fisica.test.html`.

Para refazer: `python3 figuras/recortar.py [nome ...]` (precisa de
`pymupdf` e `pillow`).
