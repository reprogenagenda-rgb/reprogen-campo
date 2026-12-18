# REPROGEN 3.0 em teste

Sirva dist por HTTPS ou localhost. Abra gestao/index.html para configurar uma rotina por fazenda, lote e responsável. Abra curral/index.html para lançar em sequência. Cada aplicativo tem manifesto e cache próprios. A versão anterior permanece na raiz.

Em Demonstração use o mesmo navegador. Crie uma Pesagem na Gestão, abra o Curral, inicie a rotina, digite 001 e registre o peso. Pause, recarregue e confira o andamento na Gestão. Para dois dispositivos use a mesma conta Supabase confirmada e uma fazenda de teste cadastrada. Confira a sincronização antes e depois do manejo. Evite alterações simultâneas na mesma fazenda. A demonstração é local.

O motor.js deriva do app.js da versão 2.2. Faça os testes com node teste.cjs, node teste-integracao.cjs e node teste-rotinas.cjs. A simulação usa rede fictícia. Falta homologar em aparelhos físicos. Leitores em modo teclado podem preencher a identificação. O peso é digitado.

# REPROGEN 2.2 • Campo e Central

O Campo usa a base do reprogen-campo PWA V1.0.2. A Central usa a interface do Reprogen-app — Controle Reprodutivo Profissional. Esta versão integrada fica separada dos dois originais.

## Rotina no curral

1. No primeiro acesso, entre em Rebanho e crie ou selecione uma fazenda. Use Cadastro em lote para o Excel ou o JSON do aplicativo antigo. Volte em Abrir Campo. O Campo local também permite trabalhar sem propriedade pré-cadastrada. Preencha a propriedade em cada serviço.
2. O seletor superior separa a base local de cada fazenda. Ao abrir o Campo, matrizes e novilhas ainda ausentes são carregadas do Rebanho. Registros já existentes no Campo não são sobrescritos. Confira os vínculos antes de mudar de aparelho. O armazenamento do GitHub Pages é separado deste site.
3. Lance D0, IATF, DG ou MN no fluxo clássico. Use Conferir e Incluir no Rebanho antes de passar ao ciclo seguinte. A inclusão considera os manejos atuais com data. Registros antigos da auditoria, alterações ou exclusões não são replicados automaticamente. Guarde o backup original.
4. Registre o parto com a cria e a desmama em Rebanho. O parto simples do Campo registra o evento da mãe. Na seção Conta, sincronize a base privada Supabase após a conferência. A antiga conexão manual da tela Campo foi desativada nesta cópia. Mantenha a tela Rebanho aberta até terminar o envio.
5. No computador, entre na mesma conta em Sincronizar. Abra a Central ou clique em Atualizar do Rebanho para consultar os serviços. As análises de IA e MN usam dados recebidos e importações próprias da Central. Evite importar o mesmo conjunto pelas duas vias. Os lançamentos manuais e planilhas próprios da Central ficam separados do Rebanho. Use Indicadores para os filtros e as fichas da versão 2.1.
6. O aplicativo mantém arquivos locais e pode atingir o limite do navegador. Faça backups periódicos. O gráfico alternativo em barras é usado se Chart.js estiver indisponível. Execute node teste.cjs e node teste-integracao.cjs para testar.

## Referência do módulo Rebanho • 2.1

Abra o Campo em HTTPS no Chrome para Android, toque em Instalar e abra o ícone ainda com sinal. Aguarde a indicação de offline pronto. Use a demonstração, que fica fora da sincronização. O endereço indicadores.html abre o painel complementar.

## Operação

1. Em Conta, crie um acesso Supabase e confirme o e-mail, se solicitado. Entre com a mesma conta nos dois aparelhos. A publicação privada também exige o acesso do proprietário ao site. A sessão Supabase é mantida em memória. Ao reabrir, entre de novo para sincronizar. Sair mantém os dados locais em aparelho confiável.
2. Cadastre a fazenda ou importe o JSON completo do Campo, DATA CORE, Ciclo ou eventos consolidados da Central V1.3. Para planilhas use CSV conforme o modelo disponível no app. Para cadastrar matrizes e novilhas em lote, use o botão Cadastro em lote com XLSX, CSV com ponto e vírgula, tabela copiada do Excel ou um brinco por linha. Selecione a aba e confira o resumo. Um conflito bloqueia o lote inteiro. A planilha lê cadastro, último parto e D0, sem importar eventos de IA ou DG. Use JSON para estes eventos. Use identificadores em texto. O leitor considera valores salvos, sem recalcular fórmulas. Preserve os zeros iniciais dos brincos e mantenha o mesmo nome da fazenda. O relatório CSV é para análise. Para migrar use o JSON.
3. Selecione a fazenda e confira o lote. Registre o manejo pelo brinco ou RFID digitado ou por leitor que emule teclado. Parto vivo cadastra uma cria. Natimorto registra o parto. Para nova matriz, altere a categoria após desmama. Histórico e estorno por motivo ficam na ficha. Não estorne parto com cria vinculada.
4. No retorno, mantenha o app aberto e conectado até não haver pendências. Na Central, entre na conta, sincronize e selecione a fazenda. A conferência automática ocorre com página ativa a cada 45 segundos. Contagens e painéis consideram lote e matrizes com IA correspondente ao período, touro e técnico selecionados. A concepção considera somente IA filtradas. As situações e o histórico das matrizes são atuais. Busca e situação filtram a lista. Concepção por touro usa o primeiro DG conclusivo depois da IA, antes do ciclo seguinte. Não atribui DG do mesmo dia. A previsão usa somente prenhez com IA de referência. Duração ajustável no lançamento da IA.
5. Cada revisão contém a fazenda inteira. Em conflito, exporte o JSON local e use Conta → Versões para baixar a última versão remota. Conciliar reúne animais e eventos compatíveis. Fichas divergentes ou manejos incompatíveis exigem conferência. Evite edições paralelas na mesma fazenda. Uma segunda aba com dados antigos precisa ser recarregada.

## Escopo e testes

O projeto preserva os aplicativos anteriores. A tabela rp_ciclo_sync é separada, privada por conta. sync.sql já aplicado. teste.sql simula duas identidades com rollback. node teste.cjs usa rede simulada e armazenamento em memória. Para publicar, sirva dist na raiz via HTTPS. Troque a versão de cache em sw.js a cada alteração.

Antes de produção valide no Android com uma fazenda de teste, perfil do proprietário e conferência de retorno em outro computador. O limite do armazenamento local depende do navegador. Dados locais não são criptografados pelo app. Não há permissão por funcionário, garantia de envio com aplicativo fechado, importação integral da auditoria antiga, conexão automática ao MultBovinos ou tratamento de partos múltiplos em um único lançamento. Preserve os arquivos originais.
Para reconstruir os dois PNG e a planilha após clonar do GitHub, execute node icones.cjs no diretório programa.
