![Orkit — Ferramentas para o Orca](assets/brand/horizon.svg)

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <strong>Português</strong>
</p>

O Orkit é um [catálogo de plugins](orca-catalog.json) para o Orca. Com o Tide, você pode usar a mesma paleta de cores no editor e no terminal. Com o Marks, você identifica arquivos e pastas pelos ícones. Você pode instalar cada plugin separadamente ou usar os dois juntos.

| [Orkit Tide](plugins/tide/) | [Orkit Marks](plugins/marks/) |
| --- | --- |
| ![Destaque de sintaxe e paletas do terminal nos temas Deep e Salt](plugins/tide/images/cover.png) | ![Ícones de arquivos e pastas em fundos claros e escuros](plugins/marks/images/cover.png) |
| Deep para o modo escuro e Salt para o modo claro, cada um com destaque de sintaxe e uma paleta de terminal que combina com o tema. | 41 ícones SVG para arquivos e pastas. |

Abra o arquivo [preview.html](preview.html) da sua cópia local do repositório no navegador para comparar as cores do código, da visualização de diferenças, do terminal e dos ícones. A prévia funciona offline e não altera as configurações do Orca.

## Instalação pelo catálogo

Se você usa o Orca 1.4.246 ou uma versão mais recente, adicione o catálogo do Orkit pela linha de comando.

```sh
orca plugin catalog add qpwoei0123/orkit --ref main
```

Na primeira execução, o Orca retorna `approval_required`. Confira se a origem das instalações e das atualizações automáticas é a branch `main` do repositório `https://github.com/qpwoei0123/orkit.git`. Em seguida, execute o comando com `--approve` exibido pelo Orca.

Execute o comando de cada plugin que quiser instalar.

```sh
orca plugin install qpwoei0123.orkit-tide
orca plugin install qpwoei0123.orkit-marks
```

## Escolha do tema

- Em **Settings → Appearance**, selecione **Orkit Tide · Deep** para o modo escuro ou **Orkit Tide · Salt** para o modo claro. Em **Terminal themes**, escolha a paleta com o mesmo nome. [Guia do Tide em coreano](plugins/tide/README.md)
- Em **Settings → Appearance → Icon theme**, selecione **Orkit Marks**. [Guia do Marks em coreano](plugins/marks/README.md)

## Desenvolvimento local

Clone o repositório e carregue apenas as pastas dos plugins que deseja editar.

```sh
git clone https://github.com/qpwoei0123/orkit.git
cd orkit
orca plugin dev load ./plugins/tide --json
orca plugin dev load ./plugins/marks --json
```

O Orca recarrega o plugin sempre que um arquivo da pasta muda. Para parar de monitorar uma pasta, execute `orca plugin dev unload ./plugins/tide --json` ou `orca plugin dev unload ./plugins/marks --json`.

## Manutenção do catálogo

1. Para adicionar um plugin, crie o arquivo `plugins/<nome>/orca-plugin.json`. Adicione ao [catálogo](orca-catalog.json) uma entrada com `id`, `source`, `categories` e uma lista vazia em `releases`. Informe o caminho da pasta do plugin em `source.path`. Ao alterar os arquivos de um plugin existente, incremente o número da versão.
2. Se você alterar as cores do Tide ou os ícones do Marks, execute `node scripts/preview.mjs` para atualizar os dados da prévia e confira as imagens de capa.
3. Execute os testes e as verificações dos plugins indicados abaixo. Faça primeiro um commit com os arquivos dos plugins.
4. Execute `node scripts/catalog.mjs --write` para atualizar o [catálogo](orca-catalog.json). O [script](scripts/catalog.mjs) usa o comando `release-entry` do Orca para registrar o commit e o hash do conteúdo da nova versão. Ele também adiciona amostras das cores dos temas. Os commits e hashes das versões anteriores são preservados, mas só a versão mais recente mantém a capa e o ícone. Verifique o catálogo e faça um commit separado com as alterações.

```sh
orca plugin test . --json
orca plugin check ./plugins/tide --json
orca plugin check ./plugins/marks --json
node scripts/preview.mjs --check
node scripts/catalog.mjs --check
```

Os dois plugins contêm apenas dados e não solicitam permissões de execução. Os [testes](tests/) verificam o contraste das cores e a associação dos ícones a arquivos e pastas.

[Identidade visual e logotipos](assets/brand/) · [Testes de cores e ícones](tests/appearance.test.mjs)
