// Configuração da API
const API_URL = 'http://localhost:3000';
const ENQUETE_ID = 'ling_favorita';
const INTERVALO_ATUALIZACAO = 2000; // 2 segundos

// Função para votar
async function votar(opcao) {
    const feedback = document.getElementById('vote-feedback');
    const botoes = document.querySelectorAll('.vote-button');
    
    // Desabilitar botões durante o voto
    botoes.forEach(btn => btn.disabled = true);
    
    try {
        feedback.className = 'feedback';
        feedback.textContent = '⏳ Enviando voto...';
        
        const response = await fetch(`${API_URL}/votar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                enquete_id: ENQUETE_ID,
                voto_em: opcao
            })
        });

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const data = await response.json();
        
        feedback.className = 'feedback success';
        feedback.textContent = `✅ Voto em ${opcao.toUpperCase()} registrado com sucesso!`;
        
        // Atualizar resultados imediatamente
        setTimeout(() => {
            buscarResultados();
        }, 500);

    } catch (error) {
        console.error('Erro ao votar:', error);
        feedback.className = 'feedback error';
        feedback.textContent = `❌ Erro ao votar: ${error.message}`;
    } finally {
        // Reabilitar botões
        botoes.forEach(btn => btn.disabled = false);
        
        // Limpar feedback após 5 segundos
        setTimeout(() => {
            feedback.className = 'feedback';
            feedback.textContent = '';
        }, 5000);
    }
}

// Função para buscar resultados
async function buscarResultados() {
    const jsonElement = document.getElementById('json-resultados');
    const loadingElement = document.getElementById('loading');
    const formatadoElement = document.getElementById('resultados-formatados');
    
    try {
        const response = await fetch(`${API_URL}/resultados/${ENQUETE_ID}`);
        
        if (response.status === 404) {
            jsonElement.textContent = 'Nenhum voto registrado ainda. Seja o primeiro a votar!';
            formatadoElement.innerHTML = '<p class="no-votes">🗳️ Ainda não há votos. Vote agora!</p>';
            loadingElement.style.display = 'none';
            return;
        }

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const data = await response.json();
        
        // Atualizar JSON bruto
        jsonElement.textContent = JSON.stringify(data, null, 2);
        
        // Atualizar visualização formatada
        exibirResultadosFormatados(data);
        
        loadingElement.style.display = 'none';

    } catch (error) {
        console.error('Erro ao buscar resultados:', error);
        jsonElement.textContent = `Erro ao buscar resultados: ${error.message}`;
        formatadoElement.innerHTML = `<p class="error">❌ Erro ao carregar resultados</p>`;
        loadingElement.style.display = 'none';
    }
}

// Função para exibir resultados formatados
function exibirResultadosFormatados(data) {
    const formatadoElement = document.getElementById('resultados-formatados');
    
    if (!data.contagem) {
        formatadoElement.innerHTML = '<p class="error">Dados inválidos</p>';
        return;
    }

    const contagem = data.contagem;
    const total = Object.values(contagem).reduce((sum, val) => sum + val, 0);
    
    let html = `<div class="pergunta">${data.pergunta || 'Enquete'}</div>`;
    html += '<div class="resultados-lista">';
    
    // Ordenar por quantidade de votos
    const ordenado = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
    
    ordenado.forEach(([opcao, votos]) => {
        const percentual = total > 0 ? ((votos / total) * 100).toFixed(1) : 0;
        const emoji = getEmoji(opcao);
        
        html += `
            <div class="resultado-item">
                <div class="resultado-header">
                    <span class="opcao-nome">${emoji} ${opcao.toUpperCase()}</span>
                    <span class="votos-count">${votos} voto${votos !== 1 ? 's' : ''}</span>
                </div>
                <div class="barra-container">
                    <div class="barra-progresso ${opcao}" style="width: ${percentual}%">
                        <span class="percentual">${percentual}%</span>
                    </div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    html += `<div class="total-votos">📊 Total de votos: ${total}</div>`;
    
    formatadoElement.innerHTML = html;
}

// Função auxiliar para obter emoji
function getEmoji(opcao) {
    const emojis = {
        'python': '🐍',
        'java': '☕',
        'javascript': '🟨'
    };
    return emojis[opcao.toLowerCase()] || '📌';
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Sistema de Votação iniciado');
    
    // Buscar resultados imediatamente
    buscarResultados();
    
    // Configurar atualização automática
    setInterval(() => {
        buscarResultados();
    }, INTERVALO_ATUALIZACAO);
    
    console.log(`🔄 Atualização automática configurada (${INTERVALO_ATUALIZACAO}ms)`);
});

// Detectar se a API está offline
window.addEventListener('online', () => {
    console.log('✅ Conexão restaurada');
    buscarResultados();
});

window.addEventListener('offline', () => {
    console.log('❌ Conexão perdida');
    const feedback = document.getElementById('vote-feedback');
    feedback.className = 'feedback error';
    feedback.textContent = '⚠️ Sem conexão com a internet';
});
