const assert=require('node:assert/strict');
module.exports=async({p:page,base:origin,visit,size,role,snap,errors})=>{
  await visit();await role(7);
  const base=origin+'/pages/';
  await page.goto(base+'student-pronunciation.html');
  await page.waitForSelector('#pronounce-list .study-item');
  const wordCount=await page.locator('#pronounce-list .study-item').count();
  assert.ok(wordCount>10,'danh sách phát âm phải có từ');
  await page.locator('#pronounce-list .study-item').nth(1).click();
  assert.ok((await page.locator('.studio-word').textContent()).trim().length>0);
  assert.ok(await page.locator('[data-record]').isVisible());
  await page.locator('[data-mark]').click();
  await page.waitForFunction(()=>document.querySelector('[data-mark]')?.textContent.includes('Đã luyện hôm nay'));
  const spoken=await page.locator('.studio-word').textContent();
  await page.reload();
  await page.waitForSelector('#pronounce-list .study-item');
  await page.locator('#pronounce-list .study-item').nth(1).click();
  assert.equal((await page.locator('.studio-word').textContent()).trim(),spoken.trim());
  assert.match(await page.locator('[data-mark]').textContent(),/Đã luyện hôm nay/);

  await page.goto(base+'student-reading.html');
  await page.waitForSelector('#reading-reader h2');
  await page.locator('#reading-list .study-item').nth(1).click();
  await page.waitForSelector('.passage .word-tag');
  await page.locator('.passage .word-tag').first().click();
  assert.ok(await page.locator('.reading-word-card').isVisible());
  assert.match(await page.locator('.reading-word-card a').getAttribute('href'),/student-dictionary\.html\?word=/);
  const readingQuestions=page.locator('.reading-question');
  const readingTotal=await readingQuestions.count();
  assert.ok(readingTotal>=2);
  for(let index=0;index<readingTotal;index++) await readingQuestions.nth(index).locator('.option').first().click();
  await page.locator('#reading-form [type=submit]').click();
  await page.waitForSelector('.result-summary');
  assert.match(await page.locator('.result-summary strong').textContent(),/\d+\/\d+ câu đúng/);

  await page.goto(base+'student-grammar.html');
  await page.waitForSelector('#grammar-detail h2');
  await page.locator('#grammar-list .study-item').nth(1).click();
  await page.waitForSelector('.grammar-question');
  const grammarQuestions=page.locator('.grammar-question');
  const grammarTotal=await grammarQuestions.count();
  assert.ok(grammarTotal>=2);
  for(let index=0;index<grammarTotal;index++) await grammarQuestions.nth(index).locator('.option').first().click();
  await page.locator('#grammar-form [type=submit]').click();
  await page.waitForSelector('.result-summary');
  assert.match(await page.locator('.result-summary strong').textContent(),/\d+\/\d+ câu đúng/);

  assert.deepEqual(errors,[]);
  console.log('PASS pron, read, grammar',wordCount,readingTotal,grammarTotal);
}