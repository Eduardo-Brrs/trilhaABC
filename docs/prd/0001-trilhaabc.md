# PRD 0001: TrilhaABC

- **Status:** Proposto
- **Data:** 2026-11-25
- **Especificações:** [fundação](../specs/0001-fundacao.md), [modelo de dados](../specs/0002-modelo-de-dados.md), [autenticação](../specs/0003-autenticacao.md), [profissionais](../specs/0004-profissionais.md), [turmas](../specs/0005-turmas.md), [responsáveis](../specs/0006-responsaveis.md), [crianças](../specs/0007-criancas.md), [atividades](../specs/0008-atividades.md), [conteúdo da turma](../specs/0009-conteudo-da-turma.md), [vinculação](../specs/0010-vinculacao.md), [realização](../specs/0011-realizacao.md), [acompanhamento](../specs/0012-acompanhamento.md), [tela inicial](../specs/0013-tela-inicial.md)
- **Origem:** documento de requisitos do grupo (versão 16). Esta versão implementa 11 dos 34 requisitos funcionais levantados (o RF-11, tela inicial por perfil, entrou em 2026-11-30). Cada requisito abaixo indica entre parênteses o número original. A seleção dos 10 requisitos e dos requisitos não funcionais partiu de uma sugestão do Claude, foi revisada pelo grupo e decidida pelo grupo como escopo de um MVP funcional.

## Correspondência com o documento de requisitos

| PRD | Documento de requisitos | Funcionalidade |
|---|---|---|
| RF-01 | RF15 | Autenticação |
| RF-02 | RF16 | Cadastro de profissional da escola |
| RF-03 | RF17 | Cadastro de turma |
| RF-04 | RF03 | Cadastro de responsável |
| RF-05 | RF05 | Cadastro de criança |
| RF-06 | RF07 | Cadastro de atividades |
| RF-07 | RF10 | Conteúdo da turma |
| RF-08 | RF18 | Vinculação de atividades à criança |
| RF-09 | RF09 | Realização de atividade |
| RF-10 | RF11 | Acompanhamento pela escola |
| RF-11 | RF23 | Tela inicial por perfil |

Nas specs, um número sem a indicação "do documento de requisitos" se refere sempre a este PRD.

## Objetivo

Apoiar a alfabetização de crianças com TEA, de 4 a 8 anos, fora do ambiente escolar. A escola informa o que está sendo trabalhado em sala, o cuidador/pedagogo escolhe as atividades de cada criança, o responsável realiza essas atividades com a criança em casa, e a escola acompanha o que foi feito.

## Perfis de uso

| Perfil | Quem é | O que precisa fazer |
|---|---|---|
| Gestor da escola | Dono, coordenação ou TI | Cadastrar profissionais, turmas, responsáveis e crianças, e acompanhar as atividades de todas as crianças da escola |
| Professor | Profissional com perfil Professor | Informar os conteúdos das suas turmas e acompanhar as crianças delas |
| Cuidador/pedagogo | Profissional com perfil Cuidador/pedagogo | Cadastrar atividades no catálogo da escola, vinculá-las às suas crianças, atualizar o nível de alfabetização delas e acompanhá-las |
| Responsável | Pai, mãe ou tutor | Realizar as atividades com a criança e registrar o feedback |
| Criança | Criança com TEA, de 4 a 8 anos | Não usa o sistema sozinha: responde apontando ou falando, enquanto o responsável opera a tela |
| Equipe da plataforma | Equipe responsável pelo sistema | Sem telas: cria a escola e o primeiro gestor diretamente no banco |

Um profissional pode ter mais de um perfil e acessa as funções de todos eles.

## Requisitos funcionais

### RF-01: Autenticação (RF15)

- **RF-01.1:** O usuário entra no sistema com e-mail e senha.
- **RF-01.2:** Com e-mail ou senha errados, o sistema exibe "E-mail ou senha incorretos", sem revelar qual dos dois está errado.
- **RF-01.3:** Após 5 tentativas erradas seguidas, o acesso ao e-mail é bloqueado por 15 minutos.
- **RF-01.4:** Usuário desativado ou de escola desativada não consegue entrar.
- **RF-01.5:** O usuário encerra a sessão pelo botão Sair.
- **RF-01.6:** A sessão é encerrada após 30 minutos sem uso.
- **RF-01.7:** Ao desativar um usuário, as sessões abertas dele são encerradas.
- **RF-01.8:** Após o login, o usuário vê um menu apenas com as funções dos seus perfis.
- **RF-01.9:** No primeiro login, o usuário entra com a senha provisória definida pelo gestor e é obrigado a trocá-la antes de usar o sistema.

### RF-02: Cadastro de profissional da escola (RF16)

- **RF-02.1:** O gestor cadastra profissionais com nome, CPF, e-mail, telefone, senha provisória e um ou mais perfis (Gestor, Professor e Cuidador/pedagogo).
- **RF-02.2:** O CPF não pode se repetir entre profissionais da mesma escola.
- **RF-02.3:** O e-mail não pode se repetir entre nenhum usuário do sistema, pois é o login.
- **RF-02.4:** O gestor lista os profissionais, com CPF parcialmente oculto, pesquisa por nome e CPF e filtra por perfil e status.
- **RF-02.5:** O gestor altera, desativa e reativa profissionais.
- **RF-02.6:** O último gestor ativo da escola não pode ser desativado nem perder o perfil Gestor.
- **RF-02.7:** Ao desativar um professor responsável por turmas ativas, ou retirar dele o perfil Professor, o sistema exige a escolha de outro professor ativo para cada uma dessas turmas antes de concluir.
- **RF-02.8:** Ao desativar um cuidador/pedagogo, ou retirar dele o perfil Cuidador/pedagogo, o sistema exige a escolha de outro cuidador/pedagogo ativo para cada criança ativa que ficaria sem nenhum.
- **RF-02.9:** O gestor pode definir uma nova senha provisória na alteração do profissional. O profissional volta a ser obrigado a trocá-la no próximo login, e as sessões dele são encerradas.
- **RF-02.10:** O gestor não pode desativar o próprio cadastro nem retirar de si o perfil Gestor.

### RF-03: Cadastro de turma (RF17)

- **RF-03.1:** O gestor cadastra turmas com nome, série (Pré-escola I, Pré-escola II, 1º ano, 2º ano ou 3º ano), ano letivo e professor responsável.
- **RF-03.2:** Não pode haver duas turmas com o mesmo nome no mesmo ano letivo da escola.
- **RF-03.3:** O ano letivo deve estar entre o ano anterior e o ano seguinte ao atual.
- **RF-03.4:** O professor responsável deve ser um profissional ativo com perfil Professor.
- **RF-03.5:** O gestor lista as turmas, pesquisa por nome e filtra por série, ano letivo, professor e status.
- **RF-03.6:** Uma turma com crianças ativas não pode ser desativada.

### RF-04: Cadastro de responsável (RF03)

- **RF-04.1:** O gestor cadastra responsáveis com nome, CPF, parentesco (Pai, Mãe ou Tutor), e-mail, telefone e senha provisória.
- **RF-04.2:** O CPF não pode se repetir entre responsáveis da mesma escola, e o e-mail não pode se repetir entre nenhum usuário do sistema.
- **RF-04.3:** O gestor lista os responsáveis, com CPF parcialmente oculto e as crianças vinculadas, pesquisa por nome, CPF ou e-mail e filtra por status.
- **RF-04.4:** Ao desativar um responsável, o gestor informa o motivo (Solicitação do responsável, Alteração de guarda, Saída da escola ou Outro).
- **RF-04.5:** Um responsável só pode ser desativado se cada criança ativa vinculada a ele tiver outro responsável ativo.
- **RF-04.6:** Com o motivo "Alteração de guarda", a desativação é permitida mesmo assim, e a criança que ficar sem responsável ativo é desativada automaticamente com o motivo "Sem responsável ativo".
- **RF-04.7:** O gestor pode definir uma nova senha provisória na alteração do responsável. O responsável volta a ser obrigado a trocá-la no próximo login, e as sessões dele são encerradas.

### RF-05: Cadastro de criança (RF05)

- **RF-05.1:** O gestor cadastra crianças com nome, data de nascimento, turma, nível de alfabetização, um ou mais responsáveis e um ou mais cuidadores/pedagogos.
- **RF-05.2:** A idade na data do cadastro deve estar entre 4 e 8 anos.
- **RF-05.3:** Só aparecem para seleção as turmas ativas do ano letivo atual e os responsáveis e cuidadores/pedagogos ativos da escola.
- **RF-05.4:** A série da criança é exibida a partir da turma, sem edição.
- **RF-05.5:** O nível de alfabetização é um entre Pré-silábico, Silábico, Silábico-alfabético e Alfabético.
- **RF-05.6:** O cuidador/pedagogo altera apenas o nível de alfabetização das crianças vinculadas a ele.
- **RF-05.7:** Cada alteração do nível de alfabetização fica registrada com quem alterou, valor anterior, valor novo, data e hora.
- **RF-05.8:** A listagem mostra a cada perfil apenas as crianças que ele acompanha: o gestor vê todas as da escola, o professor as das suas turmas, o cuidador/pedagogo as vinculadas a ele e o responsável as suas.
- **RF-05.9:** O gestor desativa e reativa crianças, informando o motivo da desativação.
- **RF-05.10:** Na alteração, o gestor acrescenta responsáveis, sem retirar os já vinculados, e altera os cuidadores/pedagogos. A criança só fica ou volta a ficar ativa com pelo menos um responsável ativo e um cuidador/pedagogo ativo.

### RF-06: Cadastro de atividades (RF07)

- **RF-06.1:** O cuidador/pedagogo cadastra atividades no catálogo da escola com título, conteúdo, formato, enunciado, duração estimada e orientações ao responsável.
- **RF-06.2:** O formato é um entre Texto, Questões, Dinâmica e Vídeo.
- **RF-06.3:** Atividades de formato Texto ou Dinâmica exigem o texto da atividade.
- **RF-06.4:** Atividades de formato Vídeo exigem um link que comece com `https://`.
- **RF-06.5:** Atividades de formato Questões têm de 1 a 5 questões, cada uma com 2 a 4 alternativas diferentes entre si e exatamente uma resposta correta.
- **RF-06.6:** A duração estimada fica entre 1 e 20 minutos.
- **RF-06.7:** A atividade pode ser geral ou exclusiva de uma criança vinculada ao cuidador/pedagogo.
- **RF-06.8:** O cuidador/pedagogo lista as atividades, pesquisa por título e filtra por conteúdo, formato e status.
- **RF-06.9:** Uma atividade desativada não pode ser vinculada a novas crianças.
- **RF-06.10:** Só o autor altera, desativa e reativa a atividade. Uma atividade exclusiva aparece no catálogo apenas para os cuidadores/pedagogos da criança e para o autor.
- **RF-06.11:** Depois da primeira realização, o formato e as questões da atividade não mudam. Antes disso, questões e alternativas podem ser corrigidas e acrescentadas, mas não retiradas.

### RF-07: Conteúdo da turma (RF10)

- **RF-07.1:** O professor informa os conteúdos das suas turmas com conteúdo, descrição, data de início e data de término prevista.
- **RF-07.2:** A data de início deve estar dentro do ano letivo da turma.
- **RF-07.3:** A data de término não pode ser anterior à de início e, se não for informada, é considerada 6 dias após o início.
- **RF-07.4:** O sistema mostra a situação de cada conteúdo: Previsto, Em andamento ou Encerrado, conforme as datas.
- **RF-07.5:** O professor lista os conteúdos das suas turmas e filtra por turma, conteúdo e situação.
- **RF-07.6:** O professor exclui um conteúdo apenas se nenhuma atividade associada a ele tiver sido realizada.
- **RF-07.7:** Ao excluir um conteúdo, as atividades vinculadas e associadas a ele continuam disponíveis para a criança, sem associação a conteúdo.

### RF-08: Vinculação de atividades à criança (RF18)

- **RF-08.1:** O cuidador/pedagogo escolhe uma criança vinculada a ele e vincula uma ou mais atividades ativas do catálogo, gerais ou exclusivas dela.
- **RF-08.2:** O vínculo pode ser associado a um conteúdo da turma da criança que esteja Previsto ou Em andamento.
- **RF-08.3:** A mesma atividade não pode ser vinculada duas vezes à mesma criança.
- **RF-08.4:** Uma atividade vinculada e ainda não realizada pode ser removida.

### RF-09: Realização de atividade (RF09)

- **RF-09.1:** O responsável escolhe uma criança ativa vinculada a ele e abre uma das atividades vinculadas a ela ainda não concluídas.
- **RF-09.2:** Antes de começar, o responsável confirma que a criança está preparada.
- **RF-09.3:** Em atividades de formato Questões, o responsável marca as respostas da criança, e o sistema conta os acertos.
- **RF-09.7:** Uma questão pode ficar sem resposta, e conta como não acertada.
- **RF-09.4:** Ao concluir, o sistema registra data e hora, tempo de realização, acertos (apenas em Questões) e o responsável que registrou.
- **RF-09.5:** Após concluir, o responsável registra o feedback: nível de atenção, engajamento e interesse em continuar (de 1 a 5), estado da criança antes e depois (Calma, Agitada, Cansada, Ansiosa ou Animada) e observações opcionais.
- **RF-09.6:** A atividade passa a constar como concluída para a criança.

### RF-10: Acompanhamento pela escola (RF11)

- **RF-10.1:** O profissional escolhe uma criança que acompanha e vê a lista das atividades vinculadas a ela, com a situação de cada uma (concluída ou não concluída).
- **RF-10.2:** Para cada atividade realizada, o sistema mostra data, tempo, acertos, quem registrou e o feedback.
- **RF-10.3:** O gestor acompanha todas as crianças da escola, o professor as das suas turmas e o cuidador/pedagogo as vinculadas a ele.
- **RF-10.4:** Sem atividades realizadas, o sistema exibe "Nenhuma atividade realizada".
- **RF-10.5:** O profissional filtra as atividades por período de conclusão e por conteúdo, e vê as observações do feedback ao abrir uma atividade concluída.
- **RF-10.6:** Para cada criança, o sistema mostra a situação dos conteúdos da turma: em dia ou com assuntos pendentes, conforme a regra do RF14 do documento de requisitos (conteúdo encerrado com atividade associada não concluída).

### RF-11: Tela inicial por perfil (RF23)

- **RF-11.1:** Após o login, o usuário vê um quadro para cada um dos seus perfis, com avisos e atalhos. Quem tem mais de um perfil vê os quadros de todos eles.
- **RF-11.2:** Gestor: quantidade de usuários com primeiro acesso pendente, crianças ativas sem atividades vinculadas, turmas ativas sem conteúdo em andamento e atalhos para Responsáveis, Crianças, Profissionais e Turmas.
- **RF-11.3:** Professor: suas turmas ativas, os conteúdos em andamento e o atalho para os conteúdos da turma.
- **RF-11.4:** Cuidador/pedagogo: quantidade de crianças vinculadas, as que não têm atividades a realizar, as que têm assuntos pendentes e atalhos para Atividades e Vincular atividades.
- **RF-11.5:** Responsável: para cada criança, as atividades a realizar e o aviso de assuntos pendentes, e o atalho para Realizar atividades.
- **RF-11.6:** Sem avisos, o quadro exibe "Nenhuma pendência no momento".
- **RF-11.7:** Os dados vêm das tabelas e da view já existentes, sem alteração no banco de dados.

## Requisitos não funcionais

- **RNF-01 (arquitetura):** O código segue as regras de [`docs/arquitetura.md`](../arquitetura.md).
- **RNF-02 (visibilidade):** Cada usuário acessa apenas os dados da própria escola, conforme os seus perfis. O acesso a um registro de fora desse alcance responde como se o registro não existisse.
- **RNF-03 (segurança):** Senhas são guardadas com hash próprio para senhas (bcrypt ou Argon2) e nunca exibidas. As consultas ao banco são parametrizadas, todo texto enviado por usuários é escapado na exibição, e só são aceitos links `https://`.
- **RNF-04 (validação):** Toda validação feita na tela é repetida no servidor. Nomes, CPF, telefone, e-mail e datas seguem as regras gerais RG01 a RG07 do documento de requisitos.
- **RNF-05 (listagens):** As listagens mostram 20 registros por página. A pesquisa não diferencia maiúsculas, minúsculas e acentos, e o filtro de status mostra os ativos por padrão.
- **RNF-06 (interface):** A interface é em português do Brasil, com datas no formato DD/MM/AAAA e horário de Brasília. Datas e horas são guardadas em UTC.
- **RNF-07 (telas de atividade):** As telas de atividade têm visual calmo, letras grandes e uma atividade por tela, sem som ou vídeo automático e sem animação piscando.
- **RNF-08 (compatibilidade):** O sistema funciona nas duas versões mais recentes de Chrome, Edge e Firefox, em telas a partir de 1366×768.
- **RNF-09 (banco de dados):** Os dados ficam em PostgreSQL, com integridade de entidade, referencial, de domínio e definida pelo usuário garantida no próprio banco.
- **RNF-10 (qualidade):** Cada requisito funcional tem pelo menos um teste automatizado, e a CI passa por completo antes de cada commit.

## Fora do escopo desta versão

- Autocadastro da escola, validação do Código INEP, consulta de CEP e confirmação de e-mail (RF01) e alteração dos dados da escola (RF02): a escola e o primeiro gestor são criados pela equipe da plataforma diretamente no banco
- Envio de e-mails: convites de primeiro acesso, recuperação de senha e notificações (RF30). No lugar do convite, o gestor define uma senha provisória
- Alteração da própria senha fora do primeiro login
- Consulta separada de responsáveis e de crianças (RF04 e RF06), que nesta versão fica dentro dos próprios cadastros
- Exclusão definitiva de responsáveis e crianças: apenas desativação
- Trocar o responsável de uma criança específica: a alteração de guarda é tratada pela desativação do responsável (RF-04.6)
- Assistente de IA, recomendações e fontes confiáveis (RF12, RF13 e RF25)
- Visualização do conteúdo pelo responsável, com assuntos pendentes (RF14)
- Progresso da criança para o responsável e exportação de relatórios (RF19 e RF34)
- Termos de uso, consentimento e direitos do titular pela LGPD (RF20 a RF22)
- Meu perfil e histórico de alterações consultável (RF21 e RF24). Da tela inicial por perfil (RF23), ficam fora as solicitações LGPD, as recomendações e os atalhos para o progresso e o assistente de IA
- Manutenção das listas auxiliares pela escola (RF27): as listas de Conteúdo e de Estado da criança são fixas, com os valores padrão do documento
- Troca de turma e virada do ano letivo (RF26)
- Modo criança, comentários da escola, perfil de interesses, reforço positivo e limite diário (RF28, RF29, RF31, RF32 e RF33)
- Refazer uma atividade já concluída
- Narração em áudio dos enunciados
- Criptografia de dados em repouso, Row Level Security, backups e limite de requisições por IP. O RS01 do documento de requisitos cita o Row Level Security como solução: neste MVP, o isolamento entre escolas é feito pelas chaves estrangeiras compostas com a escola e pelos services
- Aplicativo para celular

## Critérios de conclusão

1. O ciclo completo funciona pelo navegador: o gestor cadastra profissional, turma, responsável e criança; o professor informa um conteúdo; o cuidador/pedagogo cadastra uma atividade e a vincula à criança; o responsável realiza a atividade e registra o feedback; e a escola vê o resultado no acompanhamento.
2. Todos os requisitos funcionais têm testes, e a CI passa.
3. O banco contém o script com DDL, trigger, índice, contas e permissões e view exigidos pela disciplina de Banco de Dados.
