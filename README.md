# LGL Labs · Automação de Dados e Processos

[Portfólio interativo](https://euolucasgomes.github.io/lgl-automacoes-portfolio/) · [Laboratório de Automações](https://euolucasgomes.github.io/lgl-automacoes-portfolio/#lab) · [Orce seu projeto](https://wa.me/5561996786640?text=Ol%C3%A1%2C%20Lucas%21%20Gostaria%20de%20um%20or%C3%A7amento%20pela%20LGL%20Labs.)

A LGL ajuda escritórios contábeis a reduzir a digitação e recuperar tempo para revisar o fechamento. O escritório envia extratos ou planilhas, a LGL aplica as regras combinadas e entrega o TXT para conferência e importação no Domínio, com as pendências separadas.

A abertura reproduz uma sequência que mostra a entrada, a conferência e a entrega de exemplos para Domínio, Bling e RD Station. É possível pausar, repetir e escolher uma etapa. A página respeita a preferência por movimento reduzido. O botão **Abrir no laboratório** leva à demonstração correspondente. O site também inclui um simulador de esforço mensal para escritórios contábeis.

| Demonstração | O que testar |
|---|---|
| Domínio | Vincule a nota e confirme a baixa. Os seis movimentos aprovados totalizam R$ 1.797,40 em débitos e em créditos. A variação bancária é de R$ 942,60. |
| Bling | Revise seis produtos. Quatro são aprovados, um tem código repetido e outro tem preço ausente. |
| Excel e CSV | Compare quatro pedidos válidos, somando R$ 222,00, com um duplicado e um com data inválida. |
| RD Station Marketing | Veja quatro contatos aprovados, um conflito de telefone e um e-mail inválido. |
| RD Station CRM | Confira quatro contatos vinculados às organizações e duas pendências. |
| TikTok Shop | Aplique a categoria e o tamanho das fichas de exemplo. Cinco itens passam e um SKU duplicado fica separado. |
| Painel comercial | Explore oito pedidos que somam R$ 1.890,00, filtre por canal e simule uma variação no trimestre seguinte. |

Todas as amostras são fictícias e processadas no navegador. Os CSVs usam UTF-8 e ponto e vírgula. O exemplo Domínio inclui uma planilha em CSV com os campos demonstrados e um TXT em Windows-1252 sem BOM, com quebras CRLF. O TXT tem uma linha por lançamento, sem cabeçalho, e segue este layout.

```txt
DATA;DÉBITO;CRÉDITO;VALOR;CÓDIGO DO HISTÓRICO;HISTÓRICO COMPLEMENTAR;;;;
02/04/2026;91001;92001;850,00;;RECEBIMENTO DA FATURA FICTÍCIA F001 DA LOJA EXEMPLO A POR TRANSFERÊNCIA BANCÁRIA.;;;;
```

O código do histórico fica em branco. As contas da amostra são fictícias. Em projetos reais, os códigos reduzidos de débito e crédito vêm das contas analíticas do plano de contas do cliente. O arquivo demonstrativo serve para conferir a estrutura, sem homologação para importação em produção.

## Posicionamento comercial

Abra a comunicação com o tempo que a equipe pode recuperar, o retrabalho que pode reduzir e o que ganha previsibilidade no fechamento. Mostre a entrada, o arquivo entregue e as decisões que continuam com o escritório. Use a demonstração como prova do fluxo e um piloto em uma empresa ou competência para comparar o esforço com a rotina atual. Use números de economia apenas quando forem medidos no processo do cliente. Para Bling, RD Station e outros serviços, aplique a mesma regra à rotina de cada comprador.

## Execução

Abra o `index.html` ou execute `python3 -m http.server` na raiz e acesse `http://localhost:8000`. O portfólio usa HTML, CSS e JavaScript, sem instalação de dependências. O GitHub Pages publica a raiz da branch `main`.
