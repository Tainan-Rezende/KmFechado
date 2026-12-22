# KmFechado

Calculadora de viagens particulares em TypeScript, CSS e Vite. Os cálculos rodam no navegador. Apenas o tema escolhido é salvo.

## Desenvolvimento

Use Node.js 24 ou superior. Na pasta do projeto, execute npm ci para instalar as dependências e npm run dev para iniciar. Pare o servidor com Ctrl+C antes de reinstalar as dependências.

Para testar no celular em uma rede privada, use npm run dev -- --host e abra o endereço Network. A cópia automática funciona melhor em HTTPS ou localhost. Se o navegador bloquear a cópia, copie manualmente o texto selecionado.

## Verificação e publicação

Execute npm test e npm run build. O build gera dist/ com caminhos relativos para uso na raiz ou em subpastas. Para hospedagem estática, use o conteúdo de dist/. Enviar o código ao GitHub por si só não configura o site.

Antes de tornar o repositório público, revise a chave Pix e os dados do beneficiário em index.html e na imagem original public/pix.png. Esses dados ficam acessíveis a quem tiver acesso aos arquivos.
