# REPROGEN Campo e Central • 2.0

Abra o Campo em HTTPS no Chrome para Android, toque em Instalar e abra o ícone ainda com sinal. Aguarde a indicação de offline pronto. Use a demonstração, que fica fora da sincronização. Na Central, clique em Campo para abrir a tela de lançamento. O endereço central.html abre os indicadores.

## Operação

1. Em Conta, crie um acesso Supabase e confirme o e-mail, se solicitado. Entre com a mesma conta nos dois aparelhos. A publicação privada também exige o acesso do proprietário ao site. A sessão Supabase é mantida em memória. Ao reabrir, entre de novo para sincronizar. Sair mantém os dados locais em aparelho confiável.
2. Cadastre a fazenda ou importe o JSON completo do Campo, DATA CORE, Ciclo ou eventos consolidados da Central V1.3. Para planilhas use CSV conforme o modelo disponível no app. Não há leitura direta de XLSX. Preserve os zeros iniciais dos brincos e mantenha o mesmo nome da fazenda. O relatório CSV é para análise. Para migrar use o JSON.
3. Selecione a fazenda e confira o lote. Registre o manejo pelo brinco ou RFID digitado ou por leitor que emule teclado. Parto vivo cadastra uma cria. Natimorto registra o parto. Para nova matriz, altere a categoria após desmama. Histórico e estorno por motivo ficam na ficha. Não estorne parto com cria vinculada.
4. No retorno, mantenha o app aberto e conectado até não haver pendências. Na Central, entre na conta, sincronize e selecione a fazenda. A conferência automática ocorre com página ativa a cada 45 segundos. Contagens superiores representam a fazenda. Painéis usam o filtro por lote. Busca e situação filtram a lista. Concepção por touro usa o primeiro DG conclusivo depois da IA, antes do ciclo seguinte. Não atribui DG do mesmo dia. A previsão usa somente prenhez com IA de referência. Duração ajustável no lançamento da IA.
5. Cada revisão contém a fazenda inteira. Em conflito, exporte o JSON local e use Conta → Versões para baixar a última versão remota. Conciliar reúne animais e eventos compatíveis. Fichas divergentes ou manejos incompatíveis exigem conferência. Evite edições paralelas na mesma fazenda. Uma segunda aba com dados antigos precisa ser recarregada.

## Escopo e testes

O projeto preserva os aplicativos anteriores. A tabela rp_ciclo_sync é separada, privada por conta. sync.sql já aplicado. teste.sql simula duas identidades com rollback. node teste.cjs usa rede simulada e armazenamento em memória. Para publicar, sirva dist na raiz via HTTPS. Troque a versão de cache em sw.js a cada alteração.

Antes de produção valide no Android com uma fazenda de teste, perfil do proprietário e conferência de retorno em outro computador. O limite do armazenamento local depende do navegador. Dados locais não são criptografados pelo app. Não há permissão por funcionário, garantia de envio com aplicativo fechado, importação integral da auditoria antiga, conexão automática ao MultBovinos ou tratamento de partos múltiplos em um único lançamento. Preserve os arquivos originais.
Para reconstruir os dois PNG após clonar do GitHub, execute node icones.cjs no diretório programa.
