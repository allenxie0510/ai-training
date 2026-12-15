/* node lessons/what-is-ai/assets/selfcheck.js */
var fs = require('fs');
var path = require('path');
require('./cards.js');
require('./sim.js');
var W = global.WIA;
var failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error('FAIL ' + msg);
  }
}
function same(a, b, msg) {
  assert(JSON.stringify(a) === JSON.stringify(b), msg + ' ' + JSON.stringify(a));
}

var wall = W.WALL.slice().sort();
var core = W.cards.filter(function (c) { return c.set === 'core'; }).map(function (c) { return c.id; }).sort();
assert(wall.length === 12 && wall.join() === core.join(), 'wall is the 12 core cards');
assert(W.TRAIN.length === 6, 'six training cards');
assert(W.TRAP.join() === 'toilet,weld,bump,elevator', 'trap order');

var ai = 0, not = 0, program = 0, automation = 0;
W.wall().forEach(function (c) {
  if (c.middle === 'ai') ai += 1; else not += 1;
  if (c.high === 'ai') {}
  else if (c.high === 'program') program += 1;
  else if (c.high === 'automation') automation += 1;
  else assert(false, 'core card needs a high bin ' + c.id);
  assert(W.icon(c.id).indexOf('<svg') === 0, 'icon ' + c.id);
});
assert(ai === 4 && not === 8, 'middle bins 4 AI / 8 not');
assert(program === 1 && automation === 7, 'high core bins');
['recommend', 'voice', 'filter', 'digits'].forEach(function (id) {
  assert(W.card(id).middle === 'ai' && W.card(id).high === 'ai', id + ' is AI');
});
assert(W.card('calc').high === 'program' && W.card('calc').middle === 'not', 'calculator is program');
['rice', 'traffic', 'microwave', 'toilet', 'weld', 'elevator', 'bump'].forEach(function (id) {
  assert(W.card(id).middle === 'not' && W.card(id).high === 'automation', id + ' automation');
});
assert(W.card('lidar').middle === 'ai', 'lidar is AI');
assert(W.card('douyin').middle === 'ai' && W.card('vending').middle === 'not', 'fresh cards');
assert(W.card('adaptive').high === 'depends' && W.card('adaptive').versions[0].bin === 'automation' && W.card('adaptive').versions[1].bin === 'ai', 'adaptive versions');
assert(W.card('visionqc').versions[0].bin === 'program' && W.card('visionqc').versions[1].bin === 'ai', 'vision versions');

var empty = W.emptyFixes();
function j(id, fixes) { return W.judgeMiddle(id, fixes); }
assert(j('toilet', empty).guess === 'ai' && j('toilet', empty).correct === false, 'toilet misjudged');
assert(j('weld', empty).guess === 'ai' && j('bump', empty).guess === 'ai' && j('elevator', empty).guess === 'ai', 'other traps misjudged');
assert(j('toilet', { sense: true }).guess === 'not' && j('toilet', { sense: true }).reasonOk, 'toilet fixed');
assert(j('weld', { preset: true }).correct && j('bump', { random: true }).correct && j('elevator', { button: true }).correct, 'trap fixes');
var lucky = j('lidar', empty);
assert(lucky.guess === 'ai' && lucky.correct && lucky.reasonOk === false, 'lidar lucky');
assert(j('lidar', { random: true }).reasonOk && j('lidar', { lidar: true }).reasonOk, 'lidar learned');
var digitsBefore = j('digits', empty);
assert(digitsBefore.guess === 'not' && digitsBefore.correct === false, 'digits shortcut miss');
assert(j('digits', { mechanism: true }).guess === 'ai' && j('digits', { sense: true }).guess === 'ai', 'digits after mechanism');
assert(j('recommend', empty).guess === 'ai' && j('traffic', empty).guess === 'not', 'training remembered');
assert(j('douyin', empty).guess === 'ai' && j('vending', empty).guess === 'not', 'fresh judge');
same(j('toilet', empty), j('toilet', empty), 'stable');
var book = W.notebook({ sense: true });
assert(book.some(function (line) { return line.struck; }), 'notebook strikes shortcut');
assert(W.copy.keyLine === '自动化是“人教它怎么做”，AI 是“它自己从例子里学会怎么做”。', 'key line');
var applied = W.applyCriterion('toilet', 'surface', empty);
assert(applied.changed === false, 'surface does not fix');
var mech = W.applyCriterion('toilet', 'data', empty);
assert(mech.fixes.sense && mech.changed, 'mechanism fixes toilet');

var root = path.join(__dirname, '..');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
var middle = read('middle/index.html');
var high = read('high/index.html');
var mg = read('middle/game.js');
var hg = read('high/game.js');
assert(middle.indexOf(W.copy.keyLine) >= 0 && high.indexOf(W.copy.keyLine) >= 0, 'decks show key line');
assert(middle.indexOf('捷径学习') < 0, 'middle does not use the high-school shortcut term');
assert(high.indexOf('会反应，不等于会学习') >= 0 && high.indexOf('捷径学习') >= 0, 'high deepening');
assert(high.indexOf('魔法鉴定所') < 0, 'high is not the middle game renamed');
assert(mg.indexOf('课堂模拟') >= 0 && hg.indexOf('课堂模拟') >= 0, 'games label the simulation');
assert(middle.indexOf('WorkBuddy') >= 0 && high.indexOf('WorkBuddy') >= 0, 'optional live demo stays on the prep card');
['短视频推荐算法', '语音助手（Siri / 小爱）', 'AI 滤镜（换脸 / 美颜）', '手写数字识别', '电饭煲保温程序', '计算器', '红绿灯定时切换', '微波炉定时器', '自动感应冲水马桶', '工厂焊接机器人', '电梯（按下楼层后自动运行）', '扫地机器人（随机碰撞式）', '激光导航扫地机器人', '抖音推荐页', '自动售货机'].forEach(function (name) {
  assert(middle.indexOf(name) >= 0, 'middle names ' + name);
  assert(high.indexOf(name) >= 0 || name === '抖音推荐页' || name === '自动售货机' || name === '激光导航扫地机器人', 'high names ' + name);
});
assert(high.indexOf('激光导航扫地') >= 0, 'high mentions mapping vacuum');
assert(middle !== high, 'decks are not copies');
assert(W.flashes.length === 8 && W.debates.length === 4, 'flash and debate counts');

if (failed) {
  console.error(failed + ' failed');
  process.exit(1);
}
console.log('selfcheck ok');
