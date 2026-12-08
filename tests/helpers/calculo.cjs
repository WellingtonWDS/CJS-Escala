// O cálculo roda em Worker: a ação só terminou quando o botão e o overlay liberam a tela.
async function clicarCalculo(page, seletor) {
  if(seletor==='#btn-gerar'){
    const atual=page.locator('#escala-atual-previa');
    if(await atual.count() && !(await atual.evaluate(el=>el.open)))await atual.locator('> summary').click();
  }
  await page.locator(seletor).click();
  await page.waitForFunction(() => !document.querySelector('#btn-gerar[aria-busy="true"], #btn-converter[aria-busy="true"]'));
  await page.locator('[data-loading-overlay][open]').waitFor({state:'hidden'});
}
// Espera a tela ficar livre: nenhuma operação em andamento (aria-busy) e o overlay fechado.
async function aguardarOcioso(page) {
  await page.waitForFunction(() => ![...document.querySelectorAll('[aria-busy="true"]')].some((el) => !el.closest('[data-loading-overlay]')));
  await page.locator('[data-loading-overlay][open]').waitFor({ state: 'hidden' });
}
module.exports = { clicarCalculo, aguardarOcioso };
