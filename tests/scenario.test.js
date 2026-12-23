import test from 'node:test';import assert from 'node:assert/strict';import {HALL,SOUTH,AXIS_LENGTH,pointOnAxis,conflicts} from '../src/scenario.js';
test('axis connects the two control points',()=>{const p=pointOnAxis(AXIS_LENGTH);assert.ok(Math.abs(p.x-SOUTH.x)<1e-6);assert.ok(Math.abs(p.z-SOUTH.z)<1e-6)});
test('planned footprint conflicts with buildings on the axis and not remote ones',()=>{assert.equal(conflicts(HALL.x,HALL.z,20,20),true);const p=pointOnAxis(800,200);assert.equal(conflicts(p.x,p.z,10,10),false);assert.equal(conflicts(15000,12000,30,50),false)});
test('building partly overlapping corridor is detected',()=>{const p=pointOnAxis(1500,65);assert.equal(conflicts(p.x,p.z,20,20),true)});
