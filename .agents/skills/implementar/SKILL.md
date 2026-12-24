---
name: implementar
description: Usar para escrever ou refatorar código em qualquer projeto. Model-invoked.
---

# Implementar

1. Pegue uma única tarefa (a próxima tarefa pequena e testável do plano).
2. Siga a arquitetura, o estilo e os nomes que o projeto já usa. Se não houver padrão, proponha um e espere a aprovação.
3. Se uma mensagem ou jargão não ficar claro, invoque `wait-what` para que o agente reformule com o contexto que está faltando, usando o vocabulário do `CLAUDE.md`/`CONTEXT.md` do projeto.
4. Separe interface, regras de negócio e acesso a dados.
5. Antes de refatorar, registre o comportamento atual com um teste. Sem testes no projeto, descreva como conferir manualmente.
6. Valide dados externos e trate os erros.
7. Não adicione dependências sem pedir.
8. Nas mudanças maiores (as que pedem plano escrito na skill `planejar`), rode as verificações que o projeto tiver (tipos, lint, testes, build). Diga o que rodou, o resultado e o que não deu para rodar. Nas menores, não precisa rodar, mas avise que não rodou.
9. Use a skill `revisar` antes do commit.
10. Após a revisão passar, faça o commit da tarefa seguindo as regras de commit do `cz-config.js` — uma tarefa = um commit. Se a sessão estiver prestes a terminar com trabalho pendente, invoque `handoff`.