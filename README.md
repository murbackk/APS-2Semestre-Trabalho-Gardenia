# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Otimizar imagens PNG

O script `otimizar_imagens.py` procura PNGs no projeto, tenta reduzir o tamanho sem alterar os pixels e mantém o nome dos arquivos. Quando há redução, os originais são guardados em `.image-backups/`.

Instale o Pillow e execute na pasta do projeto:

```bash
python -m pip install Pillow
python otimizar_imagens.py
```

PNG animados e imagens que não ficam menores são mantidos sem alteração. Pastas ocultas e dependências, como `node_modules`, são ignoradas.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
