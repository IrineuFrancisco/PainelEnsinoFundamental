# Guia de Orientação para Professores — Painel Ensino Fundamental SESI

Este guia explica passo a passo como os professores devem acessar o **Ambiente dos Professores**, realizar o primeiro cadastro, trocar a senha inicial e gerenciar tanto os **Avisos / Lembretes da Sala** quanto as **Aulas dos Períodos (Manhã e Tarde)** exibidas no painel da TV.

---

## 1. Endereços do Painel (1º Ano, 2º Ano e Professores)

O mesmo servidor atende as duas salas de forma independente:

- **TV do 1º Ano:** `http://10.187.226.125:8105/?sala=1`
- **TV do 2º Ano:** `http://10.187.226.125:8105/?sala=2`
- **Ambiente dos Professores (pelo celular, tablet ou PC):** `http://10.187.226.125:8105/#professores`

*(Na própria TV, também é possível clicar no **logo do SESI** no canto superior esquerdo para trocar entre **1º Ano** e **2º Ano** ou abrir o **Ambiente dos Professores**.)*

![Menu oculto no logo do SESI](./docs/imagens/02-menu-logo-sesi.png)

---

## 2. Primeiro Acesso e Cadastro

No primeiro acesso, será necessária a senha inicial padrão: **`sesisenaisp`**.

> **Importante:** Por segurança, a senha `sesisenaisp` serve apenas para o primeiro cadastro/acesso. Cada professor deve criar sua própria senha pessoal (com no mínimo **6 caracteres**).

### Passo a passo pelo botão **Cadastrar** (recomendado)
1. Na tela **Acesso dos Professores**, clique no botão azul **Cadastrar**.
2. Preencha os campos:
   - **Login:** escolha um nome de usuário simples e fácil de lembrar (ex.: `prof.ana`, `maria.silva`).
   - **Nome de Exibição:** como seu nome aparecerá nos lembretes da sala (ex.: `Prof.ª Ana Paula`).
   - **Senha Inicial:** digite `sesisenaisp`.
   - **Nova Senha Pessoal:** crie sua senha particular (mínimo de 6 caracteres, diferente de `sesisenaisp`).
   - **Confirmar Nova Senha:** repita a senha criada.
3. Clique em **Concluir Cadastro**.
4. Pronto! Seu acesso será liberado imediatamente.

*(Alternativamente, se você digitar um login novo com a senha `sesisenaisp` diretamente na tela de login, o sistema abrirá automaticamente a tela para você cadastrar sua nova senha pessoal.)*

![Tela de Cadastro de Professor](./docs/imagens/04-cadastro-professor.png)

---

## 3. Próximos Acessos, Troca de Senha e Saída

- **Para entrar novamente:** informe o **Login** que você cadastrou e a **sua senha pessoal**, depois clique em **Entrar no Ambiente**.
- **Para alterar sua senha depois:** dentro do Ambiente dos Professores, clique em **Alterar Senha** no topo da tela.
- **Para encerrar sua sessão:** clique em **Sair** (recomendado sempre que usar um computador compartilhado).

![Tela de Login dos Professores](./docs/imagens/03-login-professores.png)

---

## 4. Aba "Lembretes da Sala" — Como Publicar e Gerenciar

Na aba **Lembretes da Sala**, preencha o formulário **Novo Lembrete para a Sala**:

1. **Título do Lembrete** *(obrigatório)*: título curto e claro (ex.: *Trazer caderno de Artes*, *Avaliação de Matemática*).
2. **Mensagem para a Sala** *(obrigatório)*: recado que será exibido no painel (ex.: *Pegar os materiais ao chegar e guardar a garrafinha na mesa.*).
3. **Professor(a)** *(opcional)*: já vem preenchido com o seu nome de exibição.
4. **Sala / Turma:** escolha onde o lembrete deve aparecer (**Todas as salas (1º e 2º Ano)**, **Somente 1º Ano** ou **Somente 2º Ano**).
5. **Cor de Destaque**: escolha uma cor para a barra lateral e o título do lembrete.
6. **Ativo**: mantenha marcada a opção *"Exibir imediatamente no painel da sala (Ativo)"*.
7. Confira o resultado na **Pré-visualização no Painel da TV** e clique em **Publicar Lembrete**.

### Ações nos lembretes cadastrados
- **Ícone de Olho (Pausar / Ativar):** oculta temporariamente o lembrete da TV sem apagá-lo, ou volta a exibi-lo quando precisar.
- **Ícone de Lápis (Editar):** carrega o lembrete no formulário para alterar texto, turma ou cor. Clique em **Salvar Alterações**.
- **Ícone de Lixeira (Excluir):** remove definitivamente o lembrete.

> **Na TV:** o painel busca novos lembretes automaticamente a cada **15 segundos** e alterna entre os lembretes ativos a cada **12 segundos** (sem precisar recarregar a página).

![Aba Lembretes da Sala](./docs/imagens/05-aba-lembretes.png)

---

## 5. Aba "Aulas dos Períodos" — Grade Semanal (Segunda a Sexta)

Na aba **Aulas dos Períodos**, os professores podem definir grades completas para **todos os dias da semana (Segunda a Sexta-feira)**, separadas para o **1º Ano** e para o **2º Ano**, sem precisar atualizar o painel todos os dias:

1. Escolha a **Sala** (**1º Ano** ou **2º Ano**).
2. Selecione o **Dia da Semana** (**Seg**, **Ter**, **Qua**, **Qui** ou **Sex**).
   - Ao cadastrar uma nova aula, você pode marcar **um único dia** ou **vários dias ao mesmo tempo** (ou clicar em **Selecionar Seg a Sex**) caso a mesma aula e horário se repitam na semana.
3. Escolha o **Período** (**Manhã** ou **Tarde**).
4. Selecione a **Matéria** no seletor visual com ilustrações do Ensino Fundamental 1:
   - *Português, Ciências, Matemática, História, Geografia, Artes, Educação Física, Inglês, Robótica / Tecnologia, Música, Leitura / Biblioteca* ou *Ética / Ensino Religioso*.
   - Ao escolher a matéria, a imagem e a cor pastel sugerida são preenchidas automaticamente.
5. Ajuste o **Nome exibido no Card** (se desejar), informe o **Horário** (ex.: `7:00 ÀS 7:50` ou `13:00 ÀS 13:50`) e a **Ordem no Painel** (`1`, `2`, `3`...).
6. Confira na **Pré-visualização do Card na TV** e clique em **Adicionar Aula**.
7. Na coluna **Aulas**, use os filtros de **Sala (1º Ano / 2º Ano)**, **Dia da Semana (Seg a Sex)** e **Período (Manhã / Tarde)** para visualizar e gerenciar cada grade, usando os ícones de **Olho**, **Lápis** e **Lixeira** para pausar, editar (inclusive trocar o dia) ou excluir aulas.

> **Armazenamento local:** as aulas ficam gravadas no banco interno da escola (SQLite no servidor local), garantindo atualização rápida em até **15 segundos** na TV mesmo em momentos de oscilação da internet.

![Aba Aulas dos Períodos](./docs/imagens/06-aba-aulas-periodos.png)

---

## 6. Como o Painel Funciona Automaticamente na TV

- **Aulas do Período:** exibe automaticamente as aulas cadastradas para o **dia da semana atual** (Segunda a Sexta), mostrando **Aulas da Manhã** até `11:59` e mudando para **Aulas da Tarde** a partir das `12:00` (horário de Brasília).
- **Cardápio do Dia:** atualizado automaticamente conforme o dia da semana e o horário de Brasília:
  - Antes das `09:30` → **Café da Manhã**
  - Das `09:30` às `12:29` → **Almoço**
  - A partir das `12:30` → **Café da Tarde**
- **Relógio e Data:** sempre sincronizados no topo da tela, com relógio ampliado à direita para leitura à distância.

![Painel Principal na TV](./docs/imagens/01-painel-principal.png)

---

## 7. Outras Funções no Menu do Logo do SESI

Ao clicar no **logo do SESI** (canto superior esquerdo do painel principal), também estão disponíveis:

- **Exibir Treino de Leitura / Painel Principal:** alterna manualmente entre a tela principal e a tela de treino de leitura.
- **Testar Alertas Programados:** permite disparar manualmente os avisos sonoros e visuais (Entrada, Café da Manhã, Fim da 2ª Aula, Almoço, Café da Tarde, Saída e Saída Quarta-Feira).
- **Gerenciador Administrativo:** área restrita à coordenação/administração (protegida por PIN).

---

## 8. Boas Práticas

- **Prefira textos curtos e diretos** nos lembretes, pois ficam mais legíveis para as crianças à distância na TV.
- **Pause ou exclua lembretes vencidos** (como recados de provas ou passeios já realizados) para manter o painel limpo e atualizado.
- **Mantenha sua senha pessoal em sigilo** e clique em **Sair** ao finalizar o uso em computadores compartilhados.
