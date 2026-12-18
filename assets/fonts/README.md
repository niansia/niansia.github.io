# Niansia type library

The typefaces are served from this directory. Each font and subset remains under the SIL Open Font License 1.1. The font licenses do not apply to the site's prose, art or application code.

| Web files | Source and designers | License and copyright |
| --- | --- | --- |
| nunito | [Nunito](https://github.com/googlefonts/nunito), Nunito Project Authors | [OFL](nunito-LICENSE.txt) |
| jetbrains-mono | [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), JetBrains Mono Project Authors | [OFL](jetbrains-mono-LICENSE.txt) |
| round-tc, round-tc-more | [jf open 粉圓 2.1](https://github.com/justfont/open-huninn-font/releases/tag/v2.1), justfont, MOTOYA and Varela Round contributors | [OFL](huninn-LICENSE.txt) |
| round-sc, round-sc-more | [ChillRoundF 3.0](https://github.com/Warren2060/ChillRound), ChillType, Kosugi Maru, justfont and Maoken | [OFL](chillround-LICENSE.txt) |
| pen-tc, pen-tc-more | [LXGW WenKai TC Medium 1.530](https://github.com/lxgw/LxgwWenKaiTC/releases/tag/v1.530), LXGW and Klee contributors | [OFL](wenkai-tc-LICENSE.txt) |
| pen-sc, pen-sc-more | [LXGW WenKai Medium 1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530), LXGW and Klee contributors | [OFL](wenkai-sc-LICENSE.txt) |
| notebook | [Playpen Sans](https://github.com/TypeTogether/Playpen-Sans), Playpen Sans Project Authors | [OFL](playpensans-LICENSE.txt) |
| yuki-pop | [DynaPuff](https://github.com/googlefonts/dynapuff), DynaPuff Project Authors | [OFL](dynapuff-LICENSE.txt) |

The original Latin variable web fonts are reused. The other files are renamed WOFF2 derivatives with smaller character sets and reduced hinting. Playpen Sans and DynaPuff use static instances. The names Niansia Round, Niansia Pen, Niansia Display and Yuki Pop identify these site-specific subsets. The custom Yuki signature is separate SVG lettering.

## Updating

From the repository root, run `python tools/build_type.py` with the dependencies listed in the script. Source URLs and SHA-256 digests are pinned in `tools/type-sources.json`. Review the output under `assets/fonts` and the updated ranges in `assets/css/typefaces.css` before committing them. The supplemental Chinese faces contain characters in the site's published interface scripts. Put any new recurring homepage characters in `tools/type-core.txt` to keep them in the initial download. Other characters use the visitor's local regional fonts. Normal site builds never need to fetch full fonts.
