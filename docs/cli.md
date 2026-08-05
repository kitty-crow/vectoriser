# CLI

```sh
bunx @kitty-crow/vectoriser input.png output.svg
```

From a checkout:

```sh
bun run src/cli.ts input.png output.svg
```

```sh
vectoriser input.png output.svg --colours 192 --alpha-levels 32
vectoriser input.png output.svg --colours 64 --iterations 12 --seed 7
```

Run `vectoriser --help` for the complete option list.
