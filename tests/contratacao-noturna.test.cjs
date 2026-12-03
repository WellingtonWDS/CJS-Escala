const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let estimar;
before(async () => {
  ({ estimarContratacao: estimar } = await import("../assets/js/domain/estimar-contratacao.js"));
});
// Empresa 24 horas com a noite descoberta (22h às 6h) em todo o mês: cada dia tem as
// lacunas 00:00–06:00 (fim da noite anterior) e 22:00–24:00 (início da próxima).
const noites = (ano = 2027, mes = 3) => {
  const ls = [];
  for (let d = 1; d <= 30; d++) {
    const data = `${ano}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    ls.push({ data, funcao: "Vigia", inicioMin: 0, fimMin: 360, faltantes: 1 });
    ls.push({ data, funcao: "Vigia", inicioMin: 1320, fimMin: 1440, faltantes: 1 });
  }
  return ls;
};
const f24 = () => ({ entrada: 0, saida: 2880 });

test("noite descoberta vira turno das 22h às 6h, sem juntar duas noites no mesmo dia", () => {
  const [e] = estimar(noites(), { carga: 42, limiteDiario: 8.4, funcionamento: f24 });
  assert.equal(e.pessoas.length, 1);
  const p = e.pessoas[0];
  assert.equal(p.horarios.length, 7);
  for (const h of p.horarios) {
    // 8h descobertas + 1h de intervalo: entrada às 21h ou 22h, saída na madrugada.
    assert(["21:00", "22:00"].includes(h.entrada), JSON.stringify(h));
    assert(h.saida >= "06:00" && h.saida <= "07:00", JSON.stringify(h));
  }
  // Cinco noites de 8h cabem na carga de 42h.
  assert(p.horas >= 40 && p.horas <= 42, String(p.horas));
});

test("lacuna de madrugada isolada (sem noite anterior descoberta) continua no próprio dia", () => {
  const ls = [{ data: "2027-03-03", funcao: "Vigia", inicioMin: 0, fimMin: 300, faltantes: 1 }];
  const [e] = estimar(ls, { carga: 42, funcionamento: f24 });
  assert.deepEqual(e.pessoas[0].horarios, [{ dia: 3, entrada: "00:00", saida: "05:15" }]);
});

test("lacuna da tarde até a madrugada (15h24 às 6h) vira uma janela que atravessa a meia-noite", () => {
  const ls = [];
  for (let d = 1; d <= 30; d++) {
    const data = `2027-04-${String(d).padStart(2, "0")}`;
    ls.push({ data, funcao: "Vigia", inicioMin: 0, fimMin: 360, faltantes: 1 });
    ls.push({ data, funcao: "Vigia", inicioMin: 924, fimMin: 1440, faltantes: 1 });
  }
  const [e] = estimar(ls, { carga: 42, limiteDiario: 8.4, funcionamento: f24 });
  assert.equal(e.pessoas.length, 1);
  assert(e.pessoas[0].horarios.every((h) => h.entrada === "15:24" && h.saida === "07:00"), JSON.stringify(e.pessoas[0].horarios));
  assert.equal(e.pessoas[0].horas, 42);
});

test("dia inteiro descoberto: janela de até 23h45, sem dar a volta no relógio (00:00 às 01:00)", () => {
  const ls = [];
  for (let d = 5; d <= 11; d++) ls.push({ data: `2027-04-${String(d).padStart(2, "0")}`, funcao: "Vigia", inicioMin: 0, fimMin: 1440, faltantes: 1 });
  const [e] = estimar(ls, { carga: 42, limiteDiario: 8.4, funcionamento: f24 });
  assert(e.pessoas[0].horarios.every((h) => h.entrada === "00:00" && h.saida === "23:45"), JSON.stringify(e.pessoas[0].horarios));
  assert.equal(e.pessoas[0].horas, 42);
});
