const express = require('express');
const cors = require('cors');
const { Kafka } = require('kafkajs');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = 3000;

// Configurações
const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/votacao';

// Middleware
app.use(cors());
app.use(express.json());

// Configuração do Kafka
const kafka = new Kafka({
  clientId: 'api-produtora',
  brokers: [KAFKA_BROKER],
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});

const producer = kafka.producer();

// Configuração do MongoDB
let mongoClient;
let db;

// Conectar ao MongoDB
async function connectMongoDB() {
  try {
    mongoClient = new MongoClient(MONGODB_URI);
    await mongoClient.connect();
    db = mongoClient.db();
    console.log('✅ Conectado ao MongoDB');
  } catch (error) {
    console.error('❌ Erro ao conectar ao MongoDB:', error);
    setTimeout(connectMongoDB, 5000); // Tentar reconectar após 5 segundos
  }
}

// Conectar ao Kafka Producer
async function connectKafka() {
  try {
    await producer.connect();
    console.log('✅ Kafka Producer conectado');
  } catch (error) {
    console.error('❌ Erro ao conectar ao Kafka:', error);
    setTimeout(connectKafka, 5000); // Tentar reconectar após 5 segundos
  }
}

// Endpoint POST /votar
app.post('/votar', async (req, res) => {
  try {
    const { enquete_id, voto_em } = req.body;

    // Validação básica
    if (!enquete_id || !voto_em) {
      return res.status(400).json({ 
        erro: 'Parâmetros "enquete_id" e "voto_em" são obrigatórios' 
      });
    }

    // Publicar mensagem no Kafka
    await producer.send({
      topic: 'votos',
      messages: [
        {
          value: JSON.stringify({ enquete_id, voto_em })
        }
      ]
    });

    console.log(`📨 Voto enviado: enquete=${enquete_id}, voto=${voto_em}`);

    res.status(200).json({ 
      mensagem: 'Voto registrado com sucesso!',
      enquete_id,
      voto_em
    });

  } catch (error) {
    console.error('❌ Erro ao processar voto:', error);
    res.status(500).json({ erro: 'Erro ao processar voto' });
  }
});

// Endpoint GET /resultados/:enquete_id
app.get('/resultados/:enquete_id', async (req, res) => {
  try {
    const { enquete_id } = req.params;

    // Buscar resultado no MongoDB
    const resultado = await db.collection('resultados').findOne({ _id: enquete_id });

    if (!resultado) {
      return res.status(404).json({ 
        erro: 'Enquete não encontrada',
        enquete_id,
        mensagem: 'Nenhum voto foi registrado ainda para esta enquete'
      });
    }

    console.log(`📊 Resultados consultados: ${enquete_id}`);

    res.status(200).json(resultado);

  } catch (error) {
    console.error('❌ Erro ao buscar resultados:', error);
    res.status(500).json({ erro: 'Erro ao buscar resultados' });
  }
});

// Endpoint de health check
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK',
    kafka: producer ? 'conectado' : 'desconectado',
    mongodb: db ? 'conectado' : 'desconectado'
  });
});

// Inicializar servidor
async function iniciar() {
  await connectMongoDB();
  await connectKafka();
  
  app.listen(PORT, () => {
    console.log(`🚀 API Produtora rodando na porta ${PORT}`);
    console.log(`📍 Endpoints disponíveis:`);
    console.log(`   POST http://localhost:${PORT}/votar`);
    console.log(`   GET  http://localhost:${PORT}/resultados/:enquete_id`);
  });
}

// Tratamento de encerramento gracioso
process.on('SIGTERM', async () => {
  console.log('🛑 Encerrando servidor...');
  await producer.disconnect();
  await mongoClient.close();
  process.exit(0);
});

// Iniciar aplicação
iniciar().catch(console.error);
