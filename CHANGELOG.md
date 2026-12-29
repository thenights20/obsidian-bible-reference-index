# Histórico de versões

## 0.9.34 — 29/12/2026 (estável)

- Promove a versão 0.9.34-beta.5 após autorização do proprietário.
- Runtime e CSS idênticos aos arquivos testados na beta; inclui as correções e limitações descritas na seção seguinte.
- 11 testes automatizados aprovados; validação em dispositivos reais continua pendente.
- Mantém o identificador do plugin e o requisito mínimo de versão do Obsidian.

## 0.9.34-beta.5 — 29/12/2026 (auditoria, não publicada)

### Correções
- Busca textual: cancela consultas obsoletas; continua mesmo se uma nota for inacessível; usa cache LRU limitado a 96 notas e 2 milhões de caracteres normalizados/originais; invalida por alteração, exclusão e renomeação; mantém o limite de 500 resultados e sinaliza quando atingido. Exclui o callout do mini-índice e produz trechos próximos ao termo buscado.
- Navegação: botão Voltar ao índice restrito à nota-alvo, sem reinstalações por temporizadores; restaura o estado da busca/livro quando o bloco é recriado e tenta restaurar a rolagem; funciona também a partir da busca textual. Remove botão no unload; CSS respeita área segura móvel.
- Índice: 66 livros preservados; forma com capítulo explícito e implícito dos livros de capítulo único compartilha a chave canônica (ex.: Judas 5 / Judas 1:5).
- Sincronização: alterações no corpo passam por Vault.process para não sobrescrever uma edição interveniente; revalidação de caminho/conteúdo, limpeza de timers e fila sequencial de gravações de configurações. Falha em uma nota existente não interrompe a importação das demais. Remove APIs Object.hasOwn/Array.at em trechos que as utilizavam.
- Transcrições VTT: apenas blocos com timestamp são considerados; metadados, comentários, IDs de cue e timestamps internos não entram na transcrição.
- EPUB: verifica diretório central, tamanhos, caminhos, duplicações, entradas criptografadas e limites de memória; descompactação com limite de saída e cache reduzido; evita duplicar blocos aninhados. Limites conservadores: arquivo de até 100 MiB, entrada de 16 MiB, total declarado de 120 MiB e 10.000 entradas. Não resolve falta de DecompressionStream no sistema.
- Atualizador beta: fixa os três downloads no mesmo SHA de dev, rejeita downgrade/manifest incompatível, usa requestUrl, grava manifest por último, verifica leitura e restaura arquivos anteriores se falhar. Não toca em data.json. A restauração é em memória, não é transação resistente à interrupção abrupta do processo; não há assinatura criptográfica independente.
- Build: impede que o esbuild legado sobrescreva main.js. O runtime distribuído é preservado como fonte canônica provisória; npm run build valida o JavaScript via V8, verifica símbolos essenciais e empacota em dist/ com hashes SHA-256. A compilação do TypeScript antigo passa a produzir .legacy-build/main.js. Não houve reconciliação integral de src/ com o runtime moderno.

### Comparação e validação
- Base dev: f6e623c0f7e6a7b2023272ba3cb4ad889cd1fe51 (0.9.34-beta.4); main: 133667e2bd778e6c8e571ae963dea8c5bb1c532b (0.9.33). Dev está 15 commits à frente e 2 atrás; a divergência exclusiva de main é o workflow de release estável. Não mesclar automaticamente.
- Testes do runtime: 11 cenários automatizados usando Node e APIs Obsidian simuladas, cobrindo pesquisa, índice, VTT, EPUB, sincronização, retorno e rollback. npm run test:runtime e npm run build concluídos.
- A suíte TypeScript/Vitest/ESLint anterior e testes reais no Obsidian (iOS, Android, macOS, Windows, sincronização entre dispositivos, Google Drive e JW.org ao vivo) não foram executados neste ambiente. Não se afirma compatibilidade integral com dispositivos nem ganho percentual de desempenho.
- Pendências: validar retorno em painéis divididos e rolagem após busca assíncrona; testar EPUBs reais, migrações de notas e conflitos de sincronização; consolidar fontes TS em etapa própria; validar todos os limites com acervos grandes. Nenhuma alteração em vault real, main ou dev, nem release publicada.
- Instalação de teste manual: em um vault de teste, com backup, substituir apenas main.js, manifest.json e styles.css da branch de auditoria. A função de atualização automática continua referenciando dev.

## 0.6.6

- Ajusta a miniatura das transcrições para preservar a proporção original, sem zoom ou corte.
- Reduz a miniatura para cerca de 30% da largura em telas maiores e a alinha à direita.
- Adapta o tamanho da miniatura para tablets e celulares.

## 0.6.5

- Remove o modo de consulta que forçava discursos para o modo de leitura e podia deixar o corpo da nota em branco.
- Remove o botão flutuante “Editar discurso” e deixa o Obsidian controlar normalmente o modo de edição/leitura.
- Mantém a sincronização automática de referências, mini-índice, prévia bíblica, downloads e importação.
- Troca a criação de links bíblicos pelo helper `HTMLElement.createEl()` do Obsidian.
- Corrige os avisos de tipagem insegura relacionados à criação dos links bíblicos.

## 0.6.4

- Remove seletores CSS `:has()` e usa classes explícitas para ocultar ações de edição.
- Substitui criação manual de elemento por helper `createEl` do Obsidian.
- Migra a seleção do livro de `localStorage` para os dados persistentes do plugin.
- Remove a dependência `builtin-modules` e usa `node:module` no build.
- Torna as instruções de instalação e uso mais explícitas no README.
- Mantém as funcionalidades e o identificador `bible-reference-index` existentes.

## 0.6.3

- Corrige e valida o `manifest.json` usado na publicação.
- Sincroniza a versão entre `manifest.json`, `package.json`, `package-lock.json` e `versions.json`.
- Reforça o workflow de release para impedir publicação com JSON inválido ou versões divergentes.

## 0.6.2

- Restaura a estrutura correta do repositório após arquivos terem sido enviados com nomes trocados.
- Corrige o manifesto, a folha de estilos, a licença, o README e os arquivos de compilação.
- Remove arquivos-fonte duplicados da raiz do repositório.
- Ajusta a descrição do manifesto às regras do diretório comunitário.
- Adiciona compilação reproduzível e atestação de procedência aos arquivos de cada versão.
- Preserva o modo de consulta, a prévia dos textos, o atraso de edição e as miniaturas.

## 0.5.2

- Corrige a publicação pelo navegador quando arquivos antigos permanecem no repositório.
- Publicação automática do release ao enviar alterações para a branch principal.

## 0.5.1

- Documentação, descrições e interface tornadas neutras e voltadas ao uso pessoal.
- Novas transcrições passam a usar a propriedade genérica `id_origem`.
- Notas antigas são reconhecidas e migradas sem provocar novos downloads.
- O link da fonte de vídeo deixa de ser gravado no conteúdo das novas notas.

## 0.5.0

- Nome público alterado para `Indice Nights`, compatível com as regras do diretório comunitário.
- Importação de transcrições por link público de pasta do Google Drive, sem login e sem chave de API.
- Leitura recursiva de arquivos TXT, Markdown e Documentos Google, preservando as subpastas.
- Identificação por `id_remoto`, sem sobrescrever notas já importadas nem alterações pessoais.
- Notas remotas recebem título, orador quando reconhecido, propriedade `textos`, mini-índice e link do arquivo original.
- Identificador técnico `bible-reference-index` preservado para manter a continuidade das atualizações.

## 0.4.2

- Mantém a pasta do índice geral no topo do Explorador com o nome `00 - Índice Geral`.
- Migra automaticamente a antiga pasta `Índice Geral`, preservando a nota e seu conteúdo.

## 0.4.1

- Corrige a atualização automática da propriedade `textos` e do mini-índice durante a edição.
- Corrige a atualização das transcrições salvas em pastas personalizadas fora de `Discursos`.
- Também atualiza e migra notas antigas quando elas são abertas.
- Substitui o mini-índice antigo por um quadro compacto e integrado ao visual do Obsidian.
- Remove os comentários técnicos que apareciam no modo de edição.
- Impede que o Traverture confunda os links internos do mini-índice com links para a Bíblia.
- Mantém o clique do mini-índice direcionado ao parágrafo correspondente da nota.

## 0.4.0

- Referências bíblicas escritas nas notas transformadas automaticamente em links para o aplicativo da Bíblia.
- Propriedade `textos` e mini-índice sincronizados automaticamente com o conteúdo da nota.
- Remoção automática de referências duplicadas.
- Propriedades `categoria` e `subcategoria` removidas das novas transcrições e das notas atualizadas.
- Mini-índice simplificado, sem marcadores coloridos nas extremidades.
- Pesquisa opcional dentro do conteúdo completo das notas, com uma frase de contexto por resultado.
- Lista de coleções exibida integralmente dentro de uma caixa, sem barra de rolagem própria.

## 0.3.1

- Catálogo simplificado para as sete coleções escolhidas.
- Pastas de destino automáticas quando nenhuma pasta personalizada for informada.
- Mini-índice em ordem bíblica dentro de cada transcrição, com links para os parágrafos citados.
- Atualização dos mini-índices das transcrições já existentes ao verificar a coleção correspondente.
- Criação automática da pasta e da nota do índice geral.
- Remoção das três opções técnicas da tela principal de configurações.

## 0.3.0

- Biblioteca local de transcrições em português do Brasil.
- Descoberta automática das categorias e subcategorias públicas de vídeos.
- Seleção independente das subcategorias e das pastas de destino em cada aparelho.
- Download somente de novas transcrições, com identificação por uma propriedade interna de origem.
- Criação de notas com título original, orador quando identificado com segurança, categoria, subcategoria, data oficial de publicação e referências bíblicas.
- Nome físico do arquivo tratado para funcionar no Windows, OneDrive, Dropbox e iPad.
- Interface e documentação visíveis ao usuário em português.

## 0.2.1

- Nome público ajustado às regras de nomenclatura do diretório comunitário do Obsidian.

## 0.2.0

- Pesquisa global por referência, discurso e subpasta em todo o acervo.
- Resultados agrupados na ordem dos 66 livros.
- Título interno oculto por padrão para evitar duplicação com o título da nota.
- Autor atualizado para `the_nights`.

## 0.1.0

- Primeira versão para testes.
- Índice dos 66 livros em ordem bíblica.
- Pesquisa de referências e notas.
- Cache incremental baseado nos metadados do Obsidian.
- Seleção local e independente por aparelho.
- Interface responsiva para desktop e dispositivos móveis.
# 0.6.0

- Adiciona modo de consulta para discursos, com botão flutuante de edição.
- Mantém o Índice Geral bloqueado em modo de leitura.
- Exibe referências bíblicas em uma prévia interna antes de oferecer a abertura em outro aplicativo.
- Mantém as referências como texto simples no arquivo Markdown.
- Aguarda 3,5 segundos após a digitação antes de atualizar propriedades e mini-índice.
- Baixa miniaturas para novas transcrições e permite completar imagens ausentes nas notas existentes.
