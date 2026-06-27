import { useState, useCallback } from "react";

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
  criarConta: (titular) => api.request("POST", "/contas", titular),
  depositar: (id, valor) =>
    api.request("POST", `/contas/${id}/depositar`, valor),
  sacar: (id, valor) => api.request("POST", `/contas/${id}/sacar`, valor),
  transferir: (origemId, destinoId, valor) =>
    api.request("POST", "/contas/transferir", { origemId, destinoId, valor }),
  saldo: (id) => api.request("GET", `/contas/${id}/saldo`),
  extrato: (id) => api.request("GET", `/contas/${id}/extrato`),
};

function formatBRL(val) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(val ?? 0);
}

function formatDate(str) {
  if (!str) return "—";
  return new Date(str).toLocaleString("pt-BR");
}

function Alert({ type, message, onClose }) {
  if (!message) return null;
  const isError = type === "error";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        padding: "12px 16px",
        borderRadius: "var(--radius)",
        marginBottom: 16,
        background: isError ? "var(--bg-danger)" : "var(--bg-success)",
        border: `0.5px solid ${isError ? "var(--border-danger)" : "var(--border-success)"}`,
        color: isError ? "var(--text-danger)" : "var(--text-success)",
        fontSize: 14,
      }}
    >
      <i
        className={`ti ti-${isError ? "alert-circle" : "circle-check"}`}
        style={{ fontSize: 16, marginTop: 1, flexShrink: 0 }}
        aria-hidden="true"
      />
      <span style={{ flex: 1, wordBreak: "break-word" }}>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "inherit",
            padding: 0,
            flexShrink: 0,
          }}
        >
          <i className="ti ti-x" style={{ fontSize: 15 }} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function Card({ children, style }) {
  return (
    <div
      style={{
        background: "var(--surface-2)",
        border: "0.5px solid var(--border)",
        borderRadius: 12,
        padding: "1.25rem",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ icon, children }) {
  return (
    <h2
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontSize: 15,
        fontWeight: 500,
        margin: "0 0 1rem",
        color: "var(--text-primary)",
      }}
    >
      <i
        className={`ti ti-${icon}`}
        style={{ fontSize: 17, color: "var(--text-accent)" }}
        aria-hidden="true"
      />
      {children}
    </h2>
  );
}

function InputGroup({ label, id, children }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 5,
        marginBottom: 12,
      }}
    >
      <label
        htmlFor={id}
        style={{
          fontSize: 13,
          color: "var(--text-secondary)",
          fontWeight: 500,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

// ── Criar conta ──────────────────────────────────────────────
function CriarConta({ onSuccess }) {
  const [titular, setTitular] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!titular.trim()) return setError("Informe o nome do titular.");
    setLoading(true);
    setError(null);
    try {
      const id = await api.criarConta(titular.trim());
      onSuccess(`Conta criada! ID: ${id}`);
      setTitular("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <SectionTitle icon="plus">Criar conta</SectionTitle>
      <Alert type="error" message={error} onClose={() => setError(null)} />
      <InputGroup label="Nome do titular" id="titular">
        <input
          id="titular"
          value={titular}
          onChange={(e) => setTitular(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="Ex: João Silva"
        />
      </InputGroup>
      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{ width: "100%", marginTop: 4 }}
      >
        {loading ? "Criando…" : "Criar conta"}
      </button>
    </Card>
  );
}

// ── Depositar / Sacar ─────────────────────────────────────────
function MovimentarConta({ onSuccess }) {
  const [modo, setModo] = useState("depositar");
  const [id, setId] = useState("");
  const [valor, setValor] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!id.trim()) return setError("Informe o ID da conta.");
    const v = parseFloat(valor);
    if (isNaN(v) || v <= 0) return setError("Informe um valor válido.");
    setLoading(true);
    setError(null);
    try {
      if (modo === "depositar") await api.depositar(id.trim(), v);
      else await api.sacar(id.trim(), v);
      onSuccess(
        `${modo === "depositar" ? "Depósito" : "Saque"} de ${formatBRL(v)} realizado.`,
      );
      setValor("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <SectionTitle icon="arrows-exchange">
        {modo === "depositar" ? "Depositar" : "Sacar"}
      </SectionTitle>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[
          ["depositar", "arrow-bar-down", "Depositar"],
          ["sacar", "arrow-bar-up", "Sacar"],
        ].map(([m, icon, label]) => (
          <button
            key={m}
            onClick={() => {
              setModo(m);
              setError(null);
            }}
            style={{
              flex: 1,
              background: modo === m ? "var(--bg-accent)" : "var(--surface-1)",
              color:
                modo === m ? "var(--text-accent)" : "var(--text-secondary)",
              border: `0.5px solid ${modo === m ? "var(--border-accent)" : "var(--border)"}`,
            }}
          >
            <i
              className={`ti ti-${icon}`}
              style={{ marginRight: 6 }}
              aria-hidden="true"
            />
            {label}
          </button>
        ))}
      </div>
      <Alert type="error" message={error} onClose={() => setError(null)} />
      <InputGroup label="ID da conta (UUID)" id="mov-id">
        <input
          id="mov-id"
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        />
      </InputGroup>
      <InputGroup label="Valor (R$)" id="mov-valor">
        <input
          id="mov-valor"
          type="number"
          min="0.01"
          step="0.01"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="0,00"
        />
      </InputGroup>
      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{ width: "100%", marginTop: 4 }}
      >
        {loading
          ? "Processando…"
          : modo === "depositar"
            ? "Depositar"
            : "Sacar"}
      </button>
    </Card>
  );
}

// ── Transferir ────────────────────────────────────────────────
function Transferir({ onSuccess }) {
  const [origem, setOrigem] = useState("");
  const [destino, setDestino] = useState("");
  const [valor, setValor] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    if (!origem.trim() || !destino.trim())
      return setError("Informe os dois IDs.");
    if (origem.trim() === destino.trim())
      return setError("Origem e destino não podem ser iguais.");
    const v = parseFloat(valor);
    if (isNaN(v) || v <= 0) return setError("Informe um valor válido.");
    setLoading(true);
    setError(null);
    try {
      await api.transferir(origem.trim(), destino.trim(), v);
      onSuccess(`Transferência de ${formatBRL(v)} realizada.`);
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
    <Card>
      <SectionTitle icon="transfer">Transferir</SectionTitle>
      <Alert type="error" message={error} onClose={() => setError(null)} />
      <InputGroup label="Conta de origem (UUID)" id="tr-origem">
        <input
          id="tr-origem"
          value={origem}
          onChange={(e) => setOrigem(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        />
      </InputGroup>
      <InputGroup label="Conta de destino (UUID)" id="tr-destino">
        <input
          id="tr-destino"
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        />
      </InputGroup>
      <InputGroup label="Valor (R$)" id="tr-valor">
        <input
          id="tr-valor"
          type="number"
          min="0.01"
          step="0.01"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="0,00"
        />
      </InputGroup>
      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{ width: "100%", marginTop: 4 }}
      >
        {loading ? "Transferindo…" : "Transferir"}
      </button>
    </Card>
  );
}

// ── Consultar saldo ───────────────────────────────────────────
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
    <Card>
      <SectionTitle icon="wallet">Consultar saldo</SectionTitle>
      <Alert type="error" message={error} onClose={() => setError(null)} />
      <div style={{ display: "flex", gap: 8, marginBottom: conta ? 16 : 0 }}>
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && buscar()}
          placeholder="UUID da conta"
          style={{ flex: 1 }}
        />
        <button
          onClick={buscar}
          disabled={loading}
          style={{ whiteSpace: "nowrap" }}
        >
          {loading ? "…" : "Consultar"}
        </button>
      </div>
      {conta && (
        <div
          style={{
            borderTop: "0.5px solid var(--border)",
            paddingTop: 14,
            marginTop: 4,
          }}
        >
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
            <div
              style={{
                background: "var(--surface-1)",
                borderRadius: "var(--radius)",
                padding: 12,
              }}
            >
              <p
                style={{
                  margin: "0 0 4px",
                  fontSize: 12,
                  color: "var(--text-muted)",
                }}
              >
                Titular
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                }}
              >
                {conta.titular ?? "—"}
              </p>
            </div>
            <div
              style={{
                background: "var(--surface-1)",
                borderRadius: "var(--radius)",
                padding: 12,
              }}
            >
              <p
                style={{
                  margin: "0 0 4px",
                  fontSize: 12,
                  color: "var(--text-muted)",
                }}
              >
                Saldo
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--text-success)",
                }}
              >
                {formatBRL(conta.saldo)}
              </p>
            </div>
          </div>
          <p
            style={{
              margin: "10px 0 0",
              fontSize: 11,
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            ID: {conta.id} · versão {conta.versao}
          </p>
        </div>
      )}
    </Card>
  );
}

// ── Extrato ───────────────────────────────────────────────────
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

  const tipoLabel = (evento) => {
    const tipo =
      Object.values(evento).find(
        (v) => typeof v === "string" && v.includes("Event"),
      ) ?? "";
    if (
      tipo.toLowerCase().includes("created") ||
      tipo.toLowerCase().includes("criado")
    )
      return { label: "Criação", color: "var(--text-accent)", icon: "plus" };
    if (
      tipo.toLowerCase().includes("deposit") ||
      tipo.toLowerCase().includes("deposit")
    )
      return {
        label: "Depósito",
        color: "var(--text-success)",
        icon: "arrow-bar-down",
      };
    if (
      tipo.toLowerCase().includes("withdraw") ||
      tipo.toLowerCase().includes("saque")
    )
      return {
        label: "Saque",
        color: "var(--text-danger)",
        icon: "arrow-bar-up",
      };
    return {
      label: tipo || "Evento",
      color: "var(--text-secondary)",
      icon: "clock",
    };
  };

  return (
    <Card style={{ gridColumn: "1 / -1" }}>
      <SectionTitle icon="list">Extrato da conta</SectionTitle>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && buscar()}
          placeholder="UUID da conta"
          style={{ flex: 1 }}
        />
        <button
          onClick={buscar}
          disabled={loading}
          style={{ whiteSpace: "nowrap" }}
        >
          {loading ? "Carregando…" : "Ver extrato"}
        </button>
      </div>
      <Alert type="error" message={error} onClose={() => setError(null)} />
      {eventos && eventos.length === 0 && (
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: 14,
            textAlign: "center",
            padding: "1rem 0",
            margin: 0,
          }}
        >
          Nenhum evento encontrado para esta conta.
        </p>
      )}
      {eventos && eventos.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {eventos.map((ev, i) => {
            const { label, color, icon } = tipoLabel(ev);
            const campos = Object.entries(ev).filter(
              ([k]) =>
                !k.toLowerCase().includes("type") &&
                !k.toLowerCase().includes("tipo"),
            );
            return (
              <div
                key={i}
                style={{
                  background: "var(--surface-1)",
                  borderRadius: "var(--radius)",
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "var(--surface-2)",
                    flexShrink: 0,
                  }}
                >
                  <i
                    className={`ti ti-${icon}`}
                    style={{ fontSize: 15, color }}
                    aria-hidden="true"
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: "0 0 6px",
                      fontSize: 13,
                      fontWeight: 500,
                      color,
                    }}
                  >
                    {label}
                  </p>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "4px 16px",
                    }}
                  >
                    {campos.map(([k, v]) => (
                      <span
                        key={k}
                        style={{ fontSize: 12, color: "var(--text-secondary)" }}
                      >
                        <span style={{ color: "var(--text-muted)" }}>
                          {k}:{" "}
                        </span>
                        {typeof v === "number" &&
                        (k.toLowerCase().includes("valor") ||
                          k.toLowerCase().includes("amount"))
                          ? formatBRL(v)
                          : typeof v === "string" && v.includes("T")
                            ? formatDate(v)
                            : String(v)}
                      </span>
                    ))}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    color: "var(--text-muted)",
                    flexShrink: 0,
                  }}
                >
                  #{i + 1}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

// ── App principal ─────────────────────────────────────────────
export default function App() {
  const [toast, setToast] = useState(null);

  const showSuccess = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 6000);
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--surface-0)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <header
        style={{
          borderBottom: "0.5px solid var(--border)",
          background: "var(--surface-2)",
          padding: "0 2rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 56,
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <i
            className="ti ti-building-bank"
            style={{ fontSize: 22, color: "var(--text-accent)" }}
            aria-hidden="true"
          />
          <span
            style={{
              fontWeight: 500,
              fontSize: 16,
              color: "var(--text-primary)",
            }}
          >
            Elite Bank
          </span>
          <span
            style={{
              background: "var(--bg-accent)",
              color: "var(--text-accent)",
              fontSize: 11,
              fontWeight: 500,
              padding: "3px 9px",
              borderRadius: "var(--radius)",
            }}
          >
            CQRS · Event Sourcing
          </span>
        </div>
        <a
          href="http://localhost:8080/swagger-ui/index.html"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 13,
            color: "var(--text-secondary)",
            textDecoration: "none",
          }}
        >
          <i
            className="ti ti-api"
            style={{ fontSize: 14 }}
            aria-hidden="true"
          />
          Swagger
          <i
            className="ti ti-external-link"
            style={{ fontSize: 12 }}
            aria-hidden="true"
          />
        </a>
      </header>

      <main style={{ maxWidth: 960, margin: "0 auto", padding: "2rem 1.5rem" }}>
        {toast && (
          <Alert
            type="success"
            message={toast}
            onClose={() => setToast(null)}
          />
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <CriarConta onSuccess={showSuccess} />
          <MovimentarConta onSuccess={showSuccess} />
          <Transferir onSuccess={showSuccess} />
          <ConsultarSaldo />
        </div>

        <Extrato />
      </main>
    </div>
  );
}
