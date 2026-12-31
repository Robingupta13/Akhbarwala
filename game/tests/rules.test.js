import test from 'node:test';import assert from 'node:assert/strict';import {newRun,deliver,result,step,delta} from '../src/rules.js';
test('perfect delivery scores once',()=>{const r=newRun();r.s=30;r.x=-2.4;assert.equal(deliver(r).points,150);assert.equal(deliver(r),null);});
test('wrong lane rejected',()=>{const r=newRun();r.s=30;assert.equal(deliver(r),null);});
test('manhole costs stability',()=>{const r=newRun();r.s=42.5;step(r,.02);assert.equal(r.pips,2);assert.equal(r.hits,1);});
test('reward caps and loop',()=>{const r=newRun();assert.equal(result(r).coins,10);assert.equal(delta(179,1),2);});