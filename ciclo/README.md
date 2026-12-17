# REPROGEN • Ciclo do rebanho

Piloto independente do Campo. Abra index.html em um navegador atualizado. Para uso recorrente, sirva a pasta em HTTPS com origem estável. O armazenamento local depende do navegador e do endereço. Não use dados reais em aparelho compartilhado.

1. Teste em Demonstração ou crie uma fazenda. O cadastro guarda brinco textual, RFID, sexo, categoria, lote, raça, filiação e nascimento.
2. Em Reprodução escolha o manejo. Na ficha, o histórico é cronológico. O último evento reprodutivo define a situação. DG final prevalece sobre DG na mesma data. A desmama não altera a situação da mãe.
3. Use Parto para registrar a mãe e cadastrar uma cria viva em uma única gravação. Para um parto histórico já importado, cadastre o bezerro com a mãe e data correspondentes. Natimortos não entram no plantel ativo. Para tornar uma bezerra desmamada elegível à reprodução, edite sua categoria para Novilha.
4. Em Desmama informe data e peso em kg. O ganho diário é calculado quando existe peso ao nascer.
5. Faça uma cópia JSON por propriedade. O Supabase oferece cópias privadas manuais, sem sincronização simultânea. Crie conta, confirme o e-mail se solicitado e entre. O painel mostra as últimas 50 versões. A sessão fica em memória. A saída local mantém o rebanho no navegador.

## Intercâmbio

O formato preferido é REPROGEN_CICLO_1. Veja exemplo.json. Use datas AAAA-MM-DD, identificadores como texto, sexo F ou M, tipos Matriz, Novilha, Bezerro ou Outro. Cada animal inclui events, mesmo vazio. Os manejos aceitos são D0, IATF, Monta natural, DG, DG final, Parto, Desmama e Perda. DG usa result com Prenha, Vazia, Perda ou Sem DG. Desmama exige kg. A cria usa mother com o brinco da matriz da mesma fazenda e birth com a data do parto.

Também lê JSON REPROGEN_CAMPO e REPROGEN_DATA_CORE. Conserva o objeto original do animal em campo e converte os campos datados reconhecidos. Não reconstrói ciclos antigos a partir da auditoria global, nem importa catálogos do Campo. Guarde o original. Registros reprodutivos do Campo são considerados fêmeas. Confira o resumo antes de importar. A identidade usa nome da fazenda e brinco, sem diferenciar maiúsculas. Mantenha a grafia e os zeros iniciais. Arquivos idênticos não duplicam dados. Alterações em um brinco existente bloqueiam o arquivo para revisão, inclusive na recuperação de versões.

## Limites do piloto

Sem integração direta ao MultBovinos, leitura XLSX, correção de eventos, controle de acesso por equipe ou instalação PWA própria. O histórico deste módulo não atualiza o Campo. Faça testes antes de usar em produção. banco.sql é a migração já aplicada no projeto IATF. Não execute novamente. Teste a lógica com node ciclo/teste.cjs na raiz.
