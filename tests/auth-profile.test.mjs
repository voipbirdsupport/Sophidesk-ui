import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveSessionUser} from '../src/services/session.js';

const user={id:'user-1',authorities:['TICKETS:READ']};
const profile={id:'session-1',user};
const session={id:'session-1'};

test('first visit with no session or profile returns null without crashing',()=>assert.equal(resolveSessionUser(null,null),null));
test('stored session awaiting profile fetch returns null',()=>assert.equal(resolveSessionUser(null,session),null));
test('logout and session switch hide stale profile',()=>{assert.equal(resolveSessionUser(profile,null),null);assert.equal(resolveSessionUser(profile,{id:'session-2'}),null);});
test('matching session exposes profile; absent user stays null',()=>{assert.equal(resolveSessionUser(profile,session),user);assert.equal(resolveSessionUser({id:session.id},session),null);});
