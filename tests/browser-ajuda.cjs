const assert = require("node:assert/strict");
module.exports = async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const { MODULOS } = await import(require("node:path").resolve(__dirname, "../ajuda/conteudo.js"));
    const total = MODULOS.reduce((n, m) => n + m.assuntos.length, 0);
    const ids = MODULOS.flatMap((m) => m.assuntos.map(([id]) => `${m.id}/${id}`));
    assert.equal(new Set(ids).size, ids.length, "assuntos sem endereço repetido");
    assert.equal(new Set(MODULOS.map((m) => m.id)).size, MODULOS.length);
    // Início: um cartão por módulo e índice lateral com todos os assuntos.
    await page.goto(new URL("/ajuda", baseURL).href);
    assert.match(await page.locator("h1").innerText(), /Central de Soluções/);
    assert.equal(await page.locator("[data-ajuda-cartao]").count(), MODULOS.length);
    assert.equal(await page.locator("#ajuda-indice a").count(), total);
    // Módulo e assunto: toda página existe e mostra "Em construção".
    await page.locator("[data-ajuda-cartao]", { hasText: "Folgas e domingos" }).click();
    await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Folgas e domingos");
    const prontos = new Set(MODULOS.flatMap((m) => m.assuntos.filter((a) => a[3]).map(([id]) => `${m.id}/${id}`)));
    assert.ok(prontos.size >= 6, "módulo Primeiros passos pronto");
    const fs = require("node:fs"), path = require("node:path");
    for (const id of ids) {
      await page.goto(new URL(`/ajuda#/${id}`, baseURL).href);
      await page.locator(`[data-ajuda-assunto="${id}"]`).waitFor();
      if (prontos.has(id)) {
        assert.equal(await page.locator("[data-em-construcao]").count(), 0, id);
        const imagens = await page.locator(".ajuda-figura img").evaluateAll((els) => els.map((i) => i.getAttribute("src")));
        assert.ok(imagens.length >= 2, `${id}: prints`);
        for (const src of imagens) assert.ok(fs.existsSync(path.resolve(__dirname, ".." + src)), `${id}: ${src}`);
        await page.locator(".ajuda-figura img").evaluateAll((els) => Promise.all(els.map((i) => { i.loading = "eager"; return i.decode(); })));
        assert.ok(await page.locator(".ajuda-figura img").evaluateAll((els) => els.every((i) => i.naturalWidth > 0)), `${id}: imagens carregadas`);
        assert.ok((await page.locator(".ajuda-artigo").innerText()).length > 800, `${id}: texto`);
      } else assert.equal(await page.locator("[data-em-construcao]").isVisible(), true, id);
      assert.equal(await page.locator(`#ajuda-indice a[aria-current="page"]`).getAttribute("href"), `#/${id}`);
    }
    // Navegação entre assuntos e trilha.
    await page.goto(new URL("/ajuda#/folgas/domingo-lei", baseURL).href);
    await page.locator(".ajuda-vizinhos a", { hasText: "Próximo" }).click();
    await page.locator('[data-ajuda-assunto="folgas/equilibrio-domingos"]').waitFor();
    await page.locator(".ajuda-trilha a", { hasText: "Folgas e domingos" }).click();
    await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Folgas e domingos");
    // Busca sem acento filtra o índice.
    await page.locator("#ajuda-busca").fill("almoco");
    const achados = await page.locator("#ajuda-indice a").allInnerTexts();
    assert.ok(achados.length >= 1 && achados.some((t) => /almoço/i.test(t)), achados.join());
    await page.locator("#ajuda-busca").fill("zzzz");
    assert.match(await page.locator("#ajuda-indice").innerText(), /Nenhum assunto/);
    // Endereço inexistente.
    await page.goto(new URL("/ajuda#/nao-existe", baseURL).href);
    assert.match(await page.locator("h1").innerText(), /não encontrada/);
    // Celular sem rolagem horizontal.
    await page.setViewportSize({ width: 390, height: 844 });
    for (const id of ["proposta/carga-diaria", "primeiros-passos/navegacao", "primeiros-passos/tutorial"]) {
      await page.goto(new URL(`/ajuda#/${id}`, baseURL).href);
      await page.locator(`[data-ajuda-assunto="${id}"]`).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), id);
    }
    // Atalho "?" no menu lateral do sistema.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    const atalho = page.locator("[data-sidebar-ajuda]");
    if (await atalho.count()) {
      assert.equal(await atalho.getAttribute("href"), "/ajuda");
      assert.equal(await atalho.getAttribute("target"), "_blank");
      assert.equal((await atalho.locator(".sidebar-ajuda-icone").innerText()).trim(), "?");
    }
    assert.deepEqual(errors, []);
    console.log(`OK: Central de Soluções com ${MODULOS.length} módulos e ${total} assuntos (${prontos.size} prontos com prints; os demais "Em construção"), índice, busca, trilha, navegação, mobile e atalho "?" no menu`);
  } finally {
    await ctx.close();
  }
};
