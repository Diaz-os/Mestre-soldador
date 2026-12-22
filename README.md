# Mestre Soldador: A Grande Luta

![Capa do jogo: título, oficina, minigame de solda e luta](capa.jpg)

Jogo de navegador no estilo **PlayStation 2**: personagens low-poly, caixas de diálogo de RPG, efeito de TV de tubo e música chiptune.
Você aprende a soldar na oficina com o **Mestre Soldador**, faz um minigame de solda e depois enfrenta um campeonato de 3 lutas com um dos **8 soldadores**.
**Quanto melhor a sua solda, mais forte fica o seu lutador.**

Feito só com JavaScript (canvas + Web Audio), sem bibliotecas e sem etapa de build.

## Como jogar

1. Na oficina, fale com o Mestre e vá até a bancada.
2. No minigame, **↑ ↓** seguem a linha da junta e **← →** controlam a velocidade (deixe o ponteiro na faixa verde). A nota vai de **S** a **D**.
3. Passe pelo portão da arena, escolha o lutador e vença as 3 lutas (Quartas, Semifinal e Final).

| Ação | Teclado | Celular |
|---|---|---|
| Andar / mirar | setas ou WASD | direcional na tela |
| OK / soco | Enter, Espaço, J ou Z | botões OK / SOCO |
| Voltar / chute | K ou X | botões VOLTAR / CHUTE |
| Guarda | L, C ou Shift | botão GUARDA |
| Especial | U, V ou I | botão ESPECIAL |
| Pausa (tem o "Como jogar") | Esc ou P | botão II no canto |
| Som ligado/desligado | M | botão do alto-falante |

O progresso fica salvo no navegador (opção **CONTINUAR** na tela de título). No celular, jogue com a tela deitada.

## Jogar online com o GitHub Pages

1. Crie um repositório **público** e envie todos os arquivos desta pasta.
2. Em **Settings → Pages**, em *Build and deployment*, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
3. Em cerca de 1 minuto o jogo fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Rodar no seu computador

Para ter som, o jogo precisa ser aberto por um servidor local (abrir o `index.html` com duplo clique carrega o jogo, mas sem os áudios):

```
python3 -m http.server 8000
```

e depois abra <http://localhost:8000>.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `index.html` | página, estilos e botões de toque |
| `js/` | código do jogo: `g3d.js` (motor 3D de software), `cast.js` (personagens), `weld.js` (minigame de solda), `fight.js` (luta), `scenes.js`, `world.js`, `audio.js`... |
| `audio/` | vozes (mp3), efeitos e músicas (wav) e `manifest.json` |
| `fonts/` | fontes DejaVu |

## Créditos

- Criado com a ajuda do Claude (Anthropic).
- Vozes geradas com o Kokoro TTS; músicas chiptune e efeitos gerados por script.
- Fontes DejaVu (licença livre).
