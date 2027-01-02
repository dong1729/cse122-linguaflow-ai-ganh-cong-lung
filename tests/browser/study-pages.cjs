const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});try{
  const page=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const base='http://127.0.0.1:5179/pages/';
  await page.goto(base+'student-dashboard.html');
  await page.locator('[data-login="1"]').click();
  await page.waitForSelector('.sidebar');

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

  const dictionaryPayload=[{word:'evidence',phonetic:'/ˈevɪdəns/',phonetics:[{text:'/ˈevɪdəns/',audio:''}],meanings:[{partOfSpeech:'noun',definitions:[{definition:'facts or information indicating whether a belief is true.',example:'There is evidence that the method works.'}]}],sourceUrls:['https://en.wiktionary.org/wiki/evidence']}];
  await page.route('https://api.dictionaryapi.dev/**',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(dictionaryPayload)}));
  await page.goto(base+'student-dictionary.html');
  await page.locator('.lex-options summary').click();
  await page.check('#lex-en');
  await page.fill('#dict-input','evidence');
  await page.locator('#dict-form [type=submit]').click();
  await page.waitForSelector('.lex-en ol');
  assert.match(await page.locator('.dict-result').textContent(),/facts or information/i);
  await page.click('[data-edit-meaning]');
  await page.fill('#dict-meaning','bằng chứng hỗ trợ nhận định');
  await page.locator('[data-save]').click();
  await page.waitForFunction(()=>document.querySelector('#saved-words')?.textContent.includes('bằng chứng hỗ trợ nhận định'));
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('linguaflow.db.v1')).personalWords.some(word=>word.word==='evidence'&&word.studentId===1));
  assert.equal(stored,true);
  await page.unroute('https://api.dictionaryapi.dev/**');
  await page.route('https://api.dictionaryapi.dev/**',route=>route.abort());
  await page.fill('#dict-input','deadline');
  await page.locator('#dict-form [type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('.dict-head h2')?.textContent.trim().toLowerCase()==='deadline');
  await page.getByText(/Định nghĩa trực tuyến chưa tải được/).waitFor();
  assert.match(await page.locator('.dict-result').textContent(),/Định nghĩa trực tuyến chưa tải được/);

  const translations=[];
  await page.route("https://api.mymemory.translated.net/**",route=>{
    const params=new URL(route.request().url()).searchParams;
    translations.push([params.get("langpair"),params.get("q")]);
    return route.fulfill({json:{responseStatus:200,responseData:{translatedText:params.get("langpair")==="vi|en"?"library":"thời hạn"}}});
  });
  await page.locator("[data-translate]").click();
  await page.locator(".lex-remote button").click();
  assert.equal(await page.locator("#dict-meaning").inputValue(),"thời hạn");
  assert.doesNotMatch(await page.locator("#saved-words").innerText(),/thời hạn/);
  await page.locator(".lex-directions button").click();
  await page.fill("#dict-input","thư viện");
  await page.locator("#dict-form [type=submit]").click();
  await page.locator('#dict-result [data-term="library"]').first().waitFor();
  assert.equal(translations.length,1);
  await page.locator("[data-reverse-translate]").click();
  await page.locator('.lex-remote [data-term="library"]').click();
  await page.waitForFunction(()=>document.querySelector(".dict-head h2")?.textContent==="library");
  assert.deepEqual(translations,[["en|vi","deadline"],["vi|en","thư viện"]]);

  for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:900});
    for(const slug of ['student-pronunciation','student-reading','student-grammar','student-dictionary']){
      await page.goto(base+slug+'.html');
      await page.waitForSelector('#content h1');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,`${slug} tràn ngang ở ${width}px`);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS study pages: pronunciation mark, reading word card + quiz, grammar quiz, dictionary online save + offline fallback, responsive 1440/768/390');
}finally{await b.close()}})().catch(error=>{console.error(error);process.exitCode=1});
