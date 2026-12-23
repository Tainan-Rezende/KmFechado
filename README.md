# KmFechado

**Quanto cobrar por uma viagem particular?** O KmFechado é uma calculadora gratuita para motoristas brasileiros. Ela soma os custos da viagem e o valor do seu tempo, mostra quanto sobra se você der um desconto e prepara uma mensagem para o passageiro.

**[Acessar o KmFechado →](https://tainan-rezende.github.io/KmFechado/)**

Funciona no celular e no computador, sem cadastro.

## O que você pode fazer

- Calcular quanto custa a viagem, incluindo a volta sem passageiro.
- Definir quanto receber por hora de direção e de espera.
- Comparar o preço sugerido com uma oferta do passageiro e ver quanto sobra por hora.
- Copiar uma mensagem pronta com o valor combinado e o que está incluído.

## Como fazer uma cotação

Para conhecer a ferramenta, clique em **Preencher com exemplo**. Para calcular uma viagem sua, siga estes passos.

1. **Veículo** — Informe o preço por litro e o consumo real em km/L. O modelo é opcional e não determina o consumo.
2. **Trajeto** — Separe os quilômetros de busca, ida e deslocamentos extras. Inclua a volta se ela fizer parte da viagem, mesmo que você volte sem passageiro.
3. **Tempo e despesas** — Informe o tempo total dirigindo e o tempo de espera. A tarifa inicial é de R$ 25/h e pode ser ajustada. Some os pedágios de todos os trechos e inclua o estacionamento.
4. **Cotação** — Confira a memória de cálculo, escolha o preço e revise a mensagem antes de copiá-la. O passageiro verá o total e o que está incluído, sem os seus custos internos.

Em **Mais opções**, você pode definir uma tarifa diferente para a espera, reservar um valor por quilômetro para manutenção e oferecer um preço para amigo. Mantenha essa seção aberta para incluir os valores no cálculo.

## Como o preço é calculado

O exemplo da calculadora considera 160 km no total, com 10 km para buscar o passageiro, 75 km de ida e 75 km de volta.

| Componente | Cálculo | Valor |
| --- | --- | ---: |
| Combustível | 160 km ÷ 12 km/L × R$ 6,53/L | R$ 87,07 |
| Desgaste e manutenção | 160 km × R$ 0,45/km | R$ 72,00 |
| Pedágios e estacionamento | R$ 16,00 + R$ 0,00 | R$ 16,00 |
| **Mínimo para cobrir os custos** | **Soma das despesas acima** | **R$ 175,07** |
| Remuneração | 3 h de direção e 1 h 30 min de espera a R$ 25/h | R$ 112,50 |
| **Preço sugerido** | **Custos + remuneração** | **R$ 287,57** |

Com o arredondamento ativado, a proposta começa em **R$ 290,00**. Se o passageiro oferecer **R$ 250,00**, digite esse valor em **Ajustar preço**. Nesse cenário, sobram **R$ 74,93** pelo seu tempo, ou **R$ 16,65/h**.

> A sobra considera apenas os custos informados. Se a reserva por quilômetro ficar em branco, o desgaste do veículo fica fora da conta. A calculadora bloqueia a cópia de propostas abaixo dos custos informados.

### Opções de negociação

- **Preço para amigo** — Escolha quanto receber pelo tempo de toda a viagem. A calculadora acrescenta os mesmos custos ao valor escolhido.
- **Margem de quilometragem** — Simule um trajeto mais curto ou mais longo. Apenas combustível e desgaste variam. Você pode fechar o preço pelo limite superior e incluir esse limite na mensagem.
- **Ajuste manual** — Digite um total ou use os botões de R$ 5. Ao editar o trajeto ou a duração, o preço negociado é mantido e a sobra é recalculada. Use **Voltar ao cálculo automático** para retomar a sugestão.

## Privacidade

O cálculo acontece no seu navegador. A calculadora não envia os dados da viagem a um servidor nem mantém um histórico de cotações. Apenas a preferência de tema fica salva no dispositivo.

## Apoie o projeto

O uso é gratuito. Quem quiser contribuir pode abrir **Apoie o projeto** no rodapé da calculadora, copiar a chave Pix ou escanear o QR Code e escolher o valor no banco.

## Tecnologias

A calculadora usa TypeScript e CSS, com Vite para desenvolvimento e geração do site estático.

<details>
<summary><strong>Informações para desenvolvedores</strong></summary>

### Desenvolvimento local

Use Node.js 24 com npm.

~~~sh
git clone https://github.com/Tainan-Rezende/KmFechado.git
cd KmFechado
npm ci
npm run dev
~~~

Abra o endereço **Local** exibido no terminal. Nas próximas vezes, basta executar `npm run dev`. Para parar o servidor, pressione **Ctrl+C**. No Windows, encerre o servidor antes de reinstalar as dependências para evitar erros de arquivo em uso.

### Testar no celular

Com o computador e o celular na mesma rede privada, execute `npm run dev -- --host` e abra no celular o endereço **Network** exibido pelo Vite. Se o navegador bloquear a cópia automática em HTTP, use a opção **Copiar** no texto selecionado.

### Testes e build

| Comando | Função |
| --- | --- |
| `npm test` | Executa os testes de cálculo, validação e mensagem do orçamento. |
| `npm run build` | Verifica os tipos com TypeScript e gera o site estático em `dist/`. |

A lógica de cálculo fica em [quote.ts](quote.ts), os testes em [tests.mjs](tests.mjs) e a interface e a configuração da marca em [main.ts](main.ts). As decisões visuais estão em [DESIGN.md](DESIGN.md).

</details>
