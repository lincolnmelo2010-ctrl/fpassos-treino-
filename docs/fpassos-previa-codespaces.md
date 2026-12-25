# FPassos Treino — prévia privada pelo GitHub Codespaces

Este ambiente é exclusivo do aplicativo de treino e foi preparado a partir da versão homologada `3f2f8a162d2d66858cf5b06a1f0dc5a1b60e5c57`. Não altera a branch principal, o site FPAssos Suplementos, DNS, a conta Cloudflare ou qualquer VPS. Não é um deploy de produção. O banco PostgreSQL, os uploads e os segredos são separados; o provedor de IA é `demo`.

## Antes de iniciar

**Não crie um Codespace sem verificar sua franquia e os limites de cobrança.** O GitHub fornece franquia mensal de computação e armazenamento para contas pessoais; excedentes podem gerar cobrança se habilitados. Confira [faturamento do Codespaces](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces) e deixe qualquer orçamento de excedentes desabilitado. Iniciar o Codespace consome a franquia. O menor tipo de máquina compatível é preferível; não aumente automaticamente os recursos se houver falha. Esta configuração não foi executada em um Codespace real durante a preparação.

## Abrir no celular, sem notebook

1. Entre no GitHub pelo Chrome com a conta proprietária. Abra [a branch de prévia](https://github.com/lincolnmelo2010-ctrl/fpassos-treino-/tree/fpassos-treino-previa-privada). Se necessário, solicite a versão para computador no Chrome.
2. Na branch `fpassos-treino-previa-privada`, abra **Code → Codespaces → Create codespace on fpassos-treino-previa-privada**. Se escolher as opções avançadas, use a configuração **FPassos Treino — prévia privada** e a menor máquina disponível. Só confirme a criação após confirmar a franquia.
3. Aguarde o Codespace iniciar e a compilação do aplicativo terminar. O comando de inicialização aplica as migrações no PostgreSQL exclusivamente de homologação. A primeira execução pode levar vários minutos. Se necessário, abra Terminal e execute `bash scripts/fpassos-codespaces-preview.sh start`.
4. Na aba **PORTS**, confirme que a porta **3032** está marcada como **Private**. Não mude para Public. Abra o link HTTPS exibido, com a mesma conta GitHub. O backend escuta somente em `127.0.0.1:3032`, com cookie de sessão seguro. O PostgreSQL não tem porta publicada.
5. Crie uma conta fictícia no app, faça login e teste os fluxos em português. Use somente dados simulados (incluindo imagens). O botão de IA usa respostas demonstrativas, sem API paga.
6. Para testar a PWA, use a opção de instalação/adicionar à tela inicial no Chrome, quando oferecida. O port-forward privado exige autenticação GitHub. Confirme no aparelho o login, HTTPS e o comportamento de instalação/offline; essa combinação específica ainda não foi testada.

## Encerrar

Abra [seus Codespaces](https://github.com/codespaces) e selecione **Stop codespace** ao concluir. Fechar a aba não equivale necessariamente a parar o Codespace. A máquina parada não consome tempo de computação, mas continua ocupando armazenamento. Excluir o Codespace apaga também dados da homologação; faça isso apenas quando não precisar mais deles. O script aceita `status` e `stop` para o aplicativo, mas parar apenas o aplicativo não encerra o uso do Codespace.

## Se não abrir

Confira o log de inicialização, a porta privada 3032, o estado dos contêineres (`bash scripts/fpassos-codespaces-preview.sh status`) e a saúde local. Não exponha a porta publicamente, não altere cookies para inseguros, não use `down -v`, não aponte para banco de produção e não crie outras máquinas automaticamente. Se houver erro, pare o Codespace e encaminhe a mensagem de erro sem senhas ou tokens. A prévia não usa Cloudflare; a decisão de hospedagem permanente será tomada após os testes.

Referências oficiais: [Criar Codespace](https://docs.github.com/en/codespaces/developing-in-a-codespace/creating-a-codespace-for-a-repository), [segurança de portas](https://docs.github.com/en/codespaces/reference/security-in-github-codespaces), [encaminhamento de portas](https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace).

## Evidência da preparação

- JSON do dev container validado; sintaxe Bash validada.
- `bash scripts/fpassos-codespaces-preview.test.sh`: PASS em laboratório com Docker e HTTP simulados. Verifica bloqueio fora do repositório autorizado, daemon local, geração e preservação das credenciais, cookies HTTPS via override, tratamento de saúde indisponível, reinício e parada sem apagar dados.
- Não foi criado, faturado ou iniciado nenhum Codespace. A compilação Docker, o encaminhamento privado real, a experiência no celular físico e a franquia da sua conta devem ser confirmados na primeira sessão autorizada.
