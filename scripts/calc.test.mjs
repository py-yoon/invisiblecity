// 부동산 계산기 계산식 검산: node scripts/calc.test.mjs
// 기대값은 세율표로 손계산한 값이다.
import assert from 'node:assert/strict';
import * as c from '../src/lib/calc/core.ts';
import { CALCS, defaults, resolve } from '../src/lib/calc/calculators.ts';

const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('취득세 6~9억 구간 세율', () => {
  assert.equal(c.baseAcqRate(6e8), 1);
  assert.equal(c.baseAcqRate(7.5e8), 2);
  assert.equal(c.baseAcqRate(8e8), 2.3333);
  assert.equal(c.baseAcqRate(9.5e8), 3);
});
t('취득세 9억 1주택', () => {
  const r = c.acquisition({ cause: 'buy', price: 9e8, homes: '1', adj: true, big: false, first: false, temp2: false });
  assert.equal(r.rate, 3); near(r.total, 29.7e6);
});
t('취득세 조정지역 2주택 중과·일시적 2주택', () => {
  const heavy = c.acquisition({ cause: 'buy', price: 10e8, homes: '2', adj: true, big: true, first: false, temp2: false });
  assert.equal(heavy.rate, 8); near(heavy.total, 10e8 * (0.08 + 0.004 + 0.006));
  const temp = c.acquisition({ cause: 'buy', price: 10e8, homes: '2', adj: true, big: false, first: false, temp2: true });
  assert.equal(temp.rate, 3);
});
t('생애최초 감면 200만원 한도', () => {
  const r = c.acquisition({ cause: 'buy', price: 5e8, homes: '1', adj: false, big: false, first: true, temp2: false });
  assert.equal(r.cut, 2e6); near(r.total, 5e6 - 2e6 + 5e5);
});
t('보유세 1주택 공시 15억', () => {
  const r = c.holding({ price: 15e8, homes: 1, urban: true, age: 50, years: 6 });
  near(r.propTax, 2.07e6); near(r.cBase, 1.8e8); near(r.ctaxGross, 9e5);
  // 중복분 = 207만 × (1.8억 × 45% × 0.4%) ÷ 207만 = 32.4만
  near(r.overlap, 324000); near(r.total, 3981960, 2);
});
t('종부세 3주택 중과표', () => {
  const r = c.holding({ price: 40e8, homes: 3, urban: false, age: 0, years: 0 });
  near(r.cBase, 18.6e8); near(r.ctaxGross, 18.6e8 * 0.02 - 14.4e6);
});
t('양도세 1주택 12억 초과', () => {
  const r = c.capitalGains({ sale: 15e8, buy: 9e8, cost: 3e7, hold: 6, live: 4, kind: 'one' });
  near(r.taxable, 1.14e8); assert.equal(r.ltd.rate, 40); near(r.base, 65.9e6); near(r.tax, 10.056e6); near(r.total, 11.0616e6, 2);
});
t('양도세 비과세·단기·중과', () => {
  assert.equal(c.capitalGains({ sale: 10e8, buy: 5e8, cost: 0, hold: 3, live: 3, kind: 'one' }).total, 0);
  const s = c.capitalGains({ sale: 6e8, buy: 5e8, cost: 0, hold: 1.5, live: 0, kind: 'general' });
  near(s.tax, (1e8 - 2.5e6) * 0.6);
  const h = c.capitalGains({ sale: 6e8, buy: 5e8, cost: 0, hold: 5, live: 0, kind: 'heavy3' });
  assert.equal(h.ltd.rate, 0); near(h.tax, 97.5e6 * 0.35 - 15.44e6 + 97.5e6 * 0.3);
});
t('종부세 2027·2028 개정 (1주택 공시 20억·26억)', () => {
  // 실거주 2027: (20억−14억)×70% = 4.2억 → 3억×0.5% + 1.2억×0.7% = 234만
  const a = c.holding({ price: 20e8, homes: 1, urban: false, age: 50, years: 4, live: 4, reside: true, year: 2027 });
  assert.equal(a.deduct, 14e8); near(a.cBase, 4.2e8); near(a.ctaxGross, 2.34e6);
  // 비거주 2027: 공제 12억, 8억×70% = 5.6억 → 150만 + 2.6억×0.7% = 332만
  const b = c.holding({ price: 20e8, homes: 1, urban: false, age: 50, years: 4, live: 0, reside: false, year: 2027 });
  assert.equal(b.deduct, 12e8); near(b.ctaxGross, 3.32e6);
  // 26억 실거주: 12억×70% = 8.4억 → 150 + 210 + 2.4억×1.3% = 672만
  near(c.holding({ price: 26e8, homes: 1, urban: false, age: 50, years: 4, live: 4, reside: true, year: 2027 }).ctaxGross, 6.72e6);
  // 2028 과세표준 12억 초과는 2%
  const d = c.holding({ price: 40e8, homes: 1, urban: false, age: 50, years: 4, live: 4, reside: true, year: 2028 });
  near(d.cBase, 18.2e8); near(d.ctaxGross, 1.5e6 + 2.1e6 + 6e8 * 0.013 + 6.2e8 * 0.02);
});
t('종부세 세액공제 한도·2027 기간공제', () => {
  // 70세 15년 보유·2년 거주: 2027 기간 = max(0, 50%/2) = 25% → 40+25 = 65%
  const r = c.holding({ price: 40e8, homes: 1, urban: false, age: 70, years: 15, live: 2, reside: true, year: 2027 });
  assert.equal(r.creditRate, 0.65); assert.ok(r.capped); near(r.credit, 8e6);
  assert.equal(c.holding({ price: 40e8, homes: 1, urban: false, age: 70, years: 15, live: 15, reside: true, year: 2028 }).credit, 6e6);
});
t('종부세 다주택 공제 4억 + 5억 × 거주 비중', () => {
  // 12억+8억 2주택, 12억 집 거주 → 7억 / 둘 다 비거주 → 4억
  assert.equal(c.holding({ price: 20e8, homes: 2, urban: false, age: 0, years: 0, mainPrice: 12e8, year: 2027 }).deduct, 7e8);
  assert.equal(c.holding({ price: 20e8, homes: 2, urban: false, age: 0, years: 0, mainPrice: 0, year: 2027 }).deduct, 4e8);
  assert.equal(c.holding({ price: 20e8, homes: 2, urban: false, age: 0, years: 0, adj: true, year: 2028 }).cFair, 0.8);
});
t('양도세 판 해별 장기보유특별공제·중과·기본공제', () => {
  const base = { sale: 30e8, buy: 10e8, cost: 0, hold: 10, live: 2, kind: 'one' };
  assert.equal(c.capitalGains({ ...base, year: 2027 }).ltd.rate, 48);
  assert.equal(c.capitalGains({ ...base, year: 2028 }).ltd.rate, 32);
  assert.equal(c.capitalGains({ ...base, year: 2029 }).ltd.rate, 16);
  // 10년 거주 2027: 기본공제 2,500만
  assert.equal(c.capitalGains({ ...base, live: 10, year: 2027 }).basicDeduct, 2.5e7);
  assert.equal(c.capitalGains({ ...base, live: 10, year: 2026 }).basicDeduct, 2.5e6);
  // 공제 금액 한도 2029년 10억: 차익 100억 × (110억−12억)/110억 × 80%
  const big = c.capitalGains({ sale: 110e8, buy: 10e8, cost: 0, hold: 10, live: 10, kind: 'one', year: 2029 });
  near(big.ltdAmt, 10e8);
  const h = { sale: 6e8, buy: 4e8, cost: 0, hold: 5, live: 0, kind: 'heavy2' };
  assert.equal(c.capitalGains({ ...h, year: 2027 }).add, 0.05);
  assert.equal(c.capitalGains({ ...h, year: 2028 }).add, 0.1);
  assert.equal(c.capitalGains({ ...h, year: 2029 }).add, 0.2);
});
t('중개보수 구간 경계와 한도', () => {
  near(c.brokerage('sale', 9e8, 0).fee, 4.5e6);
  near(c.brokerage('sale', 8.99e8, 0).fee, 8.99e8 * 0.004);
  near(c.brokerage('sale', 1e8, 0).fee, 5e5);
  near(c.brokerage('sale', 1.8e8, 0).fee, 8e5);
  const r = c.brokerage('rent', 1e7, 5e5); // 1천 + 50만×100 = 6천 → 0.4%, 한도 30만
  near(r.amount, 6e7); near(r.fee, 2.4e5);
});
t('원리금균등 월 상환액', () => {
  const s = c.schedule(4e8, 4.2, 30, 'equal');
  near(s.firstPay, 1956069, 1); near(s.rows.at(-1).bal, 0);
  const p = c.schedule(1.2e8, 6, 10, 'principal');
  near(p.firstPay, 1e6 + 6e5); assert.equal(p.rows.length, 120);
});
t('대출 한도는 LTV·상한·DSR 중 최소', () => {
  const r = c.loanLimit({ price: 9e8, region: 'reg', buyer: 'none', ltv: 40, senior: 0, income: 8e7, existing: 0, rate: 4.2, stress: 3, years: 30, dsr: 40 });
  near(r.ltvLimit, 3.6e8); assert.equal(r.cap, 6e8);
  assert.equal(r.final, Math.min(r.ltvLimit, r.cap, r.dsrLimit));
  near(r.dsrActual, r.binding === 'DSR' ? 40 : r.dsrActual, 0.01);
  assert.equal(c.loanCap('reg', 20e8), 4e8); assert.equal(c.loanCap('local', 50e8), Infinity);
});
t('청약 가점', () => {
  assert.equal(c.homelessScore(8, false), 18); assert.equal(c.homelessScore(20, false), 32); assert.equal(c.homelessScore(5, true), 0);
  assert.equal(c.familyScore(2), 15); assert.equal(c.familyScore(9), 35);
  assert.equal(c.accountScore(0.3), 1); assert.equal(c.accountScore(7), 9); assert.equal(c.accountScore(20), 17);
});
t('모든 계산기가 기본값으로 숫자를 낸다', () => {
  for (const calc of CALCS) {
    const r = calc.compute(resolve(calc, defaults(calc)));
    const text = JSON.stringify(r);
    assert.ok(!/NaN|Infinity|undefined/.test(text), `${calc.id}: ${text}`);
  }
});
t('퍼센트 표시', () => {
  assert.equal(c.pct(20, 0), '20%'); assert.equal(c.pct(2.5), '2.5%'); assert.equal(c.pct(100), '100%'); assert.equal(c.pct(2.3333, 4), '2.3333%'); assert.equal(c.pct(0.4), '0.4%');
});
console.log(`${n}개 통과`);
