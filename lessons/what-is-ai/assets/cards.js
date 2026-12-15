/* 卡片与课堂文案。归属以教案原稿为准；取决于实现的，写在 limit 里。 */
(function (root) {
  function icon(id, c1, c2, body) {
    return '<svg class="clay-svg" viewBox="0 0 80 80" aria-hidden="true">' +
      '<defs><radialGradient id="cg-' + id + '" cx="32%" cy="28%" r="72%">' +
      '<stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="' + c1 + '"/>' +
      '<stop offset="100%" stop-color="' + c2 + '"/></radialGradient></defs>' +
      '<ellipse cx="40" cy="74" rx="22" ry="4" fill="rgba(120,80,60,.16)"/>' +
      body.split('{{g}}').join('url(#cg-' + id + ')') +
      '</svg>';
  }

  const ICONS = {
    recommend: icon('recommend', '#C5CAE9', '#5C6BC0',
      '<rect x="26" y="8" width="28" height="54" rx="8" fill="{{g}}"/>' +
      '<rect x="30" y="16" width="20" height="32" rx="3" fill="#FFF8EC"/>' +
      '<circle cx="36" cy="26" r="3" fill="#FF8A80"/><circle cx="44" cy="32" r="3" fill="#FF8A80"/>' +
      '<circle cx="37" cy="38" r="3" fill="#FF8A80"/><circle cx="40" cy="55" r="2.2" fill="#fff"/>'),
    voice: icon('voice', '#B2EBF2', '#4DD0E1',
      '<circle cx="34" cy="40" r="16" fill="{{g}}"/>' +
      '<rect x="30" y="30" width="8" height="16" rx="4" fill="#FFF8EC"/>' +
      '<path d="M52 32c4 4 4 12 0 16" fill="none" stroke="#4FA69D" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M56 28c6 6 6 18 0 24" fill="none" stroke="#80CBC4" stroke-width="3" stroke-linecap="round"/>'),
    filter: icon('filter', '#F8BBD0', '#F06292',
      '<circle cx="40" cy="42" r="18" fill="{{g}}"/>' +
      '<circle cx="34" cy="40" r="2" fill="#4E342E"/><circle cx="46" cy="40" r="2" fill="#4E342E"/>' +
      '<path d="M34 48c4 3 8 3 12 0" fill="none" stroke="#4E342E" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M24 30l6-8 4 6z" fill="#FFE082"/><path d="M56 28l-2 8 8-2z" fill="#FFF59D"/>'),
    digits: icon('digits', '#FFE082', '#FFB300',
      '<rect x="22" y="14" width="36" height="46" rx="8" fill="{{g}}"/>' +
      '<path d="M34 28h14M40 28v24" fill="none" stroke="#6D4C41" stroke-width="4" stroke-linecap="round"/>'),
    rice: icon('rice', '#FFCCBC', '#FF8A65',
      '<ellipse cx="40" cy="48" rx="20" ry="14" fill="{{g}}"/>' +
      '<rect x="24" y="28" width="32" height="16" rx="8" fill="#FFAB91"/>' +
      '<rect x="34" y="18" width="12" height="8" rx="3" fill="#FFE082"/>' +
      '<path d="M30 16c0-6 4-8 4-8M40 14c0-6 3-8 3-8M48 16c0-5 3-7 3-7" fill="none" stroke="#B0BEC5" stroke-width="2" stroke-linecap="round"/>'),
    calc: icon('calc', '#C5E1A5', '#7CB342',
      '<rect x="20" y="12" width="40" height="52" rx="8" fill="{{g}}"/>' +
      '<rect x="26" y="18" width="28" height="12" rx="3" fill="#FFF8EC"/>' +
      '<circle cx="32" cy="40" r="3" fill="#fff"/><circle cx="40" cy="40" r="3" fill="#fff"/><circle cx="48" cy="40" r="3" fill="#fff"/>' +
      '<circle cx="32" cy="50" r="3" fill="#fff"/><circle cx="40" cy="50" r="3" fill="#FFE082"/><circle cx="48" cy="50" r="3" fill="#fff"/>'),
    traffic: icon('traffic', '#ECEFF1', '#90A4AE',
      '<rect x="30" y="8" width="20" height="52" rx="10" fill="{{g}}"/>' +
      '<circle cx="40" cy="20" r="5" fill="#FF8A80"/><circle cx="40" cy="34" r="5" fill="#FFE082"/><circle cx="40" cy="48" r="5" fill="#A5D6A7"/>'),
    microwave: icon('microwave', '#D1C4E9', '#9575CD',
      '<rect x="12" y="20" width="56" height="40" rx="8" fill="{{g}}"/>' +
      '<rect x="18" y="26" width="28" height="26" rx="4" fill="#E3F2FD"/>' +
      '<circle cx="56" cy="34" r="4" fill="#FFE082"/><circle cx="56" cy="46" r="3" fill="#FF8A80"/>'),
    toilet: icon('toilet', '#81D4FA', '#29B6F6',
      '<rect x="24" y="8" width="26" height="16" rx="4" fill="#E1F5FE"/>' +
      '<rect x="16" y="24" width="42" height="24" rx="12" fill="{{g}}"/>' +
      '<ellipse cx="37" cy="36" rx="12" ry="8" fill="#FFF8EC"/>' +
      '<circle cx="58" cy="14" r="6" fill="#80CBC4"/>' +
      '<circle cx="58" cy="14" r="2.5" fill="#fff"/>'),
    weld: icon('weld', '#B0BEC5', '#607D8B',
      '<rect x="10" y="40" width="30" height="10" rx="5" fill="{{g}}"/>' +
      '<rect x="34" y="28" width="10" height="24" rx="5" fill="#90A4AE"/>' +
      '<circle cx="52" cy="26" r="7" fill="#FFE082"/>' +
      '<circle cx="60" cy="18" r="3" fill="#FF8A80"/><circle cx="64" cy="24" r="2" fill="#FFCC80"/>'),
    elevator: icon('elevator', '#DCEDC8', '#9CCC65',
      '<rect x="18" y="10" width="44" height="56" rx="6" fill="{{g}}"/>' +
      '<rect x="24" y="18" width="14" height="40" rx="2" fill="#FFF8EC"/>' +
      '<rect x="42" y="18" width="14" height="40" rx="2" fill="#F1F8E9"/>' +
      '<path d="M40 14 l5 6 h-10 z" fill="#4FA69D"/>'),
    bump: icon('bump', '#F8BBD0', '#EC407A',
      '<ellipse cx="40" cy="46" rx="22" ry="16" fill="{{g}}"/>' +
      '<circle cx="33" cy="44" r="2.4" fill="#4E342E"/><circle cx="45" cy="44" r="2.4" fill="#4E342E"/>' +
      '<path d="M18 58c8 6 14-8 24-2s14 6 22-4" fill="none" stroke="#8D6E63" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M58 24l4-8M62 30l8-2" stroke="#FFE082" stroke-width="3" stroke-linecap="round"/>'),
    lidar: icon('lidar', '#B2DFDB', '#26A69A',
      '<ellipse cx="40" cy="48" rx="22" ry="16" fill="{{g}}"/>' +
      '<circle cx="33" cy="46" r="2.4" fill="#4E342E"/><circle cx="45" cy="46" r="2.4" fill="#4E342E"/>' +
      '<ellipse cx="40" cy="30" rx="16" ry="6" fill="none" stroke="#80CBC4" stroke-width="3"/>' +
      '<rect x="50" y="58" width="22" height="12" rx="3" fill="#FFF8EC"/>' +
      '<path d="M54 64h14" stroke="#4FA69D" stroke-width="2"/>'),
    douyin: icon('douyin', '#E1BEE7', '#8E24AA',
      '<rect x="26" y="8" width="28" height="54" rx="8" fill="{{g}}"/>' +
      '<rect x="30" y="16" width="20" height="10" rx="2" fill="#FFF8EC"/>' +
      '<rect x="30" y="28" width="20" height="10" rx="2" fill="#F3E5F5"/>' +
      '<rect x="30" y="40" width="20" height="10" rx="2" fill="#FFE082"/>'),
    vending: icon('vending', '#FFECB3', '#FFB300',
      '<rect x="22" y="8" width="36" height="58" rx="6" fill="{{g}}"/>' +
      '<rect x="28" y="14" width="24" height="22" rx="3" fill="#E1F5FE"/>' +
      '<circle cx="34" cy="46" r="3" fill="#FF8A80"/><circle cx="46" cy="46" r="3" fill="#80CBC4"/>' +
      '<rect x="30" y="54" width="20" height="6" rx="2" fill="#6D4C41"/>'),
    sortprog: icon('sortprog', '#BBDEFB', '#1E88E5',
      '<rect x="16" y="18" width="14" height="40" rx="4" fill="{{g}}"/>' +
      '<rect x="33" y="28" width="14" height="30" rx="4" fill="#90CAF9"/>' +
      '<rect x="50" y="12" width="14" height="46" rx="4" fill="#64B5F6"/>'),
    adaptive: icon('adaptive', '#FFE0B2', '#FB8C00',
      '<rect x="34" y="8" width="16" height="40" rx="8" fill="{{g}}"/>' +
      '<circle cx="42" cy="18" r="4" fill="#FF8A80"/><circle cx="42" cy="30" r="4" fill="#A5D6A7"/>' +
      '<rect x="14" y="54" width="16" height="10" rx="3" fill="#90CAF9"/>' +
      '<rect x="34" y="50" width="16" height="14" rx="3" fill="#CE93D8"/>' +
      '<rect x="54" y="56" width="12" height="8" rx="3" fill="#A5D6A7"/>'),
    visionqc: icon('visionqc', '#D7CCC8', '#8D6E63',
      '<rect x="14" y="40" width="36" height="20" rx="4" fill="{{g}}"/>' +
      '<rect x="28" y="16" width="24" height="16" rx="6" fill="#B0BEC5"/>' +
      '<circle cx="40" cy="24" r="5" fill="#4FC3F7"/>' +
      '<circle cx="58" cy="48" r="6" fill="#A5D6A7"/>'),
    thermo: icon('thermo', '#FFF9C4', '#FBC02D',
      '<rect x="22" y="16" width="36" height="44" rx="10" fill="{{g}}"/>' +
      '<circle cx="40" cy="40" r="12" fill="#FFF8EC"/>' +
      '<path d="M40 40 l8-6" stroke="#E7665C" stroke-width="3" stroke-linecap="round"/>'),
    door: icon('door', '#D1C4E9', '#7E57C2',
      '<rect x="18" y="12" width="36" height="54" rx="6" fill="{{g}}"/>' +
      '<rect x="24" y="18" width="22" height="42" rx="3" fill="#EDE7F6"/>' +
      '<circle cx="42" cy="40" r="3" fill="#FFE082"/>' +
      '<circle cx="58" cy="28" r="4" fill="#EF9A9A"/>')
  };

  const cards = [
    {
      id: 'recommend', icon: 'recommend', set: 'core', train: true, trainAs: 'ai',
      name: '短视频推荐算法', en: 'Short-video recommendation',
      short: '它会根据你看过、点过的视频，调整下一条推什么。',
      why: '它从观看和点击的数据里学习模式，所以能对一条没推过的新视频做判断。',
      limit: '本卡指会从使用数据里学习并调整推荐。按固定名单循环播放的，不是这张卡。',
      middle: 'ai', high: 'ai'
    },
    {
      id: 'voice', icon: 'voice', set: 'core', train: true, trainAs: 'ai',
      name: '语音助手（Siri / 小爱）', en: 'Voice assistant',
      short: '它听过很多语音例子，才能听懂你新说的一句话。',
      why: '识别和回应来自大量语音数据，而不是每句都由人写成固定录音。',
      limit: '本卡指会从语音数据里学会听懂和回应的助手。只播放一段固定录音的按钮，不是这张卡。',
      middle: 'ai', high: 'ai'
    },
    {
      id: 'filter', icon: 'filter', set: 'core', train: true, trainAs: 'ai',
      name: 'AI 滤镜（换脸 / 美颜）', en: 'Generative face filter',
      short: '它见过很多脸，才会把一张新的脸换掉或改掉。',
      why: '换脸和生成式美颜是从人脸数据里学到模式，再应用到没见过的脸上。',
      limit: '本卡指从人脸数据里学会再生成或换脸的滤镜。只调亮度、对比度的普通滤镜，不是这张卡。',
      middle: 'ai', high: 'ai'
    },
    {
      id: 'digits', icon: 'digits', set: 'core', fool: 'digit',
      name: '手写数字识别', en: 'Handwritten digit recognition',
      short: '它看过很多手写数字，才能判断一个新的字是几。',
      why: '它从例子里学会“数字长什么样”，再对没见过的新字做推断。',
      limit: '本卡指经过数字样本学习的识别。如果只是拿你的字和唯一一张模板对齐，那是程序，不是这张卡。',
      middle: 'ai', high: 'ai'
    },
    {
      id: 'rice', icon: 'rice', set: 'core', train: true, trainAs: 'not',
      name: '电饭煲保温程序', en: 'Rice-cooker keep-warm',
      short: '到了设定温度就保温，做多少次都一样。',
      why: '温度规则是人写死的。它不从每一次煮饭的经验里改规则。',
      limit: '本卡只指按设定温度保温。若一台锅会根据每次米饭的数据改写下一次火候，要另判。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'calc', icon: 'calc', set: 'core', train: true, trainAs: 'not',
      name: '计算器', en: 'Calculator',
      short: '你输入算式，它按固定运算给出结果。',
      why: '它执行明确指令，不学习，也不自己推断新算法。',
      limit: '本卡指按你当场输入的算式做固定运算。',
      middle: 'not', high: 'program'
    },
    {
      id: 'traffic', icon: 'traffic', set: 'core', train: true, trainAs: 'not', discuss: true,
      name: '红绿灯定时切换', en: 'Fixed-time traffic light',
      short: '红灯绿灯按预设的秒数轮流变，不看马路。',
      why: '时间是人提前定好的。车再多，它也不会自己改下一轮要亮多久。',
      limit: '本卡指按预设秒数切换。会看车流的信号灯是另一张卡：只套固定公式，仍是自动化；从历史数据里改进配时，才是 AI。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'microwave', icon: 'microwave', set: 'core',
      name: '微波炉定时器', en: 'Microwave timer',
      short: '倒计时到点就停，每次都按你设的时间。',
      why: '它执行一个定时规则，不从加热经验里学习。',
      limit: '本卡指倒计时到点停止。不包含会根据食物图像调整火候的机器。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'toilet', icon: 'toilet', set: 'core', trap: true, fool: 'sense', fix: 'sense',
      name: '自动感应冲水马桶', en: 'Sensor-flush toilet',
      short: '传感器发现人离开，就冲一次水。',
      why: '感应只是触发一个写死的动作。它不会因为用过很多次就改变冲水方式。',
      limit: '本卡指“人离开 → 固定冲水”。它看起来会反应，但不会学习。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'weld', icon: 'weld', set: 'core', trap: true, fool: 'robot', fix: 'preset',
      name: '工厂焊接机器人', en: 'Preprogrammed welding robot',
      short: '它沿着工程师写好的路径，重复焊接。',
      why: '路径是人提前写死的。它不从成品数据里改进下一次的动作。',
      limit: '本卡指按预设程序重复焊接。如果它用视觉数据学习并调整焊点，那就是 AI，不是这张卡。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'elevator', icon: 'elevator', set: 'core', trap: true, fool: 'auto', fix: 'button',
      name: '电梯（按下楼层后自动运行）', en: 'Button-called elevator',
      short: '你按 8 楼，它就按固定逻辑运行到 8 楼。',
      why: '楼层指令和运行逻辑是人写好的。它不会从客流经验里改自己的策略。',
      limit: '本卡指按下楼层后按固定逻辑运行。如果系统从历史客流里学习并改调度，要另判。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'bump', icon: 'bump', set: 'core', trap: true, fool: 'moves', fix: 'random',
      name: '扫地机器人（随机碰撞式）', en: 'Random-bounce vacuum',
      short: '碰到东西就随机转弯，不记得房间。',
      why: '路线是随机的，不建图，也不从走过的路里优化。做一万次仍然不会越走越聪明。',
      limit: '本卡指随机碰撞、不学习路径。会建图、避障并优化路径的激光导航扫地机，不是这张卡。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'lidar', icon: 'lidar', set: 'contrast',
      name: '激光导航扫地机器人', en: 'Mapping robot vacuum',
      short: '它扫描房间、画出地图，并调整下一次怎么走。',
      why: '它根据扫到的环境数据建图、避障，并优化路径。这是从经验里调整行为。',
      limit: '本卡指会建图、避障、优化路径的扫地机。只是随机碰撞的，请用另一张卡。',
      middle: 'ai', high: 'ai'
    },
    {
      id: 'douyin', icon: 'douyin', set: 'fresh',
      name: '抖音推荐页', en: 'Personalized video feed',
      short: '首页会跟着你停留、点赞的习惯变。',
      why: '它和短视频推荐是同一类：从使用数据里学习，并调整接下来给你看什么。',
      limit: '本卡指随个人观看行为变化的推荐页。所有人永远看到同一份固定清单的，不是这张卡。',
      middle: 'ai', high: 'ai'
    },
    {
      id: 'vending', icon: 'vending', set: 'fresh',
      name: '自动售货机', en: 'Vending machine',
      short: '投币或扫码之后，按固定流程出货。',
      why: '出哪一格是人设好的规则。它不会因为卖过什么就学会改策略。',
      limit: '本卡指固定货道出货。不包含会根据销售数据自己改定价或补货策略的系统。',
      middle: 'not', high: 'automation'
    },
    {
      id: 'sortprog', icon: 'sortprog', set: 'practice',
      name: '按规则排序的程序', en: 'Sorting program',
      short: '人把比较和交换的步骤写死，它按步骤排完。',
      why: '这是明确指令。名单再长，它也不会自己发明一种新算法。',
      limit: '加练卡，不在原稿 12 张里。用来把“普通程序”和“接到传感器上的自动化”分开。',
      middle: 'not', high: 'program'
    },
    {
      id: 'adaptive', icon: 'adaptive', set: 'boundary',
      name: '自适应红绿灯', en: 'Adaptive traffic signal',
      short: '它会看路口，并改变绿灯时间。先问：规则本身会不会被数据改写？',
      why: '只看名字不能判。要先选定一种实现。',
      limit: '这张卡取决于实现，不要只凭“自适应”三个字。',
      middle: 'not', high: 'depends',
      versions: [
        { id: 'rule', bin: 'automation', label: '只按当前排队长度套用固定公式', why: '它会对当前车流做反应，但公式是人写死的，不会越用越改。这是自动化。' },
        { id: 'learn', bin: 'ai', label: '用过去的车流数据学习，并改进以后的配时', why: '它从数据里调整之后的策略，能对新的一天做不同安排。这是 AI。' }
      ]
    },
    {
      id: 'visionqc', icon: 'visionqc', set: 'boundary',
      name: '工厂视觉质检', en: 'Visual quality check',
      short: '相机在看产品。先问：它是在对模板，还是在从缺陷例子里学习？',
      why: '“有相机”不是证据。证据是判断规则从哪来。',
      limit: '这张卡取决于实现。原稿 12 张卡之外的边界案例。',
      middle: 'not', high: 'depends',
      versions: [
        { id: 'template', bin: 'program', label: '和一张标准图做像素对比', why: '步骤是明确指令，不学习。这是普通程序。' },
        { id: 'model', bin: 'ai', label: '从大量缺陷图片里学会识别，并继续改进', why: '它从数据里学习模式，并调整以后怎么判。这是 AI。' }
      ]
    }
  ];

  const byId = {};
  cards.forEach(function (card) {
    if (card.versions) card.versions = Object.freeze(card.versions.map(function (v) { return Object.freeze(v); }));
    byId[card.id] = Object.freeze(card);
  });

  const WALL = ['rice', 'recommend', 'toilet', 'calc', 'voice', 'traffic', 'weld', 'filter', 'elevator', 'microwave', 'digits', 'bump'];
  const TRAIN = ['recommend', 'rice', 'voice', 'calc', 'filter', 'traffic'];
  const TRAP = ['toilet', 'weld', 'bump', 'elevator'];
  const FRESH = ['douyin', 'vending'];

  const flashes = [
    { id: 'f-voice', icon: 'voice', title: '音箱听懂了新问题', scene: '你问：“明天要带伞吗？”音箱听懂，并做出回答。', bin: 'ai', binLabel: 'AI', note: '按“能听懂没逐句写死的新问句”来判，是 AI。如果它只播放一段固定录音，就不是。' },
    { id: 'f-thermo', icon: 'thermo', title: '到温度就停', scene: '房间到了 26℃，空调就停。每次都是这个温度。', bin: 'automation', binLabel: '自动化', note: '它会对当前温度做反应，规则是人写死的。会反应，不等于会学习。' },
    { id: 'f-calc', icon: 'calc', title: '当场按完的乘法', scene: '有人按下 37 × 18，计算器给出结果。', bin: 'program', binLabel: '普通程序', note: '人给出明确算式，机器执行固定运算，不学习。' },
    { id: 'f-feed', icon: 'recommend', title: '下一条越来越像你会看的', scene: '短视频下一条，会跟着你刚才的停留变。', bin: 'ai', binLabel: 'AI', note: '它从观看数据里调整接下来推什么。' },
    { id: 'f-door', icon: 'door', title: '人走近，门滑开', scene: '感应门发现有人，就打开。人走了，就关上。', bin: 'automation', binLabel: '自动化', note: '传感器触发固定动作。它不会因为你进出很多次就改开门策略。' },
    { id: 'f-digits', icon: 'digits', title: '认出黑板上的新手写数字', scene: '镜头对着一个没见过的手写“8”，系统读出 8。这个系统见过大量手写数字。', bin: 'ai', binLabel: 'AI', note: '它从例子里学会数字长什么样，再推断新的字。' },
    { id: 'f-micro', icon: 'microwave', title: '倒计时到 0 就叮', scene: '微波炉按你设的 1 分钟加热，到点就停。', bin: 'automation', binLabel: '自动化', note: '定时规则写死，不从经验里改变。' },
    { id: 'f-bump', icon: 'bump', title: '扫地机撞一下，随机转弯', scene: '扫地机碰到桌腿就随便转一个方向，不画地图。', bin: 'automation', binLabel: '自动化', note: '会动，但路径不因经验优化。' }
  ];

  const debates = [
    {
      id: 'd-light', title: '自适应红绿灯', icon: 'adaptive',
      prompt: '路口的灯会看排队有多长，并改变绿灯时间。',
      sideA: '它会看车、会变时间，所以是 AI。',
      sideB: '先分开两种做法：只按当前排队套固定公式，是会反应的自动化；用历史数据改进以后的配时，才是 AI。',
      synthesis: '“自适应”是名字，不是证据。要问规则会不会被新的经验改写。'
    },
    {
      id: 'd-qc', title: '工厂视觉质检', icon: 'visionqc',
      prompt: '相机对着生产线，把有问题的产品挑出去。',
      sideA: '它在“看”，像质检员，所以是 AI。',
      sideB: '和一张标准图像素对比，是普通程序；从大量缺陷图片里学会并改进检出，才是 AI。',
      synthesis: '有传感器或相机，只说明它接收了输入。学习与否，要看判断规则从哪来。'
    },
    {
      id: 'd-face', title: '人脸识别门禁', icon: 'filter',
      prompt: '大门用摄像头比对人脸，决定开不开。系统是用人脸数据训练出来的。',
      sideA: '它从人脸数据里学习如何匹配，这是 AI。',
      sideB: '分类上可以是 AI。它仍会认错，也可能对某些人更不公平。“是 AI”不等于“应该用”。',
      synthesis: '先判断它是不是从数据里学习，再单独讨论失误、偏见和该不该用。两件事不要混成一句。'
    },
    {
      id: 'd-feed', title: '推荐算法的另一面', icon: 'recommend',
      prompt: '推荐系统会根据观看数据调整下一条。有人因此一直看到相似内容。',
      sideA: '它从数据里学习并调整推荐，是 AI。',
      sideB: '是 AI。分类判完还不够：它学到的模式可能把人困在相似内容里。',
      synthesis: '这张卡的归属是 AI。Iterate 要再走一步：学到的模式，不一定是我们想要的模式。'
    }
  ];

  const FIX_LINES = [
    { id: 'sense', text: '感应只是触发一个固定动作，不会因为经验改变。这种不是 AI。', forCard: 'toilet' },
    { id: 'preset', text: '按预设程序重复，不从数据里改进动作。这种不是 AI。', forCard: 'weld' },
    { id: 'random', text: '随机移动、不建图、也不从经验里优化路径。这种不是 AI。', forCard: 'bump' },
    { id: 'button', text: '按下楼层后按固定逻辑运行，不学习客流。这种不是 AI。', forCard: 'elevator' }
  ];

  const CRITERIA = [
    { id: 'surface', kind: 'surface', text: '看它会不会感应、会不会动、是不是机器人，就够了' },
    { id: 'data', kind: 'mechanism', text: '要看它有没有从数据里学习模式' },
    { id: 'experience', kind: 'mechanism', text: '要看它会不会因为经验改变下一次的做法' },
    { id: 'react', kind: 'mechanism', text: '要分清：它只是对当前这一下输入做固定反应' }
  ];

  function list(ids) {
    return ids.map(function (id) { return byId[id]; });
  }

  root.WIA = {
    cards: Object.freeze(cards.map(function (c) { return byId[c.id]; })),
    byId: byId,
    card: function (id) { return byId[id]; },
    wall: function () { return list(WALL); },
    train: function () { return list(TRAIN); },
    traps: function () { return list(TRAP); },
    fresh: function () { return list(FRESH); },
    WALL: WALL,
    TRAIN: TRAIN,
    TRAP: TRAP,
    FRESH: FRESH,
    flashes: flashes,
    debates: debates,
    FIX_LINES: FIX_LINES,
    CRITERIA: CRITERIA,
    icon: function (id) {
      var card = byId[id];
      var key = card ? card.icon : id;
      return ICONS[key] || ICONS.calc;
    },
    iconKey: function (key) { return ICONS[key] || ICONS.calc; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.WIA;
})(typeof globalThis !== 'undefined' ? globalThis : this);
