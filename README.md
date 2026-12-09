# Escriba

Anotador de reuniões **local e sem bot**. Grava a chamada no seu computador, transcreve com Whisper/Parakeet e gera resumo, decisões e tarefas com um LLM local (Ollama). Nada sai da sua máquina, a menos que você configure um provedor na nuvem.

## O que há de diferente

- Templates de resumo em português do Brasil: **Reunião Padrão (PT-BR)** e **Ata de Incidente (Casper)**, em `frontend/src-tauri/templates/`.
- Resumo em português: escolha *Português* nas configurações de idioma do resumo.
- Em andamento: tradução da interface.

## Como rodar

Veja `docs/BUILDING.md` (Windows, macOS e Linux). Resumo: instalar dependências, preparar o sidecar `llama-helper` e rodar `pnpm run tauri:dev` dentro de `frontend/`.

## Origem e licença

O Escriba é derivado do [Meetily](https://github.com/Zackriya-Solutions/meetily), da Zackriya Solutions, licenciado sob MIT. O aviso de copyright original foi mantido em `LICENSE.md`. Este projeto é independente e não é afiliado ao Meetily.
