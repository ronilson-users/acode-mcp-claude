---
name: planejar
description: Usar antes de criar uma funcionalidade ou fazer uma mudança grande em qualquer projeto. Model-invoked.
---

# Planejar

**Quando planejar por escrito:** só se a mudança alterar API, banco de dados ou formato de dados, ou se ainda houver dúvida sobre o que fazer. Fora disso, diga em uma frase o que vai fazer e siga, sem esperar aprovação.

1. Descubra o tipo de projeto: linguagem, framework, estrutura de pastas e comandos (README, package.json ou equivalente).
2. Leia o código relacionado.
3. Invoque a skill `grilling` para fazer as perguntas. Ela pergunta uma por vez, sempre com sugestão de resposta, e percorre a árvore de decisões até que todos os ramos estejam resolvidos. Não pergunte o que dá para descobrir no projeto.
4. Pergunte até ficarem claros: objetivo, regras, quem usa e casos de erro.
5. Escreva o plano em `docs/plano-<assunto>.md`, dividido em tarefas pequenas e testáveis. Cada tarefa deve ser concluível e verificável de forma independente — ela será a unidade de commit.
6. Espere a aprovação antes de escrever código.
7. Se a sessão estiver prestes a terminar antes da aprovação, invoque `handoff` para transferir o contexto.