# Oficina de Algoritmos

Laboratório interativo para estudar algoritmos em C, montar estruturas com blocos 3D e consultar soluções organizadas por módulo.

## Acesse o jogo

[Jogar online](https://gameaprendercodigo.vercel.app/)

## Recursos

- Trilha de 14 módulos, da entrada e aritmética até arquivos e memória dinâmica
- Bancada Three.js com arraste, encaixe em grade e empilhamento vertical das peças
- Posição física independente da ordem lógica do programa, controlada pelas setas
- Geração ao vivo de C para variáveis, entrada/saída, decisões, laços e operações básicas com vetores
- Edição de parâmetros das peças, reordenação, remoção e validação estrutural
- Repertório pesquisável com 167 arquivos C catalogados nos módulos 1 a 9
- Os módulos 10 a 14 exibem os tópicos documentados; ainda não há respostas desses módulos no catálogo local

O montador gera uma prévia de C; não compila nem executa código arbitrário no navegador.

## Executar localmente

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
```

## Deploy na Vercel

Use `npm run build` como comando de build e `dist` como diretório de saída. O projeto é uma aplicação estática Vite, sem servidor backend.

## Testes e lint

```bash
npm test
npm run lint
```
