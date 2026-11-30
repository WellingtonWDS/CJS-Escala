const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let create, base, validate;
before(async () => {
  ({ createWorkspace: create, validateSnapshot: validate } =
    await import("../assets/js/state/workspace.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
});
const user = "10000000-0000-0000-0000-000000000001",
  other = "10000000-0000-0000-0000-000000000002",
  c = {
    officeId: "20000000-0000-0000-0000-000000000001",
    companyId: "30000000-0000-0000-0000-000000000001",
    draftId: null,
    revision: null,
  },
  key = "fintria-escala-dp-v2";
function raw() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) || null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}
test("cache é separado por usuário, escritório, empresa e rascunho; legado não é carregado automaticamente", () => {
  const r = raw();
  r.setItem(key, JSON.stringify(base()));
  const a = create(r, user),
    b = create(r, other);
  assert.equal(a.storage.getItem(key), null);
  assert.equal(b.storage.getItem(key), null);
  assert.ok(a.legacy());
  const state = base();
  a.activate(c, state);
  assert.equal(b.context(), null);
  assert.equal(b.storage.getItem(key), null);
  a.storage.setItem(key, JSON.stringify({ ...state, mes: 4 }));
  a.activate(
    { ...c, companyId: "30000000-0000-0000-0000-000000000002" },
    base(),
  );
  assert.equal(a.cached(c).mes, 4);
});
test("envio pendente guarda chave e conteúdo anteriores e não vaza para outra empresa", () => {
  const a = create(raw(), user);
  a.activate(c, base());
  const body = { key: "stable", state: base() };
  a.setPending(body);
  assert.deepEqual(a.pending(), body);
  a.activate(
    { ...c, companyId: "30000000-0000-0000-0000-000000000002" },
    base(),
  );
  assert.equal(a.pending(), null);
});
test("abrir estado diferente preserva cópia local anterior para recuperação", () => {
  const a = create(raw(), user),
    state = base();
  a.activate(c, state);
  a.activate({ ...c, revision: 2 }, { ...state, mes: 3 });
  assert.equal(a.previous().mes, state.mes);
  assert.equal(a.cached(c).mes, 3);
});
test("falha ao salvar novo contexto não remove envio pendente nem altera contexto ativo", () => {
  const r = raw(),
    a = create(r, user);
  a.activate(c, base());
  a.setPending({ key: "pending" });
  const old = r.setItem;
  r.setItem = () => {
    throw Error("quota");
  };
  assert.throws(() => a.activate({ ...c, draftId: user, revision: 1 }, base()));
  assert.deepEqual(a.context(), c);
  assert.equal(a.pending().key, "pending");
  r.setItem = old;
});
test("snapshots inválidos e chaves de poluição de protótipo são rejeitados antes de gravar", () => {
  assert.throws(() => validate({ colaboradores: "bad" }));
  assert.throws(() =>
    validate({
      ...base(),
      payload: JSON.parse('{"__proto__":{"polluted":true}}'),
    }),
  );
  assert.equal({}.polluted, undefined);
});

test("abrir snapshot remoto com quota esgotada mantém dados na aba e preserva contexto/cache duráveis", () => {
  const r = raw(),
    w = create(r, user),
    old = base(new Date(2026, 9, 1));
  w.activate(c, old);
  w.setPending({ key: "old-pending", state: old });
  const persistedContext = r.getItem(`${key}:user:${user}:context`),
    before = w.storage.getItem(key);
  const originalSet = r.setItem;
  r.setItem = () => {
    throw new DOMException("quota", "QuotaExceededError");
  };
  const target = { ...c, draftId: other, revision: 7 },
    incoming = {
      ...base(new Date(2026, 7, 1)),
      colaboradores: [{ id: 99, nome: "Pessoa remota", horasSemana: 40 }],
    };
  assert.equal(
    w.activate(target, incoming, {
      allowVolatile: true,
      persistContextOnFailure: false,
    }).cached,
    false,
  );
  assert.deepEqual(w.context(), target);
  assert.deepEqual(JSON.parse(w.storage.getItem(key)), incoming);
  assert.equal(r.getItem(`${key}:user:${user}:context`), persistedContext);
  assert.equal(
    r.getItem(`${key}:user:${user}:${c.officeId}:${c.companyId}:new`),
    before,
  );
  const edited = { ...incoming, mes: 6 };
  assert.throws(() => w.storage.setItem(key, JSON.stringify(edited)));
  assert.deepEqual(JSON.parse(w.storage.getItem(key)), edited);
  w.activate(c, old, { allowVolatile: true, persistContextOnFailure: false });
  assert.equal(w.pending().key, "old-pending");
  r.setItem = originalSet;
});

test("snapshot remoto em memória preserva recuperação local anterior do mesmo preenchimento", () => {
  const r = raw(),
    w = create(r, user),
    old = base(),
    write = r.setItem;
  w.activate(c, old);
  r.setItem = () => {
    throw Error("quota");
  };
  const incoming = { ...old, mes: 3 };
  w.activate(c, incoming, {
    allowVolatile: true,
    persistContextOnFailure: false,
  });
  assert.deepEqual(w.previous(), old);
  assert.deepEqual(w.cached(c), incoming);
  r.setItem = write;
  w.activate(c, { ...incoming, mes: 4 });
  assert.deepEqual(w.previous(), incoming);
});

/** Armazenamento com limite de tamanho, como o localStorage do navegador. */
function limitado(limite) {
  const map = new Map();
  const total = () => [...map].reduce((s, [k, v]) => s + k.length + v.length, 0);
  return {
    map,
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem(k, v) {
      const antes = map.get(k);
      map.set(k, v);
      if (total() > limite) {
        if (antes === undefined) map.delete(k); else map.set(k, antes);
        throw new Error("QuotaExceededError");
      }
    },
    removeItem: (k) => map.delete(k),
  };
}
test("sem espaço, abrir outra empresa descarta cópias de outros preenchimentos salvos e mantém a empresa escolhida após recarregar", () => {
  const office = c.officeId, d = (n) => `50000000-0000-0000-0000-00000000000${n}`;
  const empresaA = "30000000-0000-0000-0000-00000000000a", empresaB = "30000000-0000-0000-0000-00000000000b";
  const estado = base(), tamanho = JSON.stringify(estado).length;
  const r = limitado(tamanho * 2.6);
  const w = create(r, user);
  // Preenchimento salvo da empresa A (cópia local) e um novo, não salvo, da empresa B.
  w.activate({ officeId: office, companyId: empresaA, draftId: d(1), revision: 1 }, estado);
  w.activate({ officeId: office, companyId: empresaB, draftId: null, revision: null }, { ...estado, mes: 2 });
  // Abrir o preenchimento salvo da empresa B: não cabe sem descartar a cópia da A.
  const alvo = { officeId: office, companyId: empresaB, draftId: d(2), revision: 3 };
  assert.equal(w.activate(alvo, { ...estado, mes: 5 }, { allowVolatile: true }).cached, true);
  // Recarregar: o contexto durável é o da empresa B.
  const recarregado = create(r, user);
  assert.deepEqual(recarregado.context(), alvo);
  assert.equal(JSON.parse(recarregado.storage.getItem(key)).mes, 5);
  // A cópia descartada era de um preenchimento salvo no servidor; o novo não salvo ficou.
  assert.equal(recarregado.temCopia({ officeId: office, companyId: empresaA, draftId: d(1) }), false);
  assert.equal(recarregado.temCopia({ officeId: office, companyId: empresaB, draftId: null }), true);
});
test("sem espaço nem para a cópia, a empresa escolhida continua registrada para reabrir pelo servidor", () => {
  const office = c.officeId, d = "50000000-0000-0000-0000-000000000009";
  const r = limitado(JSON.stringify(base()).length * 1.3);
  const w = create(r, user);
  w.activate({ ...c, officeId: office }, base());
  const grande = { ...base(), colaboradores: Array.from({ length: 40 }, (_, i) => ({ id: i + 1, nome: `Pessoa ${i}`, horasSemana: 44 })) };
  const alvo = { officeId: office, companyId: "30000000-0000-0000-0000-00000000000b", draftId: d, revision: 2 };
  assert.equal(w.activate(alvo, grande, { allowVolatile: true }).cached, false);
  const recarregado = create(r, user);
  assert.deepEqual(recarregado.context(), alvo);
  assert.equal(recarregado.temCopia(), false);
});
