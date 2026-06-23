let leitosAnteriores = [];
let filaAlertas = [];
let alertaAtivo = false;
let leitosRecemLiberados = new Set();

const ICONE_CAMA = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 9V7c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v2c-1.1 0-2 .9-2 2v6h2v-2h16v2h2v-6c0-1.1-.9-2-2-2zM6 9V7h12v2H6zm-2 4v-2h16v2H4z"/>
    <circle cx="7" cy="6" r="1.5"/>
</svg>
`;

let audioCtx = null;

function tocarSom() {
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Dois beeps curtos em sequência
        [0, 0.18].forEach(delay => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = "sine";
            osc.frequency.value = 880;

            gain.gain.setValueAtTime(0.001, audioCtx.currentTime + delay);
            gain.gain.exponentialRampToValueAtTime(0.3, audioCtx.currentTime + delay + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + 0.15);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start(audioCtx.currentTime + delay);
            osc.stop(audioCtx.currentTime + delay + 0.16);
        });
    } catch (erro) {
        console.warn("Não foi possível tocar o som de alerta:", erro);
    }
}

async function carregarLeitos() {
    try {
        const res = await fetch("/api/leitos");

        if (!res.ok) {
            throw new Error(`API retornou status ${res.status}`);
        }

        const leitos = await res.json();

        atualizarContadores(leitos);

        if (leitosAnteriores.length > 0) {
            verificarMudancas(leitos);
        }

        renderizarLivres(leitos);

        leitosAnteriores = JSON.parse(JSON.stringify(leitos));
    } catch (erro) {
        console.error("Falha ao carregar leitos:", erro);
        mostrarErroConexao();
    }
}

function atualizarContadores(leitos) {
    let livres = 0;
    let ocupados = 0;
    let bloqueados = 0;
    let reservados = 0;

    leitos.forEach(l => {
        switch (l.status) {
            case "LIVRE": livres++; break;
            case "OCUPADO": ocupados++; break;
            case "BLOQUEADO": bloqueados++; break;
            case "RESERVADO": reservados++; break;
        }
    });

    document.getElementById("livres").innerText = livres;
    document.getElementById("ocupados").innerText = ocupados;
    document.getElementById("bloqueados").innerText = bloqueados;
    document.getElementById("reservados").innerText = reservados;
}

function renderizarLivres(leitos) {
    const livres = leitos.filter(l => l.status === "LIVRE");

    const painel = document.getElementById("painel-leitos");
    painel.innerHTML = "";

    if (livres.length === 0) {
        painel.innerHTML = `<div class="sem-leitos">Nenhum leito livre no momento</div>`;
        return;
    }

    // Agrupa por unidade, depois por quarto, preservando ordem de aparição
    const unidades = new Map();

    livres.forEach(l => {
        if (!unidades.has(l.unidade)) {
            unidades.set(l.unidade, new Map());
        }
        const quartos = unidades.get(l.unidade);

        if (!quartos.has(l.quarto)) {
            quartos.set(l.quarto, []);
        }
        quartos.get(l.quarto).push(l);
    });

    unidades.forEach((quartos, nomeUnidade) => {
        const secaoUnidade = document.createElement("div");
        secaoUnidade.classList.add("secao-unidade");

        const tituloUnidade = document.createElement("h2");
        tituloUnidade.classList.add("unidade-titulo");
        tituloUnidade.textContent = nomeUnidade;
        secaoUnidade.appendChild(tituloUnidade);

        const gridQuartos = document.createElement("div");
        gridQuartos.classList.add("grid-quartos");

        quartos.forEach((leitosDoQuarto, nomeQuarto) => {
            const divQuarto = document.createElement("div");
            divQuarto.classList.add("quarto");

            const titulo = document.createElement("div");
            titulo.classList.add("quarto-titulo");
            titulo.textContent = nomeQuarto;
            divQuarto.appendChild(titulo);

            const divCamas = document.createElement("div");
            divCamas.classList.add("camas");

            leitosDoQuarto.forEach(l => {
                const divLeito = document.createElement("div");
                divLeito.classList.add("leito", "livre");
                divLeito.dataset.leito = l.leito;

                if (leitosRecemLiberados.has(l.leito)) {
                    divLeito.classList.add("liberado-agora");
                }

                const icone = document.createElement("div");
                icone.classList.add("leito-icone");
                icone.innerHTML = ICONE_CAMA;

                const numero = document.createElement("div");
                numero.classList.add("leito-numero");
                numero.textContent = l.leito;

                divLeito.appendChild(icone);
                divLeito.appendChild(numero);
                divCamas.appendChild(divLeito);
            });

            divQuarto.appendChild(divCamas);
            gridQuartos.appendChild(divQuarto);
        });

        secaoUnidade.appendChild(gridQuartos);
        painel.appendChild(secaoUnidade);
    });
}

function verificarMudancas(novos) {
    novos.forEach(novo => {
        const antigo = leitosAnteriores.find(l => l.leito === novo.leito);

        if (antigo && antigo.status === "OCUPADO" && novo.status === "LIVRE") {
            filaAlertas.push(novo.leito);
            marcarComoRecemLiberado(novo.leito);
        }
    });

    processarFilaAlertas();
}

function marcarComoRecemLiberado(leito) {
    leitosRecemLiberados.add(leito);

    setTimeout(() => {
        leitosRecemLiberados.delete(leito);
        const el = document.querySelector(`.leito[data-leito="${leito}"]`);
        if (el) {
            el.classList.remove("liberado-agora");
        }
    }, 15000);
}

function processarFilaAlertas() {
    if (alertaAtivo || filaAlertas.length === 0) return;

    alertaAtivo = true;
    const leito = filaAlertas.shift();
    mostrarAlerta(leito);
}

function mostrarAlerta(leito) {
    const alerta = document.getElementById("alerta");

    alerta.innerHTML = `🔔 LEITO ${leito} LIBERADO`;
    alerta.style.display = "block";

    tocarSom();

    setTimeout(() => {
        alerta.style.display = "none";
        alertaAtivo = false;
        processarFilaAlertas();
    }, 5000);
}

function mostrarErroConexao() {
    const alerta = document.getElementById("alerta");
    alerta.style.background = "#b91c1c";
    alerta.innerHTML = "⚠️ Falha ao atualizar dados";
    alerta.style.display = "block";
}

function atualizarHora() {
    document.getElementById("hora").innerText = new Date().toLocaleTimeString();
}

setInterval(atualizarHora, 1000);
setInterval(carregarLeitos, 180000);

atualizarHora();
carregarLeitos();