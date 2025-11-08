# 🗳️ Sistema de Votação em Tempo Real

Sistema completo de votação em tempo real utilizando Node.js, Kafka, MongoDB e frontend em HTML/CSS/JS puro.

## 📋 Tecnologias

- **Backend:** Node.js + Express
- **Mensageria:** Apache Kafka
- **Banco de Dados:** MongoDB
- **Frontend:** HTML5, CSS3, JavaScript Vanilla
- **Orquestração:** Docker Compose

## 🏗️ Arquitetura

```
┌─────────────┐      ┌──────────────┐      ┌────────────┐
│   Frontend  │─────▶│ API Produtora│─────▶│   Kafka    │
│  (Browser)  │      │  (Node.js)   │      │  (votos)   │
└─────────────┘      └──────────────┘      └────────────┘
       │                    │                      │
       │                    │                      ▼
       │                    │              ┌────────────────┐
       │                    │              │   Consumidor   │
       │                    │              │   (Node.js)    │
       │                    │              └────────────────┘
       │                    │                      │
       │                    ▼                      ▼
       │             ┌──────────────────────────────┐
       └────────────▶│        MongoDB               │
                     │   (resultados collection)    │
                     └──────────────────────────────┘
```

## 📁 Estrutura do Projeto

```
c:\Faculdade\
├── docker-compose.yml
├── api/
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── consumidor/
│   ├── Dockerfile
│   ├── package.json
│   └── consumer.js
├── frontend/
│   ├── index.html
│   ├── script.js
│   └── style.css
└── README.md
```

## 🚀 Como Executar

### Pré-requisitos

- Docker
- Docker Compose

### Passo 1: Iniciar os Serviços com Docker Compose

```powershell
cd c:\Faculdade
docker-compose up --build
```

Este comando irá:
1. Iniciar o Zookeeper
2. Iniciar o Kafka
3. Iniciar o MongoDB
4. Construir e iniciar a API Produtora (porta 3000)
5. Construir e iniciar o Serviço Consumidor

### Passo 2: Acessar o Frontend

Abra o arquivo `frontend/index.html` no seu navegador ou use um servidor web:

```powershell
# Usando Python 3
cd frontend
python -m http.server 8080
```

Depois acesse: http://localhost:8080

### Passo 3: Votar!

Clique nos botões para votar e veja os resultados atualizando em tempo real a cada 2 segundos.

## 🔌 Endpoints da API

### POST /votar
Registra um novo voto.

**Request:**
```json
{
  "enquete_id": "ling_favorita",
  "voto_em": "python"
}
```

**Response:**
```json
{
  "mensagem": "Voto registrado com sucesso!",
  "enquete_id": "ling_favorita",
  "voto_em": "python"
}
```

### GET /resultados/:enquete_id
Busca os resultados de uma enquete.

**Response:**
```json
{
  "_id": "ling_favorita",
  "pergunta": "Qual sua linguagem de programação favorita?",
  "contagem": {
    "python": 15,
    "java": 8,
    "javascript": 23
  }
}
```

### GET /health
Verifica o status da API.

**Response:**
```json
{
  "status": "OK",
  "kafka": "conectado",
  "mongodb": "conectado"
}
```

## 📊 Estrutura de Dados

### Tópico Kafka: `votos`
```json
{
  "enquete_id": "string",
  "voto_em": "string"
}
```

### Coleção MongoDB: `resultados`
```json
{
  "_id": "ling_favorita",
  "pergunta": "Qual sua linguagem de programação favorita?",
  "contagem": {
    "python": 0,
    "java": 0,
    "javascript": 0
  }
}
```

## 🛠️ Desenvolvimento Local (sem Docker)

### API Produtora

```powershell
cd api
npm install
npm start
```

### Serviço Consumidor

```powershell
cd consumidor
npm install
npm start
```

**Nota:** Você precisará ter Kafka e MongoDB rodando localmente.

## 🐛 Troubleshooting

### Kafka não conecta
- Aguarde cerca de 30-60 segundos após o `docker-compose up` para o Kafka inicializar completamente
- Verifique os logs: `docker-compose logs kafka`

### Frontend não consegue votar
- Verifique se a API está rodando: http://localhost:3000/health
- Verifique problemas de CORS (já está configurado no código)

### MongoDB não persiste dados
- O volume `mongodb-data` está configurado no docker-compose.yml
- Para resetar: `docker-compose down -v`

## 📝 Notas Importantes

1. **Atomicidade:** O MongoDB usa operações `$inc` e `upsert` para garantir contagem atômica
2. **Resiliência:** Os serviços possuem retry automático para reconexão
3. **Escalabilidade:** O Kafka permite múltiplos consumidores no mesmo grupo
4. **Tempo Real:** Frontend atualiza automaticamente a cada 2 segundos

## 🎯 Melhorias Futuras

- [ ] Adicionar autenticação
- [ ] Implementar WebSockets para atualização em tempo real
- [ ] Adicionar múltiplas enquetes
- [ ] Dashboard administrativo
- [ ] Testes automatizados
- [ ] Métricas e monitoramento

## 📄 Licença

Este projeto foi criado para fins educacionais.
