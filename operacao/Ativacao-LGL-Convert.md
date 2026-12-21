# Ativação do LGL Convert com Google

O Apps Script hospeda o cadastro. A planilha privada criada pelo script guarda os cadastros, o histórico de autorização e as contagens de uso. XLSX, plano de contas, lançamentos e TXT ficam no navegador. O formulário comercial original permanece no portfólio.

1. No Google Apps Script, com `lucasgomes.dados@gmail.com`, crie um projeto privado. Copie `apps-script/Code.gs` para o arquivo de script e `apps-script/Cadastro.html` para um arquivo HTML chamado **Cadastro**.
2. Em configurações do projeto, ajuste o fuso para São Paulo. Pelo editor, execute `prepararLgl` uma vez e conceda as permissões de Planilhas e envio de e-mail. Confira no Drive que a planilha de cadastros ficou restrita.
3. Gere uma chave RSA 2048 bits com as ferramentas padrão abaixo. O browser usa apenas a chave pública para conferir o comprovante de acesso assinado pelo Apps Script. Copie a chave privada diretamente para a propriedade **LGL_SIGNING_KEY** do Apps Script. Preserve o PEM ou represente as quebras com `\n`. A chave privada fica fora do repositório.
4. Implante como **App da Web**, executando como a própria conta Gmail e com acesso a **qualquer pessoa**. Ponha a URL da implantação terminada em `/exec` na propriedade **LGL_PUBLIC_URL** e em `converter/config.js`. Coloque a chave pública em Base64 em `publicKeySpki`.
5. Teste a conversão numa prévia da revisão, usando uma caixa de teste. Confirme o código correto e o resultado de um código incorreto, o cadastro sem autorização, a autorização marcada e o cancelamento pelo link recebido. Valide a chegada do aviso e o remetente da primeira mensagem. Execute `testarEnviosLgl` manualmente na conta da LGL para esse teste. Depois de validar, execute `ativarCadenciaLgl` para instalar o gatilho horário.
6. Confira a avaliação comercial e publique após os testes. Acompanhe cliques de avaliação na aba **Eventos** e pedidos reais, propostas, pilotos e receita recebida no controle comercial.

```sh
umask 077
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out lgl-privada.pem
openssl pkey -in lgl-privada.pem -pubout -outform DER | openssl base64 -A
```

O aviso é enviado ao Gmail da LGL após o aceite. A cadência sai da mesma conta e usa três mensagens, a primeira após o aviso e as próximas após pelo menos três e quatro dias. O código de confirmação é um e-mail transacional. O descadastro usa confirmação por código e a autorização é consultada antes de cada mensagem comercial.

Se uma etapa ficar marcada como `reservado`, confira o Gmail antes de repetir o envio. Na aba **Cadastros**, o campo `grants[].sent` armazena a situação de cada etapa. A etapa 0 é o aviso interno. Uma etapa com horário registrado foi enviada. Se a mensagem não saiu, limpe apenas a reserva correspondente para retomar.
