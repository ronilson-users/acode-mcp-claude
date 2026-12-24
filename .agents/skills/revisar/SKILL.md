---
name: revisar
description: Usar para conferir as mudanças antes do commit em qualquer projeto. Model-invoked.
---

# Revisar

Olhe o que mudou e confira:

- Faz o que a tarefa pediu, sem extras?
- Quebra algo que outros usam (API, comandos, formato de dados, configuração)?
- Alguém consegue ver ou alterar o que não deveria?
- Os erros e casos vazios são tratados?
- Há código repetido, morto ou nomes confusos?
- Há senha ou token no código?
- Nas mudanças maiores (as que pedem plano escrito na skill `planejar`), as verificações do projeto passam?

Liste os problemas por gravidade, com arquivo e linha. Não corrija sem pedir.

**Regras de commit (após a revisão passar):**
- Uma tarefa = um commit. Não acumule múltiplas tarefas em um único commit.
- Use o formato do `cz-config.js`: `tipo(escopo): descrição`.
- Se o `cz-config.js` tiver `scopes` predefinidos, use o escopo correspondente à tarefa.
- Não faça commit de código que não passou nesta revisão.
- Se a sessão estiver prestes a terminar com trabalho pendente, invoque `handoff`.