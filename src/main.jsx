import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function sortearJogo() {
  const dezenas = Array.from({ length: 60 }, (_, i) => i + 1);
  for (let i = 0; i < 6; i++) {
    const j = i + Math.floor(Math.random() * (60 - i));
    [dezenas[i], dezenas[j]] = [dezenas[j], dezenas[i]];
  }
  return dezenas.slice(0, 6).sort((a, b) => a - b);
}
const novoCartao = () => Array.from({ length: 10 }, sortearJogo);

function Jogos({ jogos, nomes = [], aoNomear, travado }) {
  return (
    <ol>
      {jogos.map((jogo, i) => (
        <li key={i}>
          {jogo.map((n) => <span key={n}>{String(n).padStart(2, '0')}</span>)}
          {aoNomear ? (
            <input className="nome-jogo" value={nomes[i]} maxLength={80} disabled={travado}
              placeholder="Nome neste jogo" aria-label={`Nome no jogo ${i + 1}`}
              onChange={(e) => aoNomear(i, e.target.value)} />
          ) : (
            nomes[i] && <div>{nomes[i]}</div>
          )}
        </li>
      ))}
    </ol>
  );
}

function Cartao({ numero, aoSalvar }) {
  const [nome, setNome] = useState('');
  const [jogos, setJogos] = useState(novoCartao);
  const [nomes, setNomes] = useState(() => Array(10).fill(''));
  const nomear = (i, valor) => setNomes((atual) => atual.map((n, k) => (k === i ? valor : n)));
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    if (!nome.trim()) return setAviso('Digite o nome do jogador.');
    setSalvando(true);
    try {
      const r = await fetch('/api/cartoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, cartao: numero, jogos, nomes }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro);
      setSalvo(true);
      setAviso(`Cartão salvo para ${nome.trim()}.`);
      aoSalvar();
    } catch {
      setAviso('Não foi possível salvar. Confira se o servidor está rodando.');
    } finally {
      setSalvando(false);
    }
  }

  function trocar() {
    setJogos(novoCartao());
    setNome('');
    setNomes(Array(10).fill(''));
    setSalvo(false);
    setAviso('');
  }

  return (
    <form className="cartao" onSubmit={salvar}>
      <h2>Cartão {numero}</h2>
      <label>
        Nome do jogador
        <input value={nome} maxLength={80} disabled={salvo}
          onChange={(e) => setNome(e.target.value)} />
      </label>
      <Jogos jogos={jogos} nomes={nomes} aoNomear={nomear} travado={salvo} />
      <div className="acoes">
        <button disabled={salvo || salvando}>{salvo ? 'Salvo' : 'Salvar cartão'}</button>
        <button type="button" className="sec" onClick={trocar}>
          {salvo ? 'Novo cartão' : 'Sortear de novo'}
        </button>
      </div>
      <p role="status">{aviso}</p>
    </form>
  );
}

function App() {
  const [salvos, setSalvos] = useState([]);
  const carregar = () =>
    fetch('/api/cartoes')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setSalvos)
      .catch(() => {});
  useEffect(() => { carregar(); }, []);

  return (
    <main>
      <h1>Bolão Mega-Sena</h1>
      <p>10 cartões, cada um com 10 jogos de 6 dezenas, de 01 a 60.</p>
      <div className="grade">
        {Array.from({ length: 10 }, (_, i) => (
          <Cartao key={i} numero={i + 1} aoSalvar={carregar} />
        ))}
      </div>
      <section>
        <h2>Cartões salvos</h2>
        {salvos.length === 0 && <p>Nenhum cartão salvo ainda.</p>}
        {salvos.map((s) => (
          <details key={s.id}>
            <summary>{s.nome}, cartão {s.cartao}, em {s.criado_em}</summary>
            <Jogos jogos={s.jogos} nomes={s.nomes} />
          </details>
        ))}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
