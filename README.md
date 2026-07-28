# Gazin Escalas

Aplicacao HTML offline para consulta e gestao mensal da escala do Departamento de Atendimento ao Cliente.

## Estrutura

- `index.html`: marcacao principal da aplicacao.
- `assets/js/official-data.js`: base oficial de nucleos e colaboradores extraida da planilha de patrimonios.
- `assets/css/styles.css`: estilos, responsividade e impressao.
- `assets/js/app.js`: estado, permissoes simuladas, renderizacao, persistencia e regras da escala.
- `assets/logo-atendimento-cliente.svg`: logo completa de Atendimento ao Cliente.
- `assets/logo-atendimento-icon.svg`: marca compacta usada no menu e no login.
- `sistema_escala_gazin.html`: arquivo original preservado como referencia da versao monolitica.

## Persistencia

Os dados sao salvos no navegador por `localStorage`. A sessao restrita usa `sessionStorage`.

Esta versao nao possui backend, banco de dados nem autenticacao segura em servidor.

## Colaboradores Oficiais

A base atual foi extraida de `Patrimonios Atendimento.xlsx`, aba `Plan1`, em 27/07/2026.

Os nucleos `Coordenadora Geral` e `Gerente do Atendimento ao Cliente` foram removidos da escala operacional. A aplicacao tambem filtra esses nucleos caso existam em dados locais antigos.

## Regime De Jornada

O regime padrao agora e `5x2`, com meta semanal de `40:00`, 5 dias ativos por semana e intervalo padrao de 60 minutos.

Em `Dados da escala`, o administrador pode alternar entre:

- `5x2`: ajusta meta para `40:00` e 5 dias ativos.
- `6x1`: ajusta meta para `44:00` e 6 dias ativos.
- `Personalizado`: permite controlar meta, dias ativos e intervalo manualmente.

## Horas Semanais

A tela `Grade da equipe` exibe o resumo de horas semanais por colaborador.

O calculo considera apenas os status de atividade:

- Trabalho
- Home office
- Plantao
- Treinamento

Folga, Ferias e Banco de horas nao somam carga horaria.

Quando a jornada for informada como intervalo, por exemplo `08:00 - 17:00`, o sistema desconta o intervalo padrao em jornadas acima de 6 horas. Assim, no regime 5x2, `08:00 - 17:00` com 60 minutos de intervalo conta como 8h liquidas.

Formatos de jornada aceitos no calculo:

- `08:00 - 17:00`
- `08:00 - 19:00`
- `8h`
- `8h48`
- `08:00`

Quando o lancamento do dia nao tiver jornada, o sistema tenta usar a jornada padrao do colaborador e depois a jornada padrao da escala.
