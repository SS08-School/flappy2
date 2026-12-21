import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { SessionDemo, usernameError, weekEnd, WEEK_MS, visibleScore, visibleStat, countdown } from '../public/session-demo.mjs';
import { textWidth, fitText } from '../public/ui-art.mjs';

// Browser code uses Web Crypto; also support the project's Node 18 test runtime.
if (!globalThis.crypto) globalThis.crypto = webcrypto;

export async function checkSessionDemo(){
  for(const name of ['abcde','Hello_11','BirdPilot12345678901'])assert.equal(usernameError(name),'',name);
  for(const name of ['abcd','abcd1','a_b_cde','hello!','hello.world','hello world','abcde?','abcde*','abcde:','abcdefghijklmnopqrstu'])assert.notEqual(usernameError(name),'',name);
  let now=Date.UTC(2026,11,21,4,59,59);
  const demo=new SessionDemo({now:()=>now,demoCount:0});
  assert.equal(await demo.register('Hello_11','Test Pass','test pass'),'PASSWORDS DO NOT MATCH','confirmation is case-sensitive');
  assert.equal(await demo.register('Hello_11','Test Pass','Test Pass'),'');
  assert.equal(demo.current.username,'Hello_11');assert.equal(demo.current.flights,0);
  assert.equal(demo.current.password,undefined);assert.notEqual(demo.current.passwordHash,'Test Pass');
  const registered=demo.current;
  assert.equal(demo.ranked().length,0,'registration alone cannot claim a rank');
  demo.startFlight();demo.finishFlight(12001);assert.equal(demo.current.flights,1);assert.equal(demo.current.highScore,12001);
  assert.equal(visibleScore(demo.ranked()[0].score),9999);assert.equal(visibleStat(12345678),9999999);
  assert.equal(demo.eligible,false,'one player cannot win a weekly reward');
  now+=1000;demo.rollover();assert.equal(demo.current.top1,0);assert.equal(demo.ranked().length,0);
  assert.equal(countdown(demo.endsAt,now),'7:00:00:00');
  demo.logout();assert.equal(demo.current,null);
  assert.equal(await demo.login('hello_11','bad'),'INCORRECT USER OR PASSWORD');
  for(const password of ['test pass','TEST PASS','Test pass','test Pass']){
    assert.equal(await demo.login('hElLo_11',password),'INCORRECT USER OR PASSWORD','password case must match exactly');
    assert.equal(demo.current,null,'wrong password case cannot log in');
  }
  for(const username of ['hello_11','HELLO_11','hElLo_11']){
    assert.equal(await demo.login(username,'Test Pass'),'');
    assert.equal(demo.current,registered,'username variants share one account and its statistics');
    demo.startFlight();demo.finishFlight(7);
    assert.equal(await demo.register(username,'anything','anything'),'USERNAME TAKEN!');
    assert.equal(demo.accounts.size,1,'case variants cannot create separate accounts');
    assert.equal(demo.ranked().length,1,'case variants cannot create separate leaderboard entries');
  }
  assert.equal(registered.flights,4,'all username variants update the same flight count');
  const fresh=new SessionDemo({demoCount:0});assert.equal(fresh.current,null);assert.equal(fresh.accounts.size,0);assert.equal(fresh.entries.size,0,'refresh creates an entirely empty account session');
  for(let i=0;i<20;i++){
    const board=new SessionDemo();assert.ok(board.entries.size>=20&&board.entries.size<=30);assert.equal(board.ranked().length,board.entries.size);assert.ok(board.eligible);
  }
  const collision=new SessionDemo({demoCount:1,random:()=>0});
  const demoName=collision.ranked()[0].username;
  assert.equal(await collision.register(demoName,'demo','demo'),'','fake demo names do not reserve real test usernames');
  assert.equal(collision.ranked().length,0,'registration cannot inherit a fake demo score');
  collision.startFlight();collision.finishFlight(3);assert.equal(collision.ranked()[0].score,3);
  const weekly=new SessionDemo({now:()=>now,demoCount:0});
  for(let i=0;i<10;i++){
    assert.equal(await weekly.register('Pilot'+String.fromCharCode(65+i),'demo','demo'),'');weekly.startFlight();weekly.finishFlight(i<2?500:100-i);
  }
  assert.ok(weekly.eligible);assert.equal(weekly.ranked()[0].username,'PilotA');assert.equal(weekly.ranked()[1].username,'PilotB');
  const last=weekly.endsAt;now=last;weekly.rollover();
  assert.equal(weekly.accounts.get('pilota').top1,1);assert.equal(weekly.accounts.get('pilotb').top1,0);
  assert.equal(weekly.accounts.get('pilote').top5,1);assert.equal(weekly.accounts.get('pilotf').top5,0);
  assert.ok([...weekly.accounts.values()].every(a=>a.top10===1));
  assert.equal(weekly.endsAt,last+WEEK_MS);assert.equal(weekEnd(now),weekly.endsAt);
  for(const width of [12,30,50,90])assert.ok(textWidth(fitText('RulerOfEverything',width))<=width);
  return 'Session demo: validation, masked credential verifier, registration/login, refresh isolation, completed-run eligibility, score caps, alphabetical ties and UTC weekly awards passed.';
}
