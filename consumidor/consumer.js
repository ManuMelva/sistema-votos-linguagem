const { Kafka } = require('kafkajs');
const { MongoClient } = require('mongodb');

// Configurações
const KAFKA_BROKER = process.env.KAFKA_BROKER || 'localhost:9092';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/votacao';

// Configuração do Kafka
const kafka = new Kafka({
  clientId: 'servico-consumidor',
  brokers: [KAFKA_BROKER],
  retry: {
    initialRetryTime: 300,
    retries: 10
  }
});

const consumer = kafka.consumer({ 
  groupId: 'grupo-consumidor-votos',
  sessionTimeout: 30000,
  heartbeatInterval: 3000
});

// Configuração do MongoDB
let mongoClient;
let db;

// Conectar ao MongoDB
async function connectMongoDB() {
  try {
    mongoClient = new MongoClient(MONGODB_URI);
    await mongoClient.connect();
    db = mongoClient.db();
    console.log('✅ Consumidor conectado ao MongoDB');
  } catch (error) {
    console.error('❌ Erro ao conectar ao MongoDB:', error);
    setTimeout(connectMongoDB, 5000);
  }
}

// Processar mensagem de voto
async function processarVoto(mensagem) {
  try {
    const { enquete_id, voto_em } = JSON.parse(mensagem.value.toString());

    console.log(`📥 Processando voto: enquete=${enquete_id}, voto=${voto_em}`);

    // Primeiro, tentar criar o documento se não existir
    await db.collection('resultados').updateOne(
      { "_id": enquete_id },
      {
        "$setOnInsert": {
          "_id": enquete_id,
          "pergunta": "Qual sua linguagem de programação favorita?",
          "contagem": {
            "python": 0,
            "java": 0,
            "javascript": 0
          }
        }
      },
      { upsert: true }
    );

    // Depois, incrementar o voto
    const resultado = await db.collection('resultados').updateOne(
      { "_id": enquete_id },
      {
        "$inc": { [`contagem.${voto_em}`]: 1 }
      }
    );

    console.log(`✅ Voto processado com sucesso: ${enquete_id} -> ${voto_em}`);

  } catch (error) {
    console.error('❌ Erro ao processar voto:', error);
    throw error; // Relançar erro para o Kafka lidar com retry
  }
}

// Iniciar consumidor
async function iniciar() {
  try {
    // Conectar ao MongoDB
    await connectMongoDB();

    // Conectar ao Kafka Consumer
    await consumer.connect();
    console.log('✅ Kafka Consumer conectado');

    // Subscrever ao tópico
    await consumer.subscribe({ 
      topic: 'votos', 
      fromBeginning: false 
    });
    console.log('📡 Inscrito no tópico "votos"');

    // Processar mensagens
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        console.log(`📨 Mensagem recebida do tópico "${topic}" [${partition}]`);
        await processarVoto(message);
      }
    });

    console.log('🎧 Consumidor aguardando mensagens...');

  } catch (error) {
    console.error('❌ Erro ao iniciar consumidor:', error);
    setTimeout(iniciar, 5000); // Tentar reconectar após 5 segundos
  }
}

// Tratamento de encerramento gracioso
const shutdown = async () => {
  console.log('🛑 Encerrando consumidor...');
  try {
    await consumer.disconnect();
    await mongoClient.close();
    console.log('✅ Desconectado com sucesso');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao desconectar:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Tratamento de erros não capturados
process.on('unhandledRejection', (error) => {
  console.error('❌ Erro não tratado:', error);
});

// Iniciar aplicação
console.log('🚀 Iniciando Serviço Consumidor...');
iniciar().catch(console.error);
