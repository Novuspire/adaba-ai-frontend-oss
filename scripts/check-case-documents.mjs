import { chromium } from '@playwright/test';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
const base = process.env.ADABA_DOCUMENTS_CHECK_URL || 'http://localhost:3000';
if (!['localhost','127.0.0.1'].includes(new URL(base).hostname)) throw new Error('This fictional check is localhost-only.');
const seedPath = process.env.ADABA_DOCUMENTS_CHECK_SEED;
if (!seedPath) throw new Error('Provide the isolated fictional seed file.');
const seed = JSON.parse(await readFile(seedPath, 'utf8'));
const output = path.join(path.dirname(seedPath), 'exports'); await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const contexts=[];
async function session(token) {
 const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }); contexts.push(context);
 await context.addCookies([{ name: 'adaba_access_token', value: token, url: base, httpOnly: true, sameSite: 'Lax' }]);
 return { context, page: await context.newPage() };
}
async function requireText(page, text) { await page.getByText(text, { exact: false }).first().waitFor(); }
try {
 const staff = await session(seed.staffToken);
 await staff.page.goto(`${base}/organisation/documents?case=${seed.caseId}`);
 await staff.page.getByRole('heading', { name: 'Case documents', exact: true }).waitFor();
 await staff.page.getByRole('heading', { name: 'Draft affidavit', exact: true }).waitFor();
 await staff.page.evaluate(()=>scrollTo(0,0));
 await staff.page.screenshot({animations:'disabled', path: path.join(output,'organisation-desktop.png'), fullPage: true });
 await staff.page.setViewportSize({ width:390,height:844 });
 await staff.page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('main').parentElement.parentElement).paddingLeft)<1);
 await staff.page.evaluate(()=>scrollTo(0,0));
 await staff.page.screenshot({animations:'disabled', path:path.join(output,'organisation-mobile.png'),fullPage:true });
 if (await staff.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw new Error('Mobile page overflows.');
 await staff.page.setViewportSize({width:1440,height:1000});
 for (const [title,kind] of [['Draft affidavit','affidavit'],['Evidence inventory','evidence_inventory'],['Lawyer clarification questions','clarifications'],['Case assessment','case_summary']]) {
  await staff.page.getByRole('navigation',{name:'Case preparation documents'}).getByRole('button').filter({hasText:title}).click();
  for (const [label,format] of [['Word','docx'],['PDF','pdf']]) {
   const pending=staff.page.waitForEvent('download');
   await staff.page.getByRole('button',{name:label,exact:true}).click();
   const download=await pending; await download.saveAs(path.join(output,`${kind}.${format}`));
   if(await download.failure()) throw new Error('Download failed.');
  }
 }
 await staff.page.getByRole('navigation',{name:'Case preparation documents'}).getByRole('button').filter({hasText:'Draft affidavit'}).click();
 await staff.page.getByRole('button',{name:'Edit draft',exact:true}).click();
 const original = await staff.page.getByLabel('Affidavit draft text').inputValue();
 await staff.page.getByLabel('Affidavit draft text').fill(original+'\n\nFictional human review edit.');
 if(!await staff.page.getByRole('button',{name:'Word',exact:true}).isDisabled()) throw new Error('Unsaved edit allowed a download.');
 await staff.page.getByLabel(/Review notes/).fill('Fictional staff review.');
 await staff.page.getByRole('button',{name:'Save review',exact:true}).click();
 await requireText(staff.page,'Review saved.');
 const lawyer=await session(seed.lawyerToken);
 await lawyer.page.goto(`${base}/legal/documents?case=${seed.caseId}`);
 await requireText(lawyer.page,'Fictional human review edit.');
 await lawyer.page.getByLabel('Review outcome').selectOption('changes_requested');
 await lawyer.page.getByLabel(/Review notes/).fill('Fictional test: confirm dates.');
 await lawyer.page.getByRole('button',{name:'Save review',exact:true}).click();
 await requireText(lawyer.page,'Review saved.');
 await lawyer.page.evaluate(()=>scrollTo(0,0));
 await lawyer.page.screenshot({animations:'disabled',path:path.join(output,'lawyer-desktop.png'),fullPage:true});
 await lawyer.page.setViewportSize({width:390,height:844});
 await lawyer.page.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('main').parentElement.parentElement).paddingLeft)<1);
 await lawyer.page.evaluate(()=>scrollTo(0,0));
 await lawyer.page.screenshot({animations:'disabled',path:path.join(output,'lawyer-mobile.png'),fullPage:true});
 if(await lawyer.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw new Error('Lawyer mobile overflows.');
 await staff.page.getByLabel(/Review notes/).fill('A stale review must not overwrite the lawyer.');
 await staff.page.getByRole('button',{name:'Save review',exact:true}).click();
 await requireText(staff.page,'Another reviewer updated this document');
 if(await staff.page.getByLabel(/Review notes/).inputValue()!=='A stale review must not overwrite the lawyer.') throw new Error('Conflict lost notes.');
 await staff.page.getByRole('button',{name:'Discard changes',exact:true}).click();
 await staff.page.getByLabel('Case',{exact:true}).selectOption(seed.emptyId);
 await requireText(staff.page,'No preparation pack yet');
 await staff.page.getByRole('button',{name:'Request generation',exact:true}).click();
 await requireText(staff.page,'Case assessment is not enabled for this pilot.');
 await lawyer.page.goto(`${base}/legal/documents?case=${seed.emptyId}`);
 await requireText(lawyer.page,'This case is not available to your account.');
 const owner=await session(seed.ownerToken);
 const denied=await owner.context.request.get(`${base}/api/review/cases/${seed.caseId}/documents`);
 if(denied.status()!==403) throw new Error('Survivor gained document access.');
 console.log('PASS: staff/lawyer workspace, eight real downloads, saved edit/review, stale-review conflict, empty processing state, assignment and survivor denial, desktop/mobile layouts.');
 console.log('QA artifacts:',output);
} finally { await Promise.all(contexts.map(context=>context.close())); await browser.close(); }
