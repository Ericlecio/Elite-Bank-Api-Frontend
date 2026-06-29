import { useState, useCallback, useEffect } from "react";
import "./App.css";

const API_BASE = "http://localhost:8080";

const api = {
  async request(method, path, body) {
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    const res = await fetch(`${API_BASE}${path}`, opts);
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok)
      throw new Error(
        typeof data === "string" ? data : data?.message || `Erro ${res.status}`,
      );
    return data;
  },
  criarConta: (t) => api.request("POST", "/contas", t),
  depositar: (id, v) => api.request("POST", `/contas/${id}/depositar`, v),
  sacar: (id, v) => api.request("POST", `/contas/${id}/sacar`, v),
  transferir: (origemId, destinoId, valor) =>
    api.request("POST", "/contas/transferir", { origemId, destinoId, valor }),
  saldo: (id) => api.request("GET", `/contas/${id}/saldo`),
  extrato: (id) => api.request("GET", `/contas/${id}/extrato`),
};

const fmt = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    v ?? 0,
  );
const fmtDate = (s) => (s ? new Date(s).toLocaleString("pt-BR") : "—");
const copyText = (t) => navigator.clipboard.writeText(t).catch(() => {});

// ── Toast Alert ────────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type}`}>
          <span className="toast__icon">
            {t.type === "success" ? "✓" : "✕"}
          </span>
          <div className="toast__body">
            <p className="toast__title">{t.title}</p>
            {t.sub && <p className="toast__sub">{t.sub}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── ID Panel ───────────────────────────────────────────────────
function IDPanel({ ids }) {
  const [copied, setCopied] = useState(null);
  if (!ids.length) return null;
  const doCopy = (id, i) => {
    copyText(id);
    setCopied(i);
    setTimeout(() => setCopied(null), 1500);
  };
  return (
    <div className="id-panel">
      <p className="id-panel__label">
        🔑 IDs criados — use estes para todas as operações
      </p>
      <div className="id-panel__list">
        {ids.map((item, i) => (
          <div key={i} className="id-row">
            <div className="id-row__avatar">
              {item.titular[0].toUpperCase()}
            </div>
            <span className="id-row__name">{item.titular}</span>
            <span className="id-row__uuid">{item.id}</span>
            <button
              className={`id-row__copy${copied === i ? " copied" : ""}`}
              onClick={() => doCopy(item.id, i)}
            >
              {copied === i ? "✓ Copiado" : "Copiar"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Tutorial ───────────────────────────────────────────────────
function Tutorial() {
  const [open, setOpen] = useState(false);
  const steps = [
    {
      n: "01",
      color: "#6366f1",
      title: "Criar conta",
      desc: "Informe o nome do titular. O UUID é gerado automaticamente e aparece no painel acima.",
    },
    {
      n: "02",
      color: "#22c55e",
      title: "Copiar ID",
      desc: "Clique em 'Copiar' no painel de IDs. Você precisará do UUID para todas as operações.",
    },
    {
      n: "03",
      color: "#3b82f6",
      title: "Depositar",
      desc: "Cole o ID no campo de depósito. O saldo é sincronizado via Kafka em tempo real.",
    },
    {
      n: "04",
      color: "#f59e0b",
      title: "Consultar saldo",
      desc: "Informe o UUID para ver o saldo atual e os dados do titular no Read Model.",
    },
    {
      n: "05",
      color: "#a855f7",
      title: "Transferir",
      desc: "Você precisa de dois IDs. Crie duas contas e faça a transferência atômica entre elas.",
    },
    {
      n: "06",
      color: "#ec4899",
      title: "Ver extrato",
      desc: "O extrato é a linha do tempo imutável de eventos — Event Store completo da conta.",
    },
  ];
  return (
    <div className="tutorial">
      <button
        className={`tutorial__toggle${open ? " open" : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span>
          <span className="tutorial__icon">📖</span> Como usar o Elite Bank
        </span>
        <span className="tutorial__chevron">⌄</span>
      </button>
      {open && (
        <div className="tutorial__body">
          {steps.map((s, i) => (
            <div key={i} className="tutorial__step">
              <div
                className="tutorial__num"
                style={{
                  color: s.color,
                  background: s.color + "18",
                  borderColor: s.color + "30",
                }}
              >
                {s.n}
              </div>
              <div>
                <p className="tutorial__step-title">{s.title}</p>
                <p className="tutorial__step-desc">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Shared UI ─────────────────────────────────────────────────
function Msg({ type, text, onClose }) {
  if (!text) return null;
  return (
    <div className={`msg msg--${type}`}>
      <span>{type === "error" ? "✕" : "✓"}</span>
      <span className="msg__text">{text}</span>
      {onClose && (
        <button className="msg__close" onClick={onClose}>
          ×
        </button>
      )}
    </div>
  );
}

function Field({ label, id, children }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      {children}
    </div>
  );
}

function CardTitle({ icon, color, children }) {
  return (
    <div className="card-title">
      <span
        className="card-title__icon"
        style={{ background: color + "18", borderColor: color + "30", color }}
      >
        {icon}
      </span>
      <span>{children}</span>
    </div>
  );
}

// ── Criar Conta ────────────────────────────────────────────────
function CriarConta({ onSuccess }) {
  const [titular, setTitular] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const submit = async () => {
    if (!titular.trim()) return setError("Informe o nome do titular.");
    setLoading(true);
    setError(null);
    try {
      const id = await api.criarConta(titular.trim());
      onSuccess({ type: "account", id, titular: titular.trim() });
      setTitular("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="card">
      <CardTitle icon="＋" color="#22c55e">
        Nova conta
      </CardTitle>
      <Msg type="error" text={error} onClose={() => setError(null)} />
      <Field label="Nome do titular" id="c-titular">
        <input
          id="c-titular"
          value={titular}
          onChange={(e) => setTitular(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Ex: João Silva"
        />
      </Field>
      <button className="btn btn--green" onClick={submit} disabled={loading}>
        {loading ? "Criando…" : "Criar conta"}
      </button>
    </div>
  );
}

// ── Depositar / Sacar ──────────────────────────────────────────
function MovimentarConta({ onSuccess }) {
  const [modo, setModo] = useState("dep");
  const [id, setId] = useState("");
  const [valor, setValor] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const isDep = modo === "dep";
  const submit = async () => {
    if (!id.trim()) return setError("Informe o ID da conta.");
    const v = parseFloat(valor);
    if (isNaN(v) || v <= 0) return setError("Valor inválido.");
    setLoading(true);
    setError(null);
    try {
      if (isDep) await api.depositar(id.trim(), v);
      else await api.sacar(id.trim(), v);
      onSuccess({
        type: "op",
        msg: `${isDep ? "Depósito" : "Saque"} de ${fmt(v)} realizado com sucesso.`,
      });
      setValor("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="card">
      <CardTitle icon={isDep ? "↓" : "↑"} color={isDep ? "#3b82f6" : "#ef4444"}>
        {isDep ? "Depositar" : "Sacar"}
      </CardTitle>
      <div className="toggle-bar">
        <button
          className={`toggle-bar__btn${isDep ? " active-blue" : ""}`}
          onClick={() => {
            setModo("dep");
            setError(null);
          }}
        >
          ↓ Depositar
        </button>
        <button
          className={`toggle-bar__btn${!isDep ? " active-red" : ""}`}
          onClick={() => {
            setModo("saq");
            setError(null);
          }}
        >
          ↑ Sacar
        </button>
      </div>
      <Msg type="error" text={error} onClose={() => setError(null)} />
      <Field label="ID da conta" id="m-id">
        <input
          id="m-id"
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="Cole o UUID aqui"
        />
      </Field>
      <Field label="Valor (R$)" id="m-val">
        <input
          id="m-val"
          type="number"
          min="0.01"
          step="0.01"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="0,00"
        />
      </Field>
      <button
        className={`btn ${isDep ? "btn--blue" : "btn--red"}`}
        onClick={submit}
        disabled={loading}
      >
        {loading ? "Processando…" : isDep ? "Depositar" : "Sacar"}
      </button>
    </div>
  );
}

// ── Transferir ─────────────────────────────────────────────────
function Transferir({ onSuccess }) {
  const [origem, setOrigem] = useState("");
  const [destino, setDestino] = useState("");
  const [valor, setValor] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const submit = async () => {
    if (!origem.trim() || !destino.trim())
      return setError("Informe os dois IDs.");
    if (origem.trim() === destino.trim())
      return setError("Origem e destino iguais.");
    const v = parseFloat(valor);
    if (isNaN(v) || v <= 0) return setError("Valor inválido.");
    setLoading(true);
    setError(null);
    try {
      await api.transferir(origem.trim(), destino.trim(), v);
      onSuccess({
        type: "op",
        msg: `Transferência de ${fmt(v)} realizada com sucesso.`,
      });
      setOrigem("");
      setDestino("");
      setValor("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="card">
      <CardTitle icon="⇄" color="#a855f7">
        Transferir
      </CardTitle>
      <Msg type="error" text={error} onClose={() => setError(null)} />
      <Field label="Conta de origem" id="t-ori">
        <input
          id="t-ori"
          value={origem}
          onChange={(e) => setOrigem(e.target.value)}
          placeholder="UUID de origem"
        />
      </Field>
      <Field label="Conta de destino" id="t-dest">
        <input
          id="t-dest"
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
          placeholder="UUID de destino"
        />
      </Field>
      <Field label="Valor (R$)" id="t-val">
        <input
          id="t-val"
          type="number"
          min="0.01"
          step="0.01"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="0,00"
        />
      </Field>
      <button className="btn btn--purple" onClick={submit} disabled={loading}>
        {loading ? "Transferindo…" : "Transferir"}
      </button>
    </div>
  );
}

// ── Consultar Saldo ────────────────────────────────────────────
function ConsultarSaldo() {
  const [id, setId] = useState("");
  const [conta, setConta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const buscar = async () => {
    if (!id.trim()) return;
    setLoading(true);
    setError(null);
    setConta(null);
    try {
      setConta(await api.saldo(id.trim()));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="card">
      <CardTitle icon="◎" color="#f59e0b">
        Consultar saldo
      </CardTitle>
      <Msg type="error" text={error} onClose={() => setError(null)} />
      <div className="inline-search">
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && buscar()}
          placeholder="Cole o UUID aqui"
        />
        <button className="btn btn--amber" onClick={buscar} disabled={loading}>
          {loading ? "…" : "Consultar"}
        </button>
      </div>
      {conta && (
        <div className="saldo-result">
          <div className="saldo-result__row">
            <div>
              <span className="field__label">Titular</span>
              <p className="saldo-result__name">{conta.titular ?? "—"}</p>
            </div>
            <span className="badge badge--green">Ativa</span>
          </div>
          <div className="saldo-result__box">
            <span className="field__label">Saldo disponível</span>
            <p className="saldo-result__value">{fmt(conta.saldo)}</p>
          </div>
          <p className="saldo-result__meta">
            v{conta.versao} · {conta.id}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Extrato ────────────────────────────────────────────────────
function Extrato() {
  const [id, setId] = useState("");
  const [eventos, setEventos] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const buscar = async () => {
    if (!id.trim()) return;
    setLoading(true);
    setError(null);
    setEventos(null);
    try {
      setEventos(await api.extrato(id.trim()));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  const info = (ev) => {
    const s = Object.values(ev)
      .map((v) => String(v).toLowerCase())
      .join(" ");
    if (s.includes("creat") || s.includes("criado"))
      return { label: "Criação", color: "#6366f1", icon: "✦" };
    if (s.includes("deposit"))
      return { label: "Depósito", color: "#22c55e", icon: "↓" };
    if (s.includes("withdraw") || s.includes("saque") || s.includes("saqu"))
      return { label: "Saque", color: "#ef4444", icon: "↑" };
    if (s.includes("transfer"))
      return { label: "Transferência", color: "#a855f7", icon: "⇄" };
    return { label: "Evento", color: "#555", icon: "·" };
  };
  return (
    <div className="card">
      <CardTitle icon="≡" color="#ec4899">
        Extrato da conta
      </CardTitle>
      <div className="inline-search">
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && buscar()}
          placeholder="Cole o UUID da conta"
        />
        <button className="btn btn--pink" onClick={buscar} disabled={loading}>
          {loading ? "…" : "Ver extrato"}
        </button>
      </div>
      <Msg type="error" text={error} onClose={() => setError(null)} />
      {eventos && eventos.length === 0 && (
        <p className="extrato-empty">Nenhum evento encontrado.</p>
      )}
      {eventos && eventos.length > 0 && (
        <div className="extrato-list">
          <p className="extrato-count">
            {eventos.length} evento{eventos.length !== 1 ? "s" : ""} registrado
            {eventos.length !== 1 ? "s" : ""}
          </p>
          {eventos.map((ev, i) => {
            const { label, color, icon } = info(ev);
            const campos = Object.entries(ev).filter(
              ([k]) =>
                !["type", "tipo", "@type", "eventtype"].includes(
                  k.toLowerCase(),
                ),
            );
            return (
              <div
                key={i}
                className="extrato-item"
                style={{ borderColor: color + "20" }}
              >
                <div
                  className="extrato-item__icon"
                  style={{
                    background: color + "15",
                    borderColor: color + "25",
                    color,
                  }}
                >
                  {icon}
                </div>
                <div className="extrato-item__body">
                  <div className="extrato-item__header">
                    <span className="extrato-item__label" style={{ color }}>
                      {label}
                    </span>
                    <span className="extrato-item__seq">#{i + 1}</span>
                  </div>
                  <div className="extrato-item__fields">
                    {campos.map(([k, v]) => (
                      <span key={k} className="extrato-item__field">
                        <span className="extrato-item__key">{k}: </span>
                        <span className="extrato-item__val">
                          {typeof v === "number" &&
                          (k.includes("valor") || k.includes("amount"))
                            ? fmt(v)
                            : typeof v === "string" &&
                                v.match(/\d{4}-\d{2}-\d{2}T/)
                              ? fmtDate(v)
                              : String(v)}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── App ────────────────────────────────────────────────────────
export default function App() {
  const [toasts, setToasts] = useState([]);
  const [ids, setIds] = useState([]);
  const [theme, setTheme] = useState("dark"); // Estado para o tema

  useEffect(() => {
    // Aplica a classe ao body toda vez que o tema mudar
    if (theme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const addToast = (toast) => {
    const id = Date.now();
    setToasts((p) => [...p, { ...toast, id }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  const onSuccess = useCallback((payload) => {
    if (payload.type === "account") {
      addToast({
        type: "success",
        title: "Conta criada com sucesso!",
        sub: `ID: ${payload.id}`,
      });
      setIds((p) =>
        [{ id: payload.id, titular: payload.titular }, ...p].slice(0, 8),
      );
    } else {
      addToast({ type: "success", title: payload.msg });
    }
  }, []);

  return (
    <div className="app">
      <Toast toasts={toasts} />

      {/* NAV */}
      <nav className="nav">
        <div className="nav__logo">
          <div className="nav__logo-icon">🏦</div>
          <div>
            <div className="nav__logo-name">Elite Bank</div>
            <div className="nav__logo-sub">CQRS · Event Sourcing</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <button
            onClick={toggleTheme}
            style={{
              background: "transparent",
              border: "1px solid var(--border-inner)",
              color: "var(--text-main)",
              padding: "6px 12px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: "bold",
              transition: "border-color 0.15s, color 0.15s",
            }}
          >
            {theme === "dark" ? "☀️ Claro" : "🌙 Escuro"}
          </button>

          <a
            href="http://localhost:8080/swagger-ui/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="nav__swagger"
          >
            ⚡ Swagger
          </a>
        </div>
      </nav>

      {/* HERO */}
      <div className="hero">
        <h1 className="hero__title">Banco Digital</h1>
        <p className="hero__sub">Elite Bank</p>
      </div>

      {/* MAIN */}
      <main className="main">
        <Tutorial />
        <IDPanel ids={ids} />

        <div className="grid-4">
          <CriarConta onSuccess={onSuccess} />
          <MovimentarConta onSuccess={onSuccess} />
          <Transferir onSuccess={onSuccess} />
          <ConsultarSaldo />
        </div>

        <Extrato />
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer__inner">
          <div className="footer__brand">
            <div className="footer__brand-icon">🏦</div>
            <span className="footer__brand-name">Elite Bank</span>
          </div>
          <div className="footer__divider" />
          <div className="footer__author">
            <span className="footer__by">Desenvolvido por</span>
            <a
              href="https://github.com/Ericlecio"
              target="_blank"
              rel="noopener noreferrer"
              className="footer__link"
            >
              <div className="footer__avatar">E</div>
              <div>
                <p className="footer__dev-name">Ericlecio Morais</p>
                <p className="footer__dev-github">github.com/Ericlecio</p>
              </div>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
