# API Fazenda

API REST para o controle de **fazendas**, **animais** e **vacinações**, desenvolvida em Node.js com Express e PostgreSQL.

Trabalho final da disciplina de Programação para Banco de Dados (IFTO – Campus Porto Nacional).

A API não possui interface gráfica. Toda a interação é feita por um cliente de API, como o EchoAPI.

## Tecnologias

- JavaScript (Node.js)
- Express
- PostgreSQL
- Biblioteca `pg` (conexão do Node.js com o PostgreSQL)

## Modelo de dados

Relacionamentos um-para-muitos (1-N) em cadeia:

- Uma **fazenda** tem vários **animais**.
- Um **animal** pertence a uma fazenda e tem várias **vacinações**.
- Uma **vacinação** pertence a um animal.

```mermaid
erDiagram
    FAZENDAS ||--o{ ANIMAIS : possui
    ANIMAIS ||--o{ VACINACOES : recebe
```

### Tabelas

**fazendas**

| Coluna |      Tipo        | Observação    |
|------  |--------------------------------------   
| id     |    SERIAL         |Chave primária |
| nome   |    VARCHAR(100)   | Obrigatório   |
| cidade |   VARCHAR(100)    | Obrigatório   |

**animais**

| Coluna | Tipo | Observação |
|---|---|---|
| id | SERIAL | Chave primária |
| nome | VARCHAR(100) | Obrigatório |
| especie | VARCHAR(50) | Obrigatório |
| fazenda_id | INTEGER | Chave estrangeira para `fazendas(id)` |

**vacinacoes**

| Coluna | Tipo | Observação |
|---|---|---|
| id | SERIAL | Chave primária |
| vacina | VARCHAR(100) | Obrigatório |
| data_aplicacao | DATE | Obrigatório |
| animal_id | INTEGER | Chave estrangeira para `animais(id)` |

As tabelas são criadas automaticamente quando o servidor é iniciado (`CREATE TABLE IF NOT EXISTS`).

## Pré-requisitos

- [Node.js](https://nodejs.org) versão 18 ou superior (recomendada a versão LTS)
- [PostgreSQL](https://www.postgresql.org) instalado e em execução
- Um cliente de API para testar (por exemplo, o EchoAPI)

## Como executar

**1. Clone o repositório e entre na pasta**

```bash
git clone <URL-DO-REPOSITORIO>
cd api_fazenda
```

**2. Instale as dependências**

```bash
npm install
```

**3. Crie o banco de dados**

No pgAdmin (Query Tool) ou no psql, execute:

```sql
CREATE DATABASE fazenda;
```

**4. Configure a conexão**

No arquivo `index.js`, ajuste o objeto `Pool` com os dados do seu PostgreSQL (usuário, senha e porta):

```js
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'fazenda',
    password: 'SUA_SENHA',
    port: 5432,
});
```

**5. Inicie o servidor**

```bash
node index.js
```

Se tudo estiver certo, o terminal mostra:

```
Servidor rodando em http://localhost:3000
Conectado ao banco de dados PostgreSql com sucesso!
```

Para conferir, acesse `http://localhost:3000/`. A resposta esperada é: `A API da fazenda está online.`

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/` | Verifica se a API está online |
| GET | `/fazendas` | Lista todas as fazendas |
| POST | `/fazendas` | Cadastra uma fazenda |
| GET | `/animais` | Lista todos os animais |
| POST | `/animais` | Cadastra um animal |
| GET | `/vacinacoes` | Lista todas as vacinações |
| POST | `/vacinacoes` | Cadastra uma vacinação |
| GET | `/animais/com-fazenda` | Busca com INNER JOIN de 2 tabelas (animais + fazendas) |
| GET | `/vacinacoes/completo` | Busca com INNER JOIN de 3 tabelas (vacinações + animais + fazendas) |

## Exemplos de uso

Nos métodos POST, envie o corpo (Body) da requisição em formato **JSON**.

### Ordem de cadastro

Por causa das chaves estrangeiras, os cadastros devem seguir esta ordem: **fazenda, depois animal, depois vacinação**.

### POST /fazendas

```json
{
  "nome": "Fazenda Boa Vista",
  "cidade": "Porto Nacional"
}
```

### POST /animais

O `fazenda_id` deve ser o `id` de uma fazenda já cadastrada.

```json
{
  "nome": "Mimosa",
  "especie": "Bovino",
  "fazenda_id": 1
}
```

### POST /vacinacoes

O `animal_id` deve ser o `id` de um animal já cadastrado. A data é enviada no formato `AAAA-MM-DD`.

```json
{
  "vacina": "Febre Aftosa",
  "data_aplicacao": "2026-11-20",
  "animal_id": 1
}
```

### Consultas com INNER JOIN

**GET /animais/com-fazenda**

Retorna cada animal junto com os dados da fazenda a que pertence.

```sql
SELECT
    a.id AS animal_id,
    a.nome AS animal_nome,
    a.especie,
    f.nome AS fazenda_nome,
    f.cidade AS fazenda_cidade
FROM animais a
INNER JOIN fazendas f ON a.fazenda_id = f.id
```

Exemplo de resposta:

```json
[
  {
    "animal_id": 1,
    "animal_nome": "Mimosa",
    "especie": "Bovino",
    "fazenda_nome": "Fazenda Boa Vista",
    "fazenda_cidade": "Porto Nacional"
  }
]
```

**GET /vacinacoes/completo**

Retorna cada vacinação com o animal vacinado e a fazenda dele.

```sql
SELECT
    v.id AS vacinacao_id,
    v.vacina,
    TO_CHAR(v.data_aplicacao, 'DD/MM/YYYY') AS data_aplicacao,
    a.nome AS animal_nome,
    a.especie,
    f.nome AS fazenda_nome,
    f.cidade AS fazenda_cidade
FROM vacinacoes v
INNER JOIN animais a ON v.animal_id = a.id
INNER JOIN fazendas f ON a.fazenda_id = f.id
```

Exemplo de resposta:

```json
[
  {
    "vacinacao_id": 1,
    "vacina": "Febre Aftosa",
    "data_aplicacao": "20/11/2026",
    "animal_nome": "Mimosa",
    "especie": "Bovino",
    "fazenda_nome": "Fazenda Boa Vista",
    "fazenda_cidade": "Porto Nacional"
  }
]
```

## Códigos de resposta

| Código | Significado |
|---|---|
| 201 | Registro criado com sucesso (POST) |
| 400 | Dados inválidos: campo obrigatório faltando, ou `fazenda_id` / `animal_id` inexistente |
| 500 | Erro interno (por exemplo, falha no banco de dados) |

## Estrutura do projeto

```
api_fazenda/
├── index.js            # servidor Express, conexão com o banco e rotas
├── package.json
├── package-lock.json
└── README.md
```

## Autor

Luiz Dias
