import {test} from 'node:test';import assert from 'node:assert/strict';import {validateRegistration} from '../utils/registration.js';
const valid={name:' Test User ',email:' TEST@example.com ',password:'StrongPassword123'};
test('normalizes identity and defaults to least privileged role',()=>{const d=validateRegistration(valid);assert.equal(d.email,'test@example.com');assert.equal(d.name,'Test User');assert.equal(d.role,'Sales Representative')});
test('rejects invalid registration fields',()=>{for(const change of [{name:' '},{email:'invalid'},{password:'short'},{password:'é'.repeat(37)},{role:'Owner'}])assert.throws(()=>validateRegistration({...valid,...change}))});
