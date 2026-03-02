# API Reput.AI.tion

Back-end do Projeto Monitoramento FSB.

## 🚀 Começando

Siga estas instruções para obter uma cópia do projeto em funcionamento na sua máquina local.

### ✅ Pré-requisitos

Antes de começar, certifique-se de ter as seguintes ferramentas instaladas:

* [Node.js (v20)](https://nodejs.org/)
* [Yarn](https://yarnpkg.com/)

### ⚙️ Instalação

> **Nota:** Este projeto é um monorepo. As instruções a seguir guiarão você pela instalação da `api`.

1.  **Clone o repositório e acesse o diretório:**
    ```bash
    git clone git@github.com:wikki-comunicacao/reput-AI-tion.git

    cd reput-AI-tion
    ```

2.  **Acesse a pasta da API e configure o ambiente:**
    ```bash
    # Dentro da pasta `reput-AI-tion/`
    cd api
    
    # Crie o arquivo de ambiente a partir do exemplo
    cp .env.example .env
    ```
    * **Importante:** Abra o novo arquivo `.env` e preencha com suas credenciais (chaves de API, segredos e, principalmente, as configurações do banco de dados).

3.  **Instale as dependências:**
    ```bash
    yarn install
    ```

### ▶️ Executando a Aplicação

Os scripts a seguir devem ser executados a partir da **raiz do projeto** (`reput-AI-tion/`).

```bash
yarn api:start
```
*A API estará disponível em `http://localhost:PORTA_DEFINIDA_NO_.ENV`.*

### 🧪 Rodando os Testes

Os testes devem ser executados dentro da pasta `reput-AI-tion/api/`.

* **Rodar todos os testes (unitários e integração):**
    ```bash
    yarn test
    ```

* **Rodar apenas os Testes Unitários:**
    ```bash
    yarn test:unit
    ```

* **Rodar apenas os Testes de Integração:**
    ```bash
    yarn test:integration
    ```

* **Gerar o relatório de Cobertura de Testes:**
    ```bash
    yarn test:coverage
    ```
